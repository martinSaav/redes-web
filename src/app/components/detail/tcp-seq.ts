import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  signal,
} from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { Icon } from '../kit/icon';
import { injectNarrow } from '../kit/narrow';

interface SeqMsg {
  from: 'c' | 's';
  t0: number;
  t1: number;
  label: string;
  /** an ACK reports back (ok); every other segment is in flight (active) */
  ack?: boolean;
  lost?: boolean;
  /** where its label goes along the arrow, when the middle is taken by the next one's */
  at?: number;
}
interface SeqState {
  side: 'c' | 's';
  t: number;
  state: string;
}
interface SeqAnn {
  t: number;
  text: string;
}

const MSGS: SeqMsg[] = [
  { from: 'c', t0: 500, t1: 2000, label: 'SYN · seq=100' },
  { from: 's', t0: 2600, t1: 4100, label: 'SYN-ACK · seq=300, ack=101' },
  { from: 'c', t0: 4700, t1: 6200, label: 'ACK · ack=301', ack: true },
  { from: 'c', t0: 7000, t1: 8500, label: 'DATA · seq=101 · 500 B', at: 0.36 },
  { from: 'c', t0: 7700, t1: 9200, label: 'DATA · seq=601 · 500 B', at: 0.64 },
  { from: 's', t0: 9100, t1: 10600, label: 'ACK · ack=601', ack: true, at: 0.36 },
  { from: 's', t0: 9800, t1: 11300, label: 'ACK · ack=1101', ack: true, at: 0.64 },
  { from: 'c', t0: 12200, t1: 13700, label: 'DATA · seq=1101 · 500 B', lost: true },
  { from: 'c', t0: 17200, t1: 18700, label: 'DATA · seq=1101 ↻ retransmisión' },
  { from: 's', t0: 19200, t1: 20700, label: 'ACK · ack=1601', ack: true },
  { from: 'c', t0: 21600, t1: 23100, label: 'FIN · seq=1601' },
  { from: 's', t0: 23700, t1: 25200, label: 'ACK · ack=1602', ack: true },
  { from: 's', t0: 25800, t1: 27300, label: 'FIN · seq=301' },
  { from: 'c', t0: 27900, t1: 29400, label: 'ACK · ack=302', ack: true },
];

const STATES: SeqState[] = [
  { side: 'c', t: 0, state: 'CLOSED' },
  { side: 's', t: 0, state: 'LISTEN' },
  { side: 'c', t: 500, state: 'SYN_SENT' },
  { side: 's', t: 2000, state: 'SYN_RCVD' },
  { side: 'c', t: 4700, state: 'ESTABLISHED' },
  { side: 's', t: 6200, state: 'ESTABLISHED' },
  { side: 'c', t: 21600, state: 'FIN_WAIT_1' },
  { side: 's', t: 23100, state: 'CLOSE_WAIT' },
  { side: 'c', t: 25200, state: 'FIN_WAIT_2' },
  { side: 's', t: 25800, state: 'LAST_ACK' },
  { side: 'c', t: 27900, state: 'TIME_WAIT' },
  { side: 's', t: 29400, state: 'CLOSED' },
];

const ANNS: SeqAnn[] = [
  { t: 0, text: '<strong>Fase 1: Three-way handshake</strong>: sincronizar los números de secuencia iniciales (ISN) de ambos lados.' },
  { t: 500, text: '1. <strong>SYN</strong> con ISN aleatorio (seq=100). El cliente pasa a <strong>SYN_SENT</strong>. El ISN aleatorio dificulta que un atacante inyecte segmentos.' },
  { t: 2600, text: '2. <strong>SYN-ACK</strong>: seq=300 (ISN del server), ack=101. El server reserva buffers y variables → <strong>SYN_RCVD</strong> (esto es lo que explota el SYN flood).' },
  { t: 4700, text: '3. <strong>ACK</strong> (ack=301): el cliente ya está <strong>ESTABLISHED</strong>, y el server lo estará cuando le llegue. ¿Por qué 3 vías? Cada lado confirma que el otro recibió su ISN, y un SYN viejo duplicado no crea conexiones fantasma.' },
  { t: 6800, text: '<strong>Fase 2: Datos</strong>: TCP numera <strong>BYTES</strong>, no segmentos. Dos segmentos de 500 bytes salen pipelined: seq=101 y seq=601.' },
  { t: 9100, text: 'ACKs <strong>acumulativos</strong>: ack=601 significa "recibí todo hasta el byte 600, espero el 601". ack=1101 confirma los dos de una.' },
  { t: 11900, text: '<strong>Fase 3: Pérdida</strong>: sale seq=1101 y el <strong>timer RTO</strong> arranca a correr (barra ámbar a la izquierda). RTO = EstimatedRTT + 4·DevRTT.' },
  { t: 13800, text: 'El segmento <strong>se perdió</strong> en la red. El cliente no lo sabe: solo hay silencio. El ACK que no llega. El timer sigue consumiéndose…' },
  { t: 17000, text: '<strong>TIMEOUT</strong>: venció el RTO. Retransmite el segmento más viejo sin confirmar y <strong>duplica el RTO</strong> (backoff exponencial, si la red anda mal, no la martilles).' },
  { t: 19300, text: 'ack=1601 confirma la retransmisión. Recuperado sin intervención de nadie: eso es <strong>transferencia confiable</strong> sobre una red que pierde paquetes.' },
  { t: 21500, text: '<strong>Fase 4: Cierre en 4 vías</strong>: TCP es full-duplex, así que <strong>cada dirección se cierra por separado</strong>. El cliente manda FIN → FIN_WAIT_1.' },
  { t: 23700, text: 'El server ACKea el FIN y queda en <strong>CLOSE_WAIT</strong>: su dirección sigue abierta, puede terminar de mandar lo que le quede.' },
  { t: 25900, text: 'El server manda su propio <strong>FIN</strong> → <strong>LAST_ACK</strong>.' },
  { t: 28000, text: 'ACK final. El cliente espera en <strong>TIME_WAIT</strong> (~2·MSL): puede re-ACKear si el ACK se pierde, y deja morir segmentos rezagados antes de reusar la cuádrupla.' },
];

const T_END = 31200;
const Y_TOP = 100;
const Y_BOT = 770;

const ES = {
  ...COMMON_ES,
  title: 'TCP en detalle: diagrama de secuencia completo',
  caption: 'Handshake · datos con seq/ack reales · pérdida + timeout · cierre en 4 vías. Los estados cambian en vivo.',
  phase: 'Fase',
  phases: ['Handshake', 'Datos', 'Pérdida', 'Cierre'],
  client: 'Cliente',
  server: 'Servidor',
  time: 'tiempo ↓',
  retx: 'retransmisión',
  anns: ANNS.map((a) => a.text),
  done: '<strong>Ciclo de vida completo.</strong> Conexión establecida (3 vías), datos numerados por byte con ACKs acumulativos, una pérdida recuperada por timeout, y cierre ordenado en 4 vías con TIME_WAIT. Todo el estado vive SOLO en los extremos: la red nunca se enteró.',
  idle: 'Presioná Reproducir, o saltá directo a una fase con los botones de arriba. El diagrama se va acumulando: al final tenés la foto completa para repasar.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'TCP in detail: the complete sequence diagram',
  caption: 'Handshake · data with real seq/ack · loss + timeout · 4-way close. The states change live.',
  phase: 'Phase',
  phases: ['Handshake', 'Data', 'Loss', 'Close'],
  client: 'Client',
  server: 'Server',
  time: 'time ↓',
  retx: 'retransmission',
  anns: [
    '<strong>Phase 1: Three-way handshake</strong>: synchronize the initial sequence numbers (ISN) of both sides.',
    '1. <strong>SYN</strong> with a random ISN (seq=100). The client moves to <strong>SYN_SENT</strong>. A random ISN makes it harder for an attacker to inject segments.',
    '2. <strong>SYN-ACK</strong>: seq=300 (the server’s ISN), ack=101. The server allocates buffers and variables → <strong>SYN_RCVD</strong> (this is what a SYN flood exploits).',
    '3. <strong>ACK</strong> (ack=301): the client is already <strong>ESTABLISHED</strong>, and the server will be when it arrives. Why 3 ways? Each side confirms that the other received its ISN, and an old duplicate SYN does not create ghost connections.',
    '<strong>Phase 2: Data</strong>: TCP numbers <strong>BYTES</strong>, not segments. Two 500-byte segments go out pipelined: seq=101 and seq=601.',
    '<strong>Cumulative</strong> ACKs: ack=601 means "I got everything up to byte 600, I expect 601". ack=1101 confirms both at once.',
    '<strong>Phase 3: Loss</strong>: seq=1101 goes out and the <strong>RTO timer</strong> starts running (amber bar on the left). RTO = EstimatedRTT + 4·DevRTT.',
    'The segment <strong>was lost</strong> in the network. The client does not know it: there is only silence. The ACK that never comes. The timer keeps running down…',
    '<strong>TIMEOUT</strong>: the RTO expired. It retransmits the oldest unacknowledged segment and <strong>doubles the RTO</strong> (exponential backoff, if the network is struggling, don’t hammer it).',
    'ack=1601 confirms the retransmission. Recovered without anyone stepping in: that is <strong>reliable transfer</strong> over a network that loses packets.',
    '<strong>Phase 4: 4-way close</strong>: TCP is full-duplex, so <strong>each direction is closed separately</strong>. The client sends FIN → FIN_WAIT_1.',
    'The server ACKs the FIN and stays in <strong>CLOSE_WAIT</strong>: its direction is still open, it can finish sending whatever it has left.',
    'The server sends its own <strong>FIN</strong> → <strong>LAST_ACK</strong>.',
    'Final ACK. The client waits in <strong>TIME_WAIT</strong> (~2·MSL): it can re-ACK if the ACK gets lost, and it lets stray segments die before the 4-tuple is reused.',
  ],
  done: '<strong>Complete life cycle.</strong> Connection established (3-way), data numbered by byte with cumulative ACKs, a loss recovered by timeout, and an orderly 4-way close with TIME_WAIT. All the state lives ONLY at the ends: the network never knew.',
  idle: 'Press Play, or jump straight to a phase with the buttons above. The diagram builds up: at the end you have the full picture to review.',
};

@Component({
  selector: 'app-tcp-seq',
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
          <button type="button" class="btn primary" (click)="toggle()">
            @if (playing()) {
              <app-icon name="pause" /> {{ t().pause }}
            } @else if (finished()) {
              <app-icon name="reset" /> {{ t().replay }}
            } @else {
              <app-icon name="play" /> {{ t().play }}
            }
          </button>
          <button type="button" class="btn icon" (click)="reset()" [title]="t().reset" [attr.aria-label]="t().reset">
            <app-icon name="reset" />
          </button>
          <div class="seg" role="group" [attr.aria-label]="t().speed">
            @for (s of speedOptions; track s) {
              <button type="button" [class.on]="speed() === s" [attr.aria-pressed]="speed() === s" (click)="setSpeed(s)">{{ dec(s) }}×</button>
            }
          </div>
        </div>
      </div>

      <div class="seg phases" role="group" [attr.aria-label]="t().phase">
        @for (ph of phases; track ph.t; let pi = $index) {
          <button type="button" [class.on]="currentPhase() === ph.t" [attr.aria-pressed]="currentPhase() === ph.t" (click)="jumpTo(ph.t)">
            {{ t().phases[pi] }}
          </button>
        }
      </div>

      <svg [attr.viewBox]="'0 0 ' + (narrow() ? 410 : 780) + ' 810'" preserveAspectRatio="xMidYMid meet">
        <!-- cabeceras -->
        <rect [attr.x]="xc() - 70" y="18" width="140" height="40" rx="9" class="host" />
        <text [attr.x]="xc()" y="43" text-anchor="middle" class="hname">{{ t().client }}</text>
        <rect [attr.x]="xs() - 70" y="18" width="140" height="40" rx="9" class="host" />
        <text [attr.x]="xs()" y="43" text-anchor="middle" class="hname">{{ t().server }}</text>

        <!-- badges de estado actual -->
        <rect [attr.x]="xc() - 66" y="64" width="132" height="22" rx="11" class="badge" />
        <text [attr.x]="xc()" y="79" text-anchor="middle" class="btext">{{ stateOf('c') }}</text>
        <rect [attr.x]="xs() - 66" y="64" width="132" height="22" rx="11" class="badge" />
        <text [attr.x]="xs()" y="79" text-anchor="middle" class="btext">{{ stateOf('s') }}</text>

        <!-- líneas de vida -->
        <line [attr.x1]="xc()" [attr.y1]="yTop - 6" [attr.x2]="xc()" [attr.y2]="timeY()" class="life" />
        <line [attr.x1]="xs()" [attr.y1]="yTop - 6" [attr.x2]="xs()" [attr.y2]="timeY()" class="life" />
        <text [attr.x]="narrow() ? 6 : 30" y="98" class="tlab">{{ t().time }}</text>

        <!-- cambios de estado sobre las líneas de vida -->
        @for (st of visibleStates(); track st.t + st.side) {
          <g>
            <circle [attr.cx]="st.x" [attr.cy]="st.y" r="3.5" class="sdot" />
            <text
              [attr.x]="st.side === 'c' ? st.x - 10 : st.x + 10"
              [attr.y]="st.y + 4"
              [attr.text-anchor]="st.side === 'c' ? 'end' : 'start'"
              class="slab"
            >{{ st.state }}</text>
          </g>
        }

        <!-- barra de timer RTO -->
        @if (timerVisible()) {
          <g>
            <rect [attr.x]="timerX()" [attr.y]="timerY0" width="10" [attr.height]="timerH" rx="4"
                  class="tbox" />
            <rect [attr.x]="timerX()" [attr.y]="timerY0" width="10" [attr.height]="timerFillH()" rx="4" class="tfill" />
            <text [attr.x]="timerX() + 5" [attr.y]="timerY0 - 8" text-anchor="middle" class="tname">RTO</text>
            @if (timerExpired()) {
              <text [attr.x]="timerX() + 5" [attr.y]="timerY0 + timerH + 20" text-anchor="middle" class="tout">TIMEOUT</text>
            }
          </g>
        }

        <!-- flechas de segmentos -->
        @for (m of visibleMsgs(); track m.key) {
          <g>
            <line [attr.x1]="m.x0" [attr.y1]="m.y0" [attr.x2]="m.xTip" [attr.y2]="m.yTip"
                  [style.stroke]="m.color" stroke-width="2.4" [attr.opacity]="m.opacity"
                  [attr.stroke-dasharray]="m.lost ? '7 5' : null" />
            @if (m.showHead) {
              <polygon [attr.points]="m.headPts" [style.fill]="m.color" [attr.opacity]="m.opacity" />
            }
            @if (m.lostMark) {
              <path [attr.d]="cross(m.xTip, m.yTip)" class="lostx" />
            }
            @if (m.labelVisible) {
              <g [attr.opacity]="m.opacity">
                <rect [attr.x]="m.labelX - m.labelW / 2" [attr.y]="m.labelY - 13" [attr.width]="m.labelW" height="19" rx="5"
                      class="lbox" />
                <text [attr.x]="m.labelX" [attr.y]="m.labelY" text-anchor="middle" [style.fill]="m.color"
                      font-size="11" font-weight="600" font-family="Consolas, monospace">{{ m.label }}</text>
              </g>
            }
          </g>
        }
      </svg>

      <div class="status" [class.done]="finished()" [class.idle]="tMs() === 0 && !playing()">
        <span class="msg" [innerHTML]="statusMsg()"></span>
      </div>
    </div>
  `,
  styles: `
    .phases { margin-bottom: 10px; }
    svg { width: 100%; height: auto; display: block; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; }
    .host { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 1.5; }
    .hname { fill: var(--text); font-size: 15px; font-weight: 700; }
    .badge { fill: var(--w-stage); stroke: var(--st-idle-line); }
    .btext { fill: var(--text); font-size: 11.5px; font-weight: 700; font-family: Consolas, monospace; }
    .life { stroke: var(--st-idle-line); stroke-width: 2.5; }
    .tlab { fill: var(--st-idle); font-size: 10.5px; }
    .sdot { fill: var(--text-dim); }
    .slab { fill: var(--st-idle); font-size: 10.5px; font-family: Consolas, monospace; }
    /* the RTO timer runs while the sender waits for the ACK */
    .tbox { fill: var(--w-stage); stroke: var(--st-wait); }
    .tfill { fill: var(--st-wait); }
    .tname { fill: var(--st-wait-fg); font-size: 11px; font-weight: 700; }
    .tout { fill: var(--st-dead-fg); font-size: 11px; font-weight: 800; letter-spacing: 0.06em; }
    .lostx { stroke: var(--st-dead); stroke-width: 3.5; stroke-linecap: round; }
    .lbox { fill: var(--w-card); stroke: var(--w-line); stroke-width: 0.8; }
    .status { display: flex; align-items: center; gap: 10px; min-height: 50px; }
  `,
})
export class TcpSeq implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly narrow = injectNarrow();
  /** the two lifelines: on a phone, only as far apart as the labels need */
  readonly xc = computed(() => (this.narrow() ? 95 : 215));
  readonly xs = computed(() => (this.narrow() ? 325 : 565));
  readonly timerX = computed(() => this.xc() - (this.narrow() ? 45 : 96));
  readonly yTop = Y_TOP;
  readonly speedOptions = [0.5, 1, 1.5, 2];

  cross(x: number, y: number): string {
    return `M${x - 7},${y - 7} L${x + 7},${y + 7} M${x + 7},${y - 7} L${x - 7},${y + 7}`;
  }

  readonly phases = [
    { t: 0 },
    { t: 6800 },
    { t: 11900 },
    { t: 21500 },
  ];

  readonly tMs = signal(0);
  readonly playing = signal(false);
  readonly finished = signal(false);
  readonly speed = signal(1);

  private rafId = 0;
  private lastTs = 0;

  // ---- timer RTO ----
  private readonly timerT0 = 12200;
  private readonly timerT1 = 17000;
  readonly timerY0 = this.yOf(12200);
  readonly timerH = this.yOf(17000) - this.yOf(12200);

  timerVisible(): boolean {
    return this.tMs() >= this.timerT0;
  }
  timerFillH(): number {
    const p = Math.min(Math.max((this.tMs() - this.timerT0) / (this.timerT1 - this.timerT0), 0), 1);
    return this.timerH * p;
  }
  timerExpired(): boolean {
    return this.tMs() >= this.timerT1;
  }

  dec(n: number): string {
    return String(n).replace('.', this.t().decimal);
  }
  private yOf(t: number): number {
    return Y_TOP + ((Y_BOT - Y_TOP) * t) / T_END;
  }

  readonly timeY = computed(() => Math.max(this.yOf(this.tMs()), Y_TOP + 4));

  readonly currentPhase = computed(() => {
    const t = this.tMs();
    let cur = 0;
    for (const ph of this.phases) if (t >= ph.t) cur = ph.t;
    return cur;
  });

  stateOf(side: 'c' | 's'): string {
    const t = this.tMs();
    let st = side === 'c' ? 'CLOSED' : 'LISTEN';
    for (const s of STATES) {
      if (s.side === side && s.t <= t) st = s.state;
    }
    return st;
  }

  readonly visibleStates = computed(() => {
    const t = this.tMs();
    return STATES.filter((s) => s.t > 0 && s.t <= t).map((s) => ({
      ...s,
      x: s.side === 'c' ? this.xc() : this.xs(),
      y: this.yOf(s.t),
    }));
  });

  readonly visibleMsgs = computed(() => {
    const t = this.tMs();
    const retx = this.t().retx;
    const xc = this.xc();
    const xs = this.xs();
    return MSGS.filter((m) => t >= m.t0).map((m, idx) => {
      const rawP = Math.min((t - m.t0) / (m.t1 - m.t0), 1);
      const p = m.lost ? Math.min(rawP, 0.62) : rawP;
      const x0 = m.from === 'c' ? xc : xs;
      const x1 = m.from === 'c' ? xs : xc;
      const y0 = this.yOf(m.t0);
      const y1 = this.yOf(m.t1);
      const xTip = x0 + (x1 - x0) * p;
      const yTip = y0 + (y1 - y0) * p;
      // punta de flecha
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const hl = 9;
      const headPts = [
        `${xTip},${yTip}`,
        `${xTip - hl * Math.cos(ang - 0.44)},${yTip - hl * Math.sin(ang - 0.44)}`,
        `${xTip - hl * Math.cos(ang + 0.44)},${yTip - hl * Math.sin(ang + 0.44)}`,
      ].join(' ');
      const label = m.label.replace('retransmisión', retx);
      const at = m.at ?? 0.5;
      const labelX = x0 + (x1 - x0) * at;
      const labelY = y0 + (y1 - y0) * at - 9;
      return {
        key: idx,
        color: m.lost && rawP >= 0.62 ? 'var(--st-dead)' : m.ack ? 'var(--st-ok)' : 'var(--st-act)',
        lost: !!m.lost,
        x0,
        y0,
        xTip,
        yTip,
        headPts,
        showHead: !m.lost && p > 0.05,
        lostMark: !!m.lost && rawP >= 0.62,
        opacity: 1,
        label,
        labelVisible: p > 0.25,
        labelX,
        labelY,
        labelW: label.length * 6.6 + 14,
      };
    });
  });

  readonly statusMsg = computed(() => {
    const tx = this.t();
    const t = this.tMs();
    if (this.finished()) return tx.done;
    if (t === 0 && !this.playing()) return tx.idle;
    let cur = tx.anns[0];
    ANNS.forEach((a, i) => {
      if (a.t <= t) cur = tx.anns[i];
    });
    return cur;
  });

  toggle(): void {
    this.playing() ? this.pause() : this.play();
  }

  play(): void {
    if (this.finished()) {
      this.finished.set(false);
      this.tMs.set(0);
    }
    this.playing.set(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.playing.set(false);
    cancelAnimationFrame(this.rafId);
  }

  reset(): void {
    this.pause();
    this.finished.set(false);
    this.tMs.set(0);
  }

  jumpTo(t: number): void {
    this.finished.set(false);
    this.tMs.set(t);
    if (!this.playing()) this.play();
  }

  setSpeed(s: number): void {
    this.speed.set(s);
  }

  private readonly tick = (now: number): void => {
    if (!this.playing()) return;
    const dt = Math.max(0, Math.min(now - this.lastTs, 100)) * this.speed();
    this.lastTs = now;
    const nt = this.tMs() + dt;
    if (nt >= T_END) {
      this.tMs.set(T_END);
      this.finished.set(true);
      this.pause();
      return;
    }
    this.tMs.set(nt);
    this.rafId = requestAnimationFrame(this.tick);
  };

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
