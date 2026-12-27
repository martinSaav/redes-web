import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { EventLog } from '../kit/event-log';
import { Icon } from '../kit/icon';

interface Flight {
  id: number;
  seq: number; // data: nº de segmento · ack: nº esperado (acumulativo)
  kind: 'data' | 'ack';
  p: number; // 0..1
  lost: boolean;
  lostAt: number; // where it was when it got lost: it fades there
  retx: boolean;
}

interface CwndPoint {
  cwnd: number;
  ss: number;
  ev?: 'fr' | 'to'; // marca de evento (fast retransmit / timeout)
}

const N = 16; // segmentos a transferir (cada uno = 1 MSS)
const RWND = 20; // ventana del receptor (no limita: cwnd es la protagonista)
const SSTHRESH0 = 8;
const TRAVEL = 2400; // ms de viaje one-way
const RTO = 6600; // ms de timeout, el valor que sale de la fórmula
const AUTO_GAP = 950; // ms entre envíos automáticos

const ES = {
  ...COMMON_ES,
  title: 'Simulador TCP: cliente ↔ servidor, en vivo',
  caption:
    'Vos manejás la red: <strong>hacé click en un segmento en vuelo para perderlo</strong> y mirá si TCP se recupera con <strong>3 ACKs duplicados (fast retransmit)</strong> o por <strong>timeout</strong>.',
  send: 'Enviar',
  window: 'ventana',
  phase: 'fase',
  dupAcks: 'ACKs duplicados',
  spark: 'cwnd en el tiempo',
  client: 'CLIENTE',
  hint: 'el canal · click en un segmento o ACK = se pierde',
  lose: 'Click para perder',
  server: 'SERVIDOR',
  expects: 'espera',
  legOk: 'ACKeado / entregado a la app',
  legSent: 'enviado, sin ACK',
  legReady: 'usable (en ventana)',
  legBuf: 'recibido fuera de orden (buffer)',
  legTmr: 'timer RTO corriendo',
  intro:
    'Arrancá con Auto (o mandá segmentos con Enviar). Cuando haya varios en vuelo, hacé <strong>click en uno</strong> para perderlo y observá el cwnd y los ACKs duplicados.',
  sent: (seq: number, inFlight: number, win: number) =>
    'Cliente: sale <strong>seq ' + seq + '</strong>. En vuelo: ' + inFlight + ' (ventana ' + win + ').',
  lost: (what: string) =>
    '¡Perdiste <strong>' + what + '</strong>! Mirá qué gatilla: 3 ACKs duplicados (fast retransmit) o, si el flujo se corta, un timeout.',
  inOrder: (seq: number, r: number) =>
    'Servidor: <strong>seq ' + seq + '</strong> en orden → entrego a la app y ACKeo pidiendo <strong>' + r + '</strong> (acumulativo).',
  outOfOrder: (seq: number, r: number) =>
    'Servidor: seq ' + seq + ' fuera de orden → lo <strong>BUFFEREO</strong> (ámbar: espera el hueco) y mando <strong>ACK duplicado</strong> pidiendo ' + r + '.',
  leaveFr: (ack: number, ss: number) =>
    'Cliente: ACK ' + ack + ' confirma la retransmisión → sale de <strong>fast recovery</strong>, cwnd = ssthresh = ' + ss + ' (congestion avoidance).',
  ss: (ack: number, cwnd: number) =>
    'Cliente: ACK ' + ack + ' nuevo → <strong>slow start</strong>: cwnd = ' + cwnd + ' (se duplica cada RTT).',
  ca: (ack: number, cwnd: string) =>
    'Cliente: ACK ' + ack + ' nuevo → <strong>congestion avoidance</strong>: cwnd sube +1/cwnd (≈ ' + cwnd + ').',
  fastRetx: (base: number, nss: number, cwnd: number) =>
    '<strong>3 ACKs duplicados</strong> → <strong>FAST RETRANSMIT</strong> de seq ' + base + ' sin esperar timeout. ssthresh = cwnd/2 = ' + nss + ', cwnd = ' + cwnd + ' (fast recovery). Es la señal LEVE: los ACKs siguen fluyendo.',
  inflate: (d: number, cwnd: number) =>
    'Cliente: ACK dup #' + d + ' → infla cwnd a ' + cwnd + ' (cada dup extra es un segmento que SÍ llegó).',
  dup: (ack: number, d: number) =>
    'Cliente: ACK ' + ack + ' <strong>duplicado</strong> (#' + d + '). Con 3 se dispara fast retransmit: todavía falta.',
  oldDup: (ack: number) =>
    'Cliente: ACK ' + ack + ' duplicado, pero por un segmento de <strong>antes del timeout</strong>: ya no cuenta, la pérdida ya se está atendiendo.',
  timeout: (base: number, nss: number, few: boolean) =>
    '<strong>TIMEOUT</strong> de seq ' + base + ' → señal GRAVE: <strong>cwnd = 1</strong> y vuelta a slow start (ssthresh = ' + nss + '). El RTO <strong>se duplica</strong> hasta que llegue un ACK nuevo.' +
    (few ? ' No llegaron 3 ACKs duplicados para el fast retransmit.' : ''),
  done: (n: number) =>
    '<strong>Transferencia completa</strong>: los ' + n + ' segmentos entregados en orden. Fijate en la curva de cwnd: el arranque exponencial (slow start) y los "dientes de sierra" que dejó cada pérdida (AIMD).',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'TCP simulator: client ↔ server, live',
  caption:
    'You run the network: <strong>click a segment in flight to lose it</strong> and see whether TCP recovers with <strong>3 duplicate ACKs (fast retransmit)</strong> or through a <strong>timeout</strong>.',
  send: 'Send',
  window: 'window',
  phase: 'phase',
  dupAcks: 'duplicate ACKs',
  spark: 'cwnd over time',
  client: 'CLIENT',
  hint: 'the channel · click a segment or ACK = it gets lost',
  lose: 'Click to lose it',
  server: 'SERVER',
  expects: 'expects',
  legOk: 'ACKed / delivered to the app',
  legSent: 'sent, not ACKed',
  legReady: 'usable (in window)',
  legBuf: 'received out of order (buffer)',
  legTmr: 'RTO timer running',
  intro:
    'Start with Auto (or send segments with Send). When several are in flight, <strong>click one</strong> to lose it and watch cwnd and the duplicate ACKs.',
  sent: (seq, inFlight, win) =>
    'Client: <strong>seq ' + seq + '</strong> goes out. In flight: ' + inFlight + ' (window ' + win + ').',
  lost: (what) =>
    'You lost <strong>' + what + '</strong>! See what it triggers: 3 duplicate ACKs (fast retransmit) or, if the flow stops, a timeout.',
  inOrder: (seq, r) =>
    'Server: <strong>seq ' + seq + '</strong> in order → I deliver it to the app and ACK asking for <strong>' + r + '</strong> (cumulative).',
  outOfOrder: (seq, r) =>
    'Server: seq ' + seq + ' out of order → I <strong>BUFFER</strong> it (amber: waiting for the gap) and send a <strong>duplicate ACK</strong> asking for ' + r + '.',
  leaveFr: (ack, ss) =>
    'Client: ACK ' + ack + ' confirms the retransmission → leaves <strong>fast recovery</strong>, cwnd = ssthresh = ' + ss + ' (congestion avoidance).',
  ss: (ack, cwnd) =>
    'Client: new ACK ' + ack + ' → <strong>slow start</strong>: cwnd = ' + cwnd + ' (it doubles every RTT).',
  ca: (ack, cwnd) =>
    'Client: new ACK ' + ack + ' → <strong>congestion avoidance</strong>: cwnd grows by +1/cwnd (≈ ' + cwnd + ').',
  fastRetx: (base, nss, cwnd) =>
    '<strong>3 duplicate ACKs</strong> → <strong>FAST RETRANSMIT</strong> of seq ' + base + ' without waiting for a timeout. ssthresh = cwnd/2 = ' + nss + ', cwnd = ' + cwnd + ' (fast recovery). It is the MILD signal: ACKs keep flowing.',
  inflate: (d, cwnd) =>
    'Client: dup ACK #' + d + ' → inflates cwnd to ' + cwnd + ' (each extra dup is a segment that DID arrive).',
  dup: (ack, d) =>
    'Client: <strong>duplicate</strong> ACK ' + ack + ' (#' + d + '). At 3, fast retransmit fires, not there yet.',
  oldDup: (ack) =>
    'Client: duplicate ACK ' + ack + ', but for a segment from <strong>before the timeout</strong>: it no longer counts, that loss is already being handled.',
  timeout: (base, nss, few) =>
    '<strong>TIMEOUT</strong> of seq ' + base + ' → SEVERE signal: <strong>cwnd = 1</strong> and back to slow start (ssthresh = ' + nss + '). The RTO <strong>doubles</strong> until a new ACK arrives.' +
    (few ? ' There weren’t 3 duplicate ACKs for fast retransmit.' : ''),
  done: (n) =>
    '<strong>Transfer complete</strong>: all ' + n + ' segments delivered in order. Look at the cwnd curve: the exponential start (slow start) and the "sawtooth" each loss left behind (AIMD).',
};

type Text = typeof ES;

@Component({
  selector: 'app-tcp-sim',
  imports: [EventLog, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption" [innerHTML]="t().caption"></div>
        </div>
        <div class="controls">
          <button type="button" class="btn primary" (click)="send()" [disabled]="!canSend()">
            <app-icon name="next" /> {{ t().send }}
          </button>
          <button type="button" class="btn" [attr.aria-pressed]="auto()" (click)="toggleAuto()">
            <app-icon [name]="auto() ? 'pause' : 'play'" /> {{ auto() ? t().autoPause : t().autoPlay }}
          </button>
          <button type="button" class="btn icon" (click)="reset()" [title]="t().reset" [attr.aria-label]="t().reset">
            <app-icon name="reset" />
          </button>
          <div class="seg" role="group" [attr.aria-label]="t().speed">
            @for (s of speedOptions; track s) {
              <button type="button" [class.on]="speed() === s" [attr.aria-pressed]="speed() === s" (click)="speed.set(s)">{{ dec(s) }}×</button>
            }
          </div>
        </div>
      </div>

      <!-- panel de congestión -->
      <div class="cpanel">
        <div class="metrics">
          <div class="metric big">
            <span class="mlab">cwnd</span>
            <span class="mval cw">{{ cwndInt() }} <small>MSS</small></span>
          </div>
          <div class="metric">
            <span class="mlab">ssthresh</span>
            <span class="mval">{{ ssthreshInt() }}</span>
          </div>
          <div class="metric">
            <span class="mlab">{{ t().window }} = min(cwnd, rwnd)</span>
            <span class="mval">{{ windowSize() }} <small>· rwnd {{ rwnd }}</small></span>
          </div>
          <div class="metric">
            <span class="mlab">{{ t().phase }}</span>
            <span class="chip phase" [class.act]="phase() !== 'fr'" [class.want]="phase() === 'fr'">{{ phaseLabel() }}</span>
          </div>
          <div class="metric">
            <span class="mlab">{{ t().dupAcks }}</span>
            <span class="mval dup" [class.hot]="dupAcks() > 0">{{ dupAcks() }}<small> / 3</small></span>
          </div>
        </div>
        <div class="spark">
          <svg viewBox="0 0 200 62" preserveAspectRatio="none">
            <line x1="0" [attr.y1]="sy(ssLast())" x2="200" [attr.y2]="sy(ssLast())" class="ssline" />
            @if (cwndPath()) {
              <polyline [attr.points]="cwndPath()" class="cwline" />
            }
            @for (m of cwndMarks(); track $index) {
              <circle [attr.cx]="m.x" [attr.cy]="m.y" r="2.4" [class]="m.cls" />
            }
          </svg>
          <div class="sparklab">{{ t().spark }} · <i class="mk fr"></i> fast retransmit · <i class="mk to"></i> timeout</div>
        </div>
      </div>

      <div class="board">
        <!-- CLIENTE (emisor) -->
        <div class="strip-row">
          <div class="side-label">
            {{ t().client }}
            <small>sendBase={{ sendBase() }} · nextSeq={{ nextSeq() }}</small>
          </div>
          <div class="strip">
            @if (windowBox().show) {
              <div class="window" [style.left.%]="windowBox().left" [style.width.%]="windowBox().width">
                <span class="wlabel">{{ t().window }} {{ windowSize() }}</span>
              </div>
            }
            @for (sq of senderSquares(); track sq.i) {
              <div class="sq" [class]="sq.cls">
                {{ sq.i }}
                @if (sq.timerPct !== null) {
                  <div class="tbar"><div class="tfill" [style.width.%]="sq.timerPct"></div></div>
                }
              </div>
            }
          </div>
        </div>

        <!-- CANAL -->
        <div class="channel">
          <div class="channel-hint">{{ t().hint }}</div>
          @for (f of flights(); track f.id) {
            <button
              class="flight"
              [class.ack]="f.kind === 'ack'"
              [class.retx]="f.retx"
              [class.lost]="f.lost"
              [style.left]="'clamp(26px, ' + flightX(f) + '%, 100% - 26px)'"
              [style.top.px]="flightY(f)"
              [style.opacity]="flightOpacity(f)"
              (click)="shoot(f.id)"
              [title]="t().lose"
            >
              {{ f.kind === 'data' ? 'seq ' + f.seq : 'ack ' + f.seq }}
            </button>
          }
        </div>

        <!-- SERVIDOR (receptor) -->
        <div class="strip-row">
          <div class="side-label">
            {{ t().server }}
            <small>{{ t().expects }} seq={{ rcvBase() }}</small>
          </div>
          <div class="strip">
            @for (sq of receiverSquares(); track sq.i) {
              <div class="sq" [class]="sq.cls">
                {{ sq.i }}
                @if (sq.i === rcvBase() && rcvBase() < n) {
                  <div class="pointer">▲</div>
                }
              </div>
            }
          </div>
        </div>
      </div>

      <div class="legend">
        <span class="chip ok">{{ t().legOk }}</span>
        <span class="chip act">{{ t().legSent }}</span>
        <span class="chip ready">{{ t().legReady }}</span>
        <span class="chip want">{{ t().legBuf }}</span>
        <span class="chip"><i class="tkey"></i>{{ t().legTmr }}</span>
      </div>

      <app-event-log [entries]="entries()" [done]="done()">
        <span empty [innerHTML]="t().intro"></span>
      </app-event-log>
    </div>
  `,
  styles: `
    .caption ::ng-deep strong { color: var(--text); }

    .cpanel { display: flex; gap: 12px; align-items: stretch; margin-bottom: 12px; flex-wrap: wrap; }
    .metrics { display: flex; gap: 8px; flex-wrap: wrap; }
    .metric { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px 12px; display: flex; flex-direction: column; gap: 3px; justify-content: center; min-width: 92px; }
    .metric.big { min-width: 110px; }
    .mlab { font-size: 0.6rem; color: var(--st-idle); text-transform: uppercase; letter-spacing: 0.03em; }
    .mval { font-family: Consolas, monospace; font-size: 1.05rem; font-weight: 800; color: var(--text); }
    .mval small { font-size: 0.6rem; color: var(--st-idle); font-weight: 500; }
    .mval.cw { font-size: 1.5rem; color: var(--text); }
    .mval.dup { color: var(--st-idle); }
    .mval.dup.hot { color: var(--st-wait-fg); }
    .phase { width: fit-content; }

    .spark { flex: 1; min-width: 260px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px 10px; display: flex; flex-direction: column; }
    .spark svg { width: 100%; height: 62px; }
    .ssline { stroke: var(--st-idle); stroke-width: 0.6; stroke-dasharray: 3 2; vector-effect: non-scaling-stroke; }
    .cwline { fill: none; stroke: var(--st-act); stroke-width: 1.4; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    /* fast retransmit recovers (waiting for the gap); a timeout is the hard failure */
    circle.fr { fill: var(--st-wait); } circle.to { fill: var(--st-dead); }
    .sparklab { font-size: 0.58rem; color: var(--st-idle); margin-top: 4px; }
    .sparklab .mk { display: inline-block; width: 7px; height: 7px; border-radius: 50%; vertical-align: 0; margin: 0 1px 0 4px; }
    .sparklab .mk.fr { background: var(--st-wait); } .sparklab .mk.to { background: var(--st-dead); }

    .board { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; padding: 14px; overflow: hidden; }
    .strip-row { display: flex; align-items: center; gap: 12px; }
    .side-label { width: 100px; flex-shrink: 0; font-size: 0.74rem; font-weight: 800; color: var(--text-dim); display: flex; flex-direction: column; }
    .side-label small { font-weight: 500; color: var(--st-idle); font-family: Consolas, monospace; font-size: 0.64rem; }
    .strip { position: relative; flex: 1; display: flex; gap: 0; padding: 8px 0; }
    .sq {
      position: relative; flex: 1; margin: 0 2px; height: 40px; border-radius: 7px;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 0.8rem; font-family: Consolas, monospace;
      background: var(--w-card); color: var(--st-idle); border: 1.5px solid var(--w-line);
      transition: background 0.25s, border-color 0.25s, color 0.25s;
    }
    .sq.ok { background: var(--st-ok-bg); border-color: var(--st-ok); color: var(--st-ok-fg); }
    .sq.sent { background: var(--st-act-bg); border-color: var(--st-act); color: var(--st-act-fg); }
    .sq.ready { background: var(--w-card); border-color: var(--st-idle-line); border-style: dashed; color: var(--text); }
    .sq.buf { background: var(--st-wait-bg); border-color: var(--st-wait); color: var(--st-wait-fg); }
    .sq.del { background: var(--st-ok-bg); border-color: var(--st-ok); color: var(--st-ok-fg); }
    .tbar { position: absolute; left: 3px; right: 3px; bottom: 3px; height: 4px; background: var(--w-stage); border-radius: 2px; overflow: hidden; }
    .tfill { height: 100%; background: var(--st-wait); border-radius: 2px; }
    .pointer { position: absolute; bottom: -18px; left: 50%; transform: translateX(-50%); color: var(--text); font-size: 0.7rem; }
    .window {
      position: absolute; top: 0; bottom: 0; border: 2px solid var(--text-dim); border-radius: 10px;
      pointer-events: none; transition: left 0.45s ease, width 0.45s ease; z-index: 2;
    }
    .wlabel { position: absolute; top: -10px; left: 6px; background: var(--w-stage); color: var(--text); font-size: 0.62rem; font-weight: 700; padding: 0 5px; border-radius: 4px; white-space: nowrap; }

    .channel { position: relative; height: 190px; margin: 6px 0 6px 112px; border-top: 1px dashed var(--w-line); border-bottom: 1px dashed var(--w-line); }
    .channel-hint { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: var(--st-idle); font-size: 0.75rem; white-space: nowrap; pointer-events: none; }
    .flight {
      position: absolute; transform: translateX(-50%); z-index: 3;
      background: var(--st-act-bg); color: var(--st-act-fg); border: 1.5px solid var(--st-act); border-radius: 6px;
      font-family: Consolas, monospace; font-weight: 800; font-size: 0.72rem;
      padding: 4px 7px; cursor: crosshair; white-space: nowrap;
    }
    .flight.ack { background: var(--st-ok-bg); border-color: var(--st-ok); color: var(--st-ok-fg); }
    /* a retransmission is still data in flight: dashed, same state */
    .flight.retx { border-style: dashed; }
    .flight.lost { cursor: default; background: var(--st-dead-bg); border-color: var(--st-dead); border-style: dashed; color: var(--st-dead-fg); }
    .flight:hover:not(.lost) { outline: 2px solid var(--text); }

    .legend { margin-top: 10px; }
    .chip.ready { border-style: dashed; color: var(--text); }
    .tkey { width: 18px; height: 4px; border-radius: 2px; background: var(--st-wait); }

    /* on a phone the names go above and below the strips, so the boxes get the whole width */
    @media (max-width: 720px) {
      .board { padding: 10px 8px; }
      .strip-row { flex-direction: column; align-items: stretch; gap: 6px; }
      .channel + .strip-row { flex-direction: column-reverse; gap: 14px; }
      .side-label { width: auto; flex-direction: row; align-items: baseline; gap: 8px; }
      .channel { margin-left: 0; }
      .sq { margin: 0 1px; min-width: 0; font-size: 0.66rem; border-radius: 5px; }
      .metrics { flex: 1; display: grid; grid-template-columns: 1fr 1fr; }
      .metric { min-width: 0; }
      .metric:last-child { grid-column: 1 / -1; }
      .spark { min-width: 100%; }
      .channel-hint { white-space: normal; width: 80%; text-align: center; }
    }
    @media (max-width: 360px) {
      .sq { margin: 0 0.5px; font-size: 0.58rem; letter-spacing: -0.5px; }
    }
  `,
})
export class TcpSim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly n = N;
  readonly rwnd = RWND;
  readonly speedOptions = [0.5, 1, 2];

  readonly speed = signal(1);
  readonly auto = signal(false);

  // emisor
  readonly sendBase = signal(0); // primer byte/segmento sin ACK
  readonly nextSeq = signal(0);
  readonly cwnd = signal(1); // en MSS (float)
  readonly ssthresh = signal(SSTHRESH0);
  readonly dupAcks = signal(0);
  readonly phase = signal<'ss' | 'ca' | 'fr'>('ss');

  // receptor
  readonly rcvBase = signal(0); // próximo esperado (ACK acumulativo)
  private buffered: boolean[] = Array(N).fill(false);
  readonly deliveredV = signal<boolean[]>(Array(N).fill(false));
  readonly bufferedV = signal<boolean[]>(Array(N).fill(false));

  readonly flights = signal<Flight[]>([]);
  readonly cwndHist = signal<CwndPoint[]>([{ cwnd: 1, ss: SSTHRESH0 }]);
  /** each line is kept as a function of the texts, so the whole log follows the language */
  private readonly events = signal<((t: Text) => string)[]>([]);
  readonly entries = computed(() => {
    const t = this.t();
    return this.events().map((e) => e(t));
  });
  readonly done = signal(false);

  private rtoTimer: number | null = null; // ms del timer del segmento más viejo sin ACK
  /** se duplica en cada timeout y vuelve a RTO con el primer ACK nuevo */
  private rto = RTO;
  /** segments sent before the last timeout: their duplicate ACKs say nothing new */
  private recover = 0;
  readonly timerTick = signal(0);

  private nextId = 1;
  private rafId = 0;
  private lastTs = 0;
  private autoAcc = 0;
  private loopOn = false;

  readonly cwndInt = computed(() => Math.floor(this.cwnd()));
  readonly ssthreshInt = computed(() => Math.floor(this.ssthresh()));
  readonly windowSize = computed(() => Math.min(Math.floor(this.cwnd()), this.rwnd, N));

  /** caja de la ventana clampeada al último slot (nunca desborda la franja) */
  readonly windowBox = computed(() => {
    const base = Math.min(this.sendBase(), N);
    const right = Math.min(base + this.windowSize(), N);
    const width = Math.max(0, right - base);
    return { left: (base / N) * 100, width: (width / N) * 100, show: width > 0 && base < N };
  });

  phaseLabel(): string {
    return this.phase() === 'ss' ? 'slow start' : this.phase() === 'ca' ? 'congestion avoid.' : 'fast recovery';
  }

  readonly senderSquares = computed(() => {
    this.timerTick();
    const base = this.sendBase();
    const next = this.nextSeq();
    const win = this.windowSize();
    const out: { i: number; cls: string; timerPct: number | null }[] = [];
    for (let i = 0; i < N; i++) {
      let cls = 'off';
      if (i < base) cls = 'ok';
      else if (i < next) cls = 'sent';
      else if (i < base + win) cls = 'ready';
      const timerPct =
        i === base && this.rtoTimer !== null ? Math.min((this.rtoTimer / this.rto) * 100, 100) : null;
      out.push({ i, cls: 'sq ' + cls, timerPct });
    }
    return out;
  });

  readonly receiverSquares = computed(() => {
    const del = this.deliveredV();
    const buf = this.bufferedV();
    const out: { i: number; cls: string }[] = [];
    for (let i = 0; i < N; i++) {
      let cls = 'off';
      if (del[i]) cls = 'del';
      else if (buf[i]) cls = 'buf';
      out.push({ i, cls: 'sq ' + cls });
    }
    return out;
  });

  // ---- sparkline ----
  private readonly maxCw = RWND + 2;
  ssLast(): number {
    const h = this.cwndHist();
    return h[h.length - 1]?.ss ?? SSTHRESH0;
  }
  sy(v: number): number {
    return 60 - (Math.min(v, this.maxCw) / this.maxCw) * 56;
  }
  private sx(i: number, len: number): number {
    if (len <= 1) return 0;
    return (i / (len - 1)) * 200;
  }
  readonly cwndPath = computed(() => {
    const h = this.cwndHist();
    if (h.length < 2) return '';
    return h.map((pt, i) => this.sx(i, h.length).toFixed(1) + ',' + this.sy(pt.cwnd).toFixed(1)).join(' ');
  });
  readonly cwndMarks = computed(() => {
    const h = this.cwndHist();
    const out: { x: number; y: number; cls: string }[] = [];
    h.forEach((pt, i) => {
      if (pt.ev) out.push({ x: this.sx(i, h.length), y: this.sy(pt.cwnd), cls: pt.ev });
    });
    return out;
  });

  private pushCwnd(ev?: 'fr' | 'to'): void {
    this.cwndHist.update((h) => {
      const nh = [...h, { cwnd: this.cwnd(), ss: this.ssthresh(), ev }];
      return nh.length > 90 ? nh.slice(nh.length - 90) : nh;
    });
  }

  canSend(): boolean {
    return !this.done() && this.nextSeq() - this.sendBase() < this.windowSize() && this.nextSeq() < N;
  }

  dec(n: number): string {
    return String(n).replace('.', this.t().decimal);
  }
  /** over its box; the last ACK asks for a segment that has no box */
  flightX(f: Flight): number {
    const laneOffset = f.kind === 'ack' ? 2.2 : -1.2;
    return ((Math.min(f.seq, N - 1) + 0.5) / N) * 100 + laneOffset;
  }
  flightY(f: Flight): number {
    const h = 150;
    const p = f.lost ? f.lostAt : Math.min(f.p, 1);
    return f.kind === 'data' ? 8 + p * h : 8 + (1 - p) * h;
  }
  flightOpacity(f: Flight): number {
    if (!f.lost) return 1;
    return Math.max(0, 1 - Math.max(0, f.p - f.lostAt - 0.15) / 0.25);
  }

  toggleAuto(): void {
    if (this.done()) this.reset(); // the transfer ended: start another one
    this.auto.update((v) => !v);
    if (this.auto()) {
      this.autoAcc = AUTO_GAP;
      this.ensureLoop();
    }
  }

  send(): void {
    if (!this.canSend()) return;
    const seq = this.nextSeq();
    this.spawnData(seq, false);
    this.nextSeq.set(seq + 1);
    if (this.rtoTimer === null) this.rtoTimer = 0;
    const inFlight = seq + 1 - this.sendBase();
    const win = this.windowSize();
    this.logEv((t) => t.sent(seq, inFlight, win));
    this.ensureLoop();
  }

  shoot(id: number): void {
    this.flights.update((arr) =>
      arr.map((f) => {
        if (f.id === id && !f.lost) {
          const what = (f.kind === 'data' ? 'seq ' : 'ack ') + f.seq;
          this.logEv((t) => t.lost(what));
          return { ...f, lost: true, lostAt: f.p };
        }
        return f;
      }),
    );
  }

  private spawnData(seq: number, retx: boolean): void {
    this.flights.update((arr) => [...arr, { id: this.nextId++, seq, kind: 'data', p: 0, lost: false, lostAt: 0, retx }]);
  }
  private spawnAck(ackNum: number): void {
    this.flights.update((arr) => [...arr, { id: this.nextId++, seq: ackNum, kind: 'ack', p: 0, lost: false, lostAt: 0, retx: false }]);
  }

  private ensureLoop(): void {
    if (this.loopOn) return;
    this.loopOn = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }
  private stopLoop(): void {
    this.loopOn = false;
    cancelAnimationFrame(this.rafId);
  }

  private readonly tick = (now: number): void => {
    if (!this.loopOn) return;
    const dt = Math.max(0, Math.min(now - this.lastTs, 100)) * this.speed();
    this.lastTs = now;

    const arrivedData: number[] = [];
    const arrivedAcks: number[] = [];
    this.flights.update((arr) => {
      const next: Flight[] = [];
      for (const f of arr) {
        const np = f.p + dt / TRAVEL;
        if (f.lost) {
          if (np < f.lostAt + 0.4) next.push({ ...f, p: np });
          continue;
        }
        if (np >= 1) {
          (f.kind === 'data' ? arrivedData : arrivedAcks).push(f.seq);
        } else {
          next.push({ ...f, p: np });
        }
      }
      return next;
    });
    for (const seq of arrivedData) this.onDataArrive(seq);
    for (const ack of arrivedAcks) this.onAckArrive(ack);

    // timer RTO
    if (this.rtoTimer !== null) {
      this.rtoTimer += dt;
      if (this.rtoTimer >= this.rto) this.onTimeout();
    }
    this.timerTick.update((v) => v + 1);

    if (this.auto()) {
      this.autoAcc += dt;
      if (this.autoAcc >= AUTO_GAP) {
        this.autoAcc = 0;
        if (this.canSend()) this.send();
      }
    }

    this.checkDone();

    const idle = this.flights().length === 0 && this.rtoTimer === null && !this.auto();
    if (idle || this.done()) {
      this.stopLoop();
      return;
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  private onDataArrive(seq: number): void {
    const rb = this.rcvBase();
    if (seq < rb) {
      // ya entregado → re-ACK acumulativo
      this.spawnAck(rb);
      return;
    }
    if (!this.buffered[seq]) {
      this.buffered[seq] = true;
      this.bufferedV.set([...this.buffered]);
    }
    // entregar contiguos desde rcvBase
    let r = rb;
    const del = [...this.deliveredV()];
    while (r < N && this.buffered[r]) {
      del[r] = true;
      r++;
    }
    this.deliveredV.set(del);
    this.rcvBase.set(r);
    if (seq === rb) {
      this.logEv((t) => t.inOrder(seq, r));
    } else {
      this.logEv((t) => t.outOfOrder(seq, r));
    }
    this.spawnAck(r); // ACK = próximo esperado
  }

  private onAckArrive(ack: number): void {
    const base = this.sendBase();
    if (ack > base) {
      // ACK NUEVO
      this.sendBase.set(ack);
      this.rto = RTO;
      this.dupAcks.set(0);
      if (this.phase() === 'fr') {
        // salir de fast recovery: cwnd baja a ssthresh (deflación)
        this.cwnd.set(this.ssthresh());
        this.phase.set('ca');
        const ss = this.ssthreshInt();
        this.logEv((t) => t.leaveFr(ack, ss));
      } else {
        if (this.cwnd() < this.ssthresh()) {
          // slow start: +1 MSS por ACK (exponencial por RTT)
          this.cwnd.update((c) => c + 1);
          if (this.cwnd() >= this.ssthresh()) this.phase.set('ca');
          const cw = this.cwndInt();
          this.logEv((t) => t.ss(ack, cw));
        } else {
          // congestion avoidance: +1 MSS por RTT ≈ +1/cwnd por ACK
          this.cwnd.update((c) => c + 1 / c);
          this.phase.set('ca');
          const cw = this.cwnd().toFixed(2);
          this.logEv((t) => t.ca(ack, cw.replace('.', t.decimal)));
        }
      }
      this.pushCwnd();
      this.rtoTimer = this.sendBase() < this.nextSeq() ? 0 : null;
    } else if (ack === base && base < this.recover) {
      this.logEv((t) => t.oldDup(ack));
    } else if (ack === base) {
      // ACK DUPLICADO
      this.dupAcks.update((d) => d + 1);
      const d = this.dupAcks();
      if (d === 3) {
        // FAST RETRANSMIT (Reno)
        const nss = Math.max(Math.floor(this.cwnd() / 2), 2);
        this.ssthresh.set(nss);
        this.cwnd.set(nss + 3);
        this.phase.set('fr');
        this.spawnData(base, true);
        this.rtoTimer = 0;
        this.pushCwnd('fr');
        const cw = this.cwndInt();
        this.logEv((t) => t.fastRetx(base, nss, cw));
      } else if (d > 3) {
        // inflar ventana en fast recovery
        this.cwnd.update((c) => c + 1);
        this.pushCwnd();
        const cw = this.cwndInt();
        this.logEv((t) => t.inflate(d, cw));
      } else {
        this.logEv((t) => t.dup(ack, d));
      }
    }
    // ack < base: viejo, se ignora
  }

  private onTimeout(): void {
    const base = this.sendBase();
    if (base >= N) {
      this.rtoTimer = null;
      return;
    }
    const few = this.dupAcks() < 3;
    const nss = Math.max(Math.floor(this.cwnd() / 2), 2);
    this.ssthresh.set(nss);
    this.cwnd.set(1);
    this.phase.set('ss');
    this.dupAcks.set(0);
    this.spawnData(base, true);
    this.rtoTimer = 0;
    this.rto *= 2;
    this.recover = this.nextSeq();
    this.pushCwnd('to');
    this.logEv((t) => t.timeout(base, nss, few));
  }

  private checkDone(): void {
    if (this.done()) return;
    if (this.sendBase() >= N && this.rcvBase() >= N && this.flights().length === 0) {
      this.done.set(true);
      this.auto.set(false);
      this.rtoTimer = null;
      this.logEv((t) => t.done(N));
    }
  }

  reset(): void {
    this.stopLoop();
    this.auto.set(false);
    this.done.set(false);
    this.sendBase.set(0);
    this.nextSeq.set(0);
    this.cwnd.set(1);
    this.ssthresh.set(SSTHRESH0);
    this.dupAcks.set(0);
    this.phase.set('ss');
    this.rcvBase.set(0);
    this.buffered = Array(N).fill(false);
    this.deliveredV.set(Array(N).fill(false));
    this.bufferedV.set(Array(N).fill(false));
    this.flights.set([]);
    this.cwndHist.set([{ cwnd: 1, ss: SSTHRESH0 }]);
    this.rtoTimer = null;
    this.rto = RTO;
    this.recover = 0;
    this.timerTick.update((v) => v + 1);
    this.events.set([]);
  }

  private logEv(e: (t: Text) => string): void {
    this.events.update((l) => [...l, e]);
  }

  ngOnDestroy(): void {
    this.stopLoop();
  }
}
