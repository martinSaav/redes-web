import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

interface CStep {
  aTo: number; // fracción del bus cubierta por la señal de A (desde la izq.)
  bTo: number; // fracción cubierta por la señal de B (desde la der.)
  collision?: boolean;
  jam?: boolean;
  roll?: boolean; // mostrar el sorteo de backoff
  win?: boolean; // B ganó y transmite ok
  msg: string;
}

const STEPS: CStep[] = [
  {
    aTo: 0,
    bTo: 0,
    msg: 'Ethernet clásica: un <strong>bus compartido</strong> (half-duplex). A y B tienen cada uno una trama para enviar. El canal está en silencio.',
  },
  {
    aTo: 0.42,
    bTo: 0,
    msg: '<strong>A escucha</strong> el canal (Carrier Sense): libre → <strong>transmite</strong>. Su señal empieza a propagarse por el cable a velocidad finita.',
  },
  {
    aTo: 0.5,
    bTo: 0.42,
    msg: 'B también quiere enviar. Como está <strong>lejos</strong>, la señal de A <strong>todavía no le llegó</strong> (retardo de propagación) → B escucha “libre” y <strong>también transmite</strong>. Este es el talón de Aquiles.',
  },
  {
    aTo: 0.6,
    bTo: 0.6,
    collision: true,
    msg: 'Las dos señales se <strong>encuentran</strong> en el medio → <strong>COLISIÓN</strong>. Lo que hay en el cable ya no es lo que ninguna transmitió: la energía es anómala.',
  },
  {
    aTo: 0.85,
    bTo: 0.85,
    collision: true,
    jam: true,
    msg: 'Como escuchan MIENTRAS transmiten (Collision <strong>Detection</strong>, solo posible en cable), <strong>ambas detectan</strong> la colisión. Envían una señal de <strong>jam</strong> (refuerzo) para que TODOS se enteren, y <strong>abortan</strong>.',
  },
  {
    aTo: 0,
    bTo: 0,
    roll: true,
    msg: '<strong>Backoff exponencial binario</strong>: tras la colisión n.º <strong>1</strong>, cada estación sortea K uniforme en <strong>{0, 1}</strong> y espera <strong>K × 512</strong> tiempos de bit antes de reintentar. A saca <strong>K=1</strong>, B saca <strong>K=0</strong>.',
  },
  {
    aTo: 0,
    bTo: 1,
    roll: true,
    win: true,
    msg: 'B (K=0) espera <strong>0</strong> → retransmite <strong>ya</strong>. A (K=1) espera 512 tiempos de bit. Ahora el canal está libre para B: <strong>transmite sin colisión</strong>. Cuando A despierte, escuchará ocupado y esperará.',
  },
];

interface RangeRow {
  n: number;
  range: string;
  max: number;
}
const RANGES: RangeRow[] = [
  { n: 1, range: '{0, 1}', max: 1 },
  { n: 2, range: '{0 … 3}', max: 3 },
  { n: 3, range: '{0 … 7}', max: 7 },
  { n: 4, range: '{0 … 15}', max: 15 },
  { n: 5, range: '{0 … 31}', max: 31 },
  { n: 6, range: '{0 … 63}', max: 63 },
  { n: 7, range: '{0 … 127}', max: 127 },
  { n: 8, range: '{0 … 255}', max: 255 },
  { n: 9, range: '{0 … 511}', max: 511 },
  { n: 10, range: '{0 … 1023}', max: 1023 },
];

const BUS_L = 76; // largo del bus en %
const BUS_X0 = 12; // x de A

const ES = {
  ...COMMON_ES,
  title: 'CSMA/CD: colisión en el bus + backoff exponencial',
  caption: 'Escuchar antes de hablar, detectar el choque mientras transmitís, y sortear cuánto esperar.',
  rollHead: 'Sorteo de backoff',
  collisionNo: 'Colisión n.º',
  range: 'rango',
  waits: 'espera',
  onCollision: 'Se activa cuando hay colisión.',
  rangeHead: 'Rango de K según la colisión',
  maxWait: 'espera máx.',
  foot: 'K se toma de <b>{0 … 2<sup>min(n,10)</sup> − 1}</b> · 512 tiempos de bit ≈ <b>51,2 µs</b> a 10 Mbps · tras <b>16</b> intentos, se abandona la trama.',
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Trama de B entregada.</strong> Las 3 patas de CSMA/CD: <strong>escuchar</strong> antes (carrier sense), <strong>detectar</strong> la colisión transmitiendo (solo en cable) y <strong>backoff exponencial</strong> para no volver a chocar. En WiFi NO se puede detectar mientras se transmite (no se escucha a sí mismo / terminal oculto) → por eso usa CSMA/<strong>CA</strong> (avoidance) con RTS/CTS.',
  idle: 'Presioná Reproducir: mirá cómo A y B chocan por el retardo de propagación, y cómo el backoff exponencial decide quién reintenta primero.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'CSMA/CD: a collision on the bus + exponential backoff',
  caption: 'Listen before talking, detect the crash while you transmit, and draw lots for how long to wait.',
  rollHead: 'Backoff draw',
  collisionNo: 'Collision no.',
  range: 'range',
  waits: 'waits',
  onCollision: 'It kicks in when there is a collision.',
  rangeHead: 'Range of K by collision',
  maxWait: 'max wait',
  foot: 'K is drawn from <b>{0 … 2<sup>min(n,10)</sup> − 1}</b> · 512 bit times ≈ <b>51.2 µs</b> at 10 Mbps · after <b>16</b> attempts, the frame is dropped.',
  steps: [
    'Classic Ethernet: a <strong>shared bus</strong> (half-duplex). A and B each have a frame to send. The channel is silent.',
    '<strong>A listens</strong> to the channel (Carrier Sense): idle → it <strong>transmits</strong>. Its signal starts propagating along the cable at a finite speed.',
    'B also wants to send. Since it is <strong>far away</strong>, A’s signal <strong>hasn’t reached it yet</strong> (propagation delay) → B hears “idle” and <strong>transmits too</strong>. This is the Achilles’ heel.',
    'The two signals <strong>meet</strong> in the middle → <strong>COLLISION</strong>. What is on the cable is no longer what either of them transmitted: the energy is abnormal.',
    'Since they listen WHILE they transmit (Collision <strong>Detection</strong>, only possible on a cable), <strong>both detect</strong> the collision. They send a <strong>jam</strong> signal (reinforcement) so that EVERYONE finds out, and <strong>abort</strong>.',
    '<strong>Binary exponential backoff</strong>: after collision no. <strong>1</strong>, each station draws K uniformly from <strong>{0, 1}</strong> and waits <strong>K × 512</strong> bit times before retrying. A draws <strong>K=1</strong>, B draws <strong>K=0</strong>.',
    'B (K=0) waits <strong>0</strong> → retransmits <strong>right away</strong>. A (K=1) waits 512 bit times. Now the channel is free for B: it <strong>transmits without a collision</strong>. When A wakes up, it will hear the channel busy and wait.',
  ],
  done: '<strong>B’s frame delivered.</strong> The 3 legs of CSMA/CD: <strong>listen</strong> first (carrier sense), <strong>detect</strong> the collision while transmitting (only on a cable) and <strong>exponential backoff</strong> to avoid crashing again. In WiFi you CAN’T detect while transmitting (a station can’t hear itself / hidden terminal) → that’s why it uses CSMA/<strong>CA</strong> (avoidance) with RTS/CTS.',
  idle: 'Press Play: watch how A and B collide because of the propagation delay, and how exponential backoff decides who retries first.',
};

@Component({
  selector: 'app-csmacd-detail',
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
          <div class="bus"></div>

          <div class="awave" [style.left.%]="busX0" [style.width.%]="aWidth()"></div>
          <div class="bwave" [style.left.%]="bLeft()" [style.width.%]="bWidth()"></div>
          @if (collisionZone(); as cz) {
            <div class="collision" [style.left.%]="cz.left" [style.width.%]="cz.width"></div>
          }

          <div class="stn a" [class.tx]="aTx()" [class.boom]="boom()" [style.left.%]="busX0">
            <strong>A</strong>
            @if (rolling()) { <span class="k">K={{ kA }}</span> }
          </div>
          <div class="stn b" [class.tx]="bTx()" [class.win]="bWon()" [class.boom]="boom()" [style.left.%]="busX0 + busL">
            <strong>B</strong>
            @if (rolling()) { <span class="k win">K={{ kB }}</span> }
          </div>

          @if (jamming()) {
            <div class="jam">JAM</div>
          }
        </div>

        <div class="side">
          <div class="roll" [class.on]="rolling()">
            <div class="rhead">{{ t().rollHead }}</div>
            @if (rolling()) {
              <div class="rline">{{ t().collisionNo }} <b>1</b> → {{ t().range }} K ∈ <b class="y">&#123;0, 1&#125;</b></div>
              <div class="dice">
                <div class="die"><span class="dl">A</span><span class="dv">{{ kA }}</span><span class="dw">{{ t().waits }} {{ kA }}×512</span></div>
                <div class="die win"><span class="dl">B</span><span class="dv">{{ kB }}</span><span class="dw">{{ t().waits }} {{ kB }}×512</span></div>
              </div>
            } @else {
              <div class="rline dim">{{ t().onCollision }}</div>
            }
          </div>

          <div class="tbl">
            <div class="thead">{{ t().rangeHead }}</div>
            <div class="grow th"><span>n</span><span>K ∈</span><span>{{ t().maxWait }}</span></div>
            @for (r of ranges; track r.n) {
              <div class="grow" [class.now]="rolling() && r.n === 1">
                <span class="gn">{{ r.n }}</span>
                <span class="gr">{{ r.range }}</span>
                <span class="gm">{{ r.max }}×512</span>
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
    .canvas {
      position: relative; flex: 1; min-height: 190px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .bus { position: absolute; left: 12%; right: 12%; top: 50%; height: 6px; transform: translateY(-50%); background: var(--st-idle-line); border-radius: 3px; }
    .awave, .bwave { position: absolute; top: 50%; height: 12px; transform: translateY(-50%); border-radius: 3px; transition: none; z-index: 1; }
    /* both signals are frames in flight: active */
    .awave, .bwave { background: var(--st-act); }
    .collision {
      position: absolute; top: 50%; height: 20px; transform: translateY(-50%); z-index: 2;
      background: var(--st-dead);
      border-radius: 3px;
      display: flex; align-items: center; justify-content: center; font-size: 0.8rem;
      animation: buzz 0.3s linear infinite;
    }
    @keyframes buzz { 50% { opacity: 0.55; } }

    .stn {
      position: absolute; top: 50%; transform: translate(-50%, -50%); z-index: 3;
      width: 44px; min-height: 44px; border-radius: 10px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      background: var(--w-card); border: 2px solid var(--st-idle-line);
      transition: background 0.25s, border-color 0.25s;
    }
    .stn strong { color: var(--text); font-size: 0.95rem; }
    .stn.tx { background: var(--st-act-bg); border-color: var(--st-act); }
    .stn.boom { background: var(--st-dead-bg); border-color: var(--st-dead); }
    .stn.b.win { background: var(--st-ok-bg); border-color: var(--st-ok); }
    .stn .k { font-size: 0.55rem; font-family: Consolas, monospace; color: var(--st-wait-fg); background: var(--w-stage); border-radius: 4px; padding: 0 4px; }
    .stn .k.win { color: var(--st-ok-fg); }

    .jam {
      position: absolute; top: 14%; left: 50%; transform: translateX(-50%); z-index: 4;
      color: var(--st-dead-fg); font-weight: 800; font-size: 0.85rem; letter-spacing: 0.05em;
      background: var(--st-dead-bg); border: 1px solid var(--st-dead); border-radius: 8px; padding: 3px 12px;
      animation: buzz 0.25s linear infinite;
    }

    .side { width: 300px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .roll { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; transition: border-color 0.25s; }
    .roll.on { border-color: var(--st-wait); }
    .rhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .rline { font-size: 0.72rem; color: var(--text); } .rline b.y { color: var(--st-wait-fg); } .rline.dim { color: var(--st-idle); font-style: italic; }
    .dice { display: flex; gap: 8px; margin-top: 8px; }
    .die { flex: 1; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 8px; padding: 6px; text-align: center; display: flex; flex-direction: column; gap: 2px; }
    .die.win { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .dl { font-size: 0.6rem; color: var(--text-dim); } .dv { font-size: 1.3rem; font-weight: 800; color: var(--st-wait-fg); font-family: Consolas, monospace; }
    .die.win .dv { color: var(--st-ok-fg); } .dw { font-size: 0.56rem; color: var(--st-idle); }

    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .grow { display: grid; grid-template-columns: 0.4fr 1fr 0.9fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.64rem; padding: 3px 6px; border-radius: 5px; align-items: center; }
    .grow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.52rem; }
    .grow.now { background: var(--st-wait-bg); box-shadow: inset 0 0 0 1px var(--st-wait); }
    .gn { color: var(--text-dim); text-align: center; } .gr { color: var(--text); } .gm { color: var(--text-dim); text-align: right; }
    .tfoot { margin-top: 8px; border-top: 1px solid var(--w-line); padding-top: 7px; font-size: 0.6rem; color: var(--text-dim); line-height: 1.55; }
    .tfoot ::ng-deep b { color: var(--text); } .tfoot ::ng-deep sup { font-size: 0.8em; }

    @media (max-width: 760px) {
      .board { flex-direction: column; }
      .side { width: 100%; }
    }
  `,
})
export class CsmacdDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly ranges = RANGES;
  readonly busX0 = BUS_X0;
  readonly busL = BUS_L;
  readonly kA = 1;
  readonly kB = 0;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(): number {
    return 1100;
  }
  protected override stepDwell(): number {
    return 3000;
  }

  private frac(kind: 'a' | 'b'): number {
    const i = this.index();
    if (i < 0) return 0;
    if (this.finished()) return kind === 'a' ? STEPS[STEPS.length - 1].aTo : STEPS[STEPS.length - 1].bTo;
    const cur = kind === 'a' ? STEPS[i].aTo : STEPS[i].bTo;
    const prev = i > 0 ? (kind === 'a' ? STEPS[i - 1].aTo : STEPS[i - 1].bTo) : 0;
    return prev + (cur - prev) * this.progress();
  }

  readonly aFrac = computed(() => this.frac('a'));
  readonly bFrac = computed(() => this.frac('b'));

  aWidth(): number {
    return this.aFrac() * BUS_L;
  }
  bWidth(): number {
    return this.bFrac() * BUS_L;
  }
  bLeft(): number {
    return BUS_X0 + BUS_L - this.bWidth();
  }

  private aFront(): number {
    return BUS_X0 + this.aFrac() * BUS_L;
  }
  private bFront(): number {
    return BUS_X0 + BUS_L - this.bFrac() * BUS_L;
  }

  collisionZone(): { left: number; width: number } | null {
    if (!this.inCollision()) return null;
    const af = this.aFront();
    const bf = this.bFront();
    if (af <= bf) return null;
    return { left: bf, width: af - bf };
  }

  private inCollision(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].collision;
  }
  boom(): boolean {
    return this.inCollision();
  }
  jamming(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].jam && this.progress() > 0.15;
  }
  rolling(): boolean {
    const i = this.index();
    if (i < 0) return false;
    if (this.finished()) return true;
    return !!STEPS[i].roll;
  }

  aTx(): boolean {
    return this.aFrac() > 0.001 && !this.inCollision();
  }
  bTx(): boolean {
    return this.bFrac() > 0.001 && !this.inCollision() && !this.bWon();
  }
  bWon(): boolean {
    const i = this.index();
    if (i < 0) return false;
    if (this.finished()) return true;
    return !!STEPS[i].win;
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.done;
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[i];
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
