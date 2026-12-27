import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

type RId = string;

interface Beam {
  from: RId;
  to: RId;
}
interface FloodStep {
  has: RId[]; // routers que YA tienen el LSA al completar el paso
  beams: Beam[]; // flooding en curso
  msg: string;
  static?: boolean;
}
interface AreaStep {
  hi: string[]; // ids resaltados
  msg: string;
}

/* --- Vista 1: flooding de LSAs sobre una malla de 6 routers --- */
const FPOS: Record<RId, { x: number; y: number }> = {
  A: { x: 15, y: 30 }, B: { x: 50, y: 15 }, C: { x: 85, y: 30 },
  D: { x: 15, y: 78 }, E: { x: 50, y: 88 }, F: { x: 85, y: 78 },
};
const FLINKS: [RId, RId][] = [['A', 'B'], ['B', 'C'], ['A', 'D'], ['B', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'F']];
// costo de cada enlace (para el LSA de cada router)
const FCOST: Record<string, number> = {
  'A-B': 2, 'B-C': 3, 'A-D': 1, 'B-E': 4, 'C-F': 2, 'D-E': 2, 'E-F': 3,
};
function linkCost(a: RId, b: RId): number {
  return FCOST[a + '-' + b] ?? FCOST[b + '-' + a];
}
// LSDB: el LSA de cada router = sus enlaces (vecino:costo). Idéntica en todos tras el flooding.
interface Lsa { r: RId; links: { n: RId; c: number }[]; }
const LSDB: Lsa[] = ['A', 'B', 'C', 'D', 'E', 'F'].map((r) => ({
  r,
  links: FLINKS.filter(([a, b]) => a === r || b === r).map(([a, b]) => {
    const n = a === r ? b : a;
    return { n, c: linkCost(a, b) };
  }),
}));

const FLOOD: FloodStep[] = [
  {
    has: ['A'], beams: [], static: true,
    msg: 'OSPF es <strong>link-state</strong>: cada router describe SUS enlaces (a quién se conecta y con qué costo) en un <strong>LSA</strong> (Link-State Advertisement). El router <strong>A</strong> detecta un cambio y genera su LSA.',
  },
  {
    has: ['A', 'B', 'D'], beams: [{ from: 'A', to: 'B' }, { from: 'A', to: 'D' }],
    msg: 'A hace <strong>flooding confiable</strong>: manda su LSA a TODOS sus vecinos (B y D). "Confiable" = con reconocimiento, para que ninguno se lo pierda.',
  },
  {
    has: ['A', 'B', 'C', 'D', 'E'], beams: [{ from: 'B', to: 'C' }, { from: 'B', to: 'E' }, { from: 'D', to: 'E' }],
    msg: 'B y D reciben el LSA (nuevo para ellos) y lo <strong>re-flooden</strong> por todos sus enlaces MENOS por donde vino. El LSA se propaga como una ola por toda el área.',
  },
  {
    has: ['A', 'B', 'C', 'D', 'E', 'F'], beams: [{ from: 'C', to: 'F' }, { from: 'E', to: 'F' }],
    msg: 'C y E lo reciben y siguen floodeando. Si un router recibe un LSA que <strong>ya tiene</strong> (por número de secuencia), lo descarta → no hay bucles infinitos.',
  },
  {
    has: ['A', 'B', 'C', 'D', 'E', 'F'], beams: [], static: true,
    msg: '<strong>TODOS los routers del área tienen ahora el mapa COMPLETO</strong> (misma base de datos link-state). Cada uno corre <strong>Dijkstra</strong> localmente sobre ese mapa → su forwarding table. (El Dijkstra paso a paso está en el otro diagrama.)',
  },
];

/* --- Vista 2: jerarquía de áreas --- */
interface ANode {
  id: string;
  x: number;
  y: number;
  kind: 'backbone' | 'internal' | 'abr';
  area: string;
}
const ANODES: ANode[] = [
  { id: 'BB1', x: 40, y: 30, kind: 'backbone', area: '0' },
  { id: 'BB2', x: 60, y: 30, kind: 'backbone', area: '0' },
  { id: 'ABR1', x: 25, y: 55, kind: 'abr', area: '0/1' },
  { id: 'ABR2', x: 75, y: 55, kind: 'abr', area: '0/2' },
  { id: 'R1a', x: 12, y: 82, kind: 'internal', area: '1' },
  { id: 'R1b', x: 33, y: 85, kind: 'internal', area: '1' },
  { id: 'R2a', x: 67, y: 85, kind: 'internal', area: '2' },
  { id: 'R2b', x: 88, y: 82, kind: 'internal', area: '2' },
];
const ALINKS: [string, string][] = [
  ['BB1', 'BB2'], ['BB1', 'ABR1'], ['BB2', 'ABR2'],
  ['ABR1', 'R1a'], ['ABR1', 'R1b'], ['R1a', 'R1b'],
  ['ABR2', 'R2a'], ['ABR2', 'R2b'], ['R2a', 'R2b'],
];
const AREA_STEPS: AreaStep[] = [
  {
    hi: [],
    msg: 'En un AS grande, floodear TODO a TODOS no escala. OSPF usa <strong>jerarquía de áreas</strong>: se parte el AS en áreas, cada una corre su propio link-state <strong>por separado</strong>.',
  },
  {
    hi: ['BB1', 'BB2'],
    msg: 'El <strong>área 0 (backbone)</strong> es el corazón: todas las demás áreas se conectan a través de ella. El flooding de LSAs de un área <strong>NO sale</strong> de esa área.',
  },
  {
    hi: ['ABR1', 'ABR2'],
    msg: 'Los <strong>ABR (Area Border Routers)</strong> pertenecen a dos áreas: resumen la info de su área hacia el backbone y viceversa. Así un router del área 1 no necesita el mapa detallado del área 2.',
  },
  {
    hi: ['R1a', 'R1b', 'R2a', 'R2b'],
    msg: 'Los routers <strong>internos</strong> solo conocen a fondo su propia área; para salir, mandan hacia su ABR. <strong>El flooding y el Dijkstra quedan contenidos por área</strong> → escala a ASes enormes. Extras de OSPF: autenticación de LSAs y ECMP (repartir por caminos de igual costo).',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'OSPF: flooding de LSAs + jerarquía de áreas',
  caption: 'Cómo todos los routers arman el mismo mapa, y cómo las áreas hacen que eso escale.',
  floodBtn: 'Flooding de LSAs',
  areasBtn: 'Jerarquía de áreas',
  area: 'área',
  lsdbHead: 'Base de datos link-state (LSDB)',
  lsdbSub: 'El LSA de cada router = sus enlaces con su costo. Es el "mapa" de la red.',
  itsLinks: 'sus enlaces (vecino:costo)',
  lsdbDone: 'Los 6 routers terminan con <b>esta misma base</b> → cada uno corre <b>Dijkstra</b> sobre ella y arma su tabla de forwarding.',
  haveIt: 'Ya tienen el LSA de A:',
  lsdbFilling: 'Cada router difunde el suyo de la misma forma. Acá seguimos el de A.',
  floodSteps: FLOOD.map((s) => s.msg),
  areaSteps: AREA_STEPS.map((s) => s.msg),
  floodDone: '<strong>Todos con el mismo mapa</strong> → cada router corre Dijkstra y arma su tabla. Como cada uno calcula solo, un router que <strong>calcula mal</strong> solo daña su propia tabla (en DV el error se propaga). Pero un <strong>costo falso</strong> en su LSA sí les llega a todos. Probá la vista <strong>Jerarquía de áreas</strong>.',
  areasDone: '<strong>Áreas = OSPF escala</strong>: flooding y Dijkstra contenidos por área, ABRs resumiendo hacia el backbone (área 0). Es link-state con jerarquía: la razón por la que OSPF corre ASes enormes donde RIP (distance-vector, máx 15 saltos) no llega.',
  idle: 'Presioná Reproducir. En "Flooding" mirá el LSA propagarse hasta que TODOS lo tienen; en "Áreas", cómo se contiene por región.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'OSPF: LSA flooding + area hierarchy',
  caption: 'How every router builds the same map, and how areas make that scale.',
  floodBtn: 'LSA flooding',
  areasBtn: 'Area hierarchy',
  area: 'area',
  lsdbHead: 'Link-state database (LSDB)',
  lsdbSub: 'Each router’s LSA = its links with their cost. It is the "map" of the network.',
  itsLinks: 'its links (neighbor:cost)',
  lsdbDone: 'All 6 routers end up with <b>this same database</b> → each one runs <b>Dijkstra</b> on it and builds its forwarding table.',
  haveIt: 'These already have A’s LSA:',
  lsdbFilling: 'Each router floods its own in the same way. Here we follow A’s.',
  floodSteps: [
    'OSPF is <strong>link-state</strong>: each router describes ITS links (who it connects to and at what cost) in an <strong>LSA</strong> (Link-State Advertisement). Router <strong>A</strong> detects a change and generates its LSA.',
    'A does <strong>reliable flooding</strong>: it sends its LSA to ALL its neighbors (B and D). "Reliable" = acknowledged, so none of them misses it.',
    'B and D receive the LSA (new to them) and <strong>re-flood</strong> it on all their links EXCEPT the one it came from. The LSA spreads like a wave across the whole area.',
    'C and E receive it and keep flooding. If a router receives an LSA it <strong>already has</strong> (by sequence number), it discards it → no endless loops.',
    '<strong>EVERY router in the area now has the COMPLETE map</strong> (the same link-state database). Each one runs <strong>Dijkstra</strong> locally on that map → its forwarding table. (Step-by-step Dijkstra is in the other diagram.)',
  ],
  areaSteps: [
    'In a large AS, flooding EVERYTHING to EVERYONE doesn’t scale. OSPF uses an <strong>area hierarchy</strong>: the AS is split into areas, and each one runs its own link-state <strong>separately</strong>.',
    '<strong>Area 0 (the backbone)</strong> is the core: all other areas connect through it. An area’s LSA flooding <strong>does NOT leave</strong> that area.',
    '<strong>ABRs (Area Border Routers)</strong> belong to two areas: they summarize their area’s info towards the backbone and vice versa. That way a router in area 1 doesn’t need the detailed map of area 2.',
    '<strong>Internal</strong> routers only know their own area in depth; to get out, they send towards their ABR. <strong>Flooding and Dijkstra stay contained per area</strong> → it scales to huge ASes. OSPF extras: LSA authentication and ECMP (splitting over equal-cost paths).',
  ],
  floodDone: '<strong>Everyone has the same map</strong> → each router runs Dijkstra and builds its table. Since each one computes on its own, a router that <strong>computes wrongly</strong> only damages its own table (in DV the error propagates). But a <strong>false cost</strong> in its LSA does reach everyone. Try the <strong>Area hierarchy</strong> view.',
  areasDone: '<strong>Areas = OSPF scales</strong>: flooding and Dijkstra contained per area, ABRs summarizing towards the backbone (area 0). It is link-state with hierarchy: the reason OSPF runs huge ASes that RIP (distance-vector, max 15 hops) can’t reach.',
  idle: 'Press Play. In "Flooding", watch the LSA spread until EVERYONE has it; in "Areas", how it is contained per region.',
};

@Component({
  selector: 'app-ospf-detail',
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
            <button type="button" [class.on]="mode() === 'flood'" [attr.aria-pressed]="mode() === 'flood'" (click)="setMode('flood')">{{ t().floodBtn }}</button>
            <button type="button" [class.on]="mode() === 'areas'" [attr.aria-pressed]="mode() === 'areas'" (click)="setMode('areas')">{{ t().areasBtn }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
      <div class="canvas">
        <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
          @if (mode() === 'flood') {
            @for (l of flinks; track l[0] + l[1]) {
              <line [attr.x1]="fpos[l[0]].x" [attr.y1]="fpos[l[0]].y" [attr.x2]="fpos[l[1]].x" [attr.y2]="fpos[l[1]].y" class="wire" />
            }
            @for (b of beams(); track $index) {
              <line [attr.x1]="fpos[b.from].x" [attr.y1]="fpos[b.from].y" [attr.x2]="b.dx" [attr.y2]="b.dy" class="beam" />
            }
          } @else {
            @for (l of alinks; track l[0] + l[1]) {
              <line [attr.x1]="anodeById(l[0]).x" [attr.y1]="anodeById(l[0]).y" [attr.x2]="anodeById(l[1]).x" [attr.y2]="anodeById(l[1]).y" class="wire" />
            }
          }
        </svg>

        @if (mode() === 'areas') {
          <div class="arealbl bb">{{ t().area }} 0 · backbone</div>
          <div class="arealbl a1">{{ t().area }} 1</div>
          <div class="arealbl a2">{{ t().area }} 2</div>
        }

        @if (mode() === 'flood') {
          @for (l of flinks; track 'c' + l[0] + l[1]) {
            <div class="clabel" [style.left.%]="(fpos[l[0]].x + fpos[l[1]].x) / 2" [style.top.%]="(fpos[l[0]].y + fpos[l[1]].y) / 2">{{ costOf(l[0], l[1]) }}</div>
          }
          @for (r of frouters; track r) {
            <div class="rt" [class.has]="hasLsa(r)" [style.left.%]="fpos[r].x" [style.top.%]="fpos[r].y">
              <strong>{{ r }}</strong>
              @if (hasLsa(r)) { <span class="lsatag">LSA</span> }
            </div>
          }
          @for (b of progress() < 1 ? beams() : []; track 'd' + $index) {
            <div class="pkt" [style.left.%]="b.dx" [style.top.%]="b.dy"></div>
          }
        } @else {
          @for (n of anodes; track n.id) {
            <div class="rt" [class]="'k-' + n.kind" [class.hi]="areaHi(n.id)" [style.left.%]="n.x" [style.top.%]="n.y">
              <strong>{{ n.id }}</strong>
              @if (n.kind === 'abr') { <span class="abrtag">ABR</span> }
            </div>
          }
        }
      </div>

      @if (mode() === 'flood') {
        <div class="lsdb">
          <div class="lhead">{{ t().lsdbHead }}</div>
          <div class="lsub">{{ t().lsdbSub }}</div>
          <div class="lrow lh"><span>router</span><span>{{ t().itsLinks }}</span></div>
          @for (e of lsdb; track e.r) {
            <div class="lrow" [class.act]="e.r === 'A' && index() >= 0 && !hasLsa('F')" [class.on]="e.r === 'A' && hasLsa('F')">
              <span class="lr">{{ e.r }}</span>
              <span class="ll">
                @for (k of e.links; track k.n) { <span class="lk">{{ k.n }}:{{ k.c }}</span> }
              </span>
            </div>
          }
          <div class="lsub who">{{ t().haveIt }}</div>
          <div class="ll">
            @for (r of frouters; track r) { <span class="chip" [class.ok]="hasLsa(r)">{{ r }}</span> }
          </div>
          <div class="lnote" [class.done]="hasLsa('F')" [innerHTML]="hasLsa('F') ? t().lsdbDone : t().lsdbFilling"></div>
        </div>
      }
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas { position: relative; flex: 1; min-width: 0; min-height: 330px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }

    .lsdb { width: 250px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; align-self: flex-start; }
    .lhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 0; }
    .lsub { font-size: 0.64rem; color: var(--text-dim); margin: 3px 0 8px; line-height: 1.35; }
    .lsub.who { margin: 10px 0 5px; }
    .lrow { display: grid; grid-template-columns: 0.5fr 1.5fr; gap: 4px; align-items: center; padding: 4px 6px; border-radius: 6px; margin-bottom: 3px; }
    .lrow.lh { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.52rem; margin-bottom: 5px; }
    .lrow:not(.lh) { background: var(--w-stage); border: 1px solid var(--w-line); transition: background 0.3s, border-color 0.3s; }
    .lrow.act { background: var(--st-act-bg); border-color: var(--st-act); }
    .lrow.on { background: var(--st-ok-bg); border-color: var(--st-ok); }
    .lr { font-family: Consolas, monospace; font-weight: 800; font-size: 0.85rem; color: var(--text); text-align: center; }
    .ll { display: flex; flex-wrap: wrap; gap: 3px; }
    .lk { font-family: Consolas, monospace; font-size: 0.62rem; font-weight: 700; color: var(--text); background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 4px; padding: 1px 5px; }
    .lnote { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--w-line); font-size: 0.64rem; color: var(--text-dim); line-height: 1.4; }
    .lnote ::ng-deep b { color: var(--text); } .lnote.done { color: var(--st-ok-fg); } .lnote.done ::ng-deep b { color: var(--st-ok-fg); }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .beam { stroke: var(--st-act); stroke-width: 1.1; vector-effect: non-scaling-stroke; opacity: 0.7; }

    .rt { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; gap: 2px; background: var(--w-card); border: 2px solid var(--st-idle-line); border-radius: 10px; padding: 7px 11px; min-width: 40px; transition: background 0.3s, border-color 0.3s, box-shadow 0.3s; }
    .rt strong { font-size: 0.85rem; color: var(--text); }
    .rt.has { background: var(--st-ok-bg); border-color: var(--st-ok); }
    .lsatag { font-size: 0.54rem; font-weight: 800; color: var(--st-ok-fg); }
    .rt.k-abr { border-style: double; border-width: 3px; }
    .rt.hi { border-color: var(--st-act); background: var(--st-act-bg); }
    .abrtag { font-size: 0.52rem; font-weight: 800; color: var(--text-dim); }
    .pkt { position: absolute; transform: translate(-50%,-50%); z-index: 4; width: 12px; height: 12px; border-radius: 50%; background: var(--st-act); }
    .clabel { position: absolute; transform: translate(-50%,-50%); z-index: 2; font-family: Consolas, monospace; font-size: 0.6rem; font-weight: 700; color: var(--text-dim); background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 5px; padding: 0 4px; }

    .arealbl { position: absolute; z-index: 1; font-size: 0.66rem; font-weight: 700; padding: 2px 8px; border-radius: 8px; }
    .arealbl { color: var(--st-idle); border: 1px solid var(--st-idle-line); }
    .arealbl.bb { left: 50%; top: 8%; transform: translateX(-50%); }
    .arealbl.a1 { left: 6%; bottom: 5%; }
    .arealbl.a2 { right: 6%; bottom: 5%; }

    @media (max-width: 760px) { .board { flex-direction: column; } .lsdb { width: 100%; } }
  `,
})
export class OspfDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'flood' | 'areas'>('flood');
  readonly steps = computed<(FloodStep | AreaStep)[]>(() => (this.mode() === 'flood' ? FLOOD : AREA_STEPS));

  readonly fpos = FPOS;
  readonly flinks = FLINKS;
  readonly frouters: RId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  readonly anodes = ANODES;
  readonly alinks = ALINKS;
  readonly lsdb = LSDB;

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    if (this.mode() === 'areas') return 500;
    return (FLOOD[i] as FloodStep).static ? 500 : 1400;
  }
  protected override stepDwell(): number {
    return 3800;
  }

  setMode(m: 'flood' | 'areas'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  anodeById(id: string): ANode {
    return ANODES.find((n) => n.id === id)!;
  }

  costOf(a: RId, b: RId): number {
    return linkCost(a, b);
  }

  hasLsa(r: RId): boolean {
    if (this.mode() !== 'flood') return false;
    const i = this.index();
    if (i < 0) return r === 'A' ? false : false;
    if (this.finished()) return true;
    const cur = FLOOD[i];
    // ya lo tiene si estaba en el "has" del paso anterior; el del paso actual aparece al completar
    const prevHas = i > 0 ? (FLOOD[i - 1] as FloodStep).has : ['A'];
    const has = this.progress() >= 0.9 ? cur.has : prevHas;
    return has.includes(r);
  }

  areaHi(id: string): boolean {
    if (this.mode() !== 'areas') return false;
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return (AREA_STEPS[i].hi ?? []).includes(id);
  }

  readonly beams = computed(() => {
    if (this.mode() !== 'flood') return [];
    const i = this.index();
    if (i < 0 || this.finished()) return [];
    const cur = FLOOD[i];
    if (cur.static || !cur.beams.length) return [];
    const p = this.ease(this.progress());
    return cur.beams.map((b) => ({
      from: b.from,
      dx: FPOS[b.from].x + (FPOS[b.to].x - FPOS[b.from].x) * p,
      dy: FPOS[b.from].y + (FPOS[b.to].y - FPOS[b.from].y) * p,
    }));
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    const flood = this.mode() === 'flood';
    if (this.finished()) return flood ? t.floodDone : t.areasDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (flood ? t.floodSteps : t.areaSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
