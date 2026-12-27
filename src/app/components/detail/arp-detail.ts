import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';
import { Follow } from '../kit/follow';

interface Pos {
  x: number;
  y: number;
}

interface Card {
  from: Pos;
  to: Pos;
  text: string;
  color?: string;
}

interface ArpStep {
  cards: Card[];
  msg: string;
  static?: boolean;
  arpFilled?: boolean; // la tabla ARP de A ya tiene al gateway
  showFrame?: 'gw' | 'srv'; // muestra la tarjeta de trama con sus 2 destinos
}

const A: Pos = { x: 11, y: 36 };
const SW: Pos = { x: 34, y: 36 };
const GW: Pos = { x: 60, y: 36 };
const B: Pos = { x: 34, y: 77 };
const SRV: Pos = { x: 88, y: 36 };

const STEPS: ArpStep[] = [
  {
    cards: [{ from: A, to: A, text: 'IP destino: 93.184.216.34 (remota)' }], static: true,
    msg: 'A quiere mandar a una IP <strong>FUERA de su subred</strong> (93.184.216.34). Para armar la trama necesita una MAC destino… pero <strong>NO la del servidor remoto</strong>: el broadcast ARP no sale de la LAN. Necesita la MAC de su <strong>GATEWAY</strong>. Su tabla ARP está vacía →',
  },
  {
    cards: [{ from: A, to: SW, text: 'ARP query: ¿quién tiene 192.168.1.1?' }],
    msg: '<strong>ARP query en broadcast</strong> (MAC destino FF:FF:FF:FF:FF:FF): "¿quién tiene la IP 192.168.1.1? decime tu MAC".',
  },
  {
    cards: [
      { from: SW, to: GW, text: 'ARP query (flood)' },
      { from: SW, to: B, text: 'copia', color: 'var(--st-idle-line)' },
    ],
    msg: 'El switch <strong>floodea</strong> el broadcast por todos los puertos menos el de entrada (y de paso aprende dónde vive A). Le llega al gateway… y también a B.',
  },
  {
    cards: [{ from: B, to: B, text: 'no es mi IP' }], static: true,
    msg: 'B mira la query: "¿192.168.1.1? no soy yo" → la <strong>descarta en silencio</strong>. Solo responde el dueño de la IP.',
  },
  {
    cards: [{ from: GW, to: A, text: '192.168.1.1 está en 5A:CE:2B:10:33:01', color: 'var(--st-ok)' }],
    msg: 'El gateway responde por <strong>UNICAST</strong> (ya sabe la MAC de A: venía en la query) con su propia MAC.',
  },
  {
    cards: [{ from: A, to: A, text: 'cacheado' }], static: true, arpFilled: true,
    msg: 'A <strong>cachea</strong> el mapeo en su tabla ARP (TTL ~20 min, con aging, mirá la tabla). Las próximas tramas al gateway salen sin preguntar. ARP es <strong>plug-and-play</strong>: la tabla se arma sola.',
  },
  {
    cards: [{ from: A, to: GW, text: 'trama → gateway' }], arpFilled: true, showFrame: 'gw',
    msg: 'Ahora sí viaja la trama: mirá sus <strong>DOS destinos</strong> (tarjeta de abajo): <strong>MAC destino = gateway</strong> (capa 2, este enlace) pero <strong>IP destino = servidor remoto</strong> (capa 3, el viaje completo).',
  },
  {
    cards: [{ from: GW, to: SRV, text: 'trama NUEVA' }], arpFilled: true, showFrame: 'srv',
    msg: 'El router desencapsula, rutea por IP, y <strong>re-resuelve por ARP</strong> en el enlace siguiente: arma una <strong>trama nueva</strong> con MACs nuevas… y las <strong>MISMAS IPs</strong>.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'ARP en detalle: la tabla que se arma sola + los dos destinos',
  caption: 'IP → MAC dentro de la subred. La IP no cambia (salvo NAT); la MAC se reescribe en cada enlace.',
  lan: 'subred 192.168.1.0/24',
  wan: 'otra red',
  layer: 'capa',
  sameLan: 'misma LAN',
  server: 'Servidor',
  always: '(SIEMPRE el destino final)',
  thisLink: '(solo este enlace)',
  nextHopMac: 'BB:07:… (próximo salto)',
  rewritten: '(reescrita por el router)',
  tableHead: 'Tabla ARP de A',
  empty: '(vacía, nunca habló con el gateway)',
  foot: 'se llena sola (plug-and-play) y expira por aging · <strong>IP = dirección postal</strong> (jerárquica, rutea) / <strong>MAC = DNI</strong> (plana, local)',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>El punto sutil que se pregunta SIEMPRE</strong>: para salir de la subred se resuelve la MAC del <strong>gateway</strong>, no la del destino final. En todo el trayecto la <strong>IP no cambia</strong> (salvo NAT); la <strong>MAC se reescribe en cada enlace</strong>. ARP vive justo en la costura entre capa 2 y capa 3.',
  idle: 'Presioná Reproducir. Atento a dos cosas: la tabla ARP de A (derecha) y la tarjeta de la trama con sus DOS destinos (abajo).',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'ARP in detail: the table that builds itself + the two destinations',
  caption: 'IP → MAC within the subnet. The IP doesn’t change (except with NAT); the MAC is rewritten on every link.',
  lan: 'subnet 192.168.1.0/24',
  wan: 'another network',
  layer: 'layer',
  sameLan: 'same LAN',
  server: 'Server',
  always: '(ALWAYS the final destination)',
  thisLink: '(this link only)',
  nextHopMac: 'BB:07:… (next hop)',
  rewritten: '(rewritten by the router)',
  tableHead: 'A’s ARP table',
  empty: '(empty, it has never talked to the gateway)',
  foot: 'it fills itself (plug-and-play) and entries expire by aging · <strong>IP = postal address</strong> (hierarchical, routable) / <strong>MAC = national ID</strong> (flat, local)',
  words: {
    'IP destino: 93.184.216.34 (remota)': 'destination IP: 93.184.216.34 (remote)',
    'ARP query: ¿quién tiene 192.168.1.1?': 'ARP query: who has 192.168.1.1?',
    'copia': 'copy',
    'no es mi IP': 'not my IP',
    '192.168.1.1 está en 5A:CE:2B:10:33:01': '192.168.1.1 is at 5A:CE:2B:10:33:01',
    'cacheado': 'cached',
    'trama → gateway': 'frame → gateway',
    'trama NUEVA': 'NEW frame',
  },
  steps: [
    'A wants to send to an IP <strong>OUTSIDE its subnet</strong> (93.184.216.34). To build the frame it needs a destination MAC… but <strong>NOT the remote server’s</strong>: the ARP broadcast doesn’t leave the LAN. It needs its <strong>GATEWAY</strong>’s MAC. Its ARP table is empty →',
    '<strong>ARP query as a broadcast</strong> (destination MAC FF:FF:FF:FF:FF:FF): "who has IP 192.168.1.1? tell me your MAC".',
    'The switch <strong>floods</strong> the broadcast out of every port except the incoming one (and learns where A lives along the way). It reaches the gateway… and B too.',
    'B looks at the query: "192.168.1.1? that’s not me" → it <strong>discards it silently</strong>. Only the owner of the IP replies.',
    'The gateway replies by <strong>UNICAST</strong> (it already knows A’s MAC: it came in the query) with its own MAC.',
    'A <strong>caches</strong> the mapping in its ARP table (TTL ~20 min, with aging, look at the table). The next frames to the gateway go out without asking. ARP is <strong>plug-and-play</strong>: the table builds itself.',
    'Now the frame really travels: look at its <strong>TWO destinations</strong> (card below): <strong>destination MAC = gateway</strong> (layer 2, this link) but <strong>destination IP = remote server</strong> (layer 3, the whole trip).',
    'The router decapsulates, routes by IP, and <strong>resolves again with ARP</strong> on the next link: it builds a <strong>new frame</strong> with new MACs… and the <strong>SAME IPs</strong>.',
  ],
  done: '<strong>The subtle point they ALWAYS ask about</strong>: to leave the subnet you resolve the <strong>gateway</strong>’s MAC, not the final destination’s. Along the whole trip the <strong>IP doesn’t change</strong> (except with NAT); the <strong>MAC is rewritten on every link</strong>. ARP lives right at the seam between layer 2 and layer 3.',
  idle: 'Press Play. Watch two things: A’s ARP table (right) and the frame card with its TWO destinations (below).',
};

@Component({
  selector: 'app-arp-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside, Follow],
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
        <div class="scroll" [appFollow]="at()">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="a.x" [attr.y1]="a.y" [attr.x2]="sw.x" [attr.y2]="sw.y" />
            <line [attr.x1]="sw.x" [attr.y1]="sw.y" [attr.x2]="gw.x" [attr.y2]="gw.y" />
            <line [attr.x1]="sw.x" [attr.y1]="sw.y" [attr.x2]="b.x" [attr.y2]="b.y" />
            <line [attr.x1]="gw.x" [attr.y1]="gw.y" [attr.x2]="srv.x" [attr.y2]="srv.y" />
          </svg>

          <div class="zone lan">{{ t().lan }}</div>
          <div class="zone wan">{{ t().wan }}</div>
          <div class="divider"></div>

          <div class="node an" [class.active]="activeN(a)" [style.left.%]="a.x" [style.top.%]="a.y">
            <strong>Host A</strong><small>192.168.1.10</small>
          </div>
          <div class="node swn" [class.active]="activeN(sw)" [style.left.%]="sw.x" [style.top.%]="sw.y">
            <strong>Switch</strong><small>{{ t().layer }} 2</small>
          </div>
          <div class="node gwn" [class.active]="activeN(gw)" [style.left.%]="gw.x" [style.top.%]="gw.y">
            <strong>Gateway</strong><small>192.168.1.1 · MAC 5A:CE:…</small>
          </div>
          <div class="node bn" [class.active]="activeN(b)" [style.left.%]="b.x" [style.top.%]="b.y">
            <strong>Host B</strong><small>{{ t().sameLan }}</small>
          </div>
          <div class="node srvn" [class.active]="activeN(srv)" [style.left.%]="srv.x" [style.top.%]="srv.y">
            <strong>{{ t().server }}</strong><small>93.184.216.34</small>
          </div>

          @for (c of cards(); track $index) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }

        </div>
        </div>

          <!-- la trama con sus dos destinos -->
          <div class="framecard" [class.idle]="!frame()">
            <div class="fline"><span class="tag">{{ t().layer }} 2</span> MAC dst: @if (frame(); as f) { <strong>{{ f.mac }}</strong> <em>{{ f.macNote }}</em> } @else { - }</div>
            <div class="fline"><span class="tag">{{ t().layer }} 3</span> IP dst: @if (frame()) { <strong>93.184.216.34</strong> <em>{{ t().always }}</em> } @else { - }</div>
          </div>
        </div>

        <div class="table">
          <div class="thead">{{ t().tableHead }}</div>
          <div class="trow th"><span>IP</span><span>MAC</span><span>TTL</span></div>
          @if (arpFilled()) {
            <div class="trow" [class.flash]="arpFlash()">
              <span>192.168.1.1</span><span>5A:CE:2B:…</span><span>20 min</span>
            </div>
          } @else {
            <div class="tempty">{{ t().empty }}</div>
          }
          <div class="tfoot" [innerHTML]="t().foot"></div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .left { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    .canvas {
      position: relative; min-height: 290px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .zone { position: absolute; top: 8px; font-size: 0.66rem; font-weight: 700; padding: 2px 10px; border-radius: 10px; }
    .zone.lan, .zone.wan { color: var(--st-idle); background: none; border: 1px solid var(--st-idle-line); }
    .zone.lan { left: 10px; }
    .zone.wan { right: 10px; }
    .divider { position: absolute; left: 73%; top: 0; bottom: 0; border-left: 2px dashed var(--st-idle-line); }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 92px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.78rem; color: var(--text); }
    .node small { font-size: 0.6rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3; margin-top: 44px;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text);
      white-space: nowrap;
    }

    .framecard {
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 9px;
      padding: 8px 12px; font-family: Consolas, monospace; font-size: 0.68rem;
      display: flex; flex-direction: column; gap: 4px;
    }
    .framecard.idle { border-color: var(--w-line); }
    .fline { display: flex; flex-wrap: wrap; gap: 2px 6px; align-items: baseline; color: var(--text-dim); }
    .fline strong { color: var(--text); }
    .fline em { color: var(--st-idle); font-size: 0.6rem; }
    .tag { font-size: 0.56rem; font-weight: 800; padding: 1px 6px; border-radius: 6px; background: var(--w-stage); border: 1px solid var(--w-line); }

    .table { width: 258px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 1fr 1fr 0.5fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.66rem; padding: 6px 8px; border-radius: 6px; color: var(--text); align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.58rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.62rem; padding-top: 8px; line-height: 1.5; }
    .tfoot ::ng-deep strong { color: var(--text-dim); }

    @media (max-width: 1024px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
    @media (max-width: 720px) {
      .scroll { overflow-x: auto; }
      .canvas { min-width: 580px; }
      .canvas > * { scale: none !important; }
    }
  `,
})
export class ArpDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly a = A;
  readonly sw = SW;
  readonly gw = GW;
  readonly b = B;
  readonly srv = SRV;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3200;
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [];
    const p = this.ease(this.progress());
    return STEPS[i].cards.map((c) => ({
      text: this.t().words[c.text] ?? c.text,
      color: c.color ?? 'var(--st-act)',
      x: c.from.x + (c.to.x - c.from.x) * p,
      y: c.from.y + (c.to.y - c.from.y) * p,
    }));
  });

  /** how far along the diagram the packet is, from 0 to 1 */
  readonly at = computed(() => (this.cards().length ? this.cards()[0].x / 100 : null));

  readonly arpFilled = computed(() => {
    if (this.finished()) return true;
    const i = this.index();
    if (i < 0) return false;
    if (STEPS[i].arpFilled && this.progress() >= 1) return true;
    return i > 0 && !!STEPS[i - 1].arpFilled;
  });

  readonly arpFlash = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].arpFilled && !STEPS[i - 1]?.arpFilled && this.progress() >= 1;
  });

  readonly frame = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const f = STEPS[i].showFrame;
    if (!f) return null;
    const t = this.t();
    return f === 'gw'
      ? { mac: '5A:CE:2B:… (gateway)', macNote: t.thisLink }
      : { mac: t.nextHopMac, macNote: t.rewritten };
  });

  activeN(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return STEPS[i].cards.some(
      (c) => (c.from.x === p.x && c.from.y === p.y) || (c.to.x === p.x && c.to.y === p.y),
    );
  }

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
