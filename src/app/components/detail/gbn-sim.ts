import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  signal,
} from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { EventLog } from '../kit/event-log';
import { Icon } from '../kit/icon';

interface Flight {
  id: number;
  seq: number;
  kind: 'data' | 'ack';
  p: number; // 0..1
  lost: boolean;
  lostAt: number; // where it was when it got lost: it fades there
  retx: boolean;
}

const TOTAL = 8;
const N = 4;
const TRAVEL = 2600; // ms de viaje
const RTO = 6800; // ms de timeout
const AUTO_GAP = 1150; // ms entre envíos automáticos

const ES = {
  ...COMMON_ES,
  title: 'Simulador: Go-Back-N vs Selective Repeat',
  caption: 'Vos manejás la red: <strong>hacé click en un paquete en vuelo para perderlo</strong> y mirá cómo reacciona cada protocolo.',
  send: 'Enviar',
  sender: 'EMISOR',
  window: 'ventana',
  hint: 'el canal · click en un paquete = se pierde',
  lose: 'Click para perder este paquete',
  receiver: 'RECEPTOR',
  expect: 'espero',
  legOk: 'confirmado / entregado',
  legSent: 'enviado, sin ACK',
  legReady: 'usable (en ventana)',
  legBuf: 'buffereado fuera de orden',
  legTmr: 'timer RTO corriendo',
  intro: 'Elegí el modo, mandá paquetes con Enviar (o activá Auto) y rompé la red haciendo click en los paquetes en vuelo. Compará después con el otro modo.',
  gbnIntro: '<strong>Go-Back-N</strong>: receptor simple (solo acepta EN ORDEN), UN timer, ACKs acumulativos. Ante timeout retransmite TODA la ventana.',
  srIntro: '<strong>Selective Repeat</strong>: el receptor BUFFEREA fuera de orden, ACKs individuales, un timer POR paquete. Retransmite solo lo perdido.',
  sent: (seq: number, inFlight: number, max: number) =>
    'Emisor: sale <strong>pkt' + seq + '</strong>. En vuelo sin confirmar: ' + inFlight + ' (máx ' + max + ').',
  lost: (what: string) => '¡Perdiste <strong>' + what + '</strong>! Ahora mirá cómo se recupera el protocolo…',
  srTimeout: (seq: number) => 'Timeout de <strong>pkt' + seq + '</strong> → SR retransmite <strong>SOLO ese</strong> (timer individual).',
  gbnTimeout: (from: number, last: number) =>
    '<strong>TIMEOUT</strong> → GBN retransmite <strong>TODA la ventana</strong>: pkt' + from + '…pkt' + last + ' ("volvé N atrás"), aunque algunos hayan llegado bien.',
  gbnInOrder: (seq: number) =>
    'Receptor: <strong>pkt' + seq + '</strong> EN ORDEN → entregado a la app. Mando <strong>ACK' + seq + '</strong> (acumulativo).',
  gbnDup: (seq: number, ack: number) => 'Receptor: pkt' + seq + ' duplicado (ya lo tenía) → re-ACK' + ack + '.',
  gbnOut: (seq: number, exp: number) =>
    'Receptor GBN: <strong>pkt' + seq + ' FUERA de orden</strong> (esperaba pkt' + exp + ') → <strong>DESCARTADO</strong> (no bufferea) + re-ACK' + (exp - 1) + ' duplicado.',
  gbnOutFirst: (seq: number) =>
    'Receptor GBN: pkt' + seq + ' fuera de orden (esperaba pkt0) → descartado. No hay nada en orden que re-ACKear.',
  srInOrder: (seq: number) =>
    'Receptor SR: <strong>pkt' + seq + '</strong> en orden → ACK' + seq + ' individual. Entrego todo lo contiguo.',
  srOut: (seq: number) =>
    'Receptor SR: pkt' + seq + ' fuera de orden → <strong>lo BUFFEREO</strong> (ámbar: espera el hueco) y mando ACK' + seq + ' individual.',
  srDup: (seq: number) => 'Receptor SR: pkt' + seq + ' duplicado → re-ACK' + seq + ' igual (el ACK anterior pudo perderse).',
  gbnAck: (seq: number) =>
    'Emisor: llega <strong>ACK' + seq + '</strong> acumulativo → la ventana desliza: base=' + (seq + 1) + '.',
  gbnOldAck: (seq: number) =>
    'Emisor: ACK' + seq + ' duplicado/viejo, no mueve la ventana (en TCP, 3 de estos disparan fast retransmit).',
  srAckSlide: (seq: number, b: number) => 'Emisor SR: ACK' + seq + ' individual → base desliza hasta ' + b + '.',
  srAckWait: (seq: number, b: number) =>
    'Emisor SR: ACK' + seq + ' individual → marcado, pero la base espera a pkt' + b + '.',
  done: (total: number, other: string) =>
    '<strong>Transferencia completa</strong>: los ' + total + ' paquetes entregados EN ORDEN a la aplicación. Probá el mismo caos en el otro modo (' + other + ') y compará cuántas retransmisiones hubo.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Simulator: Go-Back-N vs Selective Repeat',
  caption: 'You run the network: <strong>click a packet in flight to lose it</strong> and watch how each protocol reacts.',
  send: 'Send',
  sender: 'SENDER',
  window: 'window',
  hint: 'the channel · click a packet = it gets lost',
  lose: 'Click to lose this packet',
  receiver: 'RECEIVER',
  expect: 'expecting',
  legOk: 'acknowledged / delivered',
  legSent: 'sent, not ACKed',
  legReady: 'usable (in window)',
  legBuf: 'buffered out of order',
  legTmr: 'RTO timer running',
  intro: 'Pick the mode, send packets with Send (or turn on Auto) and break the network by clicking packets in flight. Then compare with the other mode.',
  gbnIntro: '<strong>Go-Back-N</strong>: a simple receiver (it only accepts IN ORDER), ONE timer, cumulative ACKs. On timeout it retransmits the WHOLE window.',
  srIntro: '<strong>Selective Repeat</strong>: the receiver BUFFERS out of order, individual ACKs, one timer PER packet. It retransmits only what was lost.',
  sent: (seq, inFlight, max) =>
    'Sender: <strong>pkt' + seq + '</strong> goes out. In flight, unacknowledged: ' + inFlight + ' (max ' + max + ').',
  lost: (what) => 'You lost <strong>' + what + '</strong>! Now watch how the protocol recovers…',
  srTimeout: (seq) => 'Timeout of <strong>pkt' + seq + '</strong> → SR retransmits <strong>ONLY that one</strong> (individual timer).',
  gbnTimeout: (from, last) =>
    '<strong>TIMEOUT</strong> → GBN retransmits <strong>THE WHOLE window</strong>: pkt' + from + '…pkt' + last + ' ("go back N"), even if some of them arrived fine.',
  gbnInOrder: (seq) =>
    'Receiver: <strong>pkt' + seq + '</strong> IN ORDER → delivered to the app. I send <strong>ACK' + seq + '</strong> (cumulative).',
  gbnDup: (seq, ack) => 'Receiver: pkt' + seq + ' duplicate (I already had it) → re-ACK' + ack + '.',
  gbnOut: (seq, exp) =>
    'GBN receiver: <strong>pkt' + seq + ' OUT of order</strong> (expected pkt' + exp + ') → <strong>DISCARDED</strong> (no buffering) + duplicate re-ACK' + (exp - 1) + '.',
  gbnOutFirst: (seq) =>
    'GBN receiver: pkt' + seq + ' out of order (expected pkt0) → discarded. There is nothing in order to re-ACK.',
  srInOrder: (seq) =>
    'SR receiver: <strong>pkt' + seq + '</strong> in order → individual ACK' + seq + '. I deliver everything contiguous.',
  srOut: (seq) =>
    'SR receiver: pkt' + seq + ' out of order → <strong>I BUFFER it</strong> (amber: waiting for the gap) and send an individual ACK' + seq + '.',
  srDup: (seq) => 'SR receiver: pkt' + seq + ' duplicate → re-ACK' + seq + ' anyway (the previous ACK may have been lost).',
  gbnAck: (seq) =>
    'Sender: cumulative <strong>ACK' + seq + '</strong> arrives → the window slides: base=' + (seq + 1) + '.',
  gbnOldAck: (seq) =>
    'Sender: duplicate/old ACK' + seq + ': it does not move the window (in TCP, 3 of these trigger fast retransmit).',
  srAckSlide: (seq, b) => 'SR sender: individual ACK' + seq + ' → base slides up to ' + b + '.',
  srAckWait: (seq, b) => 'SR sender: individual ACK' + seq + ' → marked, but the base waits for pkt' + b + '.',
  done: (total, other) =>
    '<strong>Transfer complete</strong>: all ' + total + ' packets delivered IN ORDER to the application. Try the same chaos in the other mode (' + other + ') and compare how many retransmissions there were.',
};

type Text = typeof ES;

@Component({
  selector: 'app-gbn-sim',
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
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'gbn'" [attr.aria-pressed]="mode() === 'gbn'" (click)="setMode('gbn')">GBN</button>
            <button type="button" [class.on]="mode() === 'sr'" [attr.aria-pressed]="mode() === 'sr'" (click)="setMode('sr')">SR</button>
          </div>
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

      <div class="board">
        <!-- EMISOR -->
        <div class="strip-row">
          <div class="side-label">
            {{ t().sender }}
            <small>base={{ base() }} · nextseq={{ nextSeq() }}</small>
          </div>
          <div class="strip">
            @if (windowSize() > 0) {
              <div
                class="window"
                [style.left.%]="(base() / totalCount) * 100"
                [style.width.%]="(windowSize() / totalCount) * 100"
              >
                <span class="wlabel">{{ t().window }} N={{ n }}</span>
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
              {{ f.kind === 'data' ? 'pkt' + f.seq : 'ACK' + f.seq }}
            </button>
          }
        </div>

        <!-- RECEPTOR -->
        <div class="strip-row">
          <div class="side-label">
            {{ t().receiver }}
            <small>
              @if (mode() === 'gbn') { {{ t().expect }} pkt{{ expected() }} } @else { rcv_base={{ rcvBase() }} }
            </small>
          </div>
          <div class="strip">
            @if (mode() === 'sr' && rcvWindowSize() > 0) {
              <div
                class="window rwin"
                [style.left.%]="(rcvBase() / totalCount) * 100"
                [style.width.%]="(rcvWindowSize() / totalCount) * 100"
              ></div>
            }
            @for (sq of receiverSquares(); track sq.i) {
              <div class="sq" [class]="sq.cls">
                {{ sq.i }}
                @if (mode() === 'gbn' && sq.i === expected() && expected() < totalCount) {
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
        @if (mode() === 'sr') {
          <span class="chip want">{{ t().legBuf }}</span>
        }
        <span class="chip"><i class="tkey"></i>{{ t().legTmr }}</span>
      </div>

      <app-event-log [entries]="entries()" [done]="done()">
        <span empty [innerHTML]="t().intro"></span>
      </app-event-log>
    </div>
  `,
  styles: `
    .caption ::ng-deep strong { color: var(--text); }

    .board { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; padding: 14px; }
    .strip-row { display: flex; align-items: center; gap: 12px; }
    .side-label { width: 92px; flex-shrink: 0; font-size: 0.72rem; font-weight: 800; color: var(--text-dim); letter-spacing: 0.5px; display: flex; flex-direction: column; }
    .side-label small { font-weight: 500; color: var(--st-idle); font-family: Consolas, monospace; font-size: 0.68rem; }
    .strip { position: relative; flex: 1; display: flex; gap: 0; padding: 8px 0; }
    .sq {
      position: relative; flex: 1; margin: 0 3px; height: 44px; border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 1rem; font-family: Consolas, monospace;
      background: var(--w-card); color: var(--st-idle); border: 1.5px solid var(--w-line);
      transition: background 0.25s, border-color 0.25s, color 0.25s;
    }
    .sq.ok { background: var(--st-ok-bg); border-color: var(--st-ok); color: var(--st-ok-fg); }
    .sq.sent { background: var(--st-act-bg); border-color: var(--st-act); color: var(--st-act-fg); }
    .sq.ready { background: var(--w-card); border-color: var(--st-idle-line); border-style: dashed; color: var(--text); }
    .sq.buf { background: var(--st-wait-bg); border-color: var(--st-wait); color: var(--st-wait-fg); }
    .tbar { position: absolute; left: 4px; right: 4px; bottom: 3px; height: 4px; background: var(--w-stage); border-radius: 2px; overflow: hidden; }
    .tfill { height: 100%; background: var(--st-wait); border-radius: 2px; }
    .pointer { position: absolute; bottom: -20px; left: 50%; transform: translateX(-50%); color: var(--text); font-size: 0.75rem; }
    .window {
      position: absolute; top: 0; bottom: 0; border: 2px solid var(--text-dim); border-radius: 11px;
      pointer-events: none; transition: left 0.45s ease, width 0.45s ease; z-index: 2;
    }
    .window.rwin { border-style: dashed; }
    .wlabel { position: absolute; top: -10px; left: 8px; background: var(--w-stage); color: var(--text); font-size: 0.66rem; font-weight: 700; padding: 0 6px; border-radius: 4px; }

    .channel { position: relative; height: 190px; margin: 6px 0 6px 104px; border-top: 1px dashed var(--w-line); border-bottom: 1px dashed var(--w-line); }
    .channel-hint { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: var(--st-idle); font-size: 0.75rem; white-space: nowrap; pointer-events: none; }
    .flight {
      position: absolute; transform: translateX(-50%); z-index: 3;
      background: var(--st-act-bg); color: var(--st-act-fg); border: 1.5px solid var(--st-act); border-radius: 7px;
      font-family: Consolas, monospace; font-weight: 800; font-size: 0.78rem;
      padding: 5px 8px; cursor: crosshair;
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
      .channel-hint { white-space: normal; width: 80%; text-align: center; }
    }
  `,
})
export class GbnSim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly totalCount = TOTAL;
  readonly n = N;
  readonly speedOptions = [0.5, 1, 2];

  readonly mode = signal<'gbn' | 'sr'>('gbn');
  readonly speed = signal(1);
  readonly auto = signal(false);

  // emisor
  readonly base = signal(0);
  readonly nextSeq = signal(0);
  private acked: boolean[] = Array(TOTAL).fill(false); // SR

  // receptor
  readonly expected = signal(0); // GBN
  readonly rcvBase = signal(0); // SR
  private buffered: boolean[] = Array(TOTAL).fill(false);
  readonly deliveredV = signal<boolean[]>(Array(TOTAL).fill(false));
  readonly ackedV = signal<boolean[]>(Array(TOTAL).fill(false));
  readonly bufferedV = signal<boolean[]>(Array(TOTAL).fill(false));

  readonly flights = signal<Flight[]>([]);
  /** each line is kept as a function of the texts, so the whole log follows the language */
  private readonly events = signal<((t: Text) => string)[]>([]);
  readonly entries = computed(() => {
    const t = this.t();
    return this.events().map((e) => e(t));
  });
  readonly done = signal(false);

  // timers
  private gbnTimer: number | null = null; // ms transcurridos
  private srTimers = new Map<number, number>();
  readonly timerTick = signal(0); // fuerza refresco visual de barras

  private nextId = 1;
  private rafId = 0;
  private lastTs = 0;
  private autoAcc = 0;
  private loopOn = false;

  readonly windowSize = computed(() => Math.min(N, TOTAL - this.base()));
  readonly rcvWindowSize = computed(() => Math.min(N, TOTAL - this.rcvBase()));

  readonly senderSquares = computed(() => {
    this.timerTick();
    const base = this.base();
    const next = this.nextSeq();
    const acked = this.ackedV();
    const out: { i: number; cls: string; timerPct: number | null }[] = [];
    for (let i = 0; i < TOTAL; i++) {
      let cls = 'off';
      if (i < base || (this.mode() === 'sr' && acked[i])) cls = 'ok';
      else if (i < next) cls = 'sent';
      else if (i < base + N) cls = 'ready';
      let timerPct: number | null = null;
      if (this.mode() === 'gbn') {
        if (i === base && this.gbnTimer !== null) timerPct = Math.min((this.gbnTimer / RTO) * 100, 100);
      } else {
        const t = this.srTimers.get(i);
        if (t !== undefined) timerPct = Math.min((t / RTO) * 100, 100);
      }
      out.push({ i, cls: 'sq ' + cls, timerPct });
    }
    return out;
  });

  readonly receiverSquares = computed(() => {
    const del = this.deliveredV();
    const buf = this.bufferedV();
    const out: { i: number; cls: string }[] = [];
    for (let i = 0; i < TOTAL; i++) {
      let cls = 'off';
      if (del[i]) cls = 'ok';
      else if (buf[i]) cls = 'buf';
      out.push({ i, cls: 'sq ' + cls });
    }
    return out;
  });

  canSend(): boolean {
    return !this.done() && this.nextSeq() < this.base() + N && this.nextSeq() < TOTAL;
  }

  dec(n: number): string {
    return String(n).replace('.', this.t().decimal);
  }
  flightX(f: Flight): number {
    const laneOffset = f.kind === 'ack' ? 2.2 : -1.2;
    return ((f.seq + 0.5) / TOTAL) * 100 + laneOffset;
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

  setMode(m: 'gbn' | 'sr'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
    this.logEv((t) => (m === 'gbn' ? t.gbnIntro : t.srIntro));
  }

  reset(): void {
    this.stopLoop();
    this.auto.set(false);
    this.done.set(false);
    this.base.set(0);
    this.nextSeq.set(0);
    this.expected.set(0);
    this.rcvBase.set(0);
    this.acked = Array(TOTAL).fill(false);
    this.buffered = Array(TOTAL).fill(false);
    this.ackedV.set(Array(TOTAL).fill(false));
    this.bufferedV.set(Array(TOTAL).fill(false));
    this.deliveredV.set(Array(TOTAL).fill(false));
    this.flights.set([]);
    this.gbnTimer = null;
    this.srTimers.clear();
    this.timerTick.update((v) => v + 1);
    this.events.set([]);
  }

  toggleAuto(): void {
    if (this.done()) this.reset(); // the transfer ended: start another one
    this.auto.update((v) => !v);
    if (this.auto()) {
      this.autoAcc = AUTO_GAP; // dispara uno ya
      this.ensureLoop();
    }
  }

  send(): void {
    if (!this.canSend()) return;
    const seq = this.nextSeq();
    this.spawnData(seq, false);
    this.nextSeq.set(seq + 1);
    if (this.mode() === 'gbn') {
      if (this.gbnTimer === null) this.gbnTimer = 0;
    } else {
      this.srTimers.set(seq, 0);
    }
    // en SR puede haber paquetes ya confirmados en medio de la ventana
    let inFlight = 0;
    for (let i = this.base(); i <= seq; i++) if (!this.acked[i]) inFlight++;
    this.logEv((t) => t.sent(seq, inFlight, N));
    this.ensureLoop();
  }

  shoot(id: number): void {
    this.flights.update((arr) =>
      arr.map((f) => {
        if (f.id === id && !f.lost) {
          const what = (f.kind === 'data' ? 'pkt' : 'ACK') + f.seq;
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
  private spawnAck(seq: number): void {
    this.flights.update((arr) => [...arr, { id: this.nextId++, seq, kind: 'ack', p: 0, lost: false, lostAt: 0, retx: false }]);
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

    // avanzar vuelos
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
          if (f.kind === 'data') arrivedData.push(f.seq);
          else arrivedAcks.push(f.seq);
        } else {
          next.push({ ...f, p: np });
        }
      }
      return next;
    });
    for (const seq of arrivedData) this.onDataArrive(seq);
    for (const seq of arrivedAcks) this.onAckArrive(seq);

    // timers
    if (this.mode() === 'gbn') {
      if (this.gbnTimer !== null) {
        this.gbnTimer += dt;
        if (this.gbnTimer >= RTO) this.gbnTimeout();
      }
    } else {
      const expired: number[] = [];
      for (const [seq, t] of this.srTimers) {
        const nt = t + dt;
        this.srTimers.set(seq, nt);
        if (nt >= RTO) expired.push(seq);
      }
      for (const seq of expired) {
        this.srTimers.set(seq, 0);
        this.spawnData(seq, true);
        this.logEv((t) => t.srTimeout(seq));
      }
    }
    this.timerTick.update((v) => v + 1);

    // auto-envío
    if (this.auto()) {
      this.autoAcc += dt;
      if (this.autoAcc >= AUTO_GAP) {
        this.autoAcc = 0;
        if (this.canSend()) this.send();
      }
    }

    // ¿terminó todo?
    this.checkDone();

    const idle =
      this.flights().length === 0 && this.gbnTimer === null && this.srTimers.size === 0 && !this.auto();
    if (idle || this.done()) {
      this.stopLoop();
      return;
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  private gbnTimeout(): void {
    const from = this.base();
    const to = this.nextSeq();
    this.gbnTimer = 0;
    for (let s = from; s < to; s++) this.spawnData(s, true);
    this.logEv((t) => t.gbnTimeout(from, to - 1));
  }

  private onDataArrive(seq: number): void {
    if (this.mode() === 'gbn') {
      const exp = this.expected();
      if (seq === exp) {
        this.deliveredV.update((d) => d.map((v, i) => (i === seq ? true : v)));
        this.expected.set(exp + 1);
        this.logEv((t) => t.gbnInOrder(seq));
        this.spawnAck(seq);
      } else if (seq < exp) {
        this.logEv((t) => t.gbnDup(seq, exp - 1));
        this.spawnAck(exp - 1);
      } else {
        if (exp > 0) {
          this.logEv((t) => t.gbnOut(seq, exp));
          this.spawnAck(exp - 1);
        } else {
          this.logEv((t) => t.gbnOutFirst(seq));
        }
      }
    } else {
      // SR
      const rb = this.rcvBase();
      if (seq >= rb + N) return; // fuera de ventana
      if (!this.buffered[seq]) {
        this.buffered[seq] = true;
        this.bufferedV.set([...this.buffered]);
        if (seq === rb) {
          this.logEv((t) => t.srInOrder(seq));
        } else {
          this.logEv((t) => t.srOut(seq));
        }
      } else {
        this.logEv((t) => t.srDup(seq));
      }
      this.spawnAck(seq);
      // entregar contiguos
      let r = this.rcvBase();
      const del = [...this.deliveredV()];
      while (r < TOTAL && this.buffered[r]) {
        del[r] = true;
        r++;
      }
      this.deliveredV.set(del);
      this.rcvBase.set(r);
    }
  }

  private onAckArrive(seq: number): void {
    if (this.mode() === 'gbn') {
      if (seq >= this.base()) {
        this.base.set(seq + 1);
        this.logEv((t) => t.gbnAck(seq));
        if (this.base() < this.nextSeq()) this.gbnTimer = 0;
        else this.gbnTimer = null;
      } else {
        this.logEv((t) => t.gbnOldAck(seq));
      }
    } else {
      this.acked[seq] = true;
      this.ackedV.set([...this.acked]);
      this.srTimers.delete(seq);
      let b = this.base();
      while (b < TOTAL && this.acked[b]) b++;
      if (b !== this.base()) {
        this.base.set(b);
        this.logEv((t) => t.srAckSlide(seq, b));
      } else {
        const wait = this.base();
        this.logEv((t) => t.srAckWait(seq, wait));
      }
    }
  }

  private checkDone(): void {
    if (this.done()) return;
    const senderDone = this.base() >= TOTAL;
    const rcvDone = this.mode() === 'gbn' ? this.expected() >= TOTAL : this.rcvBase() >= TOTAL;
    if (senderDone && rcvDone && this.flights().length === 0) {
      this.done.set(true);
      this.auto.set(false);
      this.gbnTimer = null;
      this.srTimers.clear();
      const other = this.mode() === 'gbn' ? 'SR' : 'GBN';
      this.logEv((t) => t.done(TOTAL, other));
    }
  }

  private logEv(e: (t: Text) => string): void {
    this.events.update((l) => [...l, e]);
  }

  ngOnDestroy(): void {
    this.stopLoop();
  }
}
