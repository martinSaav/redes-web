import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  signal,
} from '@angular/core';
import { injectText } from '../i18n';
import { COMMON_EN, COMMON_ES } from './kit/text';
import { Icon } from './kit/icon';
import { injectNarrow } from './kit/narrow';

interface CwndPoint {
  /** what gave the loss away: Tahoe goes to 1 with both, so cwnd alone doesn't tell */
  loss?: 'dup' | 'timeout';
  cwnd: number;
  ssthresh: number;
  phase: 'ss' | 'ca' | 'fr';
  event?: string; // se muestra al llegar a este punto
}

const RENO: CwndPoint[] = [
  { cwnd: 1, ssthresh: 16, phase: 'ss', event: 'cwnd arranca en 1 MSS.' },
  { cwnd: 2, ssthresh: 16, phase: 'ss' },
  { cwnd: 4, ssthresh: 16, phase: 'ss' },
  { cwnd: 8, ssthresh: 16, phase: 'ss' },
  { cwnd: 16, ssthresh: 16, phase: 'ca', event: 'Llegó a ssthresh (16): deja de duplicarse.' },
  { cwnd: 17, ssthresh: 16, phase: 'ca' },
  { cwnd: 18, ssthresh: 16, phase: 'ca' },
  { cwnd: 19, ssthresh: 16, phase: 'ca' },
  { cwnd: 20, ssthresh: 16, phase: 'ca' },
  { cwnd: 10, ssthresh: 10, loss: 'dup', phase: 'fr', event: '3 ACKs duplicados = congestión LEVE (los ACKs siguen fluyendo). Reno: ssthresh = cwnd/2 = 10, cwnd = 10 → FAST RECOVERY, sin pasar por slow start.' },
  { cwnd: 11, ssthresh: 10, phase: 'ca' },
  { cwnd: 12, ssthresh: 10, phase: 'ca' },
  { cwnd: 13, ssthresh: 10, phase: 'ca' },
  { cwnd: 14, ssthresh: 10, phase: 'ca' },
  { cwnd: 1, ssthresh: 7, loss: 'timeout', phase: 'ss', event: 'TIMEOUT = congestión GRAVE (no llega nada). ssthresh = cwnd/2 = 7, cwnd = 1 → slow start desde cero.' },
  { cwnd: 2, ssthresh: 7, phase: 'ss' },
  { cwnd: 4, ssthresh: 7, phase: 'ss' },
  { cwnd: 7, ssthresh: 7, phase: 'ca', event: 'ssthresh (7) alcanzado → lineal de nuevo. Este patrón es el "diente de sierra" AIMD.' },
  { cwnd: 8, ssthresh: 7, phase: 'ca' },
  { cwnd: 9, ssthresh: 7, phase: 'ca' },
];

const TAHOE: CwndPoint[] = [
  { cwnd: 1, ssthresh: 16, phase: 'ss', event: 'cwnd arranca en 1 MSS.' },
  { cwnd: 2, ssthresh: 16, phase: 'ss' },
  { cwnd: 4, ssthresh: 16, phase: 'ss' },
  { cwnd: 8, ssthresh: 16, phase: 'ss' },
  { cwnd: 16, ssthresh: 16, phase: 'ca', event: 'Llegó a ssthresh (16): deja de duplicarse.' },
  { cwnd: 17, ssthresh: 16, phase: 'ca' },
  { cwnd: 18, ssthresh: 16, phase: 'ca' },
  { cwnd: 19, ssthresh: 16, phase: 'ca' },
  { cwnd: 20, ssthresh: 16, phase: 'ca' },
  { cwnd: 1, ssthresh: 10, loss: 'dup', phase: 'ss', event: '3 ACKs duplicados. Tahoe NO distingue la señal: TODA pérdida → ssthresh = 10, cwnd = 1 MSS y slow start desde cero. Castiga de más el caso leve.' },
  { cwnd: 2, ssthresh: 10, phase: 'ss' },
  { cwnd: 4, ssthresh: 10, phase: 'ss' },
  { cwnd: 8, ssthresh: 10, phase: 'ss' },
  { cwnd: 10, ssthresh: 10, phase: 'ca', event: 'ssthresh (10) alcanzado → crecimiento lineal.' },
  { cwnd: 11, ssthresh: 10, phase: 'ca' },
  { cwnd: 12, ssthresh: 10, phase: 'ca' },
  { cwnd: 13, ssthresh: 10, phase: 'ca' },
  { cwnd: 14, ssthresh: 10, phase: 'ca' },
  { cwnd: 1, ssthresh: 7, loss: 'timeout', phase: 'ss', event: 'Timeout: ssthresh = 7, cwnd = 1 y slow start (acá Tahoe y Reno coinciden).' },
  { cwnd: 2, ssthresh: 7, phase: 'ss' },
];

const H = 320;
const PAD = { l: 44, r: 40, t: 16, b: 38 };
const MAX_Y = 22;
const STEP_MS = 620;

/** the events of a series, keyed by point index */
function events(data: CwndPoint[]): Record<number, string> {
  return Object.fromEntries(data.flatMap((p, i) => (p.event ? [[i, p.event]] : [])));
}

const ES = {
  ...COMMON_ES,
  title: 'Evolución de la ventana de congestión (cwnd)',
  caption: 'La misma historia de pérdidas, contada por Tahoe y por Reno.',
  xAxis: 'tiempo (rondas de RTT) →',
  variantLabel: 'Variante',
  placeholder: 'Reproducí o avanzá paso a paso para ver, ronda a ronda, cómo crece cwnd y dónde está ssthresh.',
  cheatSs: '<b>exponencial</b> = el salto se AGRANDA (×2)',
  cheatCa: '<b>lineal</b> = saltos IGUALES (+1)',
  cheatCut: 'al chocar ssthresh: deja de duplicar, pasa a sumar de a 1',
  legSs: 'slow start (exponencial, ×2)',
  legCa: 'congestion avoidance (lineal, +1)',
  legSsth: 'ssthresh (umbral)',
  legDrop: 'caída por pérdida',
  timeoutBadge: 'TIMEOUT → cwnd = 1',
  dupBadge: '3 dup → cwnd = 1',
  head: { ss: 'crecimiento EXPONENCIAL', ca: 'crecimiento LINEAL', drop: 'CAÍDA por pérdida' },
  rule: { ss: 'cwnd se DUPLICA cada RTT', ca: 'cwnd suma +1 MSS cada RTT', timeout: 'timeout → cwnd = 1', dup1: '3 ACKs dup → cwnd = 1', half: 'ssthresh = cwnd/2' },
  note: {
    ss: 'los saltos se agrandan: +1, +2, +4, +8… hasta chocar ssthresh.',
    ca: 'saltos siempre iguales de +1: la subida "aditiva" del AIMD.',
    timeout: 'Tahoe y Reno reaccionan igual al timeout: reinician en 1 (slow start).',
    dup1: 'solo Tahoe: trata los 3 ACKs duplicados como un timeout. Reno bajaría a la mitad.',
    half: 'la bajada "multiplicativa" del AIMD: a la mitad (más 3 MSS mientras dura fast recovery).',
  },
  events: { reno: events(RENO), tahoe: events(TAHOE) },
  idle: 'Presioná Reproducir (o avanzá paso a paso) para ver cómo evoluciona cwnd ronda a ronda.',
  done: {
    reno: '<strong>AIMD completo.</strong> Subida aditiva (+1) + bajada multiplicativa (÷2) = el diente de sierra. Dos flujos con este patrón convergen al reparto justo del enlace.',
    tahoe: '<strong>Tahoe completo.</strong> Cualquier pérdida lo devuelve a cwnd = 1 y rehace el slow start hasta ssthresh. Reno le gana porque con 3 ACKs duplicados baja solo a la mitad.',
  },
  phaseSs: '<strong>Slow start</strong>: mientras cwnd &lt; ssthresh, se duplica (×2) cada RTT.',
  phaseCa: '<strong>Congestion avoidance</strong>: alcanzado ssthresh, sube +1 por RTT.',
  phaseDrop: '<strong>Reacción a la pérdida</strong>: baja ssthresh (÷2).',
};

const SS_START = 'cwnd starts at 1 MSS.';
const TO_CA = 'Reached ssthresh (16): it stops doubling.';

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'How the congestion window (cwnd) evolves',
  caption: 'The same story of losses, told by Tahoe and by Reno.',
  xAxis: 'time (RTT rounds) →',
  variantLabel: 'Variant',
  placeholder: 'Press Play or step through to see, round by round, how cwnd grows and where ssthresh is.',
  cheatSs: '<b>exponential</b> = the jump GROWS (×2)',
  cheatCa: '<b>linear</b> = EQUAL jumps (+1)',
  cheatCut: 'on hitting ssthresh: it stops doubling and adds 1 at a time',
  legSs: 'slow start (exponential, ×2)',
  legCa: 'congestion avoidance (linear, +1)',
  legSsth: 'ssthresh (threshold)',
  legDrop: 'drop due to loss',
  timeoutBadge: 'TIMEOUT → cwnd = 1',
  dupBadge: '3 dup → cwnd = 1',
  head: { ss: 'EXPONENTIAL growth', ca: 'LINEAR growth', drop: 'DROP due to loss' },
  rule: { ss: 'cwnd DOUBLES every RTT', ca: 'cwnd adds +1 MSS every RTT', timeout: 'timeout → cwnd = 1', dup1: '3 dup ACKs → cwnd = 1', half: 'ssthresh = cwnd/2' },
  note: {
    ss: 'the jumps grow: +1, +2, +4, +8… until hitting ssthresh.',
    ca: 'always equal jumps of +1: the "additive" increase of AIMD.',
    timeout: 'Tahoe and Reno react the same way to a timeout: they restart at 1 (slow start).',
    dup1: 'only Tahoe: it treats 3 duplicate ACKs like a timeout. Reno would cut to half.',
    half: 'the "multiplicative" decrease of AIMD: cut in half (plus 3 MSS while fast recovery lasts).',
  },
  events: {
    reno: {
      0: SS_START,
      4: TO_CA,
      9: '3 duplicate ACKs = MILD congestion (ACKs keep flowing). Reno: ssthresh = cwnd/2 = 10, cwnd = 10 → FAST RECOVERY, without going through slow start.',
      14: 'TIMEOUT = SEVERE congestion (nothing arrives). ssthresh = cwnd/2 = 7, cwnd = 1 → slow start from scratch.',
      17: 'ssthresh (7) reached → linear again. This pattern is the AIMD "sawtooth".',
    },
    tahoe: {
      0: SS_START,
      4: TO_CA,
      9: '3 duplicate ACKs. Tahoe does NOT tell the signals apart: EVERY loss → ssthresh = 10, cwnd = 1 MSS and slow start from scratch. It over-punishes the mild case.',
      13: 'ssthresh (10) reached → linear growth.',
      18: 'Timeout: ssthresh = 7, cwnd = 1 and slow start (here Tahoe and Reno agree).',
    },
  },
  idle: 'Press Play (or step through) to see how cwnd evolves round by round.',
  done: {
    reno: '<strong>AIMD complete.</strong> Additive increase (+1) + multiplicative decrease (÷2) = the sawtooth. Two flows with this pattern converge to a fair share of the link.',
    tahoe: '<strong>Tahoe complete.</strong> Any loss sends it back to cwnd = 1, and slow start runs again up to ssthresh. Reno beats it because 3 duplicate ACKs only halve the window.',
  },
  phaseSs: '<strong>Slow start</strong>: while cwnd &lt; ssthresh, it doubles (×2) every RTT.',
  phaseCa: '<strong>Congestion avoidance</strong>: once ssthresh is reached, it goes up +1 per RTT.',
  phaseDrop: '<strong>Reaction to loss</strong>: ssthresh drops (÷2).',
};

@Component({
  selector: 'app-cwnd-chart',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().variantLabel">
            <button type="button" [class.on]="variant() === 'tahoe'" [attr.aria-pressed]="variant() === 'tahoe'" (click)="setVariant('tahoe')">Tahoe</button>
            <button type="button" [class.on]="variant() === 'reno'" [attr.aria-pressed]="variant() === 'reno'" (click)="setVariant('reno')">Reno</button>
          </div>
          <button type="button" class="btn icon" (click)="stepOne()" [disabled]="playing()" [title]="t().nextStep" [attr.aria-label]="t().nextStep">
            <app-icon name="next" />
          </button>
          <button type="button" class="btn primary" (click)="toggle()">
            @if (playing()) {
              <app-icon name="pause" /> {{ t().pause }}
            } @else if (done()) {
              <app-icon name="reset" /> {{ t().replay }}
            } @else {
              <app-icon name="play" /> {{ t().play }}
            }
          </button>
        </div>
      </div>

      <div class="board">
        <svg [attr.viewBox]="'0 0 ' + w() + ' ' + h" preserveAspectRatio="xMidYMid meet">
          <!-- grilla + ejes -->
          @for (g of yTicks; track g) {
            <line [attr.x1]="padL" [attr.y1]="yPos(g)" [attr.x2]="w() - padR" [attr.y2]="yPos(g)"
                  class="grid" />
            <text [attr.x]="padL - 8" [attr.y]="yPos(g) + 4" text-anchor="end" class="tick">{{ g }}</text>
          }
          <line [attr.x1]="padL" [attr.y1]="yPos(0)" [attr.x2]="w() - padR" [attr.y2]="yPos(0)" class="axis" />
          <line [attr.x1]="padL" [attr.y1]="padT" [attr.x2]="padL" [attr.y2]="yPos(0)" class="axis" />
          <text [attr.x]="(w() - padR + padL) / 2" [attr.y]="h - 6" text-anchor="middle" class="axl">
            {{ t().xAxis }}
          </text>
          <text [attr.x]="12" [attr.y]="(padT + yPos(0)) / 2" text-anchor="middle" class="axl"
                [attr.transform]="'rotate(-90 12 ' + (padT + yPos(0)) / 2 + ')'">cwnd (MSS)</text>

          <!-- LÍNEA ssthresh (escalonada, punteada) -->
          @if (ssthreshPath()) {
            <polyline [attr.points]="ssthreshPath()" class="ssline" />
          }
          @if (curPoint(); as c) {
            <text [attr.x]="w() - padR + 3" [attr.y]="yPos(c.ssthresh) + 3" class="sslab">ssth {{ c.ssthresh }}</text>
          }

          <!-- segmentos de cwnd -->
          @for (seg of visibleSegments(); track $index) {
            <line [attr.x1]="seg.x1" [attr.y1]="seg.y1" [attr.x2]="seg.x2" [attr.y2]="seg.y2"
                  [style.stroke]="seg.color" stroke-width="3" stroke-linecap="round"
                  [attr.stroke-dasharray]="seg.drop ? '6 5' : null" />
          }

          <!-- puntos -->
          @for (pt of visiblePoints(); track $index) {
            <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="4.5" [style.fill]="pt.color" class="pt" />
            @if (pt.isEvent) {
              <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="9" fill="none" [style.stroke]="pt.color"
                      stroke-width="1.5" opacity="0.6" />
            }
          }
        </svg>

        <!-- PANEL: fase + crecimiento -->
        <div class="side">
          @if (curPoint(); as c) {
            <div class="phasebadge" [class]="badgeClass()">{{ phaseLabel() }}</div>
            <div class="mrow">
              <div class="m"><span class="ml">cwnd</span><span class="mv cw">{{ c.cwnd }}</span></div>
              <div class="m"><span class="ml">ssthresh</span><span class="mv ss">{{ c.ssthresh }}</span></div>
            </div>

            <div class="growth" [class]="growthKind()">
              <div class="ghead">{{ growthHead() }}</div>
              <div class="grule">{{ growthRule() }}</div>
              @if (prevCwnd(); as prev) {
                <div class="gstep">
                  <span class="gfrom">{{ prev }}</span>
                  <span class="gop" [class]="growthKind()">{{ growthOp() }}</span>
                  <span class="gto">{{ c.cwnd }}</span>
                </div>
              }
              <div class="gnote">{{ growthNote() }}</div>
            </div>
          } @else {
            <div class="placeholder">{{ t().placeholder }}</div>
          }

          <div class="cheat">
            <div class="ch ss" [innerHTML]="t().cheatSs"></div>
            <div class="ch ca" [innerHTML]="t().cheatCa"></div>
            <div class="ch cut">{{ t().cheatCut }}</div>
          </div>
        </div>
      </div>

      <div class="legend">
        <span><i class="sw ss"></i> {{ t().legSs }}</span>
        <span><i class="sw ca"></i> {{ t().legCa }}</span>
        <span><i class="sw dash idle"></i> {{ t().legSsth }}</span>
        <span><i class="sw dash"></i> {{ t().legDrop }}</span>
      </div>

      <div class="status" [class.idle]="revealed() === 0">
        <span [innerHTML]="statusMsg()"></span>
      </div>
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    svg { flex: 1; min-width: 0; width: 100%; height: auto; display: block; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; }
    .grid { stroke: var(--w-line); stroke-width: 1; }
    .axis { stroke: var(--st-idle-line); stroke-width: 1.5; }
    .tick { fill: var(--st-idle); font-size: 11px; }
    .axl { fill: var(--st-idle); font-size: 12px; }
    .ssline { fill: none; stroke: var(--st-idle); stroke-width: 1.8; stroke-dasharray: 6 4; stroke-linejoin: round; }
    .sslab { fill: var(--st-idle); font-size: 10.5px; font-weight: 700; }
    .pt { stroke: var(--w-stage); stroke-width: 1.5; }

    .side { width: 232px; flex-shrink: 0; }
    .phasebadge { text-align: center; font-weight: 800; font-size: 0.95rem; padding: 8px; border-radius: 9px; }
    .phasebadge.ss, .phasebadge.ca { background: var(--st-act-bg); color: var(--st-act-fg); border: 1px solid var(--st-act); }
    .phasebadge.fr { background: var(--st-dead-bg); color: var(--st-dead-fg); border: 1px dashed var(--st-dead); }
    .mrow { display: flex; gap: 8px; }
    .m { flex: 1; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 9px; padding: 8px; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .ml { font-size: 0.62rem; color: var(--st-idle); text-transform: uppercase; }
    .mv { font-family: Consolas, monospace; font-weight: 800; font-size: 1.5rem; }
    .mv.cw { color: var(--text); } .mv.ss { color: var(--text-dim); }

    .growth { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 5px; }
    .growth.ss, .growth.ca { border-color: var(--st-act); } .growth.fr, .growth.drop { border-color: var(--st-dead); }
    .ghead { font-weight: 800; font-size: 0.82rem; }
    .growth.ss .ghead, .growth.ca .ghead { color: var(--st-act-fg); } .growth.fr .ghead, .growth.drop .ghead { color: var(--st-dead-fg); }
    .grule { font-size: 0.72rem; color: var(--text); font-family: Consolas, monospace; }
    .gstep { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 3px 0; }
    .gfrom, .gto { font-family: Consolas, monospace; font-weight: 800; font-size: 1.35rem; color: var(--text); }
    .gop { font-family: Consolas, monospace; font-weight: 800; font-size: 1.05rem; padding: 2px 9px; border-radius: 7px; }
    .gop.ss, .gop.ca { background: var(--st-act-bg); color: var(--st-act-fg); }
    .gop.fr, .gop.drop { background: var(--st-dead-bg); color: var(--st-dead-fg); }
    .gnote { font-size: 0.64rem; color: var(--st-idle); line-height: 1.45; }
    .placeholder { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 14px; font-size: 0.8rem; color: var(--st-idle); font-style: italic; flex: 1; }

    .cheat { margin-top: auto; display: flex; flex-direction: column; gap: 4px; }
    .ch { font-size: 0.64rem; color: var(--st-idle); line-height: 1.4; padding-left: 8px; border-left: 3px solid var(--w-line); }
    .ch ::ng-deep b { font-weight: 700; color: var(--text); }
    .ch.ss, .ch.ca { border-color: var(--st-act); }
    .ch.cut { border-color: var(--st-dead); }

    .legend { gap: 16px; margin-top: 10px; font-size: 0.8rem; color: var(--text-dim); }
    .sw { display: inline-block; width: 18px; height: 4px; border-radius: 2px; vertical-align: middle; margin-right: 5px; }
    .sw.ss { background: var(--st-act); } .sw.ca { background: var(--st-act-fg); }
    .sw.dash { background: repeating-linear-gradient(90deg, var(--st-dead) 0 5px, transparent 5px 9px); }
    .sw.dash.idle { background: repeating-linear-gradient(90deg, var(--st-idle) 0 5px, transparent 5px 9px); }
    .status { margin-top: 10px; min-height: 44px; display: flex; align-items: center; }

    @media (max-width: 720px) { .board { flex-direction: column; } .side { width: 100%; } .cheat { margin-top: 8px; } }
  `,
})
export class CwndChart implements OnDestroy {
  readonly t = injectText(ES, EN);
  private readonly narrow = injectNarrow();
  readonly w = computed(() => (this.narrow() ? 370 : 560));
  readonly h = H;
  readonly padL = PAD.l;
  readonly padR = PAD.r;
  readonly padT = PAD.t;
  readonly yTicks = [0, 5, 10, 15, 20];

  readonly variant = signal<'tahoe' | 'reno'>('reno');
  readonly playing = signal(false);
  readonly revealed = signal(0);

  private rafId = 0;
  private lastTs = 0;
  private acc = 0;

  private readonly data = computed(() => (this.variant() === 'reno' ? RENO : TAHOE));
  readonly done = computed(() => this.revealed() >= this.data().length);

  /** punto actual (último revelado) + su previo */
  readonly curPoint = computed(() => {
    const n = this.revealed();
    if (n < 1) return null;
    const data = this.data();
    const i = Math.min(n, data.length) - 1;
    return data[i];
  });
  private readonly curIdx = computed(() => Math.min(this.revealed(), this.data().length) - 1);
  prevCwnd(): number | null {
    const i = this.curIdx();
    return i > 0 ? this.data()[i - 1].cwnd : null;
  }

  /** clasifica el salto que TERMINA en el punto i según la máquina de estados de TCP.
     Clave: mientras cwnd < ssthresh es SLOW START, aunque 1→2 parezca "+1" (1×2 = 1+1). */
  private segKind(i: number): 'ss' | 'ca' | 'drop' {
    const d = this.data();
    if (i <= 0) return 'ss';
    const from = d[i - 1].cwnd;
    const to = d[i].cwnd;
    if (to < from) return 'drop';
    return d[i - 1].cwnd < d[i - 1].ssthresh ? 'ss' : 'ca';
  }
  private kindColor(k: 'ss' | 'ca' | 'drop'): string {
    // growing is active (slow start solid, avoidance lighter); a cut is the failure
    return k === 'ss' ? 'var(--st-act)' : k === 'ca' ? 'var(--st-act-fg)' : 'var(--st-dead)';
  }

  phaseLabel(): string {
    const k = this.growthKind();
    if (k === 'drop') return { timeout: this.t().timeoutBadge, dup1: this.t().dupBadge, half: '3 dup → fast recovery' }[this.dropKind()];
    return k === 'ss' ? 'SLOW START' : 'CONGESTION AVOIDANCE';
  }
  /** the three cuts: by timeout, or by 3 duplicate ACKs down to 1 (Tahoe) or to half (Reno) */
  private dropKind(): 'timeout' | 'dup1' | 'half' {
    const p = this.curPoint();
    if (p?.loss === 'timeout') return 'timeout';
    return p?.cwnd === 1 ? 'dup1' : 'half';
  }
  badgeClass(): string {
    const k = this.growthKind();
    return k === 'drop' ? 'fr' : k;
  }

  /** clasificación del último salto para el panel */
  growthKind(): 'ss' | 'ca' | 'drop' {
    const i = this.curIdx();
    if (i < 1) return 'ss';
    return this.segKind(i);
  }
  growthOp(): string {
    if (this.growthKind() === 'drop') return '↓';
    const i = this.curIdx();
    const from = i > 0 ? this.data()[i - 1].cwnd : 0;
    const to = this.curPoint()?.cwnd ?? 0;
    if (to === from * 2) return '×2';
    if (to === from + 1) return '+1';
    return '↗'; // slow start topeado al llegar a ssthresh
  }
  growthHead(): string {
    return this.t().head[this.growthKind()];
  }
  growthRule(): string {
    const r = this.t().rule;
    const k = this.growthKind();
    if (k === 'drop') return r[this.dropKind()];
    return r[k];
  }
  growthNote(): string {
    const n = this.t().note;
    const k = this.growthKind();
    if (k === 'drop') return n[this.dropKind()];
    return n[k];
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const n = this.revealed();
    if (n === 0) return t.idle;
    const evs = t.events[this.variant()];
    let lastEvent = '';
    for (let i = 0; i < n && i < this.data().length; i++) if (evs[i]) lastEvent = evs[i];
    if (this.done()) return t.done[this.variant()];
    // the phase it is in from here on, not the one of the jump that brought it here
    const phase = { ss: t.phaseSs, ca: t.phaseCa, fr: t.phaseDrop }[this.curPoint()!.phase];
    return lastEvent ? lastEvent + ' ' + phase : phase;
  });

  xPos(i: number): number {
    const n = this.data().length - 1;
    return PAD.l + ((this.w() - PAD.l - PAD.r) * i) / n;
  }
  yPos(v: number): number {
    return H - PAD.b - ((H - PAD.t - PAD.b) * v) / MAX_Y;
  }

  private phaseColor(p: CwndPoint['phase']): string {
    return p === 'ss' ? 'var(--st-act)' : 'var(--st-act-fg)';
  }

  readonly ssthreshPath = computed(() => {
    const n = this.revealed();
    if (n < 1) return '';
    return this.data()
      .slice(0, n)
      .map((pt, i) => this.xPos(i).toFixed(1) + ',' + this.yPos(pt.ssthresh).toFixed(1))
      .join(' ');
  });

  readonly visiblePoints = computed(() => {
    const n = this.revealed();
    return this.data()
      .slice(0, n)
      .map((pt, i) => ({
        x: this.xPos(i),
        y: this.yPos(pt.cwnd),
        color: i === 0 ? 'var(--st-act)' : this.kindColor(this.segKind(i)),
        isEvent: !!pt.event && i > 0,
      }));
  });

  readonly visibleSegments = computed(() => {
    const n = this.revealed();
    const data = this.data();
    const segs: { x1: number; y1: number; x2: number; y2: number; color: string; drop: boolean }[] = [];
    for (let i = 1; i < n; i++) {
      const drop = data[i].cwnd < data[i - 1].cwnd;
      segs.push({
        x1: this.xPos(i - 1),
        y1: this.yPos(data[i - 1].cwnd),
        x2: this.xPos(i),
        y2: this.yPos(data[i].cwnd),
        color: this.kindColor(this.segKind(i)),
        drop,
      });
    }
    return segs;
  });

  setVariant(v: 'tahoe' | 'reno'): void {
    this.pause();
    this.variant.set(v);
    this.revealed.set(0);
  }

  stepOne(): void {
    if (this.done()) {
      this.revealed.set(0);
      return;
    }
    this.revealed.update((v) => v + 1);
  }

  toggle(): void {
    if (this.playing()) {
      this.pause();
      return;
    }
    if (this.done()) this.revealed.set(0);
    this.playing.set(true);
    this.lastTs = performance.now();
    this.acc = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.playing.set(false);
    cancelAnimationFrame(this.rafId);
  }

  private readonly tick = (now: number): void => {
    if (!this.playing()) return;
    this.acc += Math.min(now - this.lastTs, 100);
    this.lastTs = now;
    while (this.acc >= STEP_MS) {
      this.acc -= STEP_MS;
      const data = this.data();
      const cur = this.revealed();
      if (cur >= data.length) {
        this.pause();
        return;
      }
      this.revealed.set(cur + 1);
      if (data[cur].event) this.acc -= STEP_MS * 2.2;
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
