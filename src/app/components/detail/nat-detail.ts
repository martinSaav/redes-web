import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { Follow } from '../kit/follow';

interface Pos {
  x: number;
  y: number;
}

interface NatStep {
  from: Pos;
  to: Pos;
  msg: string;
  title: string;
  src: string;
  dst: string;
  srcOld?: string;
  dstOld?: string;
  rows: number; // table rows visible in this step
  flashRow?: number; // highlighted row
  /** what the node does in a step where the packet stays put */
  does?: 'builds' | 'rwSrc' | 'replies' | 'rwDst';
}

/* SVG geometry: the private network on the left, the NAT router on its edge, the server on the Internet */
const W = 600;
const H = 250;
const EDGE = 330; // where the private network ends: the NAT router sits on it
const NODE_W = 112;
const NAT_W = 140;
const NODE_H = 46;
const HOST1: Pos = { x: 84, y: 66 };
const HOST2: Pos = { x: 84, y: 186 };
const NAT: Pos = { x: 330, y: 126 };
const SRV: Pos = { x: 522, y: 126 };

/** where the packet touches the box of a node, on the straight line that goes to the other one */
function besides(node: Pos, other: Pos): Pos {
  if (node === other) return node;
  const dx = other.x - node.x;
  const dy = other.y - node.y;
  // half of the box plus half of the packet and a gap
  const hw = (node === NAT ? NAT_W : NODE_W) / 2 + 19;
  const hh = NODE_H / 2 + 14;
  const t = Math.min(hw / Math.abs(dx), hh / Math.abs(dy));
  return { x: node.x + dx * t, y: node.y + dy * t };
}

const STEPS: NatStep[] = [
  {
    from: HOST1, to: HOST1, title: 'datagrama · host 1', src: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 0, does: 'builds',
    msg: 'El host privado arma el datagrama: origen = su IP privada <strong>192.168.0.10</strong> + puerto efímero <strong>3345</strong>. Esa dirección NO rutea en Internet (rango 192.168/16).',
  },
  {
    from: HOST1, to: NAT, title: 'datagrama · host 1', src: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 0,
    msg: 'Viaja hacia su default gateway: el <strong>router NAT</strong>.',
  },
  {
    from: NAT, to: NAT, title: 'datagrama · host 1', src: '200.1.2.3:5001', srcOld: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 1, flashRow: 0, does: 'rwSrc',
    msg: 'El NAT <strong>reescribe el ORIGEN</strong> → 200.1.2.3:<strong>5001</strong> y anota la fila en su tabla de traducción (mirá la tabla →). También recalcula los checksums de IP y TCP/UDP.',
  },
  {
    from: NAT, to: SRV, title: 'datagrama · host 1', src: '200.1.2.3:5001', dst: '128.119.40.186:80', rows: 1,
    msg: 'Sale a Internet con la IP pública. El servidor <strong>no tiene forma de saber</strong> que atrás hay una red privada entera.',
  },
  {
    from: SRV, to: SRV, title: 'respuesta del server', src: '128.119.40.186:80', dst: '200.1.2.3:5001', rows: 1, does: 'replies',
    msg: 'El servidor responde invirtiendo los pares: destino = <strong>200.1.2.3:5001</strong> (la única cara que conoce).',
  },
  {
    from: SRV, to: NAT, title: 'respuesta del server', src: '128.119.40.186:80', dst: '200.1.2.3:5001', rows: 1,
    msg: 'La respuesta vuelve y golpea la puerta del router NAT.',
  },
  {
    from: NAT, to: NAT, title: 'respuesta del server', src: '128.119.40.186:80', dst: '192.168.0.10:3345', dstOld: '200.1.2.3:5001', rows: 1, flashRow: 0, does: 'rwDst',
    msg: 'El NAT busca el puerto <strong>5001</strong> en su tabla (fila resaltada) y <strong>reescribe el DESTINO</strong> de vuelta al par privado.',
  },
  {
    from: NAT, to: HOST1, title: 'respuesta del server', src: '128.119.40.186:80', dst: '192.168.0.10:3345', rows: 1,
    msg: 'Entrega al host correcto. Para el host 1, el NAT fue <strong>totalmente invisible</strong>.',
  },
  {
    from: HOST2, to: HOST2, title: 'datagrama · host 2', src: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 1, does: 'builds',
    msg: '¡Ahora el <strong>host 2</strong> abre una conexión usando el <strong>MISMO puerto privado 3345</strong>! ¿Cómo hace el NAT para no confundir las respuestas de los dos?',
  },
  {
    from: HOST2, to: NAT, title: 'datagrama · host 2', src: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 1,
    msg: 'El datagrama del host 2 llega al NAT…',
  },
  {
    from: NAT, to: NAT, title: 'datagrama · host 2', src: '200.1.2.3:5002', srcOld: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 2, flashRow: 1, does: 'rwSrc',
    msg: 'El NAT le asigna un puerto público <strong>DISTINTO: 5002</strong>. El puerto de 16 bits es LA clave para desambiguar: ~64K conexiones simultáneas con UNA sola IP pública.',
  },
  {
    from: NAT, to: SRV, title: 'datagrama · host 2', src: '200.1.2.3:5002', dst: '128.119.40.186:80', rows: 2,
    msg: 'Las dos conexiones comparten la IP pública 200.1.2.3 pero con puertos distintos: la tabla resuelve todo el tráfico de vuelta.',
  },
];

const TABLE_ROWS = [
  { priv: '192.168.0.10:3345', pub: '200.1.2.3:5001' },
  { priv: '192.168.0.11:3345', pub: '200.1.2.3:5002' },
];

const ES = {
  ...COMMON_ES,
  title: 'NAT en detalle: headers reescritos + tabla de traducción viva',
  caption: 'Seguí el paquete por la red y los campos src/dst de su encabezado: lo viejo se tacha, lo nuevo aparece en verde.',
  diagram:
    'Topología: a la izquierda la red privada con el host 1 y el host 2, en su borde el router NAT y a la derecha, en Internet, el servidor. El enlace por el que viaja el paquete se resalta y el paquete avanza por él; cuando el NAT reescribe una dirección lo dice debajo de su caja.',
  header: 'Encabezado',
  does: { builds: 'arma el datagrama', rwSrc: 'reescribe el origen', replies: 'responde', rwDst: 'reescribe el destino' } as Record<
    'builds' | 'rwSrc' | 'replies' | 'rwDst',
    string
  >,
  private: 'red privada 192.168.0.0/24',
  natName: 'Router NAT',
  natSub: 'pública: 200.1.2.3',
  server: 'Servidor',
  table: 'Tabla NAT',
  cols: ['privado', 'público'],
  tableEmpty: '(vacía, todavía no salió nada)',
  /** packet card titles (Spanish is the key) */
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Eso es NAT</strong>: toda la red privada multiplexada sobre una IP pública usando puertos. Contras de examen: rompe el modelo <strong>end-to-end</strong> (nadie puede iniciar una conexión hacia adentro sin port forwarding) y <strong>"viola" las capas</strong> (un dispositivo de red manipulando puertos de transporte).',
  idle: 'Presioná Reproducir, y no pierdas de vista los campos src/dst del encabezado y la tabla de la derecha.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'NAT in detail: rewritten headers + a live translation table',
  caption: 'Follow the packet through the network and the src/dst fields of its header: the old value is struck through, the new one appears in green.',
  diagram:
    'Topology: on the left the private network with host 1 and host 2, the NAT router on its edge and, on the right on the Internet, the server. The link the packet travels on lights up and the packet moves along it; when the NAT rewrites an address it says so under its box.',
  header: 'Header',
  does: { builds: 'builds the datagram', rwSrc: 'rewrites the source', replies: 'replies', rwDst: 'rewrites the destination' },
  private: 'private network 192.168.0.0/24',
  natName: 'NAT router',
  natSub: 'public: 200.1.2.3',
  server: 'Server',
  table: 'NAT table',
  cols: ['private', 'public'],
  tableEmpty: '(empty, nothing has gone out yet)',
  words: {
    'datagrama · host 1': 'datagram · host 1',
    'datagrama · host 2': 'datagram · host 2',
    'respuesta del server': 'server reply',
  },
  steps: [
    'The private host builds the datagram: source = its private IP <strong>192.168.0.10</strong> + ephemeral port <strong>3345</strong>. That address does NOT route on the Internet (the 192.168/16 range).',
    'It travels to its default gateway: the <strong>NAT router</strong>.',
    'The NAT <strong>rewrites the SOURCE</strong> → 200.1.2.3:<strong>5001</strong> and writes the row into its translation table (look at the table →). It also recomputes the IP and TCP/UDP checksums.',
    'It goes out to the Internet with the public IP. The server <strong>has no way of knowing</strong> there is a whole private network behind it.',
    'The server replies by swapping the pairs: destination = <strong>200.1.2.3:5001</strong> (the only face it knows).',
    'The reply comes back and knocks on the NAT router’s door.',
    'The NAT looks up port <strong>5001</strong> in its table (highlighted row) and <strong>rewrites the DESTINATION</strong> back to the private pair.',
    'It delivers to the right host. For host 1, the NAT was <strong>completely invisible</strong>.',
    'Now <strong>host 2</strong> opens a connection using the <strong>SAME private port 3345</strong>! How does the NAT avoid mixing up the replies for the two?',
    'Host 2’s datagram reaches the NAT…',
    'The NAT assigns it a <strong>DIFFERENT public port: 5002</strong>. The 16-bit port is THE key to disambiguate: ~64K simultaneous connections with ONE public IP.',
    'Both connections share the public IP 200.1.2.3 but with different ports: the table resolves all the return traffic.',
  ],
  done: '<strong>That is NAT</strong>: the whole private network multiplexed over one public IP using ports. Exam drawbacks: it breaks the <strong>end-to-end</strong> model (nobody can start a connection inwards without port forwarding) and it <strong>"violates" layering</strong> (a network device manipulating transport ports).',
  idle: 'Press Play, and keep an eye on the src/dst fields of the header and the table on the right.',
};

@Component({
  selector: 'app-nat-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, Follow],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="left">
          <div class="stage" [appFollow]="at()">
            <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="t().diagram">
              <!-- the two address spaces -->
              <rect class="zone" x="6" y="6" [attr.width]="edge - 6" [attr.height]="h - 12" rx="10" />
              <text class="z-l" x="18" y="24">{{ t().private }}</text>
              <text class="z-l end" [attr.x]="w - 12" y="24">Internet</text>

              @for (l of links(); track l.id) {
                <line class="link" [attr.data-st]="l.st" [attr.x1]="l.a.x" [attr.y1]="l.a.y" [attr.x2]="l.b.x" [attr.y2]="l.b.y" />
              }

              @for (n of nodes(); track n.id) {
                <g class="node" [attr.data-st]="n.st">
                  <rect [attr.x]="n.p.x - n.w / 2" [attr.y]="n.p.y - nodeH / 2" [attr.width]="n.w" [attr.height]="nodeH" rx="9" />
                  <text class="n-name" [attr.x]="n.p.x" [attr.y]="n.p.y - 3">{{ n.name }}</text>
                  <text class="n-ip" [attr.x]="n.p.x" [attr.y]="n.p.y + 13">{{ n.ip }}</text>
                  @if (n.does) {
                    <text class="n-does" [attr.x]="n.p.x" [attr.y]="n.p.y + nodeH / 2 + 15">{{ n.does }}</text>
                  }
                </g>
              }

              @if (chip(); as c) {
                <g class="chip" [style.transform]="'translate(' + c.x + 'px, ' + c.y + 'px)'">
                  <rect x="-15" y="-10" width="30" height="20" rx="3" />
                  <line x1="-9" y1="-3" x2="9" y2="-3" />
                  <line x1="-9" y1="3" x2="4" y2="3" />
                </g>
              }
            </svg>
          </div>

          <!-- the datagram's header: what the NAT rewrites -->
          <div class="packet" [class.idle]="!card()">
            <div class="ptitle">{{ t().header }}@if (card(); as c) { · {{ t().words[c.title] ?? c.title }} }</div>
            @if (card(); as c) {
              <div class="pfield">
                <span class="k">src</span>
                @if (c.srcOld && showRewrite()) {
                  <span class="old">{{ c.srcOld }}</span><span class="arr">→</span><span class="new">{{ c.src }}</span>
                } @else {
                  <span class="v">{{ c.srcOld ?? c.src }}</span>
                }
              </div>
              <div class="pfield">
                <span class="k">dst</span>
                @if (c.dstOld && showRewrite()) {
                  <span class="old">{{ c.dstOld }}</span><span class="arr">→</span><span class="new">{{ c.dst }}</span>
                } @else {
                  <span class="v">{{ c.dstOld ?? c.dst }}</span>
                }
              </div>
            } @else {
              <div class="pfield"><span class="k">src</span><span class="v dim">-</span></div>
              <div class="pfield"><span class="k">dst</span><span class="v dim">-</span></div>
            }
          </div>
        </div>

        <!-- tabla NAT -->
        <div class="table">
          <div class="thead">{{ t().table }}</div>
          <div class="trow th">
            <span>{{ t().cols[0] }}</span>
            <span>{{ t().cols[1] }}</span>
          </div>
          @for (r of tableRows(); track $index) {
            <div class="trow" [class.flash]="r.flash">
              <span>{{ r.priv }}</span>
              <span>{{ r.pub }}</span>
            </div>
          }
          @if (tableRows().length === 0) {
            <div class="tempty">{{ t().tableEmpty }}</div>
          }
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .left { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    svg { display: block; width: 100%; height: auto; }
    .zone { fill: none; stroke: var(--st-idle-line); stroke-width: 1.5; stroke-dasharray: 6 5; }
    .z-l { fill: var(--st-idle); font-size: 10px; font-weight: 700; letter-spacing: 0.06em; }
    .z-l.end { text-anchor: end; }

    .link { stroke: var(--st-link); stroke-width: 2.5; transition: stroke 0.2s; }
    .link[data-st='act'] { stroke: var(--st-act); }

    .node rect { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 1.5; transition: fill 0.2s, stroke 0.2s; }
    .node[data-st='act'] rect { fill: var(--st-act-bg); stroke: var(--st-act); }
    .n-name { fill: var(--text); font-size: 12px; font-weight: 800; text-anchor: middle; }
    .n-ip { fill: var(--st-idle); font: 10px Consolas, monospace; text-anchor: middle; }
    .node[data-st='act'] .n-ip { fill: var(--st-act-fg); }
    .n-does { fill: var(--st-act-fg); font-size: 10px; font-weight: 700; text-anchor: middle; }

    .chip { pointer-events: none; }
    .chip rect { fill: var(--w-card); stroke: var(--st-act); stroke-width: 1.8; }
    .chip line { stroke: var(--st-act-fg); stroke-width: 1.5; stroke-linecap: round; }

    .packet {
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 9px;
      padding: 8px 12px; font-family: Consolas, monospace;
    }
    .packet.idle { border-color: var(--w-line); }
    .ptitle { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.4px; color: var(--st-act-fg); text-transform: uppercase; margin-bottom: 4px; }
    .packet.idle .ptitle { color: var(--st-idle); }
    .pfield { display: flex; gap: 8px; align-items: baseline; font-size: 0.78rem; flex-wrap: wrap; }
    .k { color: var(--st-idle); width: 26px; }
    .v { color: var(--text); }
    .v.dim { color: var(--st-idle); }
    .arr { color: var(--st-idle); }
    /* the address NAT throws away vs the one it writes in */
    .old { color: var(--st-dead-fg); text-decoration: line-through; }
    .new { color: var(--st-ok-fg); font-weight: 700; }

    @media (prefers-reduced-motion: reduce) {
      .link, .node rect { transition: none; }
    }

    .table { width: 270px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; align-self: stretch; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-family: Consolas, monospace; font-size: 0.68rem; padding: 6px 8px; border-radius: 6px; color: var(--text); }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.62rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); margin-bottom: 4px; border: 1px solid var(--w-line); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
    /* on a phone the diagram keeps a readable size and its box scrolls sideways */
    @media (max-width: 720px) {
      .left .stage { overflow-x: auto; }
      svg { min-width: 560px; }
    }
  `,
})
export class NatDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly w = W;
  readonly h = H;
  readonly edge = EDGE;
  readonly nodeH = NODE_H;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    const s = STEPS[i];
    return s.from === s.to ? 500 : 1500;
  }
  protected override stepDwell(i: number): number {
    return STEPS[i].from === STEPS[i].to ? 3100 : 2000;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    const a = besides(s.from, s.to);
    const b = besides(s.to, s.from);
    return { ...s, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
  });

  /** en pasos de reescritura, el valor nuevo aparece a mitad del dwell */
  readonly showRewrite = computed(() => {
    const i = this.index();
    if (i < 0) return false;
    return this.progress() >= 1;
  });

  readonly tableRows = computed(() => {
    const i = this.index();
    if (i < 0) return [];
    const s = STEPS[i];
    const visible = this.finished() ? 2 : this.progress() >= 1 ? s.rows : Math.min(s.rows, i > 0 ? STEPS[i - 1].rows : 0);
    return TABLE_ROWS.slice(0, visible).map((r, idx) => ({
      ...r,
      flash: !this.finished() && s.flashRow === idx && this.progress() >= 1,
    }));
  });

  private moving(): boolean {
    const i = this.index();
    return i >= 0 && !this.finished() && STEPS[i].from !== STEPS[i].to;
  }

  /** the packet on the link it is crossing; in steps where it stays put the node says what it does */
  readonly chip = computed(() => {
    const c = this.card();
    return c && this.moving() ? { x: c.x, y: c.y } : null;
  });

  /** how far along the diagram the packet is, from 0 to 1 */
  readonly at = computed(() => {
    const c = this.card();
    return c ? c.x / W : null;
  });

  readonly links = computed(() => {
    const i = this.index();
    const s = i >= 0 && !this.finished() ? STEPS[i] : null;
    const on = (a: Pos, b: Pos) => !!s && this.moving() && ((s.from === a && s.to === b) || (s.from === b && s.to === a));
    const edge = (id: string, a: Pos, b: Pos) => ({ id, a, b, st: on(a, b) ? 'act' : 'idle' });
    return [edge('h1', HOST1, NAT), edge('h2', HOST2, NAT), edge('srv', NAT, SRV)];
  });

  readonly nodes = computed(() => {
    const t = this.t();
    const i = this.index();
    const s = i >= 0 && !this.finished() ? STEPS[i] : null;
    const node = (id: string, p: Pos, name: string, ip: string) => {
      const here = !!s && (s.from === p || s.to === p);
      const does = s && s.does && s.from === p && s.to === p && this.progress() >= 1 ? t.does[s.does] : '';
      return { id, p, name, ip, w: p === NAT ? NAT_W : NODE_W, st: here ? 'act' : 'idle', does };
    };
    return [
      node('h1', HOST1, 'Host 1', '192.168.0.10'),
      node('h2', HOST2, 'Host 2', '192.168.0.11'),
      node('nat', NAT, t.natName, t.natSub),
      node('srv', SRV, t.server, '128.119.40.186'),
    ];
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.done;
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
