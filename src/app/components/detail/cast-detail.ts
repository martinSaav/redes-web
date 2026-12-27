import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

type CastId = 'unicast' | 'broadcast' | 'multicast' | 'anycast';

interface Pos {
  x: number;
  y: number;
}

interface Host {
  i: number;
  pos: Pos;
}

interface CastMode {
  id: CastId;
  label: string;
  dst: string;
  recipients: number[]; // hosts que reciben
  members?: number[]; // multicast: suscriptos al grupo
  replicas?: number[]; // anycast: comparten la misma dirección
  nearest?: number; // anycast: el más cercano (recibe)
  intro: string;
  send: string;
}

const SRC: Pos = { x: 10, y: 50 };
const CLOUD: Pos = { x: 34, y: 50 };
const HOSTS: Host[] = [
  { i: 0, pos: { x: 54, y: 10 } },
  { i: 1, pos: { x: 78, y: 15 } },
  { i: 2, pos: { x: 62, y: 43 } }, // the nearest one, for anycast
  { i: 3, pos: { x: 88, y: 58 } },
  { i: 4, pos: { x: 56, y: 90 } },
  { i: 5, pos: { x: 78, y: 86 } },
];

const MODES: Record<CastId, CastMode> = {
  unicast: {
    id: 'unicast', label: 'Unicast', dst: '192.168.1.53',
    recipients: [3],
    intro: '<strong>Unicast (1 → 1)</strong>: la dirección destino identifica a <strong>UN host específico</strong>. Es el 99% del tráfico (una conexión TCP, un request HTTP). Cada paquete tiene un único receptor.',
    send: 'El paquete se rutea hasta <strong>ese único host</strong> (H3). Los demás ni se enteran. Simple y directo.',
  },
  broadcast: {
    id: 'broadcast', label: 'Broadcast', dst: '255.255.255.255',
    recipients: [0, 1, 2, 3, 4, 5],
    intro: '<strong>Broadcast (1 → todos)</strong>: dirección especial que significa "<strong>TODOS los de la subred</strong>". Ej: el DHCP DISCOVER, o un ARP query (MAC FF:FF:FF:FF:FF:FF). No sale del dominio de broadcast local.',
    send: 'El paquete llega a <strong>TODOS</strong> los hosts de la subred: lo quieran o no. Por eso no escala: un router NO reenvía broadcast (los aísla). <strong>IPv6 lo eliminó</strong>: usa multicast bien dirigido en su lugar.',
  },
  multicast: {
    id: 'multicast', label: 'Multicast', dst: '224.1.1.1',
    recipients: [1, 2, 5], members: [1, 2, 5],
    intro: '<strong>Multicast (1 → grupo)</strong>: la dirección identifica un <strong>GRUPO</strong> (224.0.0.0/4 en IPv4, FF00::/8 en IPv6). Solo reciben los hosts que <strong>se suscribieron</strong> al grupo (IGMP). Ideal para streaming/IPTV a muchos a la vez.',
    send: 'El paquete llega <strong>solo a los suscriptos</strong> al grupo (borde ámbar). El emisor manda UNA copia y la red la replica hacia los miembros: mucho más eficiente que N unicasts.',
  },
  anycast: {
    id: 'anycast', label: 'Anycast', dst: '2001:db8::1',
    recipients: [2], replicas: [2, 3, 5], nearest: 2,
    intro: '<strong>Anycast (1 → el más cercano)</strong>: <strong>VARIOS hosts comparten la MISMA dirección</strong>. La red (por BGP) entrega al <strong>más cercano</strong>. Así funcionan los <strong>root servers de DNS</strong> (13 IPs, más de mil réplicas) y las CDNs.',
    send: 'Aunque 3 réplicas tienen la misma IP, el paquete va al <strong>MÁS CERCANO</strong> (H2). Las otras réplicas comparten la dirección pero no reciben ESTE paquete: atienden a los clientes cercanos a ellas.',
  },
};

const ORDER: CastId[] = ['unicast', 'broadcast', 'multicast', 'anycast'];

const ES = {
  ...COMMON_ES,
  title: 'Unicast · Broadcast · Multicast · Anycast',
  caption: 'La misma red, 4 formas de direccionar: a uno, a todos, a un grupo, o al más cercano.',
  sender: 'emisor',
  net: 'red',
  cmp: 'Comparación',
  who: {
    unicast: 'a UN host específico',
    broadcast: 'a TODOS los de la subred',
    multicast: 'a los suscriptos al GRUPO',
    anycast: 'al MÁS CERCANO con esa IP',
  } as Record<CastId, string>,
  inIpv6: 'en IPv6',
  yes: 'sí',
  no: 'no',
  cmpFoot: '<b>anycast</b> vive en la capa de red (BGP lo lleva al más cercano); <b>broadcast/multicast</b> también tienen su versión de <b>capa 2</b> (MAC).',
  inGroup: '∈ grupo',
  nearest: 'más cercano',
  sameIp: 'misma IP',
  receives: 'recibe',
  intro: Object.fromEntries(ORDER.map((m) => [m, MODES[m].intro])) as Record<CastId, string>,
  send: Object.fromEntries(ORDER.map((m) => [m, MODES[m].send])) as Record<CastId, string>,
  idle: 'Elegí un modo arriba y presioná Reproducir. Fijate a cuántos hosts (y a cuáles) le llega el paquete en cada caso.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Unicast · Broadcast · Multicast · Anycast',
  caption: 'The same network, 4 ways of addressing: to one, to all, to a group, or to the nearest.',
  sender: 'sender',
  net: 'network',
  cmp: 'Comparison',
  who: {
    unicast: 'to ONE specific host',
    broadcast: 'to EVERYONE on the subnet',
    multicast: 'to the GROUP’s subscribers',
    anycast: 'to the NEAREST one with that IP',
  },
  inIpv6: 'in IPv6',
  yes: 'yes',
  no: 'no',
  cmpFoot: '<b>anycast</b> lives in the network layer (BGP takes it to the nearest); <b>broadcast/multicast</b> also have a <b>layer 2</b> (MAC) version.',
  inGroup: '∈ group',
  nearest: 'nearest',
  sameIp: 'same IP',
  receives: 'receives',
  intro: {
    unicast: '<strong>Unicast (1 → 1)</strong>: the destination address identifies <strong>ONE specific host</strong>. It is 99% of traffic (a TCP connection, an HTTP request). Each packet has a single receiver.',
    broadcast: '<strong>Broadcast (1 → all)</strong>: a special address that means "<strong>EVERYONE on the subnet</strong>". E.g. the DHCP DISCOVER, or an ARP query (MAC FF:FF:FF:FF:FF:FF). It does not leave the local broadcast domain.',
    multicast: '<strong>Multicast (1 → group)</strong>: the address identifies a <strong>GROUP</strong> (224.0.0.0/4 in IPv4, FF00::/8 in IPv6). Only hosts that <strong>subscribed</strong> to the group receive it (IGMP). Ideal for streaming/IPTV to many at once.',
    anycast: '<strong>Anycast (1 → the nearest)</strong>: <strong>SEVERAL hosts share the SAME address</strong>. The network (via BGP) delivers to the <strong>nearest one</strong>. That is how the <strong>DNS root servers</strong> (13 IPs, over a thousand replicas) and CDNs work.',
  },
  send: {
    unicast: 'The packet is routed to <strong>that single host</strong> (H3). The others never even notice. Simple and direct.',
    broadcast: 'The packet reaches <strong>EVERY</strong> host on the subnet: whether they want it or not. That is why it does not scale: a router does NOT forward broadcast (it isolates them). <strong>IPv6 removed it</strong>: it uses well-targeted multicast instead.',
    multicast: 'The packet reaches <strong>only the group’s subscribers</strong> (amber border). The sender sends ONE copy and the network replicates it toward the members: much more efficient than N unicasts.',
    anycast: 'Although 3 replicas have the same IP, the packet goes to the <strong>NEAREST</strong> one (H2). The other replicas share the address but do not receive THIS packet: they serve the clients close to them.',
  },
  idle: 'Pick a mode above and press Play. Notice how many hosts (and which ones) the packet reaches in each case.',
};

@Component({
  selector: 'app-cast-detail',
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
            @for (m of order; track m) {
              <button type="button" [class.on]="mode() === m" [attr.aria-pressed]="mode() === m" (click)="setMode(m)">{{ modes[m].label }}</button>
            }
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="src.x" [attr.y1]="src.y" [attr.x2]="cloud.x" [attr.y2]="cloud.y" class="wire" />
            @for (h of hosts; track h.i) {
              <line [attr.x1]="cloud.x" [attr.y1]="cloud.y" [attr.x2]="h.pos.x" [attr.y2]="h.pos.y"
                    class="wire" [class.lit]="isRecipient(h.i) && arrived()" />
            }
            <!-- beams del envío -->
            @for (b of beams(); track b.i) {
              <line [attr.x1]="cloud.x" [attr.y1]="cloud.y" [attr.x2]="b.dotX" [attr.y2]="b.dotY" class="beam" />
            }
          </svg>

          <!-- dirección destino que viaja del source a la nube -->
          @if (dstCard(); as c) {
            <div class="dstcard" [style.left.%]="c.x" [style.top.%]="c.y">dst: {{ modes[mode()].dst }}</div>
          }

          <!-- source -->
          <div class="node src" [style.left.%]="src.x" [style.top.%]="src.y">
            <strong>{{ t().sender }}</strong>
          </div>
          <!-- nube / red -->
          <div class="node cloud" [style.left.%]="cloud.x" [style.top.%]="cloud.y">
            @if (mode() === 'broadcast') {
              <strong>switch</strong><small>LAN</small>
            } @else {
              <strong>{{ t().net }}</strong><small>routers</small>
            }
          </div>

          <!-- dots de los beams -->
          @for (b of arrived() ? [] : beams(); track b.i) {
            <div class="bdot" [style.left.%]="b.dotX" [style.top.%]="b.dotY"></div>
          }

          <!-- hosts -->
          @for (h of hosts; track h.i) {
            <div class="node host"
                 [class.recv]="isRecipient(h.i) && arrived()"
                 [class.member]="isMember(h.i)"
                 [class.replica]="isReplica(h.i) && !isRecipient(h.i)"
                 [class.dim]="isDim(h.i)"
                 [style.left.%]="h.pos.x" [style.top.%]="h.pos.y">
              <strong>H{{ h.i }}</strong>
              @if (tag(h.i); as tg) { <span class="chip htag" [class.want]="tg.cls === 'grp'" [class.ok]="tg.cls === 'recv'">{{ tg.txt }}</span> }
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().cmp }}</div>
            <div class="trow th"><span></span><span></span><span>{{ t().inIpv6 }}</span></div>
            @for (r of rows; track r.id) {
              <div class="trow" [class.on]="mode() === r.id">
                <span class="tt">{{ r.label }}</span>
                <span class="td">{{ t().who[r.id] }}</span>
                <span class="tv" [class.yes]="r.ipv6" [class.no]="!r.ipv6">{{ r.ipv6 ? t().yes : t().no }}</span>
              </div>
            }
            <div class="tfoot" [innerHTML]="t().cmpFoot"></div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-width: 0; min-height: 320px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s; }
    .wire.lit { stroke: var(--st-ok); stroke-width: 2.4; }
    .beam { stroke: var(--st-act); stroke-width: 1; vector-effect: non-scaling-stroke; opacity: 0.7; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 6px 10px; min-width: 52px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: border-color 0.3s, box-shadow 0.3s, opacity 0.3s, background 0.3s;
    }
    .node strong { font-size: 0.76rem; color: var(--text); }
    .node small { font-size: 0.58rem; color: var(--st-idle); }
    .node.host.dim { border-color: var(--w-line); }
    .node.host.dim > * { opacity: 0.45; }
    .node.host.recv { background: var(--st-ok-bg); border-color: var(--st-ok); }
    /* a group member wants the packet; an anycast replica that is not chosen stays idle */
    .node.host.member { border-color: var(--st-wait); border-style: dashed; }
    .node.host.replica { border-style: dashed; }
    .node.host.replica > * { opacity: 0.75; }
    .htag { font-size: 0.54rem; margin-top: 2px; padding: 1px 6px; }

    .bdot { position: absolute; transform: translate(-50%, -50%); z-index: 4; width: 12px; height: 12px; border-radius: 50%; background: var(--st-act); }

    .dstcard { position: absolute; transform: translate(-50%, -50%); z-index: 4; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 7px; padding: 3px 8px; font-family: Consolas, monospace; font-size: 0.62rem; color: var(--text); white-space: nowrap; }

    .side { width: 300px; flex-shrink: 0; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; height: 100%; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 0.8fr 1.5fr 0.5fr; gap: 6px; padding: 7px 8px; border-radius: 7px; align-items: center; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 4px; transition: border-color 0.3s, background 0.3s; }
    .trow.on { border-color: var(--st-act); background: var(--st-act-bg); }
    .trow.th { background: none; border-color: transparent; padding-block: 0; font-size: 0.6rem; font-weight: 700; color: var(--st-idle); text-align: center; white-space: nowrap; }
    .tt { font-weight: 800; font-size: 0.72rem; color: var(--text); }
    .td { font-size: 0.66rem; color: var(--st-idle); line-height: 1.3; }
    .tv { font-size: 0.66rem; font-weight: 700; text-align: center; } .tv.yes { color: var(--st-ok-fg); } .tv.no { color: var(--st-dead-fg); }
    .tfoot { margin-top: auto; padding-top: 8px; font-size: 0.62rem; color: var(--st-idle); line-height: 1.5; }
    .tfoot ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
  `,
})
export class CastDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly src = SRC;
  readonly cloud = CLOUD;
  readonly hosts = HOSTS;
  readonly modes = MODES;
  readonly order = ORDER;

  readonly mode = signal<CastId>('unicast');
  readonly steps = computed(() => [0, 1]); // [intro, envío]

  readonly rows = [
    { id: 'unicast' as CastId, label: 'Unicast', ipv6: true },
    { id: 'broadcast' as CastId, label: 'Broadcast', ipv6: false },
    { id: 'multicast' as CastId, label: 'Multicast', ipv6: true },
    { id: 'anycast' as CastId, label: 'Anycast', ipv6: true },
  ];

  protected stepCount(): number {
    return 2;
  }
  protected override stepTravel(i: number): number {
    return i === 1 ? 2200 : 500;
  }
  protected override stepDwell(): number {
    return 3400;
  }

  setMode(m: CastId): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private cfg(): CastMode {
    return MODES[this.mode()];
  }

  sending(): boolean {
    return this.index() === 1 && !this.finished();
  }
  arrived(): boolean {
    return this.finished() || (this.index() === 1 && this.progress() >= 1);
  }

  isRecipient(i: number): boolean {
    return this.cfg().recipients.includes(i);
  }
  isMember(i: number): boolean {
    return (this.cfg().members ?? []).includes(i);
  }
  isReplica(i: number): boolean {
    return (this.cfg().replicas ?? []).includes(i);
  }
  isDim(i: number): boolean {
    if (this.index() < 0) return false;
    // atenuar los que no participan
    const c = this.cfg();
    if (c.id === 'broadcast') return false;
    const relevant = new Set([...c.recipients, ...(c.members ?? []), ...(c.replicas ?? [])]);
    return !relevant.has(i);
  }

  tag(i: number): { txt: string; cls: string } | null {
    const c = this.cfg();
    const t = this.t();
    if (c.id === 'multicast' && this.isMember(i)) return { txt: t.inGroup, cls: 'grp' };
    if (c.id === 'anycast' && this.isReplica(i)) {
      return i === c.nearest && this.arrived()
        ? { txt: t.nearest, cls: 'recv' }
        : { txt: t.sameIp, cls: 'rep' };
    }
    if (this.isRecipient(i) && this.arrived()) return { txt: t.receives, cls: 'recv' };
    return null;
  }

  readonly beams = computed(() => {
    // the first half of the step is the packet's trip to the network
    if (!this.sending() || this.progress() < 0.5) return [];
    const p = this.ease(this.progress() * 2 - 1);
    return this.cfg().recipients.map((idx) => {
      const h = HOSTS[idx].pos;
      return {
        i: idx,
        dotX: CLOUD.x + (h.x - CLOUD.x) * p,
        dotY: CLOUD.y + (h.y - CLOUD.y) * p,
      };
    });
  });

  readonly dstCard = computed(() => {
    // la dirección destino "sale" del emisor hacia la nube en el paso de intro/envío
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    if (i === 0) {
      return { x: (SRC.x + CLOUD.x) / 2, y: SRC.y - 13 };
    }
    // en el envío, acompaña hasta la nube al principio
    const p = Math.min(this.progress() * 2, 1);
    return { x: SRC.x + (CLOUD.x - SRC.x) * p, y: SRC.y - 13 };
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    const m = this.mode();
    if (this.finished()) return t.send[m];
    const i = this.index();
    if (i < 0) return t.idle;
    return i === 0 ? t.intro[m] : t.send[m];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
