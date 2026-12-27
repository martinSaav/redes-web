import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { Icon } from '../kit/icon';

/*
 * Playout buffer interactivo: 20 paquetes de audio, enviados cada 200 ms,
 * llegan con jitter. El receptor reproduce a ritmo fijo arrancando con un
 * "colchón" B (el slider). Paquete que llega después de su instante de
 * reproducción = corte (glitch).
 */

const N = 20;
const PERIOD = 200; // ms entre paquetes
const BASE_DELAY = 150; // retardo mínimo de red

const W = 780;
const H = 300;
const PAD_L = 60;
const PAD_R = 20;
const Y_SEND = 52;
const Y_ARR = 138;
const Y_PLAY = 228;

function makeJitter(): number[] {
  const out: number[] = [];
  for (let i = 0; i < N; i++) {
    const r = Math.random();
    // mayormente moderado, con algún pico ocasional; hasta 220 ms, para que siempre haya un
    // buffer sin cortes con menos de 400 ms de latencia total
    out.push(r < 0.75 ? Math.random() * 130 : 130 + Math.random() * 90);
  }
  return out;
}

const ES = {
  title: 'Playout buffer: planchar el jitter (a costa de latencia)',
  caption: '20 paquetes de voz llegan desparejo. Movés el colchón y ves cuántos llegan tarde.',
  regen: 'Regenerar jitter',
  buffer: 'Buffer de playout',
  cuts: 'cortes',
  latency: 'latencia boca-a-oído',
  send: 'emisión',
  arr: 'llegada',
  play: 'playout',
  time: 'tiempo →',
  legSend: 'emitido cada 200 ms (parejo)',
  legArr: 'llega con jitter (desparejo)',
  legPlay: 'se reproduce a ritmo fijo',
  legBuf: 'espera en el buffer',
  legMiss: 'llegó tarde → corte',
  sweet: (lat: number) =>
    '<strong>¡Punto dulce!</strong> Cero cortes con ' + lat + ' ms de latencia total. Ese es exactamente el juego del playout buffer: el colchón más CHICO que absorba el jitter. (En VoIP, arriba de ~400 ms la conversación se vuelve incómoda.)',
  tooMuch: (lat: number) =>
    'Cero cortes… pero con <strong>' + lat + ' ms</strong> de latencia la conversación ya se pisa (el umbral incómodo ronda los 400 ms). Probá achicar el buffer: ¿cuánto podés bajar sin que aparezcan cortes?',
  late: (g: number) =>
    '<strong>' + g + ' paquete' + (g > 1 ? 's llegan' : ' llega') + ' tarde</strong> (la cruz roja): al momento de reproducirlos no habían llegado → glitch/silencio. Subí el buffer para absorber el jitter: el retardo de COLA variable en los routers es quien lo genera. Trade-off puro: <strong>+ buffer = − cortes, + latencia</strong>.',
};

const EN: typeof ES = {
  title: 'Playout buffer: smoothing out jitter (at the cost of latency)',
  caption: '20 voice packets arrive unevenly. Move the cushion and see how many arrive late.',
  regen: 'New jitter',
  buffer: 'Playout buffer',
  cuts: 'glitches',
  latency: 'mouth-to-ear latency',
  send: 'sent',
  arr: 'arrival',
  play: 'playout',
  time: 'time →',
  legSend: 'sent every 200 ms (even)',
  legArr: 'arrives with jitter (uneven)',
  legPlay: 'played at a fixed pace',
  legBuf: 'waits in the buffer',
  legMiss: 'arrived late → glitch',
  sweet: (lat) =>
    '<strong>Sweet spot!</strong> Zero glitches with ' + lat + ' ms of total latency. That is exactly the playout buffer game: the SMALLEST cushion that absorbs the jitter. (In VoIP, above ~400 ms the conversation becomes awkward.)',
  tooMuch: (lat) =>
    'Zero glitches… but with <strong>' + lat + ' ms</strong> of latency people already talk over each other (the awkward threshold is around 400 ms). Try shrinking the buffer: how low can you go before glitches appear?',
  late: (g) =>
    '<strong>' + g + ' packet' + (g > 1 ? 's arrive' : ' arrives') + ' late</strong> (the red cross): when it was time to play them they had not arrived → glitch/silence. Raise the buffer to absorb the jitter: the variable QUEUING delay in the routers is what causes it. Pure trade-off: <strong>+ buffer = − glitches, + latency</strong>.',
};

@Component({
  selector: 'app-playout-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <button type="button" class="btn" (click)="regen()"><app-icon name="reset" /> {{ t().regen }}</button>
        </div>
      </div>

      <div class="ctlbar">
        <label class="sld">
          <span>{{ t().buffer }}: <b>{{ buffer() }} ms</b></span>
          <input type="range" min="0" max="500" step="20" [value]="buffer()" (input)="onBuf($event)" />
        </label>
        <div class="stats">
          <div class="stat" [class.bad]="glitches() > 0" [class.good]="glitches() === 0">
            <div class="s-k">{{ t().cuts }}</div>
            <div class="s-v">{{ glitches() }} / {{ n }}</div>
          </div>
          <div class="stat" [class.warn]="totalLat() > 400">
            <div class="s-k">{{ t().latency }}</div>
            <div class="s-v">{{ totalLat() }} ms</div>
          </div>
        </div>
      </div>

      <div class="plot">
      <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" preserveAspectRatio="xMidYMid meet">
        <!-- filas -->
        <text [attr.x]="padL - 8" [attr.y]="ySend + 4" text-anchor="end" class="rowlab">{{ t().send }}</text>
        <text [attr.x]="padL - 8" [attr.y]="yArr + 4" text-anchor="end" class="rowlab">{{ t().arr }}</text>
        <text [attr.x]="padL - 8" [attr.y]="yPlay + 4" text-anchor="end" class="rowlab">{{ t().play }}</text>
        <line [attr.x1]="padL" [attr.y1]="ySend" [attr.x2]="w - padR" [attr.y2]="ySend" class="rowline" />
        <line [attr.x1]="padL" [attr.y1]="yArr" [attr.x2]="w - padR" [attr.y2]="yArr" class="rowline" />
        <line [attr.x1]="padL" [attr.y1]="yPlay" [attr.x2]="w - padR" [attr.y2]="yPlay" class="rowline" />

        @for (p of packets(); track p.i) {
          <!-- viaje por la red -->
          <line [attr.x1]="p.sendX" [attr.y1]="ySend" [attr.x2]="p.arrX" [attr.y2]="yArr" class="net" />
          <!-- espera en el buffer -->
          @if (!p.late) {
            <line [attr.x1]="p.arrX" [attr.y1]="yArr" [attr.x2]="p.playX" [attr.y2]="yPlay" class="buf" />
          }
          <circle [attr.cx]="p.sendX" [attr.cy]="ySend" r="4" class="send" />
          <circle [attr.cx]="p.arrX" [attr.cy]="yArr" r="5" class="arr" [class.spiky]="p.spike" />
          @if (p.late) {
            <path [attr.d]="cross(p.playX, yPlay)" class="miss" />
          } @else {
            <circle [attr.cx]="p.playX" [attr.cy]="yPlay" r="5" class="play" />
          }
        }

        <text [attr.x]="(padL + w - padR) / 2" [attr.y]="h - 10" text-anchor="middle" class="axis">{{ t().time }}</text>
      </svg>
      </div>

      <div class="legend keys">
        <span><i class="sw send"></i> {{ t().legSend }}</span>
        <span><i class="sw arr"></i> {{ t().legArr }}</span>
        <span><i class="sw play"></i> {{ t().legPlay }}</span>
        <span><i class="sw buf"></i> {{ t().legBuf }}</span>
        <span><i class="sw miss"></i> {{ t().legMiss }}</span>
      </div>

      <div class="status" [class.done]="glitches() === 0">
        <span [innerHTML]="verdict()"></span>
      </div>
    </div>
  `,
  styles: `
    .ctlbar { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; }
    .sld { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: min(240px, 100%); }
    .sld > span { font-size: 0.78rem; color: var(--text-dim); }
    .sld b { color: var(--text); font-family: Consolas, monospace; }
    .sld input { width: 100%; accent-color: var(--st-act); }
    .stats { min-width: min(260px, 100%); }
    .stat.good { border-color: var(--st-ok); } .stat.good .s-v { color: var(--st-ok-fg); }
    .stat.bad { border-color: var(--st-dead); } .stat.bad .s-v { color: var(--st-dead-fg); }
    .stat.warn { border-color: var(--st-wait); } .stat.warn .s-v { color: var(--st-wait-fg); }

    .plot { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; }
    svg { width: 100%; height: auto; display: block; }
    /* on a phone the diagram keeps a readable size and its box scrolls sideways */
    @media (max-width: 720px) {
      .plot { overflow-x: auto; }
      svg { min-width: 640px; }
    }
    .rowlab { fill: var(--st-idle); font-size: 11px; font-weight: 700; }
    .rowline { stroke: var(--w-line); stroke-width: 1; }
    .axis { fill: var(--st-idle); font-size: 11px; }
    .net { stroke: var(--st-idle-line); stroke-width: 1; }
    /* sent = idle, arrived = in flight (blue), waiting in the buffer = amber, played = ok, too late = red */
    .buf { stroke: var(--st-wait); stroke-opacity: 0.55; stroke-width: 1.4; }
    .send { fill: var(--st-idle); }
    .arr { fill: var(--st-act); }
    .arr.spiky { fill: var(--st-act-fg); }
    .play { fill: var(--st-ok); }
    .miss { stroke: var(--st-dead); stroke-width: 2.2; stroke-linecap: round; fill: none; }

    .keys { gap: 8px 16px; margin-top: 10px; font-size: 0.72rem; color: var(--text-dim); }
    .keys span { display: inline-flex; align-items: center; gap: 5px; }
    .sw { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .sw.send { background: var(--st-idle); } .sw.arr { background: var(--st-act); } .sw.play { background: var(--st-ok); }
    .sw.buf { width: 14px; height: 3px; border-radius: 2px; background: var(--st-wait); }
    .sw.miss { background: var(--st-dead); border-radius: 2px; }
  `,
})
export class PlayoutDetail {
  /** an x mark for a packet that arrived too late to be played */
  cross(x: number, y: number): string {
    return `M${x - 4},${y - 4} L${x + 4},${y + 4} M${x + 4},${y - 4} L${x - 4},${y + 4}`;
  }

  readonly t = injectText(ES, EN);
  readonly n = N;
  readonly w = W;
  readonly h = H;
  readonly padL = PAD_L;
  readonly padR = PAD_R;
  readonly ySend = Y_SEND;
  readonly yArr = Y_ARR;
  readonly yPlay = Y_PLAY;

  readonly buffer = signal(120);
  private readonly jitter = signal(makeJitter());

  onBuf(ev: Event): void {
    this.buffer.set(+(ev.target as HTMLInputElement).value);
  }
  regen(): void {
    this.jitter.set(makeJitter());
  }

  /** escala de tiempo → x */
  private tx(t: number): number {
    const tMax = (N - 1) * PERIOD + BASE_DELAY + 500 + 60;
    return PAD_L + (t / tMax) * (W - PAD_L - PAD_R);
  }

  readonly packets = computed(() => {
    const B = this.buffer();
    const jit = this.jitter();
    return jit.map((j, i) => {
      const sendT = i * PERIOD;
      const arrT = sendT + BASE_DELAY + j;
      const playT = BASE_DELAY + B + i * PERIOD; // agenda fija desde el primer instante posible
      return {
        i,
        sendX: this.tx(sendT),
        arrX: this.tx(arrT),
        playX: this.tx(playT),
        late: arrT > playT,
        spike: j > 130,
      };
    });
  });

  readonly glitches = computed(() => this.packets().filter((p) => p.late).length);
  readonly totalLat = computed(() => BASE_DELAY + this.buffer());

  readonly verdict = computed(() => {
    const t = this.t();
    const g = this.glitches();
    const lat = this.totalLat();
    if (g === 0 && lat <= 400) return t.sweet(lat);
    if (g === 0) return t.tooMuch(lat);
    return t.late(g);
  });
}
