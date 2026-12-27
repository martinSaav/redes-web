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
interface Hop {
  from: string;
  to: string;
  text: string;
  color?: string;
}
interface BStep {
  hops: Hop[];
  static?: boolean;
  msg: string;
  learn?: 'as2' | 'as3';
  choose?: boolean;
  block?: boolean;
  path?: boolean;
}

const P: Record<string, Pos> = {
  src: { x: 8, y: 50 },
  r1a: { x: 22, y: 27 },
  r1b: { x: 22, y: 73 },
  as2: { x: 54, y: 17 },
  as3: { x: 54, y: 83 },
  as4: { x: 87.5, y: 50 },
};

interface Link {
  a: string;
  b: string;
  label: string;
  kind: 'peer' | 'cust' | 'igp';
}
const LINKS: Link[] = [
  { a: 'src', b: 'r1a', label: 'IGP 10', kind: 'igp' },
  { a: 'src', b: 'r1b', label: 'IGP 4', kind: 'igp' },
  { a: 'r1a', b: 'as2', label: 'peer =', kind: 'peer' },
  { a: 'r1b', b: 'as3', label: 'peer =', kind: 'peer' },
  { a: 'as2', b: 'as3', label: 'peer =', kind: 'peer' },
  { a: 'as2', b: 'as4', label: '$ cliente', kind: 'cust' },
  { a: 'as3', b: 'as4', label: '$ cliente', kind: 'cust' },
];

const PATH_LINKS: [string, string][] = [
  ['src', 'r1b'],
  ['r1b', 'as3'],
  ['as3', 'as4'],
];

const STEPS: BStep[] = [
  {
    hops: [],
    static: true,
    msg: 'Escenario: <strong>AS4</strong> posee el prefijo <strong>138.16.0.0/16</strong>. Relaciones comerciales: AS4 es <strong>cliente</strong> ($) de AS2 y de AS3; AS1–AS2, AS1–AS3 y AS2–AS3 son <strong>peers</strong> (=). Queremos: ¿por dónde saca AS1 un paquete hacia 138.16.x.x?',
  },
  {
    hops: [
      { from: 'as4', to: 'as2', text: '138.16/16', color: 'var(--st-ok)' },
      { from: 'as4', to: 'as3', text: '138.16/16', color: 'var(--st-ok)' },
    ],
    msg: 'AS4 <strong>anuncia su prefijo a sus proveedores</strong> AS2 y AS3. Regla base: a tu proveedor le anunciás <strong>tus redes y las de tus clientes</strong>, nunca las que aprendiste de otro proveedor o de un peer.',
  },
  {
    hops: [{ from: 'as2', to: 'r1a', text: 'AS-PATH: AS2 AS4' }],
    learn: 'as2',
    msg: 'AS2 aprendió la ruta de un <strong>CLIENTE</strong> (AS4). Regla de oro Gao-Rexford: las rutas de cliente se anuncian a <strong>TODOS</strong> (peers y proveedores). Mandar tráfico hacia un cliente <strong>da plata</strong>. Así AS2 se la anuncia a su peer AS1 (entra por el router 1a). AS-PATH = <code>AS2 AS4</code>.',
  },
  {
    hops: [{ from: 'as3', to: 'r1b', text: 'AS-PATH: AS3 AS4' }],
    learn: 'as3',
    msg: 'Lo mismo hace AS3: anuncia la ruta de su cliente AS4 a su peer AS1 (entra por 1b). Ahora <strong>AS1 tiene DOS rutas</strong> al mismo prefijo: vía AS2 (por 1a) y vía AS3 (por 1b). AS-PATH = <code>AS3 AS4</code>.',
  },
  {
    hops: [],
    static: true,
    block: true,
    msg: 'El “agujero” comercial: AS2 <strong>NO</strong> le reanuncia a AS1 las rutas que aprende de su <strong>peer</strong> AS3 (ni al revés). Las rutas de peer/proveedor se anuncian <strong>solo a clientes</strong>. Por eso el camino físico AS1→AS2→AS3→AS4 <strong>existe pero comercialmente no</strong>: nadie hace tránsito gratis para un peer.',
  },
  {
    hops: [],
    static: true,
    msg: 'AS1 desempata. Ambas rutas tienen <strong>AS-PATH de largo 2</strong> (empate) y misma preferencia local. Entonces entra la <strong>papa caliente (hot-potato)</strong>: elegir el punto de salida (egress) de <strong>menor costo intradominio (IGP)</strong>. Costos: hacia 1a = <strong>10</strong>, hacia 1b = <strong>4</strong>.',
  },
  {
    hops: [{ from: 'src', to: 'r1b', text: '→ 138.16.x.x' }],
    choose: true,
    path: true,
    msg: 'Gana el egress <strong>1b (IGP 4)</strong>. “Papa caliente”: <strong>sacá el paquete de MI red lo antes posible</strong>, aunque más allá de AS1 el camino total termine siendo más largo. El paquete sale por AS3 → AS4. La decisión mira el <em>costo propio</em>, no el global.',
  },
];

interface RouteRow {
  via: string;
  path: string;
  egress: string;
  igp: number;
}
const ROUTES: RouteRow[] = [
  { via: 'AS2', path: 'AS2 AS4', egress: '1a', igp: 10 },
  { via: 'AS3', path: 'AS3 AS4', egress: '1b', igp: 4 },
];

const ES = {
  ...COMMON_ES,
  title: 'BGP: reglas comerciales + la papa caliente (hot-potato)',
  caption: 'Por qué el camino físico corto a veces “no existe”, y cómo AS1 elige su salida.',
  ourAs: 'nuestro AS',
  words: {} as Record<string, string>,
  noPeers: 'no se anuncia a peers',
  inAs1: 'en AS1',
  peerOfAs1: 'peer de AS1',
  routesHead: 'Rutas de AS1 → 138.16/16',
  via: 'vía',
  noRoutes: '(todavía sin rutas aprendidas)',
  cols: [
    '<b>vía</b> = AS vecino (próximo salto): AS2/AS3',
    '<b>AS-PATH</b> = ASes hasta el destino',
    '<b>egress</b> = router propio por donde sale (1a/1b)',
    '<b>IGP</b> = costo intra-AS a ese egress → decide el hot-potato',
  ],
  rulesHead: 'Gao-Rexford (en 2 líneas)',
  rules: [
    '<b class="g">ruta de CLIENTE</b> → anunciar a <b>todos</b> ($$$)',
    '<b class="o">ruta de PEER/PROVEEDOR</b> → anunciar <b>solo a clientes</b>',
    'Preferencia: cliente &gt; peer &gt; proveedor → AS-PATH corto → <b>hot-potato</b> (IGP mínimo)',
  ],
  steps: STEPS.map((s) => s.msg),
  done: '<strong>El paquete sale por 1b</strong> (hot-potato, IGP 4). Dos ideas que caen SIEMPRE en el oral: (1) BGP no busca el camino más corto sino el que las <strong>políticas comerciales</strong> permiten. Por eso el enlace AS2–AS3 “existe” pero no transporta tráfico de AS1; (2) ante empate, <strong>papa caliente</strong>: cada AS se saca el paquete de encima por su salida más barata (IGP), lo que puede dar rutas globalmente asimétricas.',
  idle: 'Presioná Reproducir: seguí cómo se propaga el prefijo 138.16/16 según quién es cliente/peer, y cómo AS1 elige por dónde salir.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'BGP: business rules + hot-potato routing',
  caption: 'Why the short physical path sometimes “doesn’t exist”, and how AS1 picks its exit.',
  ourAs: 'our AS',
  words: { '$ cliente': '$ customer' },
  noPeers: 'not advertised to peers',
  inAs1: 'in AS1',
  peerOfAs1: 'peer of AS1',
  routesHead: 'AS1’s routes → 138.16/16',
  via: 'via',
  noRoutes: '(no routes learned yet)',
  cols: [
    '<b>via</b> = neighbor AS (next hop): AS2/AS3',
    '<b>AS-PATH</b> = the ASes up to the destination',
    '<b>egress</b> = our own router it leaves through (1a/1b)',
    '<b>IGP</b> = intra-AS cost to that egress → decides hot-potato',
  ],
  rulesHead: 'Gao-Rexford (in 2 lines)',
  rules: [
    '<b class="g">CUSTOMER route</b> → advertise to <b>everyone</b> ($$$)',
    '<b class="o">PEER/PROVIDER route</b> → advertise <b>to customers only</b>',
    'Preference: customer &gt; peer &gt; provider → shortest AS-PATH → <b>hot-potato</b> (minimum IGP)',
  ],
  steps: [
    'Scenario: <strong>AS4</strong> owns the prefix <strong>138.16.0.0/16</strong>. Business relationships: AS4 is a <strong>customer</strong> ($) of AS2 and of AS3; AS1–AS2, AS1–AS3 and AS2–AS3 are <strong>peers</strong> (=). The question: which way does AS1 send a packet to 138.16.x.x?',
    'AS4 <strong>advertises its prefix to its providers</strong> AS2 and AS3. Base rule: you advertise <strong>your networks and your customers’</strong> to your provider, never the ones you learned from another provider or a peer.',
    'AS2 learned the route from a <strong>CUSTOMER</strong> (AS4). Gao-Rexford golden rule: customer routes are advertised to <strong>EVERYONE</strong> (peers and providers). Sending traffic towards a customer <strong>makes money</strong>. So AS2 advertises it to its peer AS1 (it enters through router 1a). AS-PATH = <code>AS2 AS4</code>.',
    'AS3 does the same: it advertises its customer AS4’s route to its peer AS1 (it enters through 1b). Now <strong>AS1 has TWO routes</strong> to the same prefix: via AS2 (through 1a) and via AS3 (through 1b). AS-PATH = <code>AS3 AS4</code>.',
    'The business “hole”: AS2 does <strong>NOT</strong> re-advertise to AS1 the routes it learns from its <strong>peer</strong> AS3 (nor the other way round). Peer/provider routes are advertised <strong>to customers only</strong>. That’s why the physical path AS1→AS2→AS3→AS4 <strong>exists but not commercially</strong>: nobody provides free transit for a peer.',
    'AS1 breaks the tie. Both routes have an <strong>AS-PATH of length 2</strong> (a tie) and the same local preference. So <strong>hot-potato</strong> routing kicks in: pick the exit point (egress) with the <strong>lowest intra-domain (IGP) cost</strong>. Costs: to 1a = <strong>10</strong>, to 1b = <strong>4</strong>.',
    'Egress <strong>1b (IGP 4)</strong> wins. “Hot potato”: <strong>get the packet out of MY network as soon as possible</strong>, even if beyond AS1 the total path ends up longer. The packet leaves via AS3 → AS4. The decision looks at <em>its own cost</em>, not the global one.',
  ],
  done: '<strong>The packet leaves through 1b</strong> (hot-potato, IGP 4). Two ideas that ALWAYS come up in the oral exam: (1) BGP doesn’t look for the shortest path but for the one the <strong>business policies</strong> allow. That’s why the AS2–AS3 link “exists” but doesn’t carry AS1’s traffic; (2) on a tie, <strong>hot potato</strong>: each AS gets rid of the packet through its cheapest exit (IGP), which can produce globally asymmetric routes.',
  idle: 'Press Play: follow how the prefix 138.16/16 propagates depending on who is a customer/peer, and how AS1 picks its exit.',
};

@Component({
  selector: 'app-bgp-detail',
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

      <div class="board with-panel">
        <div class="canvas">
          <div class="as1box"><span>AS1 · {{ t().ourAs }}</span></div>

          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            @for (l of links; track l.a + l.b) {
              <line
                [attr.x1]="px(l.a)" [attr.y1]="py(l.a)"
                [attr.x2]="px(l.b)" [attr.y2]="py(l.b)"
                [class]="l.kind" [class.hot]="isPath(l)" />
            }
          </svg>

          @for (l of links; track 'lb' + l.a + l.b) {
            <div class="llabel" [class]="l.kind" [class.hot]="isPath(l)"
                 [style.left.%]="midX(l)" [style.top.%]="midY(l)">{{ t().words[l.label] ?? l.label }}</div>
          }

          @if (showBlock()) {
            <div class="block" [style.left.%]="(P['as2'].x + P['as3'].x)/2" [style.top.%]="(P['as2'].y + P['as3'].y)/2">{{ t().noPeers }}</div>
          }

          <div class="node host" [class.active]="active('src')" [style.left.%]="P['src'].x" [style.top.%]="P['src'].y">
            <strong>host</strong><small>{{ t().inAs1 }}</small>
          </div>
          <div class="node rtr" [class.chosen]="chosen('r1a')" [class.active]="active('r1a')" [style.left.%]="P['r1a'].x" [style.top.%]="P['r1a'].y">
            <strong>1a</strong>
          </div>
          <div class="node rtr" [class.chosen]="chosen('r1b')" [class.active]="active('r1b')" [style.left.%]="P['r1b'].x" [style.top.%]="P['r1b'].y">
            <strong>1b</strong>
          </div>
          <div class="node as" [class.active]="active('as2')" [style.left.%]="P['as2'].x" [style.top.%]="P['as2'].y">
            <strong>AS2</strong><small>{{ t().peerOfAs1 }}</small>
          </div>
          <div class="node as" [class.active]="active('as3')" [style.left.%]="P['as3'].x" [style.top.%]="P['as3'].y">
            <strong>AS3</strong><small>{{ t().peerOfAs1 }}</small>
          </div>
          <div class="node as dst" [class.active]="active('as4')" [style.left.%]="P['as4'].x" [style.top.%]="P['as4'].y">
            <strong>AS4</strong><small>138.16.0.0/16</small>
          </div>

          @for (c of cards(); track $index) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y" [style.margin-top.px]="c.dy"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().routesHead }}</div>
            <div class="rrow th"><span>{{ t().via }}</span><span>AS-PATH</span><span>egress</span><span>IGP</span><span></span></div>
            @for (r of routeRows(); track r.via) {
              <div class="rrow" [class.win]="r.chosen">
                <span class="rv">{{ r.via }}</span>
                <span class="rp">{{ r.path }}</span>
                <span class="re">{{ r.egress }}</span>
                <span class="ri" [class.lo]="r.chosen">{{ r.igp }}</span>
                <span class="rk">{{ r.chosen ? 'OK' : '' }}</span>
              </div>
            }
            @if (routeRows().length === 0) {
              <div class="empty">{{ t().noRoutes }}</div>
            }
            <div class="cols">
              @for (c of t().cols; track $index) { <div [innerHTML]="c"></div> }
            </div>
          </div>

          <div class="rules">
            <div class="rhead">{{ t().rulesHead }}</div>
            <div class="rline" [innerHTML]="t().rules[0]"></div>
            <div class="rline" [innerHTML]="t().rules[1]"></div>
            <div class="rline dim" [innerHTML]="t().rules[2]"></div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 330px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .as1box {
      position: absolute; left: 1.5%; top: 11%; width: 29%; height: 78%;
      border: 1.5px dashed var(--st-idle-line); border-radius: 14px; background: none;
    }
    .as1box span { position: absolute; top: -17px; left: 2px; white-space: nowrap; font-size: 0.6rem; color: var(--text-dim); font-weight: 700; }

    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s, stroke-width 0.3s; }
    .wires line.peer { stroke: var(--st-link); stroke-dasharray: 4 3; }
    .wires line.cust { stroke: var(--st-idle); }
    .wires line.igp { stroke: var(--st-link); }
    .wires line.hot { stroke: var(--st-act); stroke-width: 2.4; stroke-dasharray: none; }

    .llabel {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      font-size: 0.58rem; font-weight: 700; padding: 0 5px; border-radius: 6px;
      background: var(--w-stage); border: 1px solid var(--w-line); white-space: nowrap;
    }
    .llabel.peer, .llabel.cust, .llabel.igp { color: var(--text-dim); }
    .llabel.hot { color: var(--st-act-fg); border-color: var(--st-act); }

    .block {
      position: absolute; transform: translate(-50%, -50%); z-index: 4;
      font-size: 0.6rem; font-weight: 800; color: var(--st-dead-fg);
      background: var(--st-dead-bg); border: 1px dashed var(--st-dead); border-radius: 8px; padding: 2px 7px; white-space: nowrap;
    }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 58px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.78rem; color: var(--text); }
    .node small { font-size: 0.58rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.rtr { border-radius: 50%; min-width: 40px; height: 40px; justify-content: center; padding: 0; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.chosen { border-color: var(--st-ok); background: var(--st-ok-bg); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 5;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 4px 8px; font-family: Consolas, monospace; font-size: 0.64rem; color: var(--text); white-space: nowrap;
    }

    .side { width: 300px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .rrow { display: grid; grid-template-columns: 0.6fr 1.1fr 0.6fr 0.5fr 0.3fr; gap: 3px; font-family: Consolas, monospace; font-size: 0.66rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .rrow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.54rem; }
    .rrow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    .rrow.win { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .rv { color: var(--text); font-weight: 700; } .rp { color: var(--text-dim); } .re { color: var(--text); text-align: center; }
    .ri { color: var(--text-dim); text-align: center; } .ri.lo { color: var(--st-ok-fg); font-weight: 800; } .rk { color: var(--st-ok-fg); font-weight: 900; }
    .empty { color: var(--st-idle); font-style: italic; font-size: 0.72rem; padding: 6px; }
    .cols { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--w-line); display: flex; flex-direction: column; gap: 3px; font-size: 0.63rem; color: var(--text-dim); line-height: 1.4; }
    .cols ::ng-deep b { color: var(--text); font-family: Consolas, monospace; }

    .rules { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .rhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .rline { font-size: 0.68rem; color: var(--text); line-height: 1.5; margin-bottom: 3px; }
    .rline.dim { color: var(--text-dim); margin-top: 5px; border-top: 1px solid var(--w-line); padding-top: 5px; }
    .rline ::ng-deep b.g, .rline ::ng-deep b.o { color: var(--text); }
  `,
})
export class BgpDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly links = LINKS;
  readonly P = P;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 450 : 1200;
  }
  protected override stepDwell(): number {
    return 3200;
  }

  px(id: string): number {
    return P[id].x;
  }
  py(id: string): number {
    return P[id].y;
  }
  midX(l: Link): number {
    return (P[l.a].x + P[l.b].x) / 2;
  }
  midY(l: Link): number {
    return (P[l.a].y + P[l.b].y) / 2;
  }

  isPath(l: Link): boolean {
    const i = this.index();
    if (i < 0) return false;
    const on = this.finished() || STEPS[i].path;
    if (!on) return false;
    return PATH_LINKS.some(([a, b]) => (a === l.a && b === l.b) || (a === l.b && b === l.a));
  }

  showBlock(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].block;
  }

  chosen(id: string): boolean {
    const i = this.index();
    if (i < 0) return false;
    const on = this.finished() || STEPS[i].choose;
    return !!on && id === 'r1b';
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [] as { x: number; y: number; dy: number; text: string; color: string }[];
    const p = this.ease(this.progress());
    return STEPS[i].hops.map((h) => ({
      text: h.text,
      color: h.color ?? 'var(--st-act)',
      x: P[h.from].x + (P[h.to].x - P[h.from].x) * p,
      y: P[h.from].y + (P[h.to].y - P[h.from].y) * p,
      // clear of the node it reaches: above it in the upper half, below it in the lower one
      dy: P[h.to].y < 50 ? -44 : 44,
    }));
  });

  readonly routeRows = computed(() => {
    const i = this.index();
    if (i < 0) return [] as (RouteRow & { chosen: boolean })[];
    const fin = this.finished();
    const p = this.progress();
    const learned = new Set<string>();
    const upto = fin ? STEPS.length - 1 : i;
    for (let s = 0; s <= upto; s++) {
      const l = STEPS[s].learn;
      if (!l) continue;
      const reached = fin || s < i || (s === i && p >= 1);
      if (reached) learned.add(l === 'as2' ? 'AS2' : 'AS3');
    }
    const choosing = fin || (!!STEPS[i].choose && p >= 1);
    return ROUTES.filter((r) => learned.has(r.via)).map((r) => ({
      ...r,
      chosen: choosing && r.via === 'AS3',
    }));
  });

  active(id: string): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return STEPS[i].hops.some((h) => h.from === id || h.to === id);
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
