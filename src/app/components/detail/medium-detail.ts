import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* El medio inalámbrico es hostil: atenuación con la distancia, SNR→BER,
   modulación adaptativa (más lejos = modulación más robusta y lenta) y multipath. */

const BITS = '101101001011';

/** share of the step the host takes to move; in the rest the signal travels to its new place */
const MOVE = 0.45;

interface MedStep {
  rxX: number;      // posición del receptor (%)
  snr: number;      // 0-100 para la barra
  snrDb: string;
  mod: string;
  rate: string;
  ber: string;
  err: number[];    // índices de bits con error
  multipath?: boolean;
  msg: string;
}

const AP = { x: 12, y: 48 };
const WALL = { x: 58, y: 84 };

const STEPS: MedStep[] = [
  {
    rxX: 36, snr: 94, snrDb: '~42 dB', mod: '64-QAM', rate: '54 Mbps', ber: '≈ 10⁻¹⁰', err: [],
    msg: 'Cerca del AP la señal llega <strong>fuerte</strong>: <strong>SNR alta</strong> (señal ≫ ruido). Con tanto margen, el emisor usa una modulación <strong>densa</strong> (64-QAM, muchos bits por símbolo) → <strong>tasa máxima</strong> y casi cero errores.',
  },
  {
    rxX: 55, snr: 64, snrDb: '~24 dB', mod: '16-QAM', rate: '24 Mbps', ber: '≈ 10⁻⁶', err: [],
    msg: 'Nos alejamos: la señal se <strong>atenúa</strong> con la distancia y los obstáculos → <strong>baja la SNR</strong>. WiFi hace <strong>modulación adaptativa</strong>: baja a 16-QAM (menos bits/símbolo) para no llenarse de errores. Menos tasa, pero robusto.',
  },
  {
    rxX: 78, snr: 34, snrDb: '~7 dB', mod: 'BPSK', rate: '6 Mbps', ber: '≈ 10⁻³', err: [4, 9],
    msg: 'Al borde de la cobertura, SNR baja: cae a la modulación <strong>más robusta y lenta</strong> (BPSK, 1 bit/símbolo). Aun así <strong>aparecen errores de bit</strong> (los rojos). Este es el trade-off central: <strong>tasa ↔ distancia/potencia ↔ BER</strong>.',
  },
  {
    rxX: 78, snr: 22, snrDb: '~4 dB', mod: 'BPSK', rate: '6 Mbps', ber: '≈ 10⁻²', err: [1, 4, 7, 9], multipath: true,
    msg: '<strong>Multipath</strong>: la señal rebota en obstáculos y llega por <strong>varios caminos con distinto retardo</strong>. Las copias se <strong>superponen desfasadas</strong> (interferencia entre símbolos) → la BER empeora aunque no te alejes más. Por todo esto en wireless <strong>no se puede CSMA/CD</strong>: el canal es impredecible y tu propia señal tapa la del otro.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'El canal inalámbrico: atenuación, SNR, BER y multipath',
  caption: 'Por qué más lejos = menos tasa y más errores, y qué es el multipath.',
  obstacle: 'obstáculo',
  distance: '← distancia →',
  snr: 'SNR (señal / ruido)',
  modulation: 'Modulación',
  rate: 'Tasa',
  ber: 'BER (prob. error/bit)',
  received: 'bits recibidos',
  noErrors: 'sin errores',
  bitErrors: (n: number) => n + ' bits con error → retransmisión',
  echo: 'eco ⟿',
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Resumen del canal hostil</strong>: la SNR manda. Más distancia/obstáculos → menos SNR → el emisor baja a modulación más robusta (menos tasa) y aun así sube la BER. Sumale <strong>multipath</strong> e <strong>interferencia</strong> de otras fuentes y tenés un medio impredecible: por eso WiFi <strong>evita (CA) + ACK</strong> en vez de detectar colisiones (CD).',
  idle: 'Presioná Reproducir: alejá el receptor del AP y mirá la SNR caer, la modulación bajar y aparecer los errores de bit.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'The wireless channel: attenuation, SNR, BER and multipath',
  caption: 'Why farther away = lower rate and more errors, and what multipath is.',
  obstacle: 'obstacle',
  distance: '← distance →',
  snr: 'SNR (signal / noise)',
  modulation: 'Modulation',
  rate: 'Rate',
  ber: 'BER (bit error prob.)',
  received: 'received bits',
  noErrors: 'no errors',
  bitErrors: (n) => n + ' bits in error → retransmission',
  echo: 'echo ⟿',
  steps: [
    'Close to the AP the signal arrives <strong>strong</strong>: <strong>high SNR</strong> (signal ≫ noise). With so much margin, the sender uses a <strong>dense</strong> modulation (64-QAM, many bits per symbol) → <strong>maximum rate</strong> and almost zero errors.',
    'We move away: the signal <strong>attenuates</strong> with distance and obstacles → <strong>the SNR drops</strong>. WiFi does <strong>adaptive modulation</strong>: it steps down to 16-QAM (fewer bits/symbol) so it doesn’t fill up with errors. Lower rate, but robust.',
    'At the edge of coverage, low SNR: it falls back to the <strong>most robust and slowest</strong> modulation (BPSK, 1 bit/symbol). Even so, <strong>bit errors show up</strong> (the red ones). This is the central trade-off: <strong>rate ↔ distance/power ↔ BER</strong>.',
    '<strong>Multipath</strong>: the signal bounces off obstacles and arrives over <strong>several paths with different delays</strong>. The copies <strong>overlap out of phase</strong> (inter-symbol interference) → the BER gets worse even if you don’t move any farther. For all these reasons, wireless <strong>can’t use CSMA/CD</strong>: the channel is unpredictable and your own signal drowns out the other one.',
  ],
  done: '<strong>The hostile channel in a nutshell</strong>: SNR rules. More distance/obstacles → less SNR → the sender steps down to a more robust modulation (lower rate) and the BER still goes up. Add <strong>multipath</strong> and <strong>interference</strong> from other sources and you get an unpredictable medium: that’s why WiFi <strong>avoids (CA) + ACKs</strong> instead of detecting collisions (CD).',
  idle: 'Press Play: move the receiver away from the AP and watch the SNR fall, the modulation step down and bit errors appear.',
};

@Component({
  selector: 'app-medium-detail',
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

      <div class="board">
        <div class="canvas">
          <svg class="rays" viewBox="0 0 100 100" preserveAspectRatio="none">
            <!-- camino directo -->
            <line [attr.x1]="ap.x" [attr.y1]="ap.y" [attr.x2]="rxX()" [attr.y2]="ap.y" class="direct" />
            @if (multipath()) {
              <!-- camino reflejado AP → pared → rx -->
              <line [attr.x1]="ap.x" [attr.y1]="ap.y" [attr.x2]="wall.x" [attr.y2]="wall.y" class="reflect" />
              <line [attr.x1]="wall.x" [attr.y1]="wall.y" [attr.x2]="rxX()" [attr.y2]="ap.y" class="reflect" />
            }
          </svg>

          @if (multipath()) {
            <div class="wall" [style.left.%]="wall.x" [style.top.%]="wall.y">{{ t().obstacle }}</div>
          }

          <div class="node ap" [style.left.%]="ap.x" [style.top.%]="ap.y">
            <strong>AP</strong>
          </div>
          <div class="node rx" [style.left.%]="rxX()" [style.top.%]="ap.y">
            <strong>Host</strong>
          </div>

          <!-- señal viajando -->
          @for (s of signals(); track $index) {
            <div class="sig" [class.echo]="s.echo" [style.left.%]="s.x" [style.top.%]="s.y" [style.margin-top.px]="s.dy" [style.border-color]="s.color">
              {{ s.text }}
            </div>
          }

          <div class="distlbl" [style.left.%]="(ap.x + rxX()) / 2">{{ t().distance }}</div>
        </div>

        <div class="side">
          <div class="meter">
            <div class="mlabel"><span>{{ t().snr }}</span><b>{{ cur().snrDb }}</b></div>
            <div class="bar"><div class="fill" [style.width.%]="cur().snr" [style.background]="snrColor()"></div></div>
          </div>
          <div class="kv">
            <div class="k">{{ t().modulation }}</div><div class="v">{{ cur().mod }}</div>
            <div class="k">{{ t().rate }}</div><div class="v hot">{{ cur().rate }}</div>
            <div class="k">{{ t().ber }}</div><div class="v" [class.bad]="cur().err.length > 0">{{ cur().ber }}</div>
          </div>
          <div class="stream">
            <div class="slabel">{{ t().received }}</div>
            <div class="bits">
              @for (b of got().bits; track $index) {
                <span class="bit" [class.err]="b.err">{{ b.v }}</span>
              }
            </div>
            <div class="snote" [class.bad]="got().errors > 0">{{ got().note }}</div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas { position: relative; flex: 1; min-width: 0; min-height: 240px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .rays { position: absolute; inset: 0; width: 100%; height: 100%; }
    .direct { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .reflect { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }

    .wall { position: absolute; transform: translate(-50%,-50%); z-index: 2; font-size: 0.62rem; color: var(--text-dim); background: var(--w-card); border: 1px solid var(--st-idle-line); border-radius: 6px; padding: 2px 6px; white-space: nowrap; }
    .node { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; border-radius: 10px; padding: 7px 10px; background: var(--w-card); border: 1.5px solid var(--st-idle-line); }
    .node strong { font-size: 0.9rem; color: var(--text); }
    .sig { position: absolute; transform: translate(-50%,-50%); z-index: 4; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 3px 8px; font-family: Consolas, monospace; font-size: 0.66rem; font-weight: 700; color: var(--text); white-space: nowrap; }
    .sig.echo { opacity: 0.5; border-style: dashed; }
    .distlbl { position: absolute; bottom: 8px; transform: translateX(-50%); font-size: 0.6rem; color: var(--st-idle); font-style: italic; }

    .side { width: 240px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .meter { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .mlabel { display: flex; justify-content: space-between; font-size: 0.68rem; color: var(--text-dim); margin-bottom: 6px; } .mlabel b { color: var(--text); font-family: Consolas, monospace; }
    .bar { height: 12px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 6px; overflow: hidden; }
    .fill { height: 100%; border-radius: 6px 0 0 6px; transition: width 0.4s, background 0.4s; }
    .kv { display: grid; grid-template-columns: 1.3fr 1fr; gap: 4px 8px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; align-items: center; }
    .k { font-size: 0.66rem; color: var(--text-dim); } .v { font-family: Consolas, monospace; font-weight: 800; font-size: 0.82rem; color: var(--text); text-align: right; }
    .v.bad { color: var(--st-dead-fg); }
    .stream { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .slabel { font-size: 0.64rem; color: var(--text-dim); margin-bottom: 6px; }
    .bits { display: flex; gap: 2px; flex-wrap: wrap; }
    .bit { width: 16px; height: 22px; display: flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-weight: 800; font-size: 0.8rem; color: var(--text); background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 4px; transition: background 0.3s, color 0.3s; }
    .bit.err { background: var(--st-dead-bg); color: var(--st-dead-fg); border-color: var(--st-dead); }
    .snote { margin-top: 7px; font-size: 0.64rem; color: var(--st-ok-fg); } .snote.bad { color: var(--st-dead-fg); }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
  `,
})
export class MediumDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly ap = AP;
  readonly wall = WALL;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(): number {
    return 2000;
  }
  protected override stepDwell(): number {
    return 3600;
  }

  /** first the host moves to its place (if it has to), then the signal travels to it: 0 to 1 each */
  private readonly phase = computed(() => {
    const i = this.index();
    const p = this.progress();
    if (i <= 0 || STEPS[i].rxX === STEPS[i - 1].rxX) return { move: 1, signal: p };
    return { move: Math.min(p / MOVE, 1), signal: Math.max(0, (p - MOVE) / (1 - MOVE)) };
  });

  /** what the host measures where it is */
  readonly cur = computed(() => {
    const i = Math.max(0, this.index());
    return STEPS[this.phase().move >= 1 ? i : i - 1];
  });

  /** the bits of the last signal that arrived */
  readonly got = computed(() => {
    const t = this.t();
    const i = this.phase().signal >= 1 ? this.index() : this.index() - 1;
    if (i < 0) return { bits: [...BITS].map(() => ({ v: '·', err: false })), errors: 0, note: '\u00a0' };
    const { err } = STEPS[i];
    return {
      bits: [...BITS].map((b, k) => ({ v: err.includes(k) ? this.flip(b) : b, err: err.includes(k) })),
      errors: err.length,
      note: err.length ? t.bitErrors(err.length) : t.noErrors,
    };
  });

  rxX(): number {
    const i = this.index();
    if (i < 0) return STEPS[0].rxX;
    const prev = STEPS[Math.max(0, i - 1)].rxX;
    return prev + (STEPS[i].rxX - prev) * this.ease(this.phase().move);
  }

  multipath(): boolean {
    const i = this.index();
    return i >= 0 && !!STEPS[i].multipath;
  }

  /** what the receiver reads when the bit gets corrupted */
  private flip(bit: string): string {
    return bit === '1' ? '0' : '1';
  }

  snrColor(): string {
    const s = this.cur().snr;
    // good link ok, degraded wait, bit errors dead
    if (s > 70) return 'var(--st-ok)';
    if (s > 45) return 'var(--st-wait)';
    return 'var(--st-dead)';
  }

  readonly signals = computed(() => {
    const i = this.index();
    const { move, signal } = this.phase();
    // dy (px) keeps the cards off the nodes: the direct signal above the line, the echo below
    const out: { x: number; y: number; dy: number; text: string; color: string; echo: boolean }[] = [];
    if (i < 0 || this.finished() || move < 1) return out;
    const st = STEPS[i];
    const rx = this.rxX();
    // the echo takes the long way, AP → obstacle → host: it gets there later
    const p = this.ease(st.multipath ? Math.min(signal / 0.7, 1) : signal);
    out.push({ x: AP.x + (rx - AP.x) * p, y: AP.y, dy: -36, text: st.rate, color: this.snrColor(), echo: false });
    if (st.multipath) {
      const e = this.ease(signal) * 2;
      const [a, b, t] = e < 1 ? [AP, WALL, e] : [WALL, { x: rx, y: AP.y }, e - 1];
      out.push({
        x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dy: e < 1 ? 0 : 36 * t,
        text: this.t().echo, color: 'var(--st-idle-line)', echo: true,
      });
    }
    return out;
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
