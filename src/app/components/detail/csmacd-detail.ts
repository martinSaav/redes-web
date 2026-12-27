import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { injectNarrow } from '../kit/narrow';

/**
 * Physics of the scenario, in units where the propagation time along the whole bus is 1.
 * A starts at 0; B starts at 0.35, before A's signal reaches it. Each station detects the
 * collision when the other's signal arrives, sends a short jam and stops. B draws K=0 and
 * retransmits as soon as it hears the channel idle; A draws K=1 and waits a slot (longer
 * than the round trip), so when it wakes up B's frame is already on the cable.
 */
const JAM = 0.1;
const SLOT = 2.2;
const SA = 0;
const SB = 0.35;
const MEET = (1 + SB) / 2; // where and when the two fronts meet (position from A = time)
const DB = SA + 1; // A's signal reaches B: B detects
const EB = DB + JAM;
const DA = SB + 1; // B's signal reaches A: A detects
const EA = DA + JAM;
const WAKE_A = EA + SLOT;
const SB2 = EA + 1; // A's jam tail passes B: B hears the channel idle
const EB2 = SB2 + SLOT; // the shortest frame Ethernet allows lasts a slot
const IN2 = EB2 + 1; // its end reaches A
const T_MAX = 5.8;

/** the time span each step plays: the animation moves the clock from the first to the second */
const SEG: [number, number][] = [
  [0, 0],
  [0, SB],
  [SB, 0.6],
  [0.6, 0.95],
  [0.95, (DA + EA) / 2], // up to A's jam
  [(DA + EA) / 2, SB2],
  [SB2, T_MAX],
];

/* SVG geometry: the bus on top (A left, B right) and, under it, the space-time diagram with
   the same x axis (position on the cable) and time growing downward. On a phone, the labels
   of the events go on the inner side of the stations' lines */
const WIDE = { w: 600, xa: 124, xb: 464, axis: 24 };
const SLIM = { w: 340, xa: 40, xb: 300, axis: 10 };
const BUS_Y = 46;
const NR = 18;
const Y0 = 112;
const Y1 = 392;
const H = 408;
const ty = (t: number) => Y0 + (t / T_MAX) * (Y1 - Y0);

type Pt = [number, number]; // (position on the bus, time)

/** keeps the part of a convex polygon with t <= T (Sutherland-Hodgman against one line) */
function clipTime(poly: Pt[], T: number): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k];
    const b = poly[(k + 1) % poly.length];
    const ina = a[1] <= T;
    const inb = b[1] <= T;
    if (ina) out.push(a);
    if (ina !== inb) {
      const u = (T - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * u, T]);
    }
  }
  return out;
}
/** what a station sends between s and e, in space-time: a band slanted by the propagation */
const bandA = (s: number, e: number): Pt[] => [[0, s], [1, 1 + s], [1, 1 + e], [0, e]];
const bandB = (s: number, e: number): Pt[] => [[1, s], [0, 1 + s], [0, 1 + e], [1, e]];

/** the stretch of cable [from, to] carrying a signal sent between s and e, at time T */
function segA(s: number, e: number, T: number): [number, number] | null {
  const a = Math.max(0, T - e);
  const b = Math.min(1, T - s);
  return b > a ? [a, b] : null;
}
function segB(s: number, e: number, T: number): [number, number] | null {
  const a = Math.max(0, 1 - (T - s));
  const b = Math.min(1, 1 - (T - e));
  return b > a ? [a, b] : null;
}

type St = 'idle' | 'act' | 'dead' | 'wait' | 'ok';

const STEP_MSGS = [
  'Ethernet clásica: un <strong>bus compartido</strong> (half-duplex). A y B tienen cada uno una trama para enviar. El canal está en silencio.',
  '<strong>A escucha</strong> el canal (Carrier Sense): libre → <strong>transmite</strong>. Su señal empieza a propagarse por el cable a velocidad finita.',
  'B también quiere enviar. Como está <strong>lejos</strong>, la señal de A <strong>todavía no le llegó</strong> (retardo de propagación) → B escucha “libre” y <strong>también transmite</strong>. Este es el talón de Aquiles.',
  'Las dos señales se <strong>encuentran</strong> en el cable → <strong>COLISIÓN</strong>. Lo que hay en el cable ya no es lo que ninguna transmitió: la energía es anómala.',
  'Como escuchan MIENTRAS transmiten (Collision <strong>Detection</strong>, solo posible en cable), <strong>cada una detecta</strong> la colisión cuando le llega la señal de la otra. Envían una señal de <strong>jam</strong> (refuerzo) para que TODOS se enteren, y <strong>abortan</strong>.',
  '<strong>Backoff exponencial binario</strong>: tras la colisión n.º <strong>1</strong>, cada estación sortea K uniforme en <strong>{0, 1}</strong> y espera <strong>K × 512</strong> tiempos de bit antes de reintentar. A saca <strong>K=1</strong>, B saca <strong>K=0</strong>.',
  'B (K=0) no espera: apenas escucha el canal <strong>libre</strong> retransmite. A (K=1) espera 512 tiempos de bit, más que la ida y vuelta por el cable: cuando despierta, la trama de B ya le llegó, escucha <strong>ocupado</strong> y no transmite. B <strong>transmite sin colisión</strong>.',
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

const ES = {
  ...COMMON_ES,
  title: 'CSMA/CD: colisión en el bus + backoff exponencial',
  caption: 'Escuchar antes de hablar, detectar el choque mientras transmitís, y sortear cuánto esperar.',
  diagram:
    'Arriba, el bus con las estaciones A (izquierda) y B (derecha) y las señales que viajan por el cable. Abajo, el diagrama espacio-tiempo: la posición en el cable en horizontal y el tiempo hacia abajo; cada transmisión es una banda inclinada por el retardo de propagación y donde se cruzan está la colisión.',
  time: 'tiempo',
  st: {
    a: { idle: 'tiene trama', act: 'transmite', dead: 'colisión: jam', wait: 'backoff K=1', ok: '' },
    b: { idle: 'tiene trama', act: 'transmite', dead: 'colisión: jam', wait: 'K=0: espera libre', ok: 'entregada' },
  } as Record<'a' | 'b', Record<St, string>>,
  /** it stopped transmitting, and the draw is still to come */
  quit: 'abortó',
  aBusy: 'escucha ocupado',
  aNext: 'libre: le toca',
  bSent: 'ya envió todo',
  ev: {
    aTx: 'A transmite',
    bTx: 'B oye libre: transmite',
    meet: 'colisión',
    bDet: 'B detecta',
    aDet: 'A detecta',
    bRetx: 'B retransmite',
    aWake: 'A despierta: ocupado',
  },
  lgFrame: 'trama en el cable',
  lgColl: 'colisión / jam',
  lgWait: 'backoff',
  lgHold: 'espera canal libre',
  lgOk: 'entregada',
  rollHead: 'Sorteo de backoff',
  collisionNo: 'Colisión n.º',
  range: 'rango',
  waits: 'espera',
  onCollision: 'Se activa cuando hay colisión.',
  rangeHead: 'Rango de K según la colisión',
  maxWait: 'espera máx.',
  foot: 'K se toma de <b>{0 … 2<sup>min(n,10)</sup> − 1}</b> · 512 tiempos de bit ≈ <b>51,2 µs</b> a 10 Mbps · tras <b>16</b> intentos, se abandona la trama.',
  steps: STEP_MSGS,
  done: '<strong>Trama de B entregada.</strong> Las 3 patas de CSMA/CD: <strong>escuchar</strong> antes (carrier sense), <strong>detectar</strong> la colisión transmitiendo (solo en cable) y <strong>backoff exponencial</strong> para no volver a chocar. En WiFi NO se puede detectar mientras se transmite (no se escucha a sí mismo / terminal oculto) → por eso usa CSMA/<strong>CA</strong> (avoidance) con RTS/CTS.',
  idle: 'Presioná Reproducir: mirá cómo A y B chocan por el retardo de propagación, y cómo el backoff exponencial decide quién reintenta primero.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'CSMA/CD: a collision on the bus + exponential backoff',
  caption: 'Listen before talking, detect the crash while you transmit, and draw lots for how long to wait.',
  diagram:
    'On top, the bus with stations A (left) and B (right) and the signals travelling along the cable. Below, the space-time diagram: position on the cable across and time going down; each transmission is a band slanted by the propagation delay, and where they cross is the collision.',
  time: 'time',
  st: {
    a: { idle: 'has a frame', act: 'transmitting', dead: 'collision: jam', wait: 'backoff K=1', ok: '' },
    b: { idle: 'has a frame', act: 'transmitting', dead: 'collision: jam', wait: 'K=0: waits for idle', ok: 'delivered' },
  },
  quit: 'aborted',
  aBusy: 'hears it busy',
  aNext: 'idle: its turn',
  bSent: 'all sent',
  ev: {
    aTx: 'A transmits',
    bTx: 'B hears idle: sends',
    meet: 'collision',
    bDet: 'B detects',
    aDet: 'A detects',
    bRetx: 'B retransmits',
    aWake: 'A wakes up: busy',
  },
  lgFrame: 'frame on the cable',
  lgColl: 'collision / jam',
  lgWait: 'backoff',
  lgHold: 'waits for an idle channel',
  lgOk: 'delivered',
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
    'The two signals <strong>meet</strong> on the cable → <strong>COLLISION</strong>. What is on the cable is no longer what either of them transmitted: the energy is abnormal.',
    'Since they listen WHILE they transmit (Collision <strong>Detection</strong>, only possible on a cable), <strong>each one detects</strong> the collision when the other’s signal reaches it. They send a <strong>jam</strong> signal (reinforcement) so that EVERYONE finds out, and <strong>abort</strong>.',
    '<strong>Binary exponential backoff</strong>: after collision no. <strong>1</strong>, each station draws K uniformly from <strong>{0, 1}</strong> and waits <strong>K × 512</strong> bit times before retrying. A draws <strong>K=1</strong>, B draws <strong>K=0</strong>.',
    'B (K=0) doesn’t wait: as soon as it hears the channel <strong>idle</strong> it retransmits. A (K=1) waits 512 bit times, longer than the round trip along the cable: when it wakes up, B’s frame has already reached it, so it hears the channel <strong>busy</strong> and holds off. B <strong>transmits without a collision</strong>.',
  ],
  done: '<strong>B’s frame delivered.</strong> The 3 legs of CSMA/CD: <strong>listen</strong> first (carrier sense), <strong>detect</strong> the collision while transmitting (only on a cable) and <strong>exponential backoff</strong> to avoid crashing again. In WiFi you CAN’T detect while transmitting (a station can’t hear itself / hidden terminal) → that’s why it uses CSMA/<strong>CA</strong> (avoidance) with RTS/CTS.',
  idle: 'Press Play: watch how A and B collide because of the propagation delay, and how exponential backoff decides who retries first.',
};

/** an event of the space-time diagram: a dot on a station's line (or where the fronts meet) */
interface Mark {
  key: keyof typeof ES.ev;
  pos: number;
  t: number;
  st: St;
}
const MARKS: Mark[] = [
  { key: 'aTx', pos: 0, t: SA, st: 'act' },
  { key: 'bTx', pos: 1, t: SB, st: 'act' },
  { key: 'meet', pos: MEET, t: MEET, st: 'dead' },
  { key: 'bDet', pos: 1, t: DB, st: 'dead' },
  { key: 'aDet', pos: 0, t: DA, st: 'dead' },
  { key: 'bRetx', pos: 1, t: SB2, st: 'act' },
  { key: 'aWake', pos: 0, t: WAKE_A, st: 'wait' },
];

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
        <div class="stage">
          <svg [class.slim]="narrow()" [attr.viewBox]="'0 0 ' + geo().w + ' ' + h" role="img" [attr.aria-label]="t().diagram">
            <defs>
              <clipPath [attr.id]="clipId"><polygon [attr.points]="bands().a" /></clipPath>
            </defs>

            <!-- the bus right now: what each station's signal covers -->
            <line class="bus" [attr.x1]="px(0)" [attr.y1]="busY" [attr.x2]="px(1)" [attr.y2]="busY" />
            @for (sg of busSegs(); track $index) {
              <line class="sig" [attr.data-st]="sg.st" [attr.x1]="px(sg.from)" [attr.y1]="busY" [attr.x2]="px(sg.to)" [attr.y2]="busY" />
            }
            @if (jamming()) {
              <text class="jam" [attr.x]="(px(0) + px(1)) / 2" [attr.y]="busY - 14">JAM</text>
            }

            @for (s of stations(); track s.id) {
              <g class="stn" [attr.data-st]="s.st">
                <circle class="node" [attr.cx]="s.x" [attr.cy]="busY" [attr.r]="nr" />
                <text class="s-name" [attr.x]="s.x" [attr.y]="busY + 5">{{ s.id }}</text>
                <text class="s-st" [class.end]="s.id === 'B'" [attr.x]="narrow() ? s.x + (s.id === 'A' ? -nr : nr) : s.x" [attr.y]="busY + nr + 15">{{ s.label }}</text>
              </g>
            }

            <!-- space-time: each station's line going down, the transmissions as slanted bands -->
            <text class="axis" [attr.x]="geo().axis" [attr.y]="(y0 + y1) / 2" [attr.transform]="'rotate(90 ' + geo().axis + ' ' + (y0 + y1) / 2 + ')'">
              {{ t().time }} →
            </text>
            <line class="tline" [attr.x1]="px(0)" [attr.y1]="y0" [attr.x2]="px(0)" [attr.y2]="y1" />
            <line class="tline" [attr.x1]="px(1)" [attr.y1]="y0" [attr.x2]="px(1)" [attr.y2]="y1" />

            @if (started()) {
              <polygon class="band" data-st="act" [attr.points]="bands().a" />
              <polygon class="band" data-st="act" [attr.points]="bands().b" />
              <polygon class="band" data-st="dead" [attr.points]="bands().b" [attr.clip-path]="'url(#' + clipId + ')'" />
              <polygon class="band" data-st="dead" [attr.points]="bands().aJam" />
              <polygon class="band" data-st="dead" [attr.points]="bands().bJam" />
              <polygon class="band" [attr.data-st]="now() >= in2 ? 'ok' : 'act'" [attr.points]="bands().b2" />

              <!-- A backs off for a slot after its jam; B (K=0) only waits for the channel to clear, and so does A when it wakes up -->
              @if (now() > ea) {
                <line class="wait" [attr.x1]="px(0)" [attr.y1]="ty(ea)" [attr.x2]="px(0)" [attr.y2]="ty(minT(wakeA))" />
                <text class="w-l" [attr.x]="px(0) + 7" [attr.y]="ty((ea + minT(wakeA)) / 2) + 3">K={{ kA }}</text>
              }
              @if (now() > wakeA) {
                <line class="hold" [attr.x1]="px(0)" [attr.y1]="ty(wakeA)" [attr.x2]="px(0)" [attr.y2]="ty(minT(in2))" />
              }
              @if (now() > eb) {
                <line class="hold" [attr.x1]="px(1)" [attr.y1]="ty(eb)" [attr.x2]="px(1)" [attr.y2]="ty(minT(sb2))" />
                @if (rolling()) {
                  <text class="w-l end" [attr.x]="px(1) - 7" [attr.y]="ty((eb + minT(sb2)) / 2) + 3">K={{ kB }}</text>
                }
              }

              @for (m of marks(); track m.key) {
                <g class="mark" [attr.data-st]="m.st">
                  <circle [attr.cx]="px(m.pos)" [attr.cy]="ty(m.t)" r="4" />
                  <text
                    [attr.x]="px(m.pos) + (atLeft(m.pos) ? -9 : 9)"
                    [attr.y]="ty(m.t) + 4"
                    [class.end]="atLeft(m.pos)"
                  >{{ t().ev[m.key] }}</text>
                </g>
              }

              <line class="now" [attr.x1]="px(0) - 6" [attr.y1]="ty(now())" [attr.x2]="px(1) + 6" [attr.y2]="ty(now())" />
            }
          </svg>

          <div class="lg">
            <span><i class="sw act"></i>{{ t().lgFrame }}</span>
            <span><i class="sw dead"></i>{{ t().lgColl }}</span>
            <span><i class="sw wait"></i>{{ t().lgWait }}</span>
            <span><i class="sw hold"></i>{{ t().lgHold }}</span>
            <span><i class="sw ok"></i>{{ t().lgOk }}</span>
          </div>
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
    .board > .stage { flex: 1; min-width: 0; }
    svg { display: block; width: 100%; height: auto; }

    .bus { stroke: var(--st-link); stroke-width: 6; stroke-linecap: round; }
    .sig { stroke-width: 10; stroke-linecap: butt; }
    .sig[data-st='act'] { stroke: var(--st-act); }
    .sig[data-st='dead'] { stroke: var(--st-dead); }
    .sig[data-st='ok'] { stroke: var(--st-ok); }
    .jam { fill: var(--st-dead-fg); font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-anchor: middle; animation: cd-buzz 0.3s linear infinite; }
    @keyframes cd-buzz { 50% { opacity: 0.45; } }

    .node { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 2; transition: fill 0.2s, stroke 0.2s; }
    [data-st='act'] > .node { fill: var(--st-act-bg); stroke: var(--st-act); }
    [data-st='wait'] > .node { fill: var(--st-wait-bg); stroke: var(--st-wait); stroke-dasharray: 5 3; }
    [data-st='dead'] > .node { fill: var(--st-dead-bg); stroke: var(--st-dead); }
    [data-st='ok'] > .node { fill: var(--st-ok-bg); stroke: var(--st-ok); }
    .s-name { fill: var(--text); font-size: 13px; font-weight: 800; text-anchor: middle; }
    .s-st { fill: var(--st-idle); font-size: 10px; font-weight: 700; text-anchor: middle; }
    [data-st='act'] > .s-st { fill: var(--st-act-fg); }
    [data-st='wait'] > .s-st { fill: var(--st-wait-fg); }
    [data-st='dead'] > .s-st { fill: var(--st-dead-fg); }
    [data-st='ok'] > .s-st { fill: var(--st-ok-fg); }

    .axis { fill: var(--st-idle); font-size: 10px; font-weight: 700; text-anchor: middle; letter-spacing: 0.06em; text-transform: uppercase; }
    .tline { stroke: var(--st-idle-line); stroke-width: 1.5; stroke-dasharray: 3 4; }
    .band { stroke-width: 1; stroke-linejoin: round; }
    .band[data-st='act'] { fill: var(--st-act); fill-opacity: 0.22; stroke: var(--st-act); }
    .band[data-st='dead'] { fill: var(--st-dead); fill-opacity: 0.45; stroke: var(--st-dead); }
    .band[data-st='ok'] { fill: var(--st-ok); fill-opacity: 0.22; stroke: var(--st-ok); }
    .wait { stroke: var(--st-wait); stroke-width: 5; stroke-linecap: round; }
    .hold { stroke: var(--st-wait); stroke-width: 3; stroke-dasharray: 4 4; }
    .w-l { fill: var(--st-wait-fg); font: 700 10px Consolas, monospace; }
    .w-l.end { text-anchor: end; }
    .mark circle { fill: var(--w-stage); stroke-width: 2; }
    .mark[data-st='act'] circle { stroke: var(--st-act); }
    .mark[data-st='dead'] circle { stroke: var(--st-dead); }
    .mark[data-st='wait'] circle { stroke: var(--st-wait); }
    .mark text { fill: var(--text-dim); font-size: 10px; font-weight: 600; }
    .mark text.end { text-anchor: end; }
    .mark[data-st='dead'] text { fill: var(--st-dead-fg); }
    .now { stroke: var(--text-dim); stroke-width: 1; stroke-dasharray: 2 3; }

    .lg { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: 6px; font-size: 0.72rem; color: var(--text-dim); }
    .lg span { display: inline-flex; align-items: center; gap: 5px; }
    .sw { display: inline-block; width: 11px; height: 11px; border: 1.5px solid; border-radius: 3px; }
    .sw.act { border-color: var(--st-act); background: var(--st-act-bg); }
    .sw.dead { border-color: var(--st-dead); background: var(--st-dead-bg); }
    .sw.wait { border-color: var(--st-wait); background: var(--st-wait-bg); }
    .sw.hold { border-color: var(--st-wait); border-style: dashed; }
    .sw.ok { border-color: var(--st-ok); background: var(--st-ok-bg); }

    .side { width: 280px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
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
      .mark text, .s-st { font-size: 11.5px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .jam { animation: none; }
      .node { transition: none; }
    }
    .slim .s-st { text-anchor: start; }
    .slim .s-st.end { text-anchor: end; }
    .slim .s-st, .slim .mark text, .slim .w-l, .slim .axis { font-size: 12px; }
    /* on top of the bands, they need an edge to be read */
    .mark text, .w-l { paint-order: stroke; stroke: var(--w-stage); stroke-width: 3px; stroke-linejoin: round; }
  `,
})
export class CsmacdDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEP_MSGS;
  readonly ranges = RANGES;
  readonly kA = 1;
  readonly kB = 0;

  readonly narrow = injectNarrow();
  readonly geo = computed(() => (this.narrow() ? SLIM : WIDE));
  readonly h = H;
  readonly nr = NR;
  readonly busY = BUS_Y;
  readonly y0 = Y0;
  readonly y1 = Y1;
  readonly ea = EA;
  readonly eb = EB;
  readonly sb2 = SB2;
  readonly wakeA = WAKE_A;
  readonly in2 = IN2;
  readonly ty = ty;
  /** the clip path needs a document-wide id */
  readonly clipId = 'cd-clip-' + Math.random().toString(36).slice(2, 8);

  protected stepCount(): number {
    return STEP_MSGS.length;
  }
  /** the clock moves at the same pace in every step: longer spans take longer */
  protected override stepTravel(i: number): number {
    const [a, b] = SEG[i];
    return (b - a) * 1500 || 500;
  }
  protected override stepDwell(): number {
    return 3000;
  }

  readonly started = computed(() => this.index() >= 0);
  /** the scenario's clock (propagation time along the bus = 1) */
  readonly now = computed(() => {
    const i = this.index();
    if (i < 0) return 0;
    if (this.finished()) return T_MAX;
    const [a, b] = SEG[i];
    return a + (b - a) * this.progress();
  });

  /** where a position of the cable (0 = A, 1 = B) goes in the drawing */
  px(pos: number): number {
    const { xa, xb } = this.geo();
    return xa + pos * (xb - xa);
  }
  private pts(poly: Pt[]): string {
    return poly.map(([p, t]) => `${this.px(p).toFixed(1)},${ty(t).toFixed(1)}`).join(' ');
  }
  /** the side of its point where an event's label goes */
  atLeft(pos: number): boolean {
    return pos === (this.narrow() ? 1 : 0);
  }

  minT(t: number): number {
    return Math.min(t, this.now());
  }

  readonly bands = computed(() => {
    const T = this.now();
    const cut = (poly: Pt[]) => this.pts(clipTime(poly, T));
    return {
      a: cut(bandA(SA, EA)),
      b: cut(bandB(SB, EB)),
      aJam: cut(bandA(DA, EA)),
      bJam: cut(bandB(DB, EB)),
      b2: cut(bandB(SB2, EB2)),
    };
  });

  /** the stretches of cable carrying a signal right now; where A's and B's overlap, the collision */
  readonly busSegs = computed(() => {
    const T = this.now();
    if (!this.started()) return [];
    const out: { from: number; to: number; st: St }[] = [];
    const add = (sg: [number, number] | null, st: St) => sg && out.push({ from: sg[0], to: sg[1], st });
    const a = segA(SA, EA, T);
    const b = segB(SB, EB, T);
    add(a, 'act');
    add(b, 'act');
    add(segA(DA, EA, T), 'dead');
    add(segB(DB, EB, T), 'dead');
    if (a && b && a[1] > b[0] && b[1] > a[0]) add([Math.max(a[0], b[0]), Math.min(a[1], b[1])], 'dead');
    add(segB(SB2, EB2, T), 'act');
    return out;
  });

  readonly marks = computed(() => {
    const T = this.now();
    // strictly after: a step that ends exactly at an event's time belongs to the step before it
    return this.started() ? MARKS.filter((m) => T > m.t) : [];
  });

  readonly stations = computed(() => {
    const T = this.now();
    const t = this.t();
    const go = this.started();
    const a: St = !go || T <= SA ? 'idle' : T < DA ? 'act' : T < EA ? 'dead' : 'wait';
    const b: St = !go || T <= SB ? 'idle' : T < DB ? 'act' : T < EB ? 'dead' : T <= SB2 ? 'wait' : T < IN2 ? 'act' : 'ok';
    const aLabel = a !== 'wait' || T < WAKE_A ? t.st.a[a] : T < IN2 ? t.aBusy : t.aNext;
    const bLabel = b === 'wait' && !this.rolling() ? t.quit : b === 'act' && T >= EB2 ? t.bSent : t.st.b[b];
    return [
      { id: 'A', x: this.px(0), st: a, label: aLabel },
      { id: 'B', x: this.px(1), st: b, label: bLabel },
    ];
  });

  jamming(): boolean {
    const T = this.now();
    return this.started() && T > DB && T < EA;
  }
  rolling(): boolean {
    const i = this.index();
    if (i < 0) return false;
    return this.finished() || i >= 5;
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
