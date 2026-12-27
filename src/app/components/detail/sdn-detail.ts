import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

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

interface SStep {
  cards: Card[];
  static?: boolean;
  msg: string;
  appHot?: boolean; // la app de ruteo "pensando"
  table?: 'none' | 'v1' | 'v1flash' | 'v2' | 'v2flash'; // flow table de s1
  pkts?: number; // lo que lleva contado la regla de s1 al terminar el paso
  linkDown?: boolean; // s2-s4 caído (persiste desde que ocurre)
  path?: 'a' | 'b' | null; // camino iluminado: a = s1-s2-s4 · b = s1-s3-s4
}

const CTRL: Pos = { x: 50, y: 20 };
const S1: Pos = { x: 13, y: 62 };
const S2: Pos = { x: 40, y: 46 };
const S3: Pos = { x: 57, y: 81 };
const S4: Pos = { x: 84, y: 62 };

const STEPS: SStep[] = [
  {
    cards: [], static: true, table: 'none',
    msg: 'La arquitectura SDN en tres pisos: abajo, <strong>switches "tontos"</strong> que solo hacen match+action; en el medio, el <strong>controlador</strong> lógicamente centralizado (replicado físicamente) con la <strong>vista global</strong>; arriba, las <strong>apps de red</strong> (¡Dijkstra como app!) sobre la API northbound. Las líneas punteadas violetas son el canal <strong>OpenFlow (southbound)</strong>.',
  },
  {
    cards: [{ from: { x: -5, y: 62 }, to: S1, text: 'dst 10.0.4.7' }], table: 'none',
    msg: 'Llega un paquete a <strong>s1</strong>… y su flow table está <strong>VACÍA</strong>: ninguna entrada matchea. ¿Qué hace un switch que no sabe?',
  },
  {
    cards: [{ from: S1, to: CTRL, text: 'PACKET-IN ⤴' }], table: 'none',
    msg: '<strong>PACKET-IN</strong>: le manda el paquete al controlador por el canal OpenFlow: "¿qué hago con esto?". (Solo pasa con el PRIMER paquete del flujo.)',
  },
  {
    cards: [], static: true, appHot: true, table: 'none',
    msg: 'El controlador consulta su <strong>vista global de la topología</strong> y la <strong>app de ruteo</strong> (northbound) corre Dijkstra: el mejor camino hacia 10.0.4/24 es <strong>s1 → s2 → s4</strong>.',
  },
  {
    cards: [
      { from: CTRL, to: S1, text: 'FLOW-MOD', color: 'var(--st-ok)' },
      { from: CTRL, to: S2, text: 'FLOW-MOD', color: 'var(--st-ok)' },
      { from: CTRL, to: S4, text: 'FLOW-MOD', color: 'var(--st-ok)' },
    ],
    table: 'v1flash', pkts: 0,
    msg: '<strong>FLOW-MOD</strong>: instala la regla <code>match: dst 10.0.4/24 → action: forward</code> en <strong>TODOS los switches del camino</strong> de una sola vez. Mirá la flow table de s1 →',
  },
  {
    cards: [{ from: S1, to: S2, text: 'match' }], table: 'v1', pkts: 1, path: 'a',
    msg: 'Ahora el paquete (y TODOS los siguientes del flujo) <strong>matchean en hardware</strong> y vuelan sin molestar al controlador…',
  },
  {
    cards: [{ from: S2, to: S4, text: '→ destino' }], table: 'v1', pkts: 1, path: 'a',
    msg: '…s2 → s4 y afuera. Bonus conceptual: con otras reglas, la <strong>misma caja</strong> es router (match IP), switch (match MAC), firewall (action: drop) o NAT (action: modify-field).',
  },
  {
    cards: [], static: true, linkDown: true, table: 'v1', pkts: 412,
    msg: '<strong>¡Se cae el enlace s2–s4!</strong> En el mundo clásico, ahora arrancaría la reconvergencia distribuida de OSPF. Acá…',
  },
  {
    cards: [{ from: S2, to: CTRL, text: 'PORT-STATUS', color: 'var(--st-dead)' }], linkDown: true, table: 'v1', pkts: 412,
    msg: '…el switch avisa con <strong>PORT-STATUS</strong>: "se me murió un puerto". El controlador actualiza su vista de la topología.',
  },
  {
    cards: [], static: true, appHot: true, linkDown: true, table: 'v1', pkts: 412,
    msg: 'La app de ruteo <strong>recalcula</strong> con la topología nueva: el camino ahora es <strong>s1 → s3 → s4</strong>. Un programa con la foto completa, sin negociación distribuida.',
  },
  {
    cards: [
      { from: CTRL, to: S1, text: 'FLOW-MOD (update)', color: 'var(--st-ok)' },
      { from: CTRL, to: S3, text: 'FLOW-MOD', color: 'var(--st-ok)' },
    ],
    linkDown: true, table: 'v2flash', pkts: 412,
    msg: 'Nuevas <strong>flow-mods</strong>: en s1 la regla <strong>cambia el action</strong> (ahora sale por el puerto hacia s3) y s3 recibe la suya. La tabla de s1 se actualiza →',
  },
  {
    cards: [{ from: S1, to: S3, text: 'match' }], linkDown: true, table: 'v2', pkts: 413, path: 'b',
    msg: 'El tráfico sigue fluyendo por el camino nuevo…',
  },
  {
    cards: [{ from: S3, to: S4, text: '→ destino' }], linkDown: true, table: 'v2', pkts: 413, path: 'b',
    msg: '…s3 → s4. Falla detectada, ruta recalculada e instalada, <strong>sin que ningún switch haya "hablado" con otro switch</strong>. Lo que antes hacían mil routers negociando, lo hizo un programa.',
  },
];

interface FlowRow {
  match: string;
  action: string;
}

const TABLE_V1: FlowRow = { match: 'ip · dst 10.0.4.0/24', action: 'forward → puerto 2 (s2)' };
const TABLE_V2: FlowRow = { match: 'ip · dst 10.0.4.0/24', action: 'forward → puerto 3 (s3)' };

const ES = {
  ...COMMON_ES,
  title: 'SDN: packet-in, flow-mod y la caída de enlace en vivo',
  caption: 'El control plane sale de los routers y se vuelve un programa con la foto completa de la red.',
  app: 'app de ruteo (Dijkstra)',
  northbound: 'API northbound',
  down: 'caído',
  controller: 'Controlador SDN',
  globalView: 'vista global · ONOS / OpenDaylight',
  tableHead: 'Flow table de s1 (OpenFlow)',
  counters: 'cont.',
  empty: '(vacía, todo paquete nuevo genera packet-in)',
  foot: 'match sobre campos de <b>L2/L3/L4</b> (con wildcards) · actions: <b>forward · drop · modify-field · al controlador</b>',
  msgsHead: 'Mensajes OpenFlow',
  msgs: ['switch → controlador: "no sé qué hacer"', 'switch → controlador: "se cayó un puerto"', 'controlador → switch: "instalá esta regla"'],
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>SDN en una frase</strong>: separar el data plane (switches con flow tables) del control plane (controlador + apps) y comunicarlos por <strong>OpenFlow</strong>. Ventajas: gestión central coherente, <strong>programabilidad</strong>, innovación sin tocar hardware. Tensiones: el controlador como punto crítico (→ se replica) y la latencia del lazo switch↔controlador.',
  idle: 'Presioná Reproducir: primer paquete sin regla → packet-in → la app decide → flow-mods… y después rompemos un enlace para ver el recálculo centralizado.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'SDN: packet-in, flow-mod and a live link failure',
  caption: 'The control plane moves out of the routers and becomes a program with the full picture of the network.',
  app: 'routing app (Dijkstra)',
  northbound: 'northbound API',
  down: 'down',
  controller: 'SDN controller',
  globalView: 'global view · ONOS / OpenDaylight',
  tableHead: 's1’s flow table (OpenFlow)',
  counters: 'count.',
  empty: '(empty, every new packet triggers a packet-in)',
  foot: 'match on <b>L2/L3/L4</b> fields (with wildcards) · actions: <b>forward · drop · modify-field · to the controller</b>',
  msgsHead: 'OpenFlow messages',
  msgs: ['switch → controller: "I don’t know what to do"', 'switch → controller: "a port went down"', 'controller → switch: "install this rule"'],
  words: {
    '→ destino': '→ destination',
    'forward → puerto 2 (s2)': 'forward → port 2 (s2)',
    'forward → puerto 3 (s3)': 'forward → port 3 (s3)',
  },
  steps: [
    'The SDN architecture in three floors: at the bottom, <strong>"dumb" switches</strong> that only do match+action; in the middle, the logically centralized <strong>controller</strong> (physically replicated) with the <strong>global view</strong>; on top, the <strong>network apps</strong> (Dijkstra as an app!) over the northbound API. The dashed purple lines are the <strong>OpenFlow (southbound)</strong> channel.',
    'A packet arrives at <strong>s1</strong>… and its flow table is <strong>EMPTY</strong>: no entry matches. What does a switch that doesn’t know do?',
    '<strong>PACKET-IN</strong>: it sends the packet to the controller over the OpenFlow channel: "what do I do with this?" (It only happens with the FIRST packet of the flow.)',
    'The controller checks its <strong>global view of the topology</strong> and the <strong>routing app</strong> (northbound) runs Dijkstra: the best path to 10.0.4/24 is <strong>s1 → s2 → s4</strong>.',
    '<strong>FLOW-MOD</strong>: it installs the rule <code>match: dst 10.0.4/24 → action: forward</code> on <strong>ALL the switches along the path</strong> in one go. Look at s1’s flow table →',
    'Now the packet (and ALL the following ones in the flow) <strong>match in hardware</strong> and fly through without bothering the controller…',
    '…s2 → s4 and out. Conceptual bonus: with other rules, the <strong>same box</strong> is a router (match IP), a switch (match MAC), a firewall (action: drop) or a NAT (action: modify-field).',
    '<strong>The s2–s4 link goes down!</strong> In the classic world, OSPF’s distributed reconvergence would now kick in. Here…',
    '…the switch reports it with <strong>PORT-STATUS</strong>: "one of my ports died". The controller updates its view of the topology.',
    'The routing app <strong>recomputes</strong> with the new topology: the path is now <strong>s1 → s3 → s4</strong>. One program with the full picture, no distributed negotiation.',
    'New <strong>flow-mods</strong>: on s1 the rule <strong>changes its action</strong> (it now goes out the port towards s3) and s3 gets its own. s1’s table is updated →',
    'Traffic keeps flowing along the new path…',
    '…s3 → s4. Failure detected, route recomputed and installed, <strong>without any switch having "talked" to another switch</strong>. What a thousand negotiating routers used to do, one program did.',
  ],
  done: '<strong>SDN in one sentence</strong>: separate the data plane (switches with flow tables) from the control plane (controller + apps) and connect them through <strong>OpenFlow</strong>. Advantages: coherent central management, <strong>programmability</strong>, innovation without touching hardware. Tensions: the controller as a critical point (→ it gets replicated) and the latency of the switch↔controller loop.',
  idle: 'Press Play: first packet with no rule → packet-in → the app decides → flow-mods… and then we break a link to see the centralized recomputation.',
};

@Component({
  selector: 'app-sdn-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside],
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
        <div class="canvas">
          <!-- app northbound -->
          <div class="app" [class.hot]="appHot()">{{ t().app }} <small>{{ t().northbound }}</small></div>

          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <!-- enlaces de datos -->
            <line [attr.x1]="s1.x" [attr.y1]="s1.y" [attr.x2]="s2.x" [attr.y2]="s2.y" [class.hp]="pathIs('a')" />
            <line [attr.x1]="s2.x" [attr.y1]="s2.y" [attr.x2]="s4.x" [attr.y2]="s4.y" [class.hp]="pathIs('a')" [class.down]="linkDown()" />
            <line [attr.x1]="s1.x" [attr.y1]="s1.y" [attr.x2]="s3.x" [attr.y2]="s3.y" [class.hp]="pathIs('b')" />
            <line [attr.x1]="s3.x" [attr.y1]="s3.y" [attr.x2]="s4.x" [attr.y2]="s4.y" [class.hp]="pathIs('b')" />
            <!-- southbound OpenFlow -->
            <line class="sb" [attr.x1]="ctrl.x" [attr.y1]="ctrl.y + 6" [attr.x2]="s1.x" [attr.y2]="s1.y - 5" />
            <line class="sb" [attr.x1]="ctrl.x" [attr.y1]="ctrl.y + 6" [attr.x2]="s2.x" [attr.y2]="s2.y - 5" />
            <line class="sb" [attr.x1]="ctrl.x" [attr.y1]="ctrl.y + 6" [attr.x2]="s3.x" [attr.y2]="s3.y - 5" />
            <line class="sb" [attr.x1]="ctrl.x" [attr.y1]="ctrl.y + 6" [attr.x2]="s4.x" [attr.y2]="s4.y - 5" />
          </svg>

          @if (linkDown()) {
            <div class="downmark" [style.left.%]="(s2.x + s4.x) / 2" [style.top.%]="(s2.y + s4.y) / 2">{{ t().down }}</div>
          }

          <div class="node ctrln" [class.active]="activeN(ctrl)" [class.hot]="appHot()" [style.left.%]="ctrl.x" [style.top.%]="ctrl.y">
            <strong>{{ t().controller }}</strong><small>{{ t().globalView }}</small>
          </div>
          <div class="node swn" [class.active]="activeN(s1)" [style.left.%]="s1.x" [style.top.%]="s1.y"><strong>s1</strong><small>match+action</small></div>
          <div class="node swn" [class.active]="activeN(s2)" [style.left.%]="s2.x" [style.top.%]="s2.y"><strong>s2</strong><small>match+action</small></div>
          <div class="node swn" [class.active]="activeN(s3)" [style.left.%]="s3.x" [style.top.%]="s3.y"><strong>s3</strong><small>match+action</small></div>
          <div class="node swn dst" [class.active]="activeN(s4)" [style.left.%]="s4.x" [style.top.%]="s4.y"><strong>s4</strong><small>→ 10.0.4/24</small></div>

          @for (c of cards(); track $index) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().tableHead }}</div>
            <div class="frow th"><span>match</span><span>action</span><span>{{ t().counters }}</span></div>
            @if (flowRow(); as r) {
              <div class="frow" [class.flash]="tableFlash()">
                <span class="fm">{{ r.match }}</span>
                <span class="fa">{{ t().words[r.action] ?? r.action }}</span>
                <span class="fc">{{ pkts() }} {{ pkts() === 1 ? 'pkt' : 'pkts' }}</span>
              </div>
            } @else {
              <div class="tempty">{{ t().empty }}</div>
            }
            <div class="tfoot" [innerHTML]="t().foot"></div>
          </div>

          <div class="msgs">
            <div class="mhead">{{ t().msgsHead }}</div>
            <div class="mline"><b class="p">packet-in</b> {{ t().msgs[0] }}</div>
            <div class="mline"><b class="r">port-status</b> {{ t().msgs[1] }}</div>
            <div class="mline"><b class="g">flow-mod</b> {{ t().msgs[2] }}</div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 350px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .app {
      position: absolute; left: 50%; top: 2.5%; transform: translateX(-50%); z-index: 2;
      font-size: 0.62rem; font-weight: 700; color: var(--st-idle);
      background: var(--w-card); border: 1px dashed var(--st-idle-line); border-radius: 8px; padding: 2px 10px; white-space: nowrap;
      transition: box-shadow 0.25s;
    }
    .app small { color: var(--text-dim); font-weight: 500; margin-left: 4px; }
    .app.hot { color: var(--st-act-fg); border-color: var(--st-act); }

    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s; }
    .wires line.sb { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; }
    .wires line.hp { stroke: var(--st-act); stroke-width: 2.4; }
    .wires line.down { stroke: var(--st-dead); stroke-dasharray: 4 3; stroke-width: 2.4; }

    .downmark {
      position: absolute; transform: translate(-50%, -50%); z-index: 4;
      font-size: 0.62rem; font-weight: 800; color: var(--st-dead-fg);
      background: var(--st-dead-bg); border: 1px dashed var(--st-dead); border-radius: 8px; padding: 2px 8px; white-space: nowrap;
    }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 62px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.78rem; color: var(--text); }
    .node small { font-size: 0.56rem; color: var(--st-idle); font-family: Consolas, monospace; white-space: nowrap; }
    .node.ctrln { width: max-content; min-width: 200px; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.hot { border-color: var(--st-act); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 5; margin-top: 39px;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 4px 8px; font-family: Consolas, monospace; font-size: 0.64rem; color: var(--text); white-space: nowrap;
    }

    .side { width: 300px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .frow { display: grid; grid-template-columns: 1.2fr 1.3fr 0.5fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.62rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .frow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.54rem; }
    .frow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); }
    .frow.flash { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .fm { color: var(--text); } .fa { color: var(--text); } .fc { color: var(--text-dim); text-align: right; }
    .tempty { color: var(--st-idle); font-style: italic; font-size: 0.7rem; padding: 6px; }
    .tfoot { margin-top: 6px; border-top: 1px solid var(--w-line); padding-top: 6px; font-size: 0.6rem; color: var(--text-dim); line-height: 1.55; }
    .tfoot ::ng-deep b { color: var(--text); }

    .msgs { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .mhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .mline { font-size: 0.66rem; color: var(--text); line-height: 1.65; }
    .mline b { font-family: Consolas, monospace; }
    .mline b { color: var(--text); } .mline b.r { color: var(--st-dead-fg); }

    @media (max-width: 760px) {
      .board { flex-direction: column; }
      .side { width: 100%; }
    }
  `,
})
export class SdnDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly ctrl = CTRL;
  readonly s1 = S1;
  readonly s2 = S2;
  readonly s3 = S3;
  readonly s4 = S4;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1300;
  }
  protected override stepDwell(): number {
    return 3400;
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

  readonly appHot = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].appHot && this.progress() >= 1;
  });

  readonly linkDown = computed(() => {
    const i = this.index();
    if (i < 0) return false;
    if (this.finished()) return true;
    const s = STEPS[i];
    if (s.linkDown) {
      // en el paso donde se cae, esperar a que complete
      const firstDown = STEPS.findIndex((x) => x.linkDown);
      return i > firstDown || this.progress() >= 1;
    }
    return false;
  });

  /** camino iluminado según el paso actual */
  pathIs(which: 'a' | 'b'): boolean {
    const i = this.index();
    if (i < 0) return false;
    if (this.finished()) return which === 'b';
    return STEPS[i].path === which;
  }

  private tableState = computed<'none' | 'v1' | 'v1flash' | 'v2' | 'v2flash'>(() => {
    const i = this.index();
    if (i < 0) return 'none';
    if (this.finished()) return 'v2';
    const cur = STEPS[i].table ?? 'none';
    if ((cur === 'v1flash' || cur === 'v2flash') && this.progress() < 1) {
      // mientras viaja el flow-mod, mantener el estado anterior
      return i > 0 ? (STEPS[i - 1].table === 'v1flash' ? 'v1' : (STEPS[i - 1].table ?? 'none')) : 'none';
    }
    return cur;
  });

  readonly flowRow = computed<FlowRow | null>(() => {
    const st = this.tableState();
    if (st === 'none') return null;
    return st === 'v1' || st === 'v1flash' ? TABLE_V1 : TABLE_V2;
  });

  readonly pkts = computed(() => {
    const i = this.finished() ? STEPS.length - 1 : this.index();
    if (i < 0) return 0;
    return (this.progress() >= 1 || this.finished() ? STEPS[i].pkts : STEPS[i - 1]?.pkts) ?? 0;
  });

  readonly tableFlash = computed(() => {
    const st = this.tableState();
    return st === 'v1flash' || st === 'v2flash';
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
