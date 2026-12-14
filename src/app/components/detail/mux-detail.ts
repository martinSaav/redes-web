import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

type ModeId = 'mux' | 'udp' | 'tcp';
type ProcId = 'browser' | 'resolver' | 'ssh' | 'dnsd' | 'ntpd' | 'web';
type RemoteId = 'web' | 'dns' | 'sshd' | 'a' | 'b' | 'c';
type KindId = 'data' | 'query' | 'syn';

interface Pos {
  x: number;
  y: number;
}

interface Sock {
  id: string;
  x: number;
  proto: 'TCP' | 'UDP';
  /** what the pill on the socket says */
  label: string;
  /** mux: the header the transport layer adds; demux: the key it is looked up by */
  key: string;
  /** TCP: the step whose handshake creates this socket */
  from?: number;
}

interface Proc {
  id: ProcId;
  x: number;
  w: number;
}

interface Remote {
  id: RemoteId;
  y: number;
  addr: string;
}

interface Seg {
  /** demux: the remote it comes from; mux: the socket it leaves from */
  from: string;
  /** demux: the socket it goes to, or '' when no socket has that port; mux: the remote */
  to: string;
  kind: KindId;
  src: string;
  dst: string;
}

interface Mode {
  host: string;
  procs: Proc[];
  socks: Sock[];
  remotes: Remote[];
  /** one per step; null for a step where nothing travels */
  steps: (Seg | null)[];
}

const SERVER = '200.1.1.10';
const A = '181.0.0.7';
const B = '190.2.3.4';
const C = '201.5.6.8';

const MODES: Record<ModeId, Mode> = {
  mux: {
    host: '192.168.0.10',
    procs: [
      { id: 'browser', x: 49, w: 16 },
      { id: 'resolver', x: 68, w: 16 },
      { id: 'ssh', x: 87, w: 16 },
    ],
    socks: [
      { id: 'browser', x: 49, proto: 'TCP', label: ':50123', key: '50123 → 80' },
      { id: 'resolver', x: 68, proto: 'UDP', label: ':53001', key: '53001 → 53' },
      { id: 'ssh', x: 87, proto: 'TCP', label: ':51000', key: '51000 → 22' },
    ],
    remotes: [
      { id: 'web', y: 20, addr: '142.250.0.1:80' },
      { id: 'dns', y: 47, addr: '8.8.8.8:53' },
      { id: 'sshd', y: 74, addr: '200.1.1.20:22' },
    ],
    steps: [
      null,
      { from: 'browser', to: 'web', kind: 'data', src: ':50123', dst: ':80' },
      { from: 'resolver', to: 'dns', kind: 'query', src: ':53001', dst: ':53' },
      { from: 'ssh', to: 'sshd', kind: 'data', src: ':51000', dst: ':22' },
      null,
    ],
  },
  udp: {
    host: SERVER,
    procs: [
      { id: 'dnsd', x: 54, w: 24 },
      { id: 'ntpd', x: 84, w: 22 },
    ],
    socks: [
      { id: 'dns', x: 54, proto: 'UDP', label: ':53', key: `(${SERVER}, 53)` },
      { id: 'ntp', x: 84, proto: 'UDP', label: ':123', key: `(${SERVER}, 123)` },
    ],
    remotes: [
      { id: 'a', y: 20, addr: A },
      { id: 'b', y: 47, addr: B },
      { id: 'c', y: 74, addr: C },
    ],
    steps: [
      null,
      { from: 'a', to: 'dns', kind: 'query', src: `${A}:40001`, dst: `${SERVER}:53` },
      { from: 'b', to: 'dns', kind: 'query', src: `${B}:61000`, dst: `${SERVER}:53` },
      { from: 'c', to: 'ntp', kind: 'query', src: `${C}:50500`, dst: `${SERVER}:123` },
      { from: 'a', to: '', kind: 'data', src: `${A}:40002`, dst: `${SERVER}:9999` },
    ],
  },
  tcp: {
    host: SERVER,
    procs: [{ id: 'web', x: 69, w: 58 }],
    socks: [
      { id: 'listen', x: 49, proto: 'TCP', label: ':80', key: `(*, *, ${SERVER}, 80)` },
      { id: 'a1', x: 63, proto: 'TCP', label: 'A:40001', key: `(${A}, 40001, ${SERVER}, 80)`, from: 1 },
      { id: 'b', x: 77, proto: 'TCP', label: 'B:61000', key: `(${B}, 61000, ${SERVER}, 80)`, from: 2 },
      { id: 'a2', x: 91, proto: 'TCP', label: 'A:40002', key: `(${A}, 40002, ${SERVER}, 80)`, from: 5 },
    ],
    remotes: [
      { id: 'a', y: 26, addr: A },
      { id: 'b', y: 66, addr: B },
    ],
    steps: [
      null,
      { from: 'a', to: 'listen', kind: 'syn', src: `${A}:40001`, dst: `${SERVER}:80` },
      { from: 'b', to: 'listen', kind: 'syn', src: `${B}:61000`, dst: `${SERVER}:80` },
      { from: 'a', to: 'a1', kind: 'data', src: `${A}:40001`, dst: `${SERVER}:80` },
      { from: 'b', to: 'b', kind: 'data', src: `${B}:61000`, dst: `${SERVER}:80` },
      { from: 'a', to: 'listen', kind: 'syn', src: `${A}:40002`, dst: `${SERVER}:80` },
    ],
  },
};

const ORDER: ModeId[] = ['mux', 'udp', 'tcp'];

/** the bands of the host, in % of the canvas */
const REMOTE_X = 11;
const DOOR: Pos = { x: 35, y: 83 };
const SOCK_Y = 37;
const TRANS_Y = 59;
const NET_Y = 83;
/** where a dropped segment stops, between the two UDP sockets */
const DROP_X = 69;

const ES = {
  ...COMMON_ES,
  title: 'Multiplexing y demultiplexing',
  caption: 'Cómo la capa de transporte reparte los segmentos entre los procesos de un host: por puerto en UDP, por cuádrupla en TCP.',
  modes: { mux: 'Multiplexing', udp: 'Demux UDP', tcp: 'Demux TCP' } as Record<ModeId, string>,
  host: { mux: 'Tu compu', udp: 'Servidor', tcp: 'Servidor' } as Record<ModeId, string>,
  layers: { app: 'Aplicación', trans: 'Transporte', net: 'Red' },
  procs: {
    browser: 'navegador', resolver: 'resolver DNS', ssh: 'cliente ssh',
    dnsd: 'servidor DNS', ntpd: 'servidor NTP', web: 'servidor web',
  } as Record<ProcId, string>,
  remotes: {
    web: 'servidor web', dns: 'servidor DNS', sshd: 'servidor ssh',
    a: 'Cliente A', b: 'Cliente B', c: 'Cliente C',
  } as Record<RemoteId, string>,
  kinds: { data: 'datos', query: 'consulta', syn: 'SYN' } as Record<KindId, string>,
  listen: 'escucha',
  noSocket: 'sin socket → se descarta',
  noSocketKey: 'ninguno: ICMP port unreachable',
  oneChannel: 'un solo canal hacia abajo',
  table: { mux: 'Header que agrega', udp: 'Clave: (IP dst, puerto dst)', tcp: 'Clave: la cuádrupla' } as Record<ModeId, string>,
  foot: {
    mux: 'Cada chunk baja con <b>sus puertos</b> en el header: es lo que le permite al receptor hacer el camino inverso.',
    udp: 'UDP solo mira el <b>destino</b>. Dos clientes distintos al mismo puerto caen en el <b>mismo socket</b>.',
    tcp: 'TCP mira <b>origen y destino</b>. Cada conexión tiene <b>su propio socket</b>, todos en el puerto 80.',
  } as Record<ModeId, string>,
  msgs: {
    mux: [
      'Tu compu tiene <strong>tres procesos</strong> hablando a la vez: el navegador (TCP, puerto 50123), el resolver DNS (UDP, puerto 53001) y una sesión ssh (TCP, puerto 51000). Cada uno tiene <strong>su socket</strong>, pero abajo hay <strong>una sola capa de red</strong>.',
      'El navegador escribe en su socket. La capa de transporte toma el chunk y le pone un <strong>header</strong> con el <strong>puerto origen 50123</strong> y el <strong>puerto destino 80</strong>. Recién ahí lo baja a la capa de red.',
      'Lo mismo con la consulta DNS: header UDP con <strong>53001 → 53</strong>. Mismo canal de bajada, otro par de puertos.',
      'Y el ssh: <strong>51000 → 22</strong>. Los tres segmentos salen <strong>intercalados</strong> por la misma interfaz.',
      '<strong>Eso es multiplexar</strong>: juntar los datos de varios sockets, etiquetar cada chunk con sus puertos y mandarlos por un solo canal. Del otro lado, esos puertos son los que permiten <strong>demultiplexar</strong>.',
    ],
    udp: [
      'Un servidor con <strong>dos procesos UDP</strong>: un DNS en el <strong>puerto 53</strong> y un NTP en el <strong>123</strong>. Un socket UDP queda identificado por <strong>(IP destino, puerto destino)</strong>, y nada más.',
      'Llega un segmento de <strong>A</strong> (181.0.0.7:40001) al <strong>puerto 53</strong>. UDP mira el <strong>puerto destino</strong> y lo entrega al socket del DNS.',
      'Llega otro de <strong>B</strong>, con otra IP y otro puerto de origen, también al 53. Va al <strong>MISMO socket</strong>: para UDP el origen no cuenta. Si el DNS quiere contestarle, lee el origen que le devuelve <code>recvfrom()</code>.',
      'Llega uno de <strong>C</strong> al <strong>puerto 123</strong>: mismo host, misma IP destino, pero otro puerto, así que va al socket del <strong>NTP</strong>. El puerto destino es lo que separa a los procesos.',
      '¿Y si llega uno a un puerto <strong>sin socket</strong>, como el 9999? No hay a quién entregarlo: se <strong>descarta</strong>, y el host contesta con un <strong>ICMP port unreachable</strong>. Es justo lo que usa traceroute para saber que llegó.',
    ],
    tcp: [
      'Un servidor web con un <strong>socket de escucha</strong> en el <strong>puerto 80</strong>. En TCP cada conexión va a tener <strong>su propio socket</strong>, identificado por la <strong>cuádrupla</strong>: (IP origen, puerto origen, IP destino, puerto destino).',
      'Llega el <strong>SYN</strong> de <strong>A</strong> (181.0.0.7:40001). Todavía no hay conexión, así que lo toma el socket de escucha. Al completarse el handshake, <code>accept()</code> crea un <strong>socket nuevo</strong> solo para A.',
      'Llega el <strong>SYN</strong> de <strong>B</strong> (190.2.3.4:61000), también al 80. Otro handshake, <strong>otro socket</strong>. Ya hay tres sockets en el mismo puerto 80.',
      'Ahora A manda <strong>datos</strong> (el GET). TCP busca la <strong>cuádrupla completa</strong> y lo entrega al socket de A: ni al de escucha ni al de B.',
      'B manda sus datos: mismo puerto destino 80, pero <strong>otro origen</strong>, otra cuádrupla, y por lo tanto el socket de B. En UDP estos dos segmentos habrían caído en el mismo socket.',
      'A abre <strong>otra pestaña</strong>: misma IP, pero otro puerto de origen (40002). Para TCP es <strong>otra cuádrupla</strong>: otra conexión y otro socket. Así atiende un servidor a miles de clientes en el mismo puerto 80.',
    ],
  } as Record<ModeId, string[]>,
  idle: 'Elegí un modo arriba y presioná Reproducir. Fijate en qué socket termina cada segmento, y por qué.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Multiplexing and demultiplexing',
  caption: 'How the transport layer hands segments out to the processes of a host: by port in UDP, by 4-tuple in TCP.',
  modes: { mux: 'Multiplexing', udp: 'UDP demux', tcp: 'TCP demux' },
  host: { mux: 'Your computer', udp: 'Server', tcp: 'Server' },
  layers: { app: 'Application', trans: 'Transport', net: 'Network' },
  procs: {
    browser: 'browser', resolver: 'DNS resolver', ssh: 'ssh client',
    dnsd: 'DNS server', ntpd: 'NTP server', web: 'web server',
  },
  remotes: {
    web: 'web server', dns: 'DNS server', sshd: 'ssh server',
    a: 'Client A', b: 'Client B', c: 'Client C',
  },
  kinds: { data: 'data', query: 'query', syn: 'SYN' },
  listen: 'listening',
  noSocket: 'no socket → dropped',
  noSocketKey: 'none: ICMP port unreachable',
  oneChannel: 'a single channel down',
  table: { mux: 'Header it adds', udp: 'Key: (dst IP, dst port)', tcp: 'Key: the 4-tuple' },
  foot: {
    mux: 'Each chunk goes down with <b>its ports</b> in the header: that is what lets the receiver do the reverse.',
    udp: 'UDP only looks at the <b>destination</b>. Two different clients to the same port land in the <b>same socket</b>.',
    tcp: 'TCP looks at <b>source and destination</b>. Each connection gets <b>its own socket</b>, all on port 80.',
  },
  msgs: {
    mux: [
      'Your computer has <strong>three processes</strong> talking at once: the browser (TCP, port 50123), the DNS resolver (UDP, port 53001) and an ssh session (TCP, port 51000). Each has <strong>its socket</strong>, but below there is <strong>a single network layer</strong>.',
      'The browser writes into its socket. The transport layer takes the chunk and adds a <strong>header</strong> with <strong>source port 50123</strong> and <strong>destination port 80</strong>. Only then does it hand it down to the network layer.',
      'Same with the DNS query: a UDP header with <strong>53001 → 53</strong>. Same channel down, a different pair of ports.',
      'And the ssh: <strong>51000 → 22</strong>. The three segments leave <strong>interleaved</strong> through the same interface.',
      '<strong>That is multiplexing</strong>: gathering data from several sockets, labelling each chunk with its ports and sending them down one channel. On the other side, those ports are what make <strong>demultiplexing</strong> possible.',
    ],
    udp: [
      'A server with <strong>two UDP processes</strong>: a DNS on <strong>port 53</strong> and an NTP on <strong>123</strong>. A UDP socket is identified by <strong>(destination IP, destination port)</strong>, and nothing else.',
      'A segment arrives from <strong>A</strong> (181.0.0.7:40001) to <strong>port 53</strong>. UDP looks at the <strong>destination port</strong> and delivers it to the DNS socket.',
      'Another one arrives from <strong>B</strong>, with a different source IP and port, also to 53. It goes to the <strong>SAME socket</strong>: for UDP the source does not count. If the DNS wants to answer, it reads the source that <code>recvfrom()</code> returns.',
      'One arrives from <strong>C</strong> to <strong>port 123</strong>: same host, same destination IP, but another port, so it goes to the <strong>NTP</strong> socket. The destination port is what tells the processes apart.',
      'And if one arrives at a port <strong>with no socket</strong>, like 9999? There is no one to deliver it to: it is <strong>dropped</strong>, and the host answers with an <strong>ICMP port unreachable</strong>. That is exactly what traceroute uses to know it got there.',
    ],
    tcp: [
      'A web server with a <strong>listening socket</strong> on <strong>port 80</strong>. In TCP each connection will get <strong>its own socket</strong>, identified by the <strong>4-tuple</strong>: (source IP, source port, destination IP, destination port).',
      'The <strong>SYN</strong> from <strong>A</strong> (181.0.0.7:40001) arrives. There is no connection yet, so the listening socket takes it. When the handshake completes, <code>accept()</code> creates a <strong>new socket</strong> just for A.',
      'The <strong>SYN</strong> from <strong>B</strong> (190.2.3.4:61000) arrives, also to 80. Another handshake, <strong>another socket</strong>. There are now three sockets on the same port 80.',
      'Now A sends <strong>data</strong> (the GET). TCP looks up the <strong>whole 4-tuple</strong> and delivers it to A’s socket: not the listening one, not B’s.',
      'B sends its data: same destination port 80, but <strong>another source</strong>, another 4-tuple, and so B’s socket. In UDP these two segments would have landed in the same socket.',
      'A opens <strong>another tab</strong>: same IP, but another source port (40002). For TCP that is <strong>another 4-tuple</strong>: another connection and another socket. That is how a server serves thousands of clients on the same port 80.',
    ],
  },
  idle: 'Pick a mode above and press Play. Notice which socket each segment ends up in, and why.',
};

@Component({
  selector: 'app-mux-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'mux'" [attr.aria-pressed]="mode() === 'mux'" (click)="setMode('mux')">{{ t().modes.mux }}</button>
            <button type="button" [class.on]="mode() === 'udp'" [attr.aria-pressed]="mode() === 'udp'" (click)="setMode('udp')">{{ t().modes.udp }}</button>
            <button type="button" [class.on]="mode() === 'tcp'" [attr.aria-pressed]="mode() === 'tcp'" (click)="setMode('tcp')">{{ t().modes.tcp }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <!-- the host: three layers stacked -->
          <div class="hostbox"></div>
          <div class="band app"><span class="blabel">{{ t().layers.app }}</span></div>
          <div class="band trans" [class.lit]="moving()"><span class="blabel">{{ t().layers.trans }}</span></div>
          <div class="band net" [class.lit]="moving() || summary()"><span class="blabel">{{ t().layers.net }}</span></div>
          <div class="hostname">{{ t().host[mode()] }} · <code>{{ cfg().host }}</code></div>

          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            @for (r of cfg().remotes; track r.id) {
              <line [attr.x1]="remoteX" [attr.y1]="r.y" [attr.x2]="door.x" [attr.y2]="door.y"
                    class="wire" [class.lit]="litRemote() === r.id || summary()" />
            }
            @for (s of visibleSocks(); track s.id) {
              <line [attr.x1]="s.x" [attr.y1]="sockY" [attr.x2]="s.x" [attr.y2]="netY"
                    class="riser" [class.lit]="litSock() === s.id || summary()" />
            }
            @if (dropped()) {
              <line [attr.x1]="dropX" [attr.y1]="transY" [attr.x2]="dropX" [attr.y2]="netY" class="riser dead" />
            }
          </svg>

          @for (p of cfg().procs; track p.id) {
            <div class="proc" [style.left.%]="p.x - p.w / 2" [style.width.%]="p.w">{{ t().procs[p.id] }}</div>
          }

          @for (s of visibleSocks(); track s.id) {
            <div class="sock" [class.recv]="litSock() === s.id && arrived()" [class.fresh]="isFresh(s)"
                 [class.listen]="s.id === 'listen'"
                 [style.left.%]="s.x" [style.top.%]="sockY">
              <span class="proto">{{ s.proto }}</span>{{ s.label }}
              @if (s.id === 'listen') { <small>{{ t().listen }}</small> }
              @if (count(s.id) > 1) { <span class="count">×{{ count(s.id) }}</span> }
            </div>
          }

          @for (r of cfg().remotes; track r.id) {
            <div class="node remote" [class.lit]="litRemote() === r.id"
                 [style.left.%]="remoteX" [style.top.%]="r.y">
              <strong>{{ t().remotes[r.id] }}</strong><small>{{ r.addr }}</small>
            </div>
          }

          <div class="door" [style.left.%]="door.x" [style.top.%]="door.y"></div>
          @if (summary()) {
            <div class="chan" [style.left.%]="door.x + 2" [style.top.%]="door.y + 9">{{ t().oneChannel }}</div>
          }

          @if (card(); as c) {
            <div class="card" [class.dead]="c.dead" [style.left.%]="c.x" [style.top.%]="c.y">
              <b>{{ t().kinds[c.kind] }}</b>
              @if (c.head) {
                <span>src {{ c.src }}</span>
                <span>dst {{ c.dst }}</span>
              }
              @if (c.dead) { <em>{{ t().noSocket }}</em> }
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().table[mode()] }}</div>
            @for (s of visibleSocks(); track s.id) {
              <div class="trow" [class.on]="(litSock() === s.id && arrived()) || summary()" [class.fresh]="isFresh(s)">
                <span class="tt"><span class="proto">{{ s.proto }}</span>{{ rowName(s) }}</span>
                <code class="tk">{{ s.key }}</code>
              </div>
            }
            @if (dropped()) {
              <div class="trow dead">
                <span class="tt"><span class="proto">UDP</span>:9999</span>
                <code class="tk">{{ t().noSocketKey }}</code>
              </div>
            }
            <div class="tfoot" [innerHTML]="t().foot[mode()]"></div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="cfg().steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-width: 0; min-height: 380px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
    .wire, .riser { stroke: var(--st-idle-line); stroke-width: 0.6; vector-effect: non-scaling-stroke; transition: stroke 0.3s; }
    .riser { stroke-dasharray: 3 3; }
    .wire.lit, .riser.lit { stroke: var(--st-act); stroke-width: 1.2; stroke-dasharray: none; }
    .riser.dead { stroke: var(--st-dead); stroke-width: 1.2; }

    .hostbox { position: absolute; left: 33%; right: 1.5%; top: 3%; bottom: 3%; border: 1.5px solid var(--w-line); border-radius: 12px; }
    .band { position: absolute; left: 34%; right: 2.5%; border-radius: 8px; background: var(--w-card); border: 1px solid var(--w-line); transition: border-color 0.3s; }
    .band.app { top: 5%; height: 41%; }
    .band.trans { top: 50%; height: 18%; }
    .band.net { top: 73%; height: 19%; }
    .band.lit { border-color: var(--st-act); }
    .blabel { position: absolute; left: 8px; top: 4px; font-size: 0.56rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--st-idle); }
    .hostname { position: absolute; right: 3%; bottom: 3.6%; font-size: 0.58rem; color: var(--st-idle); z-index: 2; }
    .hostname code { color: var(--text); }

    .proc {
      position: absolute; top: 13%; height: 22%; z-index: 2;
      display: flex; align-items: flex-start; justify-content: center; padding-top: 6px;
      border-radius: 8px; border: 1.5px solid var(--st-idle-line); background: var(--w-stage);
      font-size: 0.66rem; font-weight: 700; color: var(--text); text-align: center;
    }

    .sock {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; align-items: center; gap: 4px; white-space: nowrap;
      padding: 3px 8px; border-radius: 999px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      font-family: Consolas, monospace; font-size: 0.6rem; color: var(--text);
      transition: border-color 0.3s, background 0.3s;
    }
    .sock small { font-family: inherit; font-size: 0.52rem; color: var(--st-idle); }
    .sock.listen { border-style: dashed; }
    .sock.fresh { border-color: var(--st-wait); }
    .sock.recv { border-color: var(--st-ok); background: var(--st-ok-bg); border-style: solid; }
    .proto { font-size: 0.5rem; font-weight: 800; color: var(--st-idle); margin-right: 3px; font-family: inherit; }
    .count { font-size: 0.55rem; font-weight: 800; color: var(--st-ok-fg); margin-left: 2px; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 6px 10px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: border-color 0.3s, background 0.3s;
    }
    .node strong { font-size: 0.7rem; color: var(--text); white-space: nowrap; }
    .node small { font-size: 0.56rem; color: var(--st-idle); font-family: Consolas, monospace; white-space: nowrap; }
    .node.lit { border-color: var(--st-act); background: var(--st-act-bg); }

    .door { position: absolute; transform: translate(-50%, -50%); z-index: 2; width: 10px; height: 22px; border-radius: 4px; background: var(--st-idle-line); }
    .chan { position: absolute; z-index: 3; font-size: 0.58rem; font-weight: 700; color: var(--st-act); white-space: nowrap; }

    .card {
      position: absolute; transform: translate(-50%, -50%); z-index: 5;
      display: flex; flex-direction: column; gap: 1px; white-space: nowrap;
      padding: 4px 8px; border-radius: 7px; background: var(--w-card); border: 1.5px solid var(--st-act);
      font-family: Consolas, monospace; font-size: 0.58rem; color: var(--text); line-height: 1.3;
    }
    .card b { color: var(--st-act); font-family: inherit; }
    .card.dead { border-color: var(--st-dead); }
    .card.dead em { color: var(--st-dead-fg); font-style: normal; font-weight: 700; }

    .side { width: 290px; flex-shrink: 0; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; height: 100%; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: flex; flex-direction: column; gap: 2px; padding: 7px 8px; border-radius: 7px; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 4px; transition: border-color 0.3s, background 0.3s; }
    .trow.fresh { border-color: var(--st-wait); }
    .trow.on { border-color: var(--st-act); background: var(--st-act-bg); }
    .trow.dead { border-color: var(--st-dead); }
    .tt { font-weight: 800; font-size: 0.72rem; color: var(--text); }
    .tk { font-size: 0.6rem; color: var(--st-idle); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .trow.dead .tk { color: var(--st-dead-fg); }
    .tfoot { margin-top: auto; padding-top: 8px; font-size: 0.62rem; color: var(--st-idle); line-height: 1.5; }
    .tfoot ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
  `,
})
export class MuxDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly remoteX = REMOTE_X;
  readonly door = DOOR;
  readonly sockY = SOCK_Y;
  readonly transY = TRANS_Y;
  readonly netY = NET_Y;
  readonly dropX = DROP_X;

  readonly mode = signal<ModeId>('mux');
  readonly cfg = computed(() => MODES[this.mode()]);

  protected stepCount(): number {
    return MODES[this.mode()].steps.length;
  }
  protected override stepTravel(i: number): number {
    return MODES[this.mode()].steps[i] ? 2400 : 500;
  }
  protected override stepDwell(): number {
    return 3600;
  }

  setMode(m: ModeId): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  /** the segment of the current step, if one travels */
  private readonly seg = computed(() => {
    const i = this.index();
    return i < 0 ? null : (this.cfg().steps[i] ?? null);
  });

  readonly arrived = computed(() => this.finished() || this.progress() >= 1);
  readonly moving = computed(() => !!this.seg() && !this.arrived());
  /** the closing step of the multiplexing mode, when nothing travels */
  readonly summary = computed(() => this.mode() === 'mux' && this.index() === this.cfg().steps.length - 1);
  readonly dropped = computed(() => this.seg()?.to === '' && this.arrived());

  readonly litSock = computed(() => {
    const s = this.seg();
    if (!s) return '';
    return this.mode() === 'mux' ? s.from : s.to;
  });
  readonly litRemote = computed(() => {
    const s = this.seg();
    if (!s) return '';
    return this.mode() === 'mux' ? s.to : s.from;
  });

  /** TCP sockets exist only once their handshake has run */
  readonly visibleSocks = computed(() => {
    const i = this.index();
    return this.cfg().socks.filter((s) => s.from === undefined || i > s.from || (i === s.from && this.arrived()));
  });

  /** a socket just created by accept() */
  isFresh(s: Sock): boolean {
    return s.from !== undefined && this.index() === s.from && this.arrived();
  }

  /** how many segments a socket has been handed so far (UDP: both clients land in the same one) */
  count(id: string): number {
    if (this.mode() !== 'udp') return 0;
    const i = this.index();
    return this.cfg().steps.filter((s, k) => s?.to === id && (k < i || (k === i && this.arrived()))).length;
  }

  rowName(s: Sock): string {
    const t = this.t();
    if (this.mode() === 'tcp') return s.id === 'listen' ? `${t.listen} :80` : s.label;
    const proc = this.cfg().procs.find((p) => p.x === s.x);
    return proc ? t.procs[proc.id] : s.label;
  }

  private sockX(id: string): number {
    return this.cfg().socks.find((s) => s.id === id)?.x ?? DROP_X;
  }
  private remoteY(id: string): number {
    return this.cfg().remotes.find((r) => r.id === id)?.y ?? 50;
  }

  /** the segment card: where it is, and whether it already carries the header */
  readonly card = computed(() => {
    const s = this.seg();
    if (!s) return null;
    const p = this.ease(this.progress());
    if (this.mode() === 'mux') {
      // from the socket down through transport (the header goes on there) and out the door
      const x = this.sockX(s.from);
      const ry = this.remoteY(s.to);
      const end = { x: (REMOTE_X + DOOR.x) / 2 + 3, y: (ry + DOOR.y) / 2 };
      const path = [{ x, y: SOCK_Y }, { x, y: TRANS_Y }, { x, y: NET_Y }, DOOR, end];
      const { pos, frac } = this.along(path, p);
      return { ...pos, kind: s.kind, src: s.src, dst: s.dst, head: frac >= this.share(path, 1), dead: false };
    }
    // demux: from the remote in through the door, along the network layer, up to transport
    const x = s.to ? this.sockX(s.to) : DROP_X;
    const path = [{ x: REMOTE_X, y: this.remoteY(s.from) }, DOOR, { x, y: NET_Y }, { x, y: TRANS_Y }];
    const { pos } = this.along(path, p);
    return { ...pos, kind: s.kind, src: s.src, dst: s.dst, head: true, dead: !s.to && this.arrived() };
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    const i = this.index();
    if (i < 0) return t.idle;
    return t.msgs[this.mode()][i];
  });

  /** the point at fraction p of a polyline's length, in % coordinates */
  private along(path: Pos[], p: number): { pos: Pos; frac: number } {
    const lens = path.slice(1).map((q, k) => Math.hypot(q.x - path[k].x, q.y - path[k].y));
    const total = lens.reduce((a, b) => a + b, 0);
    let d = p * total;
    for (let k = 0; k < lens.length; k++) {
      if (d <= lens[k] || k === lens.length - 1) {
        const f = lens[k] ? Math.min(d / lens[k], 1) : 1;
        const a = path[k];
        const b = path[k + 1];
        return { pos: { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, frac: p };
      }
      d -= lens[k];
    }
    return { pos: path[path.length - 1], frac: p };
  }

  /** the fraction of a polyline's length at which it reaches point k */
  private share(path: Pos[], k: number): number {
    const lens = path.slice(1).map((q, j) => Math.hypot(q.x - path[j].x, q.y - path[j].y));
    const total = lens.reduce((a, b) => a + b, 0);
    return lens.slice(0, k).reduce((a, b) => a + b, 0) / total;
  }

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
