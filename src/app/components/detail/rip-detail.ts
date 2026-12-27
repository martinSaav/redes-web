import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

interface RipRow {
  dst: string; // subred destino
  next: string; // próximo router
  hops: number; // saltos (métrica RIP)
}

interface RipStep {
  table: RipRow[]; // tabla de ruteo de D al completar el paso
  advFrom?: string; // router que manda el advertisement
  advRows?: { dst: string; hops: number }[]; // vector anunciado
  changed?: string[]; // subredes que cambian (resaltar)
  msg: string;
  static?: boolean;
}

/* Ejemplo estilo Kurose (Fig. 5.7/5.8): router D recibe un advertisement de A y actualiza su tabla RIP.
   La métrica de RIP son SALTOS (hops), máximo 15 (16 = ∞ = inalcanzable). */
const STEPS: RipStep[] = [
  {
    static: true,
    table: [
      { dst: 'w', next: 'A', hops: 2 },
      { dst: 'y', next: 'B', hops: 2 },
      { dst: 'z', next: 'B', hops: 7 },
      { dst: 'x', next: '-', hops: 1 },
    ],
    msg: 'RIP es <strong>distance-vector</strong> y su métrica son <strong>SALTOS</strong> (hops). Cada router tiene una <strong>tabla de ruteo</strong>: por cada subred destino, cuál es el <strong>próximo router</strong> y a cuántos saltos está. Esta es la tabla del router <strong>D</strong>.',
  },
  {
    static: false,
    advFrom: 'A',
    advRows: [
      { dst: 'z', hops: 4 },
      { dst: 'w', hops: 1 },
      { dst: 'x', hops: 1 },
    ],
    table: [
      { dst: 'w', next: 'A', hops: 2 },
      { dst: 'y', next: 'B', hops: 2 },
      { dst: 'z', next: 'B', hops: 7 },
      { dst: 'x', next: '-', hops: 1 },
    ],
    msg: 'Cada <strong>~30 segundos</strong>, los vecinos intercambian su vector de distancias. Llega un <strong>advertisement del vecino A</strong>: "yo llego a z en 4 saltos, a w en 1, a x en 1". D lo va a procesar.',
  },
  {
    static: true,
    table: [
      { dst: 'w', next: 'A', hops: 2 },
      { dst: 'y', next: 'B', hops: 2 },
      { dst: 'z', next: 'A', hops: 5 },
      { dst: 'x', next: '-', hops: 1 },
    ],
    changed: ['z'],
    msg: 'D suma <strong>+1</strong> (el salto hasta A) a cada distancia anunciada. Para <strong>z</strong>: vía A serían 4+1 = <strong>5 saltos</strong>, MEJOR que los 7 que tenía vía B → <strong>actualiza</strong>: z ahora vía A, 5 saltos. (Para w y x no mejora, quedan igual.)',
  },
  {
    static: true,
    table: [
      { dst: 'w', next: 'A', hops: 2 },
      { dst: 'y', next: 'B', hops: 2 },
      { dst: 'z', next: 'A', hops: 5 },
      { dst: 'x', next: '-', hops: 1 },
    ],
    msg: 'Y D reanuncia SU tabla actualizada a sus vecinos. Detalle clave de RIP: el máximo es <strong>15 saltos</strong>. <strong>16 = ∞ = inalcanzable</strong>. Eso limita RIP a redes chicas… pero también <strong>acota el daño</strong> del count-to-infinity.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'RIP: la tabla de ruteo y el intercambio de vectores',
  caption: 'Métrica = saltos. Un advertisement del vecino, +1 salto, y la tabla se actualiza si cambia el mejor camino.',
  neighbor: 'vecino',
  ourRouter: 'nuestro router',
  subnets: 'subredes',
  advFromA: 'advertisement de A',
  hops: 'saltos',
  tableHead: 'Tabla de ruteo de D',
  cols: ['subred destino', 'próximo router', 'saltos'],
  foot: 'métrica = <b>saltos</b> · máx <b>15</b> (<b>16 = ∞</b>) · vectores cada <b>~30 s</b> · Bellman-Ford: dist = mínimo, entre los vecinos, de (1 + anunciada)',
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Así trabaja RIP</strong>: tabla (subred / próximo router / saltos), vectores cada 30 s, Bellman-Ford con +1 por salto. Simple pero converge lento y con tope de 15 → cosa de redes chicas. Su primo link-state, <strong>OSPF</strong>, escala mucho más (está en los otros diagramas).',
  idle: 'Presioná Reproducir: mirá la tabla de ruteo de D y cómo cambia cuando llega el vector del vecino A.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'RIP: the routing table and the vector exchange',
  caption: 'Metric = hops. An advertisement from the neighbor, +1 hop, and the table is updated if the best path changes.',
  neighbor: 'neighbor',
  ourRouter: 'our router',
  subnets: 'subnets',
  advFromA: 'advertisement from A',
  hops: 'hops',
  tableHead: 'D’s routing table',
  cols: ['destination subnet', 'next router', 'hops'],
  foot: 'metric = <b>hops</b> · max <b>15</b> (<b>16 = ∞</b>) · vectors every <b>~30 s</b> · Bellman-Ford: dist = minimum, over the neighbors, of (1 + advertised)',
  steps: [
    'RIP is <strong>distance-vector</strong> and its metric is <strong>HOPS</strong>. Each router has a <strong>routing table</strong>: for every destination subnet, which is the <strong>next router</strong> and how many hops away it is. This is router <strong>D</strong>’s table.',
    'Every <strong>~30 seconds</strong>, neighbors exchange their distance vectors. An <strong>advertisement from neighbor A</strong> arrives: "I reach z in 4 hops, w in 1, x in 1". D is about to process it.',
    'D adds <strong>+1</strong> (the hop to A) to every advertised distance. For <strong>z</strong>: via A it would be 4+1 = <strong>5 hops</strong>, BETTER than the 7 it had via B → it <strong>updates</strong>: z now via A, 5 hops. (For w and x there’s no improvement, they stay the same.)',
    'And D re-advertises ITS updated table to its neighbors. A key RIP detail: the maximum is <strong>15 hops</strong>. <strong>16 = ∞ = unreachable</strong>. That limits RIP to small networks… but it also <strong>bounds the damage</strong> of count-to-infinity.',
  ],
  done: '<strong>That’s how RIP works</strong>: a table (subnet / next router / hops), vectors every 30 s, Bellman-Ford with +1 per hop. Simple, but it converges slowly and caps at 15 → a small-network thing. Its link-state cousin, <strong>OSPF</strong>, scales much better (it’s in the other diagrams).',
  idle: 'Press Play: look at D’s routing table and how it changes when the vector from neighbor A arrives.',
};

@Component({
  selector: 'app-rip-detail',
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
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board with-panel">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="18" y1="30" x2="18" y2="72" class="wire" />
            <line x1="18" y1="72" x2="80" y2="72" class="wire" />
            <line x1="80" y1="72" x2="80" y2="30" class="wire" />
          </svg>
          <div class="rt a" [class.sending]="sending()" style="left:18%; top:30%"><strong>A</strong><small>{{ t().neighbor }}</small></div>
          <div class="rt b" style="left:80%; top:30%"><strong>B</strong><small>{{ t().neighbor }}</small></div>
          <div class="rt d" style="left:18%; top:72%"><strong>D</strong><small>{{ t().ourRouter }}</small></div>
          <div class="net" style="left:80%; top:72%">{{ t().subnets }}<br>w · x · y · z</div>

          @if (adv(); as a) {
            <div class="advcard" [style.left.%]="a.x" [style.top.%]="a.y">
              <div class="ah">{{ t().advFromA }}</div>
              @for (r of a.rows; track r.dst) {
                <div class="ar"><span>{{ r.dst }}</span><span class="ah2">{{ r.hops }} {{ t().hops }}</span></div>
              }
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().tableHead }}</div>
            <div class="trow th"><span>{{ t().cols[0] }}</span><span>{{ t().cols[1] }}</span><span>{{ t().cols[2] }}</span></div>
            @for (r of tableRows(); track r.dst) {
              <div class="trow" [class.chg]="r.changed">
                <span class="dst">{{ r.dst }}</span>
                <span class="next">{{ r.next }}</span>
                <span class="hops">{{ r.hops }}</span>
              </div>
            }
            <div class="tfoot" [innerHTML]="t().foot"></div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas { position: relative; flex: 1; min-width: 0; min-height: 230px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .rt { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; background: var(--w-card); border: 2px solid var(--st-idle-line); border-radius: 10px; padding: 7px 12px; transition: background 0.3s, border-color 0.3s; }
    .rt strong { font-size: 0.9rem; color: var(--text); } .rt small { font-size: 0.58rem; color: var(--st-idle); }
    .rt.sending { border-color: var(--st-act); background: var(--st-act-bg); }
    .net { position: absolute; transform: translate(-50%,-50%); z-index: 3; width: max-content; text-align: center; font-size: 0.66rem; color: var(--text-dim); background: var(--w-card); border: 1px dashed var(--st-idle-line); border-radius: 10px; padding: 8px 12px; }

    /* beside the line, so it doesn't cover the router it reaches */
    .advcard { position: absolute; transform: translate(-50%,-50%); z-index: 4; margin-left: 114px; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 5px 8px; min-width: 96px; }
    .ah { font-size: 0.58rem; color: var(--text-dim); font-weight: 700; margin-bottom: 3px; text-align: center; }
    .ar { display: flex; justify-content: space-between; gap: 10px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--st-act-fg); }
    .ah2 { color: var(--text); }

    .side { width: 320px; flex-shrink: 0; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; height: 100%; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 1.2fr 1.3fr 0.6fr; gap: 6px; font-family: Consolas, monospace; font-size: 0.74rem; padding: 7px 8px; border-radius: 6px; align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.54rem; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 4px; }
    .trow.chg { border-color: var(--st-act); background: var(--st-act-bg); }
    .dst { color: var(--text); font-weight: 700; } .next { color: var(--text); } .hops { color: var(--text); text-align: center; font-weight: 800; }
    .tfoot { margin-top: auto; padding-top: 8px; border-top: 1px solid var(--w-line); font-size: 0.62rem; color: var(--text-dim); line-height: 1.55; }
    .tfoot ::ng-deep b { color: var(--text); }

    @media (max-width: 640px) { .advcard { margin-left: 92px; } }
  `,
})
export class RipDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(): number {
    return 4000;
  }

  sending(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].advFrom;
  }

  readonly adv = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    if (!s.advFrom || !s.advRows) return null;
    const p = this.ease(this.progress());
    // viaja de A (18,30) hacia D (18,72)
    return { rows: s.advRows, x: 18, y: 30 + (72 - 30) * p };
  });

  readonly tableRows = computed(() => {
    const i = this.index();
    if (i < 0) return STEPS[0].table.map((r) => ({ ...r, changed: false }));
    const src = this.finished() ? STEPS[STEPS.length - 1] : STEPS[i];
    // mientras el paso no completa, mostrar la tabla del paso previo (para que el cambio aparezca al final)
    const useCur = this.finished() || this.progress() >= 0.9 || STEPS[i].static;
    const tbl = useCur ? src.table : (i > 0 ? STEPS[i - 1].table : STEPS[0].table);
    const changed = new Set(useCur && !this.finished() ? (STEPS[i].changed ?? []) : []);
    return tbl.map((r) => ({ ...r, changed: changed.has(r.dst) }));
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
