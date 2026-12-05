import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { Icon } from '../kit/icon';

interface Flight {
  id: number;
  bytes: number; // tamaño en "celdas"
  kind: 'data' | 'ack';
  ackRwnd?: number; // rwnd anunciado (para acks)
  probe?: boolean;
  p: number;
  seq: number;
}

const RCVBUF = 10; // capacidad del buffer del receptor (celdas)
const SEG = 2; // tamaño de cada segmento
const TRAVEL = 2200;
const AUTO_GAP = 700;
const PROBE_GAP = 2600; // cada cuánto manda una sonda si rwnd=0

const ES = {
  ...COMMON_ES,
  title: 'Control de flujo TCP: rwnd y el buffer del receptor',
  caption:
    'Vos sos la app lenta: apretá <strong>leer</strong> para consumir del buffer. Mirá cómo <strong>rwnd</strong> frena al emisor (esto NO es congestión — es no desbordar al RECEPTOR).',
  read: 'leer',
  sender: 'emisor',
  slowApp: 'app lenta',
  rwnd: 'rwnd anunciado',
  freeInBuf: 'libre en buffer',
  rcvBuf: 'buffer del receptor',
  used: 'ocupado',
  inFlight: 'en vuelo (sin ACK)',
  rule: 'regla del emisor',
  senderHead: 'Emisor',
  senderSub: 'manda mientras enVuelo &lt; rwnd',
  blocked: 'FRENADO (rwnd = 0)',
  sending: 'enviando…',
  probe: 'sonda 1B',
  data: 'datos',
  receiver: 'Receptor',
  legRead: 'leído por la app',
  legData: 'en buffer (sin leer)',
  legFree: 'libre = rwnd',
  appReading: 'app leyendo lento',
  appIdle: 'app sin leer',
  intro:
    'Prendé el <strong>emisor</strong> y dejá la <strong>app lenta</strong>: vas a ver el buffer llenarse y rwnd caer a 0. Después apretá <strong>leer</strong> para reabrir la ventana.',
  probeMsg:
    'rwnd = 0 → el emisor manda una <strong>sonda de ventana (1 byte)</strong>. Si no lo hiciera, cuando el receptor libere espacio no tendría cómo avisar (no manda ACKs sin datos) → <strong>bloqueo eterno</strong>.',
  reopened: (n: number, rwnd: number) =>
    'La app leyó ' + n + ' bytes → se libera espacio → el receptor anunciará <strong>rwnd = ' + rwnd + '</strong> en su próximo ACK y el emisor <strong>vuelve a arrancar</strong>.',
  consumed: (n: number, rwnd: number) => 'La app consumió ' + n + ' bytes del buffer → rwnd sube a ' + rwnd + '.',
  partial: (rwnd: number) =>
    'Receptor: el segmento no entra entero (buffer casi lleno). Guarda lo que puede y anuncia <strong>rwnd = ' + rwnd + '</strong>.',
  full: 'Receptor: buffer <strong>LLENO</strong> → anuncia <strong>rwnd = 0</strong>. El emisor debe FRENAR (si no, desbordaría al receptor).',
  stored: (n: number, rwnd: number) =>
    'Receptor: guardó ' + n + ' bytes. Espacio libre → anuncia <strong>rwnd = ' + rwnd + '</strong>.',
  resetMsg: 'Reiniciado. Prendé emisor + app lenta y mirá cómo rwnd cae a 0; después leé con para reabrir la ventana.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'TCP flow control: rwnd and the receiver’s buffer',
  caption:
    'You are the slow app: press <strong>read</strong> to consume from the buffer. Watch how <strong>rwnd</strong> holds the sender back (this is NOT congestion — it is about not overflowing the RECEIVER).',
  read: 'read',
  sender: 'sender',
  slowApp: 'slow app',
  rwnd: 'advertised rwnd',
  freeInBuf: 'free in buffer',
  rcvBuf: 'receiver buffer',
  used: 'used',
  inFlight: 'in flight (not ACKed)',
  rule: 'sender rule',
  senderHead: 'Sender',
  senderSub: 'sends while inFlight &lt; rwnd',
  blocked: 'STALLED (rwnd = 0)',
  sending: 'sending…',
  probe: '1B probe',
  data: 'data',
  receiver: 'Receiver',
  legRead: 'read by the app',
  legData: 'in buffer (unread)',
  legFree: 'free = rwnd',
  appReading: 'app reading slowly',
  appIdle: 'app not reading',
  intro:
    'Turn on the <strong>sender</strong> and leave the <strong>slow app</strong>: you will see the buffer fill up and rwnd drop to 0. Then press <strong>read</strong> to reopen the window.',
  probeMsg:
    'rwnd = 0 → the sender sends a <strong>window probe (1 byte)</strong>. Otherwise, when the receiver frees up space it would have no way to say so (it does not send ACKs without data) → <strong>deadlock forever</strong>.',
  reopened: (n, rwnd) =>
    'The app read ' + n + ' bytes → space is freed → the receiver will advertise <strong>rwnd = ' + rwnd + '</strong> in its next ACK and the sender <strong>starts again</strong>.',
  consumed: (n, rwnd) => 'The app consumed ' + n + ' bytes from the buffer → rwnd goes up to ' + rwnd + '.',
  partial: (rwnd) =>
    'Receiver: the segment does not fit whole (buffer almost full). It keeps what it can and advertises <strong>rwnd = ' + rwnd + '</strong>.',
  full: 'Receiver: buffer <strong>FULL</strong> → advertises <strong>rwnd = 0</strong>. The sender must STOP (otherwise it would overflow the receiver).',
  stored: (n, rwnd) =>
    'Receiver: stored ' + n + ' bytes. Free space → advertises <strong>rwnd = ' + rwnd + '</strong>.',
  resetMsg: 'Reset. Turn on sender + slow app and watch rwnd drop to 0; then read with to reopen the window.',
};

type Text = typeof ES;

@Component({
  selector: 'app-flowctl-detail',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption" [innerHTML]="t().caption"></div>
        </div>
        <div class="controls">
          <button type="button" class="btn primary" [attr.aria-pressed]="autoSend()" (click)="toggleSend()">
            <app-icon [name]="autoSend() ? 'pause' : 'play'" /> {{ t().sender }}
          </button>
          <button type="button" class="btn" [attr.aria-pressed]="autoRead()" (click)="toggleRead()">
            <app-icon [name]="autoRead() ? 'pause' : 'play'" /> {{ t().slowApp }}
          </button>
          <button type="button" class="btn" (click)="appRead()" [disabled]="lastByteRead() >= lastByteRcvd()">{{ t().read }} {{ seg }}</button>
          <button type="button" class="btn icon" (click)="reset()" [title]="t().reset" [attr.aria-label]="t().reset">
            <app-icon name="reset" />
          </button>
          <div class="seg" role="group" [attr.aria-label]="t().speed">
            @for (s of speedOptions; track s) {
              <button type="button" [class.on]="speed() === s" [attr.aria-pressed]="speed() === s" (click)="speed.set(s)">{{ s }}×</button>
            }
          </div>
        </div>
      </div>

      <div class="metrics">
        <div class="metric">
          <span class="mlab">{{ t().rwnd }}</span>
          <span class="mval" [class.zero]="rwnd() === 0">{{ rwnd() }} <small>{{ t().freeInBuf }}</small></span>
        </div>
        <div class="metric">
          <span class="mlab">{{ t().rcvBuf }}</span>
          <span class="mval">{{ occupied() }} / {{ rcvbuf }} <small>{{ t().used }}</small></span>
        </div>
        <div class="metric">
          <span class="mlab">{{ t().inFlight }}</span>
          <span class="mval">{{ inFlight() }} <small>≤ rwnd</small></span>
        </div>
        <div class="metric wide">
          <span class="mlab">{{ t().rule }}</span>
          <span class="mval formula">LastByteSent − LastByteAcked ≤ rwnd</span>
        </div>
      </div>

      <div class="board">
        <!-- EMISOR -->
        <div class="endp sender">
          <div class="ehead">{{ t().senderHead }}</div>
          <div class="esub" [innerHTML]="t().senderSub"></div>
          <span class="chip ebadge" [class.act]="rwnd() > 0" [class.want]="rwnd() === 0">
            {{ rwnd() === 0 ? t().blocked : t().sending }}
          </span>
        </div>

        <!-- CANAL -->
        <div class="channel">
          @for (f of flights(); track f.id) {
            <div class="flight" [class.ack]="f.kind === 'ack'" [class.probe]="f.probe"
                 [style.left.%]="flightX(f)" [style.top.px]="flightY(f)">
              {{ f.kind === 'data' ? (f.probe ? t().probe : t().data + ' ' + f.bytes) : 'ACK · rwnd=' + f.ackRwnd }}
            </div>
          }
        </div>

        <!-- RECEPTOR -->
        <div class="endp receiver">
          <div class="ehead">{{ t().receiver }}</div>
          <div class="buffer">
            @for (c of bufCells(); track c.i) {
              <div class="bcell" [class]="c.cls"></div>
            }
          </div>
          <div class="legend">
            <span class="chip ok">{{ t().legRead }}</span>
            <span class="chip want">{{ t().legData }}</span>
            <span class="chip">{{ t().legFree }}</span>
          </div>
          <div class="apptag">{{ autoRead() ? t().appReading : t().appIdle }}</div>
        </div>
      </div>

      <div class="status" [class.bad]="rwnd() === 0">
        <span [innerHTML]="log()(t())"></span>
      </div>
    </div>
  `,
  styles: `
    .caption ::ng-deep strong { color: var(--text); }

    .metrics { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .metric { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px 12px; display: flex; flex-direction: column; gap: 3px; min-width: 130px; }
    .metric.wide { flex: 1; min-width: 240px; }
    .mlab { font-size: 0.6rem; color: var(--st-idle); text-transform: uppercase; letter-spacing: 0.03em; }
    .mval { font-family: Consolas, monospace; font-size: 1.15rem; font-weight: 800; color: var(--text); }
    .mval small { font-size: 0.58rem; color: var(--st-idle); font-weight: 500; }
    .mval.zero { color: var(--st-dead-fg); }
    .mval.formula { font-size: 0.82rem; color: var(--text); }

    .board { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; padding: 14px; display: flex; align-items: stretch; gap: 10px; overflow: hidden; }
    .endp { flex-shrink: 0; width: 150px; display: flex; flex-direction: column; gap: 6px; }
    .endp.sender { align-items: flex-start; }
    .endp.receiver { width: 210px; align-items: stretch; }
    .ehead { font-weight: 800; font-size: 0.9rem; color: var(--text); }
    .esub { font-size: 0.66rem; color: var(--st-idle); }
    .ebadge { margin-top: auto; }

    .channel { position: relative; flex: 1; min-width: 0; height: 150px; align-self: center; border-top: 1px dashed var(--w-line); border-bottom: 1px dashed var(--w-line); }
    .flight { position: absolute; transform: translate(-50%,-50%); z-index: 3; font-family: Consolas, monospace; font-weight: 800; font-size: 0.68rem; padding: 4px 7px; border-radius: 6px; white-space: nowrap; background: var(--st-act-bg); border: 1.5px solid var(--st-act); color: var(--st-act-fg); }
    /* data in flight is active; the ACK reports back (ok); the zero-window probe is asking (waiting) */
    .flight.ack { background: var(--st-ok-bg); border-color: var(--st-ok); color: var(--st-ok-fg); }
    .flight.probe { background: var(--st-wait-bg); border-color: var(--st-wait); border-style: dashed; color: var(--st-wait-fg); }

    .buffer { display: flex; gap: 3px; flex-wrap: wrap; background: var(--w-card); border: 1.5px solid var(--w-line); border-radius: 8px; padding: 6px; }
    .bcell { width: 16px; height: 22px; border-radius: 3px; background: var(--w-stage); border: 1px solid var(--w-line); transition: background 0.3s, border-color 0.3s; }
    .bcell.data { background: var(--st-wait); border-color: var(--st-wait-fg); }
    .bcell.read { background: var(--st-ok-bg); border-color: var(--st-ok); }
    .bcell.free { background: var(--w-stage); border-color: var(--w-line); }
    .legend { flex-direction: column; align-items: flex-start; }
    .apptag { font-size: 0.66rem; color: var(--st-idle); text-align: center; margin-top: auto; }

    .status { display: flex; align-items: center; min-height: 46px; }

    @media (max-width: 720px) { .board { flex-direction: column; align-items: center; } .channel { width: 100%; } }
  `,
})
export class FlowctlDetail implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly rcvbuf = RCVBUF;
  readonly seg = SEG;
  readonly speedOptions = [0.5, 1, 2];

  readonly speed = signal(1);
  readonly autoSend = signal(false);
  readonly autoRead = signal(false);

  // receptor
  readonly lastByteRcvd = signal(0); // total recibido y en buffer
  readonly lastByteRead = signal(0); // total consumido por la app
  // emisor
  readonly lastByteSent = signal(0);
  readonly lastByteAcked = signal(0);

  readonly flights = signal<Flight[]>([]);
  /** the log is kept as a function of the texts, so it follows the language */
  readonly log = signal<(t: Text) => string>((t) => t.intro);

  readonly occupied = computed(() => this.lastByteRcvd() - this.lastByteRead());
  readonly rwnd = computed(() => Math.max(RCVBUF - this.occupied(), 0));
  readonly inFlight = computed(() => this.lastByteSent() - this.lastByteAcked());

  private nextId = 1;
  private nextSeq = 0;
  private rafId = 0;
  private lastTs = 0;
  private sendAcc = 0;
  private readAcc = 0;
  private probeAcc = 0;
  private loopOn = false;

  readonly bufCells = computed(() => {
    const read = this.lastByteRead();
    const rcvd = this.lastByteRcvd();
    // ventana visible de RCVBUF celdas: [read .. read+RCVBUF)
    const out: { i: number; cls: string }[] = [];
    for (let k = 0; k < RCVBUF; k++) {
      const abs = read + k;
      let cls = 'free';
      if (abs < rcvd) cls = 'data';
      out.push({ i: k, cls: 'bcell ' + cls });
    }
    return out;
  });

  flightX(f: Flight): number {
    return f.kind === 'data' ? 5 + this.ease(f.p) * 90 : 95 - this.ease(f.p) * 90;
  }
  flightY(f: Flight): number {
    const h = 110;
    return f.kind === 'data' ? 18 + f.p * h : 18 + (1 - f.p) * h;
  }

  private canSend(): boolean {
    return this.inFlight() + SEG <= this.rwnd() && this.rwnd() > 0;
  }

  private doSend(): void {
    const seq = this.nextSeq;
    this.nextSeq += SEG;
    this.lastByteSent.update((v) => v + SEG);
    this.flights.update((a) => [...a, { id: this.nextId++, bytes: SEG, kind: 'data', p: 0, seq }]);
  }

  private sendProbe(): void {
    this.flights.update((a) => [...a, { id: this.nextId++, bytes: 1, kind: 'data', p: 0, seq: this.nextSeq, probe: true }]);
    this.log.set((t) => t.probeMsg);
  }

  appRead(): void {
    if (this.lastByteRead() >= this.lastByteRcvd()) return;
    const before = this.rwnd();
    this.lastByteRead.update((v) => Math.min(v + SEG, this.lastByteRcvd()));
    const after = this.rwnd();
    if (before === 0 && after > 0) {
      this.log.set((t) => t.reopened(SEG, after));
    } else {
      this.log.set((t) => t.consumed(SEG, after));
    }
    this.ensureLoop();
  }

  toggleSend(): void {
    this.autoSend.update((v) => !v);
    if (this.autoSend()) { this.sendAcc = AUTO_GAP; this.ensureLoop(); }
  }
  toggleRead(): void {
    this.autoRead.update((v) => !v);
    if (this.autoRead()) { this.readAcc = 0; this.ensureLoop(); }
  }

  private ensureLoop(): void {
    if (this.loopOn) return;
    this.loopOn = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    if (!this.loopOn) return;
    const dt = Math.min(now - this.lastTs, 100) * this.speed();
    this.lastTs = now;

    // avanzar vuelos
    const arrData: Flight[] = [];
    const arrAck: Flight[] = [];
    this.flights.update((arr) => {
      const next: Flight[] = [];
      for (const f of arr) {
        const np = f.p + dt / TRAVEL;
        if (np >= 1) (f.kind === 'data' ? arrData : arrAck).push(f);
        else next.push({ ...f, p: np });
      }
      return next;
    });
    for (const f of arrData) this.onData(f);
    if (arrAck.length) this.onAck();

    // emisor automático
    if (this.autoSend()) {
      this.sendAcc += dt;
      if (this.sendAcc >= AUTO_GAP) {
        this.sendAcc = 0;
        if (this.canSend()) this.doSend();
      }
      // sondas de ventana si rwnd=0
      if (this.rwnd() === 0 && this.inFlight() === 0) {
        this.probeAcc += dt;
        if (this.probeAcc >= PROBE_GAP) { this.probeAcc = 0; this.sendProbe(); }
      } else {
        this.probeAcc = 0;
      }
    }
    // app lenta automática
    if (this.autoRead()) {
      this.readAcc += dt;
      if (this.readAcc >= 1900) {
        this.readAcc = 0;
        if (this.lastByteRead() < this.lastByteRcvd()) this.appRead();
      }
    }

    const idle = this.flights().length === 0 && !this.autoSend() && !this.autoRead();
    if (idle) { this.loopOn = false; cancelAnimationFrame(this.rafId); return; }
    this.rafId = requestAnimationFrame(this.tick);
  };

  private onData(f: Flight): void {
    if (f.probe) {
      // la sonda no ocupa buffer real; solo provoca un ACK con el rwnd actual
      this.spawnAck();
      return;
    }
    // el receptor guarda en buffer solo lo que entra (respeta la capacidad)
    const room = RCVBUF - this.occupied();
    const store = Math.min(f.bytes, Math.max(room, 0));
    this.lastByteRcvd.update((v) => v + store);
    const rwnd = this.rwnd();
    if (store < f.bytes) {
      this.log.set((t) => t.partial(rwnd));
    } else if (this.rwnd() === 0) {
      this.log.set((t) => t.full);
    } else {
      this.log.set((t) => t.stored(store, rwnd));
    }
    this.spawnAck();
  }

  private spawnAck(): void {
    this.flights.update((a) => [...a, { id: this.nextId++, bytes: 0, kind: 'ack', p: 0, seq: 0, ackRwnd: this.rwnd() }]);
  }

  private onAck(): void {
    // el ACK confirma lo recibido y comunica rwnd (que el emisor lee en canSend)
    this.lastByteAcked.set(this.lastByteRcvd());
  }

  reset(): void {
    this.loopOn = false;
    cancelAnimationFrame(this.rafId);
    this.autoSend.set(false);
    this.autoRead.set(false);
    this.lastByteRcvd.set(0);
    this.lastByteRead.set(0);
    this.lastByteSent.set(0);
    this.lastByteAcked.set(0);
    this.flights.set([]);
    this.nextSeq = 0;
    this.log.set((t) => t.resetMsg);
  }

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.loopOn = false;
    cancelAnimationFrame(this.rafId);
  }
}
