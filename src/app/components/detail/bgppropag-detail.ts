import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

type As = 'AS1' | 'AS2' | 'AS3' | 'AS4';

interface Card {
  from: As;
  to: As;
  path: As[]; // AS-PATH que viaja
}
interface Learn {
  as: As;
  path: As[];
  via: As;
}
interface PStep {
  cards: Card[];
  learn?: Learn[];
  msg: string;
  static?: boolean;
  decideAt?: As; // marca la decisión de ruta
  rejectAt?: As;
}

const POS: Record<As, { x: number; y: number }> = {
  AS1: { x: 12, y: 62 },
  AS2: { x: 34, y: 22 },
  AS3: { x: 56, y: 52 },
  AS4: { x: 86, y: 52 },
};
const LINKS: [As, As][] = [
  ['AS4', 'AS3'],
  ['AS3', 'AS2'],
  ['AS3', 'AS1'],
  ['AS2', 'AS1'],
];

const STEPS: PStep[] = [
  {
    cards: [], static: true,
    msg: '<strong>AS4</strong> es dueño del prefijo <strong>138.16.0.0/16</strong>. BGP corre sobre <strong>TCP puerto 179</strong>: cada AS le anuncia a sus vecinos qué prefijos sabe alcanzar, y en cada salto se le agrega su ASN al <strong>AS-PATH</strong>.',
  },
  {
    cards: [{ from: 'AS4', to: 'AS3', path: ['AS4'] }],
    learn: [{ as: 'AS3', path: ['AS4'], via: 'AS4' }],
    msg: '1. <strong>AS4 → AS3</strong> (eBGP): anuncia 138.16/16 con <strong>AS-PATH = [AS4]</strong>. AS3 lo aprende y lo guarda: para llegar a 138.16/16, sale hacia AS4.',
  },
  {
    cards: [{ from: 'AS3', to: 'AS2', path: ['AS3', 'AS4'] }, { from: 'AS3', to: 'AS1', path: ['AS3', 'AS4'] }],
    learn: [{ as: 'AS2', path: ['AS3', 'AS4'], via: 'AS3' }, { as: 'AS1', path: ['AS3', 'AS4'], via: 'AS3' }],
    msg: '2. AS3 <strong>PREPENDE su ASN</strong> → AS-PATH = <strong>[AS3, AS4]</strong> y lo reanuncia a AS2 y a AS1. El AS-PATH crece un ASN por cada frontera que cruza.',
  },
  {
    cards: [{ from: 'AS2', to: 'AS1', path: ['AS2', 'AS3', 'AS4'] }],
    learn: [{ as: 'AS1', path: ['AS2', 'AS3', 'AS4'], via: 'AS2' }],
    msg: '3. AS2 también reanuncia lo suyo a AS1, ahora con AS-PATH = <strong>[AS2, AS3, AS4]</strong> (más largo). <strong>AS1 tiene ahora DOS rutas</strong> al mismo prefijo.',
  },
  {
    cards: [], static: true, decideAt: 'AS1',
    msg: '4. <strong>AS1 elige</strong>. Con igual local-preference, gana el <strong>AS-PATH más corto</strong>: <strong>[AS3, AS4]</strong> (2 saltos) le gana a [AS2, AS3, AS4] (3 saltos). Instala la ruta vía AS3.',
  },
  {
    cards: [{ from: 'AS1', to: 'AS3', path: ['AS1', 'AS3', 'AS4'] }], static: false, rejectAt: 'AS3',
    msg: '5. <strong>Detección de loops</strong>: si AS1 reanunciara [AS1, AS3, AS4] y esa ruta volviera hacia AS3, AS3 <strong>vería su propio ASN en el AS-PATH → la DESCARTA</strong>. Así el AS-PATH evita que se instale una ruta con bucle.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'BGP: propagación del anuncio y el AS-PATH creciendo',
  caption: 'Un prefijo viajando entre ASes: cada frontera prepende un ASN, y el AS-PATH corto gana.',
  tableHead: 'Rutas aprendidas a 138.16/16',
  via: 'vía',
  empty: '(nadie aprendió el prefijo todavía)',
  viaHint: '<b>vía</b> = AS vecino (próximo salto) por el que se llega: el 1er ASN del AS-PATH. Mismo sentido que en el otro diagrama de BGP.',
  decHead: 'Selección de ruta (orden)',
  decision: [
    'local-preference (política) más alta',
    'AS-PATH más CORTO ← desempata acá',
    'hot-potato (NEXT-HOP más cercano por IGP)',
    'menor router-id',
  ],
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Así se propaga un prefijo por BGP</strong>: el AS-PATH crece un ASN por frontera, sirve para <strong>detectar loops</strong> (¿mi ASN ya está? descarto) y como métrica de desempate (menos ASes ≈ mejor). Recordá: BGP elige por <strong>políticas comerciales</strong>, no por camino físico corto.',
  idle: 'Presioná Reproducir: seguí el AS-PATH creciendo salto a salto y mirá la tabla de rutas de cada AS llenarse.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'BGP: advertisement propagation and the growing AS-PATH',
  caption: 'A prefix traveling between ASes: each border prepends an ASN, and the shortest AS-PATH wins.',
  tableHead: 'Routes learned to 138.16/16',
  via: 'via',
  empty: '(nobody has learned the prefix yet)',
  viaHint: '<b>via</b> = the neighbor AS (next hop) it is reached through: the 1st ASN of the AS-PATH. Same meaning as in the other BGP diagram.',
  decHead: 'Route selection (in order)',
  decision: [
    'highest local-preference (policy)',
    'SHORTEST AS-PATH ← the tie is broken here',
    'hot-potato (closest NEXT-HOP by IGP)',
    'lowest router-id',
  ],
  steps: [
    '<strong>AS4</strong> owns the prefix <strong>138.16.0.0/16</strong>. BGP runs over <strong>TCP port 179</strong>: each AS advertises to its neighbors which prefixes it can reach, and at every hop its ASN is added to the <strong>AS-PATH</strong>.',
    '1. <strong>AS4 → AS3</strong> (eBGP): it advertises 138.16/16 with <strong>AS-PATH = [AS4]</strong>. AS3 learns it and stores it: to reach 138.16/16, it goes out towards AS4.',
    '2. AS3 <strong>PREPENDS its ASN</strong> → AS-PATH = <strong>[AS3, AS4]</strong> and re-advertises it to AS2 and AS1. The AS-PATH grows by one ASN for every border it crosses.',
    '3. AS2 also re-advertises its route to AS1, now with AS-PATH = <strong>[AS2, AS3, AS4]</strong> (longer). <strong>AS1 now has TWO routes</strong> to the same prefix.',
    '4. <strong>AS1 chooses</strong>. With equal local-preference, the <strong>shortest AS-PATH</strong> wins: <strong>[AS3, AS4]</strong> (2 hops) beats [AS2, AS3, AS4] (3 hops). It installs the route via AS3.',
    '5. <strong>Loop detection</strong>: if AS1 re-advertised [AS1, AS3, AS4] and that route came back to AS3, AS3 <strong>would see its own ASN in the AS-PATH → it DISCARDS it</strong>. That way the AS-PATH prevents a route with a loop from being installed.',
  ],
  done: '<strong>That’s how a prefix propagates through BGP</strong>: the AS-PATH grows by one ASN per border, it is used to <strong>detect loops</strong> (is my ASN already there? discard) and as a tie-breaking metric (fewer ASes ≈ better). Remember: BGP chooses by <strong>business policies</strong>, not by the short physical path.',
  idle: 'Press Play: follow the AS-PATH growing hop by hop and watch each AS’s route table fill up.',
};

@Component({
  selector: 'app-bgppropag-detail',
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
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            @for (l of links; track l[0] + l[1]) {
              <line [attr.x1]="pos[l[0]].x" [attr.y1]="pos[l[0]].y" [attr.x2]="pos[l[1]].x" [attr.y2]="pos[l[1]].y" class="wire" />
            }
          </svg>

          @for (asId of ases; track asId) {
            <div class="asn" [class]="'a-' + asId"
                 [class.origin]="asId === 'AS4'"
                 [class.decide]="decideAt() === asId"
                 [class.reject]="rejectAt() === asId"
                 [style.left.%]="pos[asId].x" [style.top.%]="pos[asId].y">
              <strong>{{ asId }}</strong>
              @if (asId === 'AS4') { <small>138.16.0.0/16</small> }
            </div>
          }

          @for (c of cards(); track $index) {
            <div appKeepInside class="card" [class.reject]="c.reject" [style.left.%]="c.x" [style.top.%]="c.y">
              <span class="cpfx">138.16/16</span>
              <span class="cpath">[{{ c.path.join(' ') }}]</span>
              @if (c.reject) { <span class="cx">loop</span> }
            </div>
          }
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().tableHead }}</div>
            <div class="trow th"><span>AS</span><span>AS-PATH</span><span>{{ t().via }}</span></div>
            @for (r of routeRows(); track r.as + r.via) {
              <div class="trow" [class.win]="r.win">
                <span class="ra">{{ r.as }}</span>
                <span class="rp">[{{ r.path.join(' ') }}]</span>
                <span class="rv">{{ r.via }}</span>
              </div>
            }
            @if (routeRows().length === 0) {
              <div class="empty">{{ t().empty }}</div>
            }
            <div class="vhint" [innerHTML]="t().viaHint"></div>
          </div>
          <div class="dec" [class.on]="decideAt()">
            <div class="dhead">{{ t().decHead }}</div>
            @for (d of t().decision; track $index; let i = $index) {
              <div class="dline" [class.hot]="i === 1 && !!decideAt()"><b>{{ i + 1 }}.</b> {{ d }}</div>
            }
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas { position: relative; flex: 1; min-width: 0; min-height: 300px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }

    .asn { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--w-card); border: 1.5px solid var(--st-idle-line); border-radius: 10px; padding: 7px 12px; min-width: 74px; transition: border-color 0.3s, background 0.3s; }
    .asn strong { font-size: 0.82rem; color: var(--text); } .asn small { font-size: 0.6rem; color: var(--text); font-family: Consolas, monospace; }
    .asn.origin { border-width: 2.5px; }
    .asn.decide { border-color: var(--st-act); background: var(--st-act-bg); }
    .asn.reject { border-color: var(--st-dead); background: var(--st-dead-bg); }

    .card { position: absolute; transform: translateX(-50%); z-index: 4; margin-top: 29px; display: flex; flex-direction: column; align-items: center; gap: 1px; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 4px 9px; }
    .card.reject { border-color: var(--st-dead); border-style: dashed; }
    .cpfx { font-family: Consolas, monospace; font-size: 0.6rem; color: var(--text-dim); }
    .cpath { font-family: Consolas, monospace; font-size: 0.72rem; font-weight: 800; color: var(--st-act-fg); white-space: nowrap; } .card.reject .cpath { color: var(--st-dead-fg); }
    .cx { font-size: 0.6rem; font-weight: 800; color: var(--st-dead-fg); }

    .side { width: 288px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 0.6fr 1.4fr 0.5fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.68rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.54rem; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    .trow.win { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .ra { color: var(--text); font-weight: 700; } .rp { color: var(--text-dim); } .rv { color: var(--text); text-align: center; }
    .empty { color: var(--st-idle); font-style: italic; font-size: 0.72rem; padding: 6px; }
    .vhint { margin-top: 6px; padding-top: 7px; border-top: 1px solid var(--w-line); font-size: 0.62rem; color: var(--text-dim); line-height: 1.4; } .vhint ::ng-deep b { color: var(--text); font-family: Consolas, monospace; }

    .dec { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; transition: border-color 0.3s; }
    .dec.on { border-color: var(--st-act); }
    .dhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .dline { font-size: 0.68rem; color: var(--text); line-height: 1.6; } .dline b { color: var(--text-dim); }
    .dline.hot { color: var(--st-act-fg); } .dline.hot b { color: var(--st-act-fg); }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
  `,
})
export class BgppropagDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly ases: As[] = ['AS1', 'AS2', 'AS3', 'AS4'];
  readonly pos = POS;
  readonly links = LINKS;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(): number {
    return 3600;
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [];
    const p = this.ease(this.progress());
    return STEPS[i].cards.map((c) => ({
      path: c.path,
      reject: this.rejectAt() === c.to,
      x: POS[c.from].x + (POS[c.to].x - POS[c.from].x) * p,
      y: POS[c.from].y + (POS[c.to].y - POS[c.from].y) * p,
    }));
  });

  decideAt(): As | null {
    const i = this.index();
    if (i < 0 || this.finished()) return this.finished() ? 'AS1' : null;
    return STEPS[i].decideAt ?? null;
  }
  rejectAt(): As | null {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    return STEPS[i].rejectAt && this.progress() >= 0.9 ? STEPS[i].rejectAt! : null;
  }

  /** rutas que aprendió cada AS hasta el paso actual; `win` marca la que elige AS1 */
  readonly routeRows = computed(() => {
    const i = this.index();
    if (i < 0) return [] as { as: As; path: As[]; via: As; win: boolean }[];
    const upto = this.finished() ? STEPS.length - 1 : i;
    const learned: { as: As; path: As[]; via: As }[] = [];
    for (let s = 0; s <= upto; s++) {
      const reached = this.finished() || s < i || (s === i && this.progress() >= 0.9);
      if (!reached) continue;
      learned.push(...(STEPS[s].learn ?? []));
    }
    const decided = upto >= STEPS.findIndex((s) => s.decideAt === 'AS1');
    // gana el AS-PATH más corto
    const shortest = Math.min(...learned.filter((l) => l.as === 'AS1').map((l) => l.path.length));
    return (['AS3', 'AS2', 'AS1'] as As[]).flatMap((as) =>
      learned
        .filter((l) => l.as === as)
        .map((l) => ({ as, path: l.path, via: l.via, win: decided && as === 'AS1' && l.path.length === shortest })),
    );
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
