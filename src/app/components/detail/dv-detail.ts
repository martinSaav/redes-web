import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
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

interface Row {
  ev: string;
  dy: string;
  dyVia: string;
  dz: string;
  dzVia: string;
  loop?: boolean;
  dots?: boolean;
}

interface DvStep {
  card?: { from: Pos; to: Pos; text: string; color?: string };
  static?: boolean;
  msg: string;
  rows: number; // filas de tabla visibles al completar
  costLabel: string; // etiqueta actual del enlace x-y
  costFlash?: boolean;
  loop?: boolean; // loop de ruteo activo entre y↔z
  poison?: boolean;
}

const X: Pos = { x: 12, y: 32 };
const Y: Pos = { x: 50, y: 32 };
const Z: Pos = { x: 88, y: 32 };

const GOOD_ROWS: Row[] = [
  { ev: 'inicio', dy: '4', dyVia: 'x', dz: '5', dzVia: 'y' },
  { ev: 'c(x,y)=1', dy: '1', dyVia: 'x', dz: '5', dzVia: 'y' },
  { ev: 'y→z', dy: '1', dyVia: 'x', dz: '2', dzVia: 'y' },
];

const GOOD_STEPS: DvStep[] = [
  {
    static: true, rows: 1, costLabel: '4',
    msg: 'Estado <strong>convergido</strong>: c(x,y)=4, c(y,z)=1, c(x,z)=50. Entonces D<sub>y</sub>(x)=4 (directo) y D<sub>z</sub>(x)=5 (vía y). Cada nodo solo conoce a sus vecinos y sus vectores.',
  },
  {
    static: true, rows: 1, costLabel: '4 → 1', costFlash: true,
    msg: '<strong>Buena noticia</strong>: el enlace x–y mejora de 4 a <strong>1</strong>. y lo detecta al instante (es SU enlace).',
  },
  {
    static: true, rows: 2, costLabel: '1',
    msg: 'y recalcula con Bellman-Ford: D<sub>y</sub>(x) = min( c(y,x)+0, c(y,z)+D<sub>z</sub>(x) ) = min(<strong>1</strong>, 1+5) = <strong>1</strong>. Cambió → le manda su vector a sus vecinos.',
  },
  {
    card: { from: Y, to: Z, text: 'vector: Dy(x)=1', color: 'var(--st-ok)' }, rows: 2, costLabel: '1',
    msg: 'El vector viaja a z…',
  },
  {
    static: true, rows: 3, costLabel: '1',
    msg: 'z recalcula: D<sub>z</sub>(x) = min( c(z,x)=50, c(z,y)+D<sub>y</sub>(x) = 1+1 ) = <strong>2</strong>. Nada más cambia → <strong>convergió en 2 intercambios</strong>.',
  },
];

const BAD_ROWS: Row[] = [
  { ev: 'inicio', dy: '4', dyVia: 'x', dz: '5', dzVia: 'y' },
  { ev: 'c(x,y)=60', dy: '6', dyVia: 'z', dz: '5', dzVia: 'y', loop: true },
  { ev: 'y→z', dy: '6', dyVia: 'z', dz: '7', dzVia: 'y', loop: true },
  { ev: 'z→y', dy: '8', dyVia: 'z', dz: '7', dzVia: 'y', loop: true },
  { ev: '… de a 1 …', dy: '⋮', dyVia: '', dz: '⋮', dzVia: '', dots: true },
  { ev: 'al estabilizarse', dy: '51', dyVia: 'z', dz: '50', dzVia: 'x (directo)' },
];

const BAD_STEPS: DvStep[] = [
  {
    static: true, rows: 1, costLabel: '4',
    msg: 'Mismo estado convergido: D<sub>y</sub>(x)=4 (directo), D<sub>z</sub>(x)=5 (vía y). Ahora la <strong>mala noticia</strong>…',
  },
  {
    static: true, rows: 1, costLabel: '4 → 60', costFlash: true,
    msg: 'El enlace x–y <strong>empeora de 4 a 60</strong>. y tiene que recalcular su camino a x.',
  },
  {
    static: true, rows: 2, costLabel: '60', loop: true,
    msg: 'y: D<sub>y</sub>(x) = min( 60, c(y,z)+D<sub>z</sub>(x) = 1+5 = <strong>6</strong> ) → ¡elige <strong>VÍA Z</strong>! El problema: ese "5" de z es información <strong>VIEJA</strong>. El camino de z pasaba POR y. Se armó un <strong>loop de ruteo</strong>: los paquetes hacia x rebotan entre y y z.',
  },
  {
    card: { from: Y, to: Z, text: 'vector: Dy(x)=6', color: 'var(--st-dead)' }, rows: 2, costLabel: '60', loop: true,
    msg: 'y anuncia su nuevo vector (6) a z…',
  },
  {
    static: true, rows: 3, costLabel: '60', loop: true,
    msg: 'z recalcula: D<sub>z</sub>(x) = min( 50, 1+6 ) = <strong>7</strong> (sigue vía y). Todavía no le conviene su enlace directo de 50.',
  },
  {
    card: { from: Z, to: Y, text: 'vector: Dz(x)=7', color: 'var(--st-dead)' }, rows: 4, costLabel: '60', loop: true,
    msg: 'z anuncia; y recalcula: min(60, 1+7) = <strong>8</strong>. ¿Ves el patrón? Suben <strong>de a 1</strong>, intercambio tras intercambio…',
  },
  {
    static: true, rows: 6, costLabel: '60',
    msg: '<strong>Count-to-infinity</strong>: hacen falta <strong>~44 intercambios</strong> hasta que D<sub>z</sub>(x) alcanza 50 y a z por fin le conviene su enlace <strong>directo</strong>. Recién ahí y toma min(60, 1+50)=51 vía z, y se deshace el loop. Por eso <strong>RIP define 16 = ∞</strong>: acota el daño.',
  },
  {
    static: true, rows: 1, costLabel: '60', poison: true,
    msg: '<strong>Poisoned reverse</strong>. Volvamos al principio: como z rutea hacia x A TRAVÉS de y, le miente a y: "D<sub>z</sub>(x) = <strong>∞</strong>". Con eso, en el paso del desastre y habría hecho min(60, 1+∞) = <strong>60 directo</strong>, sin loop. Resuelve loops de <strong>2 nodos</strong>: los de 3 o más siguen siendo posibles.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Distance-Vector: buenas noticias rápidas, malas noticias lentas',
  caption: 'Bellman-Ford con información de segunda mano, y el famoso count-to-infinity.',
  goodBtn: 'Buena noticia',
  badBtn: 'Mala noticia',
  loop: 'loop: los paquetes a x rebotan y ↔ z',
  poison: 'z → y: "Dz(x) = ∞" (mentira piadosa)',
  dest: 'destino',
  tableHead: 'Distancias hacia x, intercambio a intercambio',
  event: 'evento',
  via: 'vía',
  note: '<b>La raíz del problema</b>: cada nodo confía en distancias <b>de segunda mano</b> sin saber POR DÓNDE pasan. Dijkstra no sufre esto: cada nodo tiene el mapa completo (a cambio de floodear LSAs).',
  words: {} as Record<string, string>,
  goodSteps: GOOD_STEPS.map((s) => s.msg),
  badSteps: BAD_STEPS.map((s) => s.msg),
  goodDone: '<strong>Buenas noticias, rápido</strong>: la mejora se propagó en 2 intercambios. Probá el modo "Mala noticia" para ver el lado oscuro.',
  badDone: '<strong>La asimetría de DV</strong>: mejoras en pocos intercambios, empeoramientos contando hasta el infinito (44 acá). Mitigación: <strong>poisoned reverse</strong> (loops de 2) y el <strong>16 = ∞</strong> de RIP. La cura de fondo es link-state: mapa completo, sin información de segunda mano.',
  goodIdle: 'Presioná Reproducir: el enlace x–y mejora y la noticia vuela.',
  badIdle: 'Presioná Reproducir: el enlace x–y va a empeorar y vas a ver a y y z engañarse mutuamente, contando de a 1.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Distance-vector: good news travels fast, bad news travels slow',
  caption: 'Bellman-Ford with second-hand information, and the famous count-to-infinity.',
  goodBtn: 'Good news',
  badBtn: 'Bad news',
  loop: 'loop: packets to x bounce y ↔ z',
  poison: 'z → y: "Dz(x) = ∞" (a white lie)',
  dest: 'destination',
  tableHead: 'Distances to x, exchange by exchange',
  event: 'event',
  via: 'via',
  note: '<b>The root of the problem</b>: each node trusts <b>second-hand</b> distances without knowing WHICH WAY they go. Dijkstra doesn’t suffer from this: every node has the complete map (at the price of flooding LSAs).',
  words: {
    inicio: 'start',
    '… de a 1 …': '… one by one …',
    'al estabilizarse': 'once settled',
    'x (directo)': 'x (direct)',
  },
  goodSteps: [
    '<strong>Converged</strong> state: c(x,y)=4, c(y,z)=1, c(x,z)=50. So D<sub>y</sub>(x)=4 (direct) and D<sub>z</sub>(x)=5 (via y). Each node only knows its neighbors and their vectors.',
    '<strong>Good news</strong>: the x–y link improves from 4 to <strong>1</strong>. y detects it immediately (it’s ITS link).',
    'y recomputes with Bellman-Ford: D<sub>y</sub>(x) = min( c(y,x)+0, c(y,z)+D<sub>z</sub>(x) ) = min(<strong>1</strong>, 1+5) = <strong>1</strong>. It changed → it sends its vector to its neighbors.',
    'The vector travels to z…',
    'z recomputes: D<sub>z</sub>(x) = min( c(z,x)=50, c(z,y)+D<sub>y</sub>(x) = 1+1 ) = <strong>2</strong>. Nothing else changes → <strong>converged in 2 exchanges</strong>.',
  ],
  badSteps: [
    'Same converged state: D<sub>y</sub>(x)=4 (direct), D<sub>z</sub>(x)=5 (via y). Now the <strong>bad news</strong>…',
    'The x–y link <strong>gets worse, from 4 to 60</strong>. y has to recompute its path to x.',
    'y: D<sub>y</sub>(x) = min( 60, c(y,z)+D<sub>z</sub>(x) = 1+5 = <strong>6</strong> ) → it picks <strong>VIA Z</strong>! The problem: that "5" from z is <strong>STALE</strong> information. Z’s path went THROUGH y. A <strong>routing loop</strong> has formed: packets to x bounce between y and z.',
    'y advertises its new vector (6) to z…',
    'z recomputes: D<sub>z</sub>(x) = min( 50, 1+6 ) = <strong>7</strong> (still via y). Its direct link of 50 isn’t worth it yet.',
    'z advertises; y recomputes: min(60, 1+7) = <strong>8</strong>. See the pattern? They go up <strong>by 1</strong>, exchange after exchange…',
    '<strong>Count-to-infinity</strong>: it takes <strong>~44 exchanges</strong> until D<sub>z</sub>(x) reaches 50 and z finally prefers its <strong>direct</strong> link. Only then does y take min(60, 1+50)=51 via z, and the loop is undone. That’s why <strong>RIP defines 16 = ∞</strong>: it bounds the damage.',
    '<strong>Poisoned reverse</strong>. Back to the start: since z routes to x THROUGH y, it lies to y: "D<sub>z</sub>(x) = <strong>∞</strong>". With that, at the disaster step y would have computed min(60, 1+∞) = <strong>60 direct</strong>, with no loop. It solves <strong>2-node</strong> loops: loops of 3 or more are still possible.',
  ],
  goodDone: '<strong>Good news, fast</strong>: the improvement propagated in 2 exchanges. Try the "Bad news" mode to see the dark side.',
  badDone: '<strong>DV’s asymmetry</strong>: improvements in a few exchanges, deteriorations counting to infinity (44 here). Mitigations: <strong>poisoned reverse</strong> (2-node loops) and RIP’s <strong>16 = ∞</strong>. The real cure is link-state: a complete map, no second-hand information.',
  goodIdle: 'Press Play: the x–y link improves and the news flies.',
  badIdle: 'Press Play: the x–y link is about to get worse, and you’ll see y and z fool each other, counting up by 1.',
};

@Component({
  selector: 'app-dv-detail',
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
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'good'" [attr.aria-pressed]="mode() === 'good'" (click)="setMode('good')">{{ t().goodBtn }}</button>
            <button type="button" [class.on]="mode() === 'bad'" [attr.aria-pressed]="mode() === 'bad'" (click)="setMode('bad')">{{ t().badBtn }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="x.x" [attr.y1]="x.y" [attr.x2]="y.x" [attr.y2]="y.y" [class.flash]="costFlash()" />
            <line [attr.x1]="y.x" [attr.y1]="y.y" [attr.x2]="z.x" [attr.y2]="z.y" [class.looping]="loopOn()" />
            <path [attr.d]="arcPath" fill="none" class="arc" />
          </svg>

          <div class="wlabel" [class.flash]="costFlash()" [style.left.%]="(x.x + y.x) / 2" [style.top.%]="x.y - 9">
            c(x,y) = {{ costLabel() }}
          </div>
          <div class="wlabel" [style.left.%]="(y.x + z.x) / 2" [style.top.%]="y.y - 9">c(y,z) = 1</div>
          <div class="wlabel" [style.left.%]="50" [style.top.%]="86">c(x,z) = 50</div>

          @if (loopOn()) {
            <div class="loopbadge" [style.left.%]="(y.x + z.x) / 2" [style.top.%]="y.y + 13">
              {{ t().loop }}
            </div>
          }
          @if (poisonOn()) {
            <div class="poison" [style.left.%]="(y.x + z.x) / 2" [style.top.%]="y.y + 13">
              {{ t().poison }}
            </div>
          }

          <div class="gnode nx" [style.left.%]="x.x" [style.top.%]="x.y"><span class="nid">x</span><span class="nsub">{{ t().dest }}</span></div>
          <div class="gnode" [style.left.%]="y.x" [style.top.%]="y.y"><span class="nid">y</span><span class="nsub">Dy(x)={{ curDy() }}</span></div>
          <div class="gnode" [style.left.%]="z.x" [style.top.%]="z.y"><span class="nid">z</span><span class="nsub">Dz(x)={{ curDz() }}</span></div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().tableHead }}</div>
            <div class="trow th"><span>{{ t().event }}</span><span>Dy(x)</span><span>{{ t().via }}</span><span>Dz(x)</span><span>{{ t().via }}</span></div>
            @for (r of visRows(); track $index) {
              <div class="trow" [class.looprow]="r.loop" [class.dotsrow]="r.dots">
                <span class="ev">{{ word(r.ev) }}</span>
                <span class="dv">{{ r.dy }}</span><span class="via">{{ r.dyVia }}</span>
                <span class="dv">{{ r.dz }}</span><span class="via">{{ word(r.dzVia) }}</span>
              </div>
            }
          </div>
          <div class="note" [innerHTML]="t().note"></div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 280px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s; }
    .wires line.flash { stroke: var(--st-act); stroke-width: 2.4; }
    .wires line.looping { stroke: var(--st-dead); stroke-width: 2.4; stroke-dasharray: 4 3; }
    .wires .arc { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; stroke-dasharray: 4 3; }

    .wlabel {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      font-size: 0.66rem; font-weight: 700; color: var(--text-dim); font-family: Consolas, monospace;
      background: var(--w-stage); padding: 1px 7px; border-radius: 7px; border: 1px solid var(--w-line); white-space: nowrap;
      transition: color 0.3s, border-color 0.3s;
    }
    .wlabel.flash { color: var(--st-act-fg); border-color: var(--st-act); }

    .loopbadge, .poison {
      position: absolute; transform: translate(-50%, -50%); z-index: 4;
      font-size: 0.62rem; font-weight: 800; border-radius: 8px; padding: 3px 9px; white-space: nowrap;
    }
    .loopbadge { color: var(--st-dead-fg); background: var(--st-dead-bg); border: 1px dashed var(--st-dead); animation: buzz 0.5s linear infinite; }
    .poison { color: var(--st-ok-fg); background: var(--st-ok-bg); border: 1px solid var(--st-ok); }
    @keyframes buzz { 50% { opacity: 0.55; } }

    .gnode {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      width: 56px; height: 56px; border-radius: 50%;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: var(--w-card); border: 2px solid var(--st-idle-line);
    }
    .gnode.nx { border-width: 3px; }
    .nid { font-size: 1rem; font-weight: 800; color: var(--text); line-height: 1; }
    .nsub { font-size: 0.56rem; font-family: Consolas, monospace; color: var(--text); margin-top: 2px; }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 5;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 4px 8px; font-family: Consolas, monospace; font-size: 0.64rem; color: var(--text); white-space: nowrap;
    }

    .side { width: 320px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 1.2fr 0.6fr 0.9fr 0.6fr 1fr; gap: 3px; font-family: Consolas, monospace; font-size: 0.64rem; padding: 4px 6px; border-radius: 6px; align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.54rem; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    .trow.looprow { border-color: var(--st-dead); border-style: dashed; }
    .trow.dotsrow { opacity: 0.6; text-align: center; }
    .ev { color: var(--text-dim); } .dv { color: var(--text); font-weight: 800; text-align: center; } .via { color: var(--text-dim); }
    .note { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; font-size: 0.7rem; color: var(--text-dim); line-height: 1.6; }
    .note ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) {
      .board { flex-direction: column; }
      .side { width: 100%; }
    }
  `,
})
export class DvDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly x = X;
  readonly y = Y;
  readonly z = Z;
  // x-z arc along the bottom
  readonly arcPath = `M ${X.x} ${X.y + 6} Q 50 95 ${Z.x} ${Z.y + 6}`;

  readonly mode = signal<'good' | 'bad'>('bad');
  readonly steps = computed(() => (this.mode() === 'good' ? GOOD_STEPS : BAD_STEPS));
  private rowsData = computed(() => (this.mode() === 'good' ? GOOD_ROWS : BAD_ROWS));

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    return this.steps()[i].static ? 500 : 1200;
  }
  protected override stepDwell(): number {
    return 3400;
  }

  setMode(m: 'good' | 'bad'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const c = this.steps()[i].card;
    if (!c) return null;
    const p = this.ease(this.progress());
    return {
      text: c.text,
      color: c.color ?? 'var(--st-act)',
      x: c.from.x + (c.to.x - c.from.x) * p,
      y: c.from.y + (c.to.y - c.from.y) * p,
    };
  });

  private rowCount = computed(() => {
    const i = this.index();
    if (i < 0) return 0;
    if (this.finished()) return this.rowsData().length;
    const cur = this.steps()[i].rows;
    const prev = i > 0 ? this.steps()[i - 1].rows : 0;
    return this.progress() >= 1 ? cur : prev;
  });

  readonly visRows = computed(() => this.rowsData().slice(0, this.rowCount()));

  curDy(): string {
    const r = this.visRows();
    for (let i = r.length - 1; i >= 0; i--) if (!r[i].dots) return r[i].dy;
    return '4';
  }
  curDz(): string {
    const r = this.visRows();
    for (let i = r.length - 1; i >= 0; i--) if (!r[i].dots) return r[i].dz;
    return '5';
  }

  costLabel(): string {
    const i = this.index();
    if (i < 0) return this.mode() === 'good' ? '4' : '4';
    if (this.finished()) return this.steps()[this.steps().length - 1].costLabel;
    return this.steps()[i].costLabel;
  }
  costFlash(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!this.steps()[i].costFlash && this.progress() >= 1;
  }
  loopOn(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!this.steps()[i].loop;
  }
  poisonOn(): boolean {
    const i = this.index();
    if (i < 0) return false;
    if (this.finished()) return this.mode() === 'bad';
    return !!this.steps()[i].poison && this.progress() >= 1;
  }

  word(s: string): string {
    return this.t().words[s] ?? s;
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const good = this.mode() === 'good';
    if (this.finished()) return good ? t.goodDone : t.badDone;
    const i = this.index();
    if (i < 0) return good ? t.goodIdle : t.badIdle;
    return (good ? t.goodSteps : t.badSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
