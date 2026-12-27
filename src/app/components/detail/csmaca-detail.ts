import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { Follow } from '../kit/follow';

/* CSMA/CA over time (Kurose ch. 7): DIFS, a random backoff that FREEZES while the channel
   is busy (unlike Ethernet), and a SIFS shorter than the DIFS, so the ACK has priority.
   Drawn as swim lanes: one per station, time going right. */

type Lane = 'a' | 'c' | 'b' | 'ap';
type BarKind = 'tx' | 'defer' | 'gap' | 'slot' | 'frozen' | 'rx' | 'ack';
interface Bar {
  lane: Lane;
  s: number;
  e: number;
  kind: BarKind;
  /** key of the label in the texts (bars too short for a label have none) */
  label?: 'aTx' | 'cTx' | 'bTx' | 'defer' | 'frozen' | 'rx' | 'difs' | 'sifs' | 'ack';
  /** the backoff counter during this slot */
  n?: number;
}

const SLOT_W = 4;
const BARS: Bar[] = [
  { lane: 'a', s: 0, e: 15, kind: 'tx', label: 'aTx' },
  { lane: 'ap', s: 0, e: 15, kind: 'rx', label: 'rx' },
  { lane: 'ap', s: 15, e: 18, kind: 'gap', label: 'sifs' },
  { lane: 'ap', s: 18, e: 25, kind: 'ack', label: 'ack' },
  { lane: 'b', s: 3, e: 25, kind: 'defer', label: 'defer' },
  { lane: 'b', s: 25, e: 30, kind: 'gap', label: 'difs' },
  { lane: 'b', s: 30, e: 34, kind: 'slot', n: 5 },
  { lane: 'b', s: 34, e: 38, kind: 'slot', n: 4 },
  { lane: 'b', s: 38, e: 42, kind: 'slot', n: 3 },
  { lane: 'c', s: 42, e: 58, kind: 'tx', label: 'cTx' },
  { lane: 'ap', s: 42, e: 58, kind: 'rx', label: 'rx' },
  { lane: 'ap', s: 58, e: 61, kind: 'gap', label: 'sifs' },
  { lane: 'ap', s: 61, e: 68, kind: 'ack', label: 'ack' },
  { lane: 'b', s: 42, e: 68, kind: 'frozen', label: 'frozen' },
  { lane: 'b', s: 68, e: 73, kind: 'gap', label: 'difs' },
  { lane: 'b', s: 73, e: 77, kind: 'slot', n: 2 },
  { lane: 'b', s: 77, e: 81, kind: 'slot', n: 1 },
  { lane: 'b', s: 81, e: 99, kind: 'tx', label: 'bTx' },
  { lane: 'ap', s: 81, e: 99, kind: 'rx', label: 'rx' },
  { lane: 'ap', s: 99, e: 102, kind: 'gap', label: 'sifs' },
  { lane: 'ap', s: 102, e: 109, kind: 'ack', label: 'ack' },
];
const T_END = 112;
/** when each ACK ends, and whose frame it confirms */
const ACKS: { at: number; lane: Lane }[] = [
  { at: 25, lane: 'a' },
  { at: 68, lane: 'c' },
  { at: 109, lane: 'b' },
];
/** the stretch of time each step plays */
const SEG: [number, number][] = [
  [0, 25],
  [25, 30],
  [30, 42],
  [42, 68],
  [68, 81],
  [81, 99],
  [99, 109],
];

/* SVG geometry */
const W = 660;
const NAMES = 108; // the stations' column, to the left of the lanes
const X0 = 116; // where time 0 is
const X1 = 644; // where T_END is
const LANES: Lane[] = ['a', 'c', 'b', 'ap'];
const LANE_Y: Record<Lane, number> = { a: 40, c: 86, b: 132, ap: 178 };
const BAR_H = 24;
const AXIS_Y = 210;
const H = 226;
const tx = (t: number) => X0 + (t / T_END) * (X1 - X0);

type St = 'idle' | 'act' | 'wait' | 'ok';

/** what each station is doing at time T, as a state and the key of its text */
function laneState(lane: Lane, T: number): { st: St; key: string; n?: number } {
  switch (lane) {
    case 'a':
      if (T <= 15) return { st: 'act', key: 'sending' };
      return T < 25 ? { st: 'wait', key: 'waitAck' } : { st: 'idle', key: 'finished' };
    case 'c':
      if (T <= 42) return { st: 'idle', key: 'quiet' };
      if (T <= 58) return { st: 'act', key: 'sending' };
      return T < 68 ? { st: 'wait', key: 'waitAck' } : { st: 'idle', key: 'finished' };
    case 'b':
      if (T < 25) return { st: 'wait', key: 'busy' };
      if (T <= 30) return { st: 'wait', key: 'difs' };
      if (T <= 42) return { st: 'wait', key: 'count', n: 5 - Math.floor((T - 30) / SLOT_W) };
      if (T <= 68) return { st: 'wait', key: 'frozen', n: 2 };
      // it hasn't resumed yet: the 2 is still there
      if (T <= 73) return { st: 'wait', key: 'difs', n: 2 };
      if (T <= 81) return { st: 'wait', key: 'count', n: 2 - Math.floor((T - 73) / SLOT_W) };
      if (T <= 99) return { st: 'act', key: 'sending' };
      if (T < 109) return { st: 'wait', key: 'waitAck' };
      return { st: 'ok', key: 'acked' };
    case 'ap':
      if (T >= 109) return { st: 'ok', key: 'delivered' };
      for (const { at } of ACKS) {
        // each ACK takes 7, after a SIFS of 3
        const frame = BARS.find((b) => b.kind === 'rx' && b.e === at - 10)!;
        if (T < frame.s || T >= at) continue;
        if (T <= frame.e) return { st: 'act', key: 'receiving' };
        return T <= at - 7 ? { st: 'idle', key: 'sifs' } : { st: 'act', key: 'sendingAck' };
      }
      return { st: 'idle', key: 'listening' };
  }
}

const STEP_MSGS = [
  'La estación <strong>A</strong> está transmitiendo. <strong>B</strong> quiere transmitir, escucha el canal (<em>carrier sense</em>) y lo encuentra <strong>ocupado</strong> → <strong>no interrumpe</strong>, espera a que termine la trama y también su ACK.',
  'A terminó. Pero B <strong>no transmite de una</strong>: primero espera un <strong>DIFS</strong> (Distributed Inter-Frame Space) con el canal libre. Es el "tiempo de cortesía" antes de que cualquiera pueda pelear por el canal.',
  'Pasado el DIFS, B <strong>no transmite todavía</strong>: elige un <strong>backoff aleatorio</strong> (acá 5 slots) y lo va <strong>decrementando de a 1</strong> mientras el canal siga libre. <strong>Este random es el corazón del "CA"</strong>: si dos estaban esperando, lo más probable es que elijan números distintos y <strong>no choquen</strong>.',
  '<strong>El detalle que más se pregunta</strong>: llega <strong>otra estación (C)</strong> y ocupa el canal. El contador de B <strong>NO se reinicia</strong>: <strong>se CONGELA</strong> en el valor que iba (2). En Ethernet (CSMA/CD) la espera <strong>sigue corriendo</strong> aunque el canal se ocupe, y solo se sortea otro valor si hay <strong>otra colisión</strong>; acá el conteo <strong>se pausa</strong> y se guarda lo ya esperado.',
  'C terminó → otra vez <strong>DIFS</strong>, y B <strong>retoma el conteo desde donde quedó</strong> (2 → 1 → 0), no desde 5. Esto le da <strong>equidad</strong>: el que ya esperó mucho tiene ventaja sobre el que recién llega.',
  'El contador llega a <strong>0</strong> → <strong>B transmite</strong>. Ojo: como no puede detectar colisiones, transmite la trama <strong>entera</strong> sin saber todavía si llegó bien.',
  'El receptor espera un <strong>SIFS</strong> (<strong>más corto que el DIFS</strong>) y manda el <strong>ACK</strong>. Ese detalle es intencional: como SIFS &lt; DIFS, <strong>el ACK sale antes de que nadie más pueda arrancar</strong> → el ACK tiene <strong>prioridad</strong> y nadie se lo pisa.',
];

const ES = {
  ...COMMON_ES,
  title: 'CSMA/CA en el tiempo: DIFS, backoff congelado y SIFS',
  caption: 'Por qué el backoff se congela (en Ethernet sigue corriendo) y por qué el ACK siempre gana la carrera.',
  diagram:
    'Línea de tiempo en carriles: uno por estación (A, C, B y el receptor), con el tiempo hacia la derecha. Cada trama es una barra en el carril de quien la manda; en el de B se ven la espera, los DIFS, los slots de backoff con el valor del contador y el tramo en que queda congelado mientras transmite C. En el del receptor, el SIFS y el ACK de cada trama.',
  time: 'tiempo →',
  lanes: { a: 'A', c: 'C', b: 'B', ap: 'Receptor' } as Record<Lane, string>,
  bars: {
    aTx: 'trama de A',
    cTx: 'trama de C',
    bTx: 'trama de B',
    defer: 'ocupado',
    frozen: 'congelado en 2',
    rx: 'recibe',
    difs: 'DIFS',
    sifs: 'SIFS',
    ack: 'ACK',
  },
  states: {
    sending: 'transmite',
    finished: 'terminó',
    quiet: 'en silencio',
    busy: 'canal ocupado',
    difs: 'espera DIFS',
    count: (n: number) => `backoff: ${n}`,
    frozen: (n: number) => `congelado en ${n}`,
    waitAck: 'espera el ACK',
    acked: 'ACK recibido',
    listening: 'escucha',
    receiving: 'recibe',
    sifs: 'espera SIFS',
    sendingAck: 'manda el ACK',
    delivered: 'entregada',
  } as Record<string, string | ((n: number) => string)>,
  backoffOfB: 'backoff de B:',
  notStarted: 'sin arrancar',
  keys: ['trama en el aire', 'B espera / cuenta', 'contador congelado', 'DIFS / SIFS (espera fija)', 'ACK: entregada'],
  cdHead: 'CD · cable',
  caHead: 'CA · aire',
  cmpRows: [
    ['¿detecta la colisión?', 'Sí, y <b>aborta</b>', 'No puede → la <b>evita</b>'],
    ['¿ACK de capa 2?', 'No hace falta', '<b>Sí, obligatorio</b>'],
    ['backoff si el canal se ocupa', '<b>sigue corriendo</b>', 'se <b>congela</b> y retoma'],
    ['espera antes de transmitir', 'transmite apenas libre', '<b>DIFS</b>, y <b>backoff</b> si estaba ocupado'],
  ],
  steps: STEP_MSGS,
  done: '<strong>Ciclo CSMA/CA completo</strong>: escuchar → DIFS → backoff aleatorio si el canal estaba ocupado (que <strong>se congela</strong> si el canal se ocupa) → transmitir → SIFS → ACK. Si el <strong>ACK no llega</strong>, se asume colisión: se <strong>duplica la ventana</strong> de backoff (exponencial) y se reintenta. Todo esto existe porque en el aire <strong>no se puede detectar la colisión</strong>.',
  idle: 'Presioná Reproducir: seguí los carriles en el tiempo y mirá el contador de backoff de B congelarse cuando otro transmite.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'CSMA/CA over time: DIFS, frozen backoff and SIFS',
  caption: 'Why the backoff freezes (in Ethernet it keeps running) and why the ACK always wins the race.',
  diagram:
    'A timeline in swim lanes: one per station (A, C, B and the receiver), with time going right. Each frame is a bar in its sender’s lane; B’s lane shows the wait, the DIFS gaps, the backoff slots with the counter’s value and the stretch where it stays frozen while C transmits. The receiver’s lane has the SIFS and the ACK of each frame.',
  time: 'time →',
  lanes: { a: 'A', c: 'C', b: 'B', ap: 'Receiver' },
  bars: {
    aTx: 'A’s frame',
    cTx: 'C’s frame',
    bTx: 'B’s frame',
    defer: 'busy',
    frozen: 'frozen at 2',
    rx: 'receives',
    difs: 'DIFS',
    sifs: 'SIFS',
    ack: 'ACK',
  },
  states: {
    sending: 'transmitting',
    finished: 'done',
    quiet: 'quiet',
    busy: 'channel busy',
    difs: 'waits DIFS',
    count: (n: number) => `backoff: ${n}`,
    frozen: (n: number) => `frozen at ${n}`,
    waitAck: 'waits for the ACK',
    acked: 'ACK received',
    listening: 'listening',
    receiving: 'receiving',
    sifs: 'waits SIFS',
    sendingAck: 'sends the ACK',
    delivered: 'delivered',
  },
  backoffOfB: 'B’s backoff:',
  notStarted: 'not started',
  keys: ['frame on the air', 'B waits / counts down', 'frozen counter', 'DIFS / SIFS (fixed wait)', 'ACK: delivered'],
  cdHead: 'CD · cable',
  caHead: 'CA · air',
  cmpRows: [
    ['does it detect the collision?', 'Yes, and it <b>aborts</b>', 'It can’t → it <b>avoids</b> it'],
    ['layer-2 ACK?', 'Not needed', '<b>Yes, mandatory</b>'],
    ['backoff if the channel gets busy', 'it <b>keeps running</b>', 'it <b>freezes</b> and resumes'],
    ['wait before transmitting', 'transmits as soon as idle', '<b>DIFS</b>, plus <b>backoff</b> if it was busy'],
  ],

  steps: [
    'Station <strong>A</strong> is transmitting. <strong>B</strong> wants to transmit, listens to the channel (<em>carrier sense</em>) and finds it <strong>busy</strong> → it <strong>doesn’t interrupt</strong>, it waits for the frame to finish, and its ACK too.',
    'A is done. But B <strong>doesn’t transmit right away</strong>: first it waits for a <strong>DIFS</strong> (Distributed Inter-Frame Space) with the channel idle. It is the "courtesy time" before anyone can compete for the channel.',
    'After the DIFS, B <strong>still doesn’t transmit</strong>: it picks a <strong>random backoff</strong> (5 slots here) and <strong>decrements it by 1</strong> as long as the channel stays idle. <strong>This randomness is the heart of "CA"</strong>: if two were waiting, they’ll most likely pick different numbers and <strong>not collide</strong>.',
    '<strong>The detail they ask about most</strong>: <strong>another station (C)</strong> shows up and takes the channel. B’s counter is <strong>NOT reset</strong>: it <strong>FREEZES</strong> at the value it had reached (2). In Ethernet (CSMA/CD) the wait <strong>keeps running</strong> even if the channel gets busy, and a new value is drawn only after <strong>another collision</strong>; here the count <strong>pauses</strong> and the time already waited is kept.',
    'C is done → <strong>DIFS</strong> again, and B <strong>resumes counting from where it left off</strong> (2 → 1 → 0), not from 5. This gives it <strong>fairness</strong>: whoever has already waited a long time has an edge over a newcomer.',
    'The counter reaches <strong>0</strong> → <strong>B transmits</strong>. Note: since it can’t detect collisions, it transmits the <strong>whole</strong> frame without knowing yet whether it arrived correctly.',
    'The receiver waits a <strong>SIFS</strong> (<strong>shorter than the DIFS</strong>) and sends the <strong>ACK</strong>. That detail is intentional: since SIFS &lt; DIFS, <strong>the ACK goes out before anyone else can start</strong> → the ACK has <strong>priority</strong> and nobody steps on it.',
  ],
  done: '<strong>The full CSMA/CA cycle</strong>: listen → DIFS → random backoff if the channel was busy (which <strong>freezes</strong> if the channel gets busy) → transmit → SIFS → ACK. If the <strong>ACK doesn’t arrive</strong>, a collision is assumed: the backoff window is <strong>doubled</strong> (exponential) and it retries. All this exists because in the air <strong>the collision can’t be detected</strong>.',
  idle: 'Press Play: follow the lanes over time and watch B’s backoff counter freeze when someone else transmits.',
};

@Component({
  selector: 'app-csmaca-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, Follow],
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

      <div class="stage">
        <div class="tlhead">
          <span class="cnt" [attr.data-st]="counter().st">
            {{ t().backoffOfB }} <b>{{ counter().n }}</b>{{ counter().label }}
          </span>
        </div>
        <div class="tl">
        <svg class="names" [attr.viewBox]="'0 0 ' + names + ' ' + h" aria-hidden="true">
          @for (l of lanes(); track l.id) {
            <g [attr.data-st]="l.st">
              <text class="l-name" x="8" [attr.y]="l.y - 3">{{ l.name }}</text>
              <text class="l-st" x="8" [attr.y]="l.y + 11">{{ l.label }}</text>
            </g>
          }
        </svg>
        <div class="scroll" [appFollow]="at()">
        <svg [attr.viewBox]="names + ' 0 ' + (w - names) + ' ' + h" role="img" [attr.aria-label]="t().diagram">
          @for (l of lanes(); track l.id) {
            <line class="track" [attr.x1]="x0" [attr.y1]="l.y" [attr.x2]="x1" [attr.y2]="l.y" />
          }

          @for (b of bars(); track $index) {
            <g class="bar" [attr.data-k]="b.kind">
              @if (b.kind === 'gap') {
                <path class="gap" [attr.d]="gapPath(b)" />
                @if (b.label && b.full) {
                  <text class="g-l" [attr.x]="(tx(b.s) + tx(b.e)) / 2 + (b.label === 'difs' ? 5 : 0)" [attr.y]="b.y - bh / 2 - 4">{{ t().bars[b.label] }}</text>
                }
              } @else {
                <rect [attr.x]="tx(b.s)" [attr.y]="b.y - bh / 2" [attr.width]="b.w" [attr.height]="bh" rx="4" />
                @if (b.n !== undefined) {
                  <text class="b-n" [attr.x]="(tx(b.s) + tx(b.e)) / 2" [attr.y]="b.y + 4">{{ b.n }}</text>
                } @else if (b.label && b.full) {
                  <text class="b-l" [attr.x]="(tx(b.s) + tx(b.e)) / 2" [attr.y]="b.y + 4">{{ t().bars[b.label] }}</text>
                }
              }
            </g>
          }

          <!-- each ACK goes back from the receiver to the station that sent the frame -->
          @for (a of acks; track a.at) {
            @if (now() >= a.at) {
              <line class="ack-arrow" [attr.x1]="tx(a.at)" [attr.y1]="laneY.ap - bh / 2" [attr.x2]="tx(a.at)" [attr.y2]="laneY[a.lane] + bh / 2 + 4" />
              <path class="ack-head" [attr.d]="ackHead(a)" />
            }
          }

          <line class="axis" [attr.x1]="x0" [attr.y1]="axisY" [attr.x2]="x1" [attr.y2]="axisY" />
          <text class="ax-l" [attr.x]="x1" [attr.y]="axisY + 13">{{ t().time }}</text>
          @if (started()) {
            <line class="cursor" [attr.x1]="tx(now())" y1="16" [attr.x2]="tx(now())" [attr.y2]="axisY" />
          }
        </svg>
        </div>
        </div>
        <div class="lg">
          <span><i class="sw tx"></i>{{ t().keys[0] }}</span>
          <span><i class="sw slot"></i>{{ t().keys[1] }}</span>
          <span><i class="sw frozen"></i>{{ t().keys[2] }}</span>
          <span><i class="sw gap"></i>{{ t().keys[3] }}</span>
          <span><i class="sw ack"></i>{{ t().keys[4] }}</span>
        </div>
      </div>

      <div class="cmp">
        <div class="chead">CSMA/<b class="cd">CD</b> (Ethernet) vs CSMA/<b class="ca">CA</b> (WiFi)</div>
        <div class="crow ch"><span></span><span class="cd">{{ t().cdHead }}</span><span class="ca">{{ t().caHead }}</span></div>
        @for (r of t().cmpRows; track $index) {
          <div class="crow"><span class="cq">{{ r[0] }}</span><span [innerHTML]="r[1]"></span><span [innerHTML]="r[2]"></span></div>
        }
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .tlhead { display: flex; justify-content: flex-end; margin-bottom: 4px; }
    .cnt { font-family: Consolas, monospace; font-size: 0.72rem; font-weight: 700; padding: 3px 10px; border-radius: 8px; border: 1px solid var(--w-line); background: var(--w-stage); color: var(--text-dim); transition: color 0.3s, border-color 0.3s, background 0.3s; }
    .cnt b { font-size: 1.05rem; }
    .cnt[data-st='wait'] { color: var(--st-wait-fg); border-color: var(--st-wait); background: var(--st-wait-bg); }
    .cnt[data-st='frozen'] { color: var(--st-wait-fg); border-color: var(--st-wait); border-style: dashed; background: var(--st-wait-bg); }
    .cnt[data-st='act'] { color: var(--st-act-fg); border-color: var(--st-act); background: var(--st-act-bg); }
    .cnt[data-st='ok'] { color: var(--st-ok-fg); border-color: var(--st-ok); background: var(--st-ok-bg); }

    /* two drawings at the same scale: the names stay in place when the lanes scroll */
    .tl { display: flex; }
    .names { flex: 108 1 0; min-width: 0; }
    .scroll { flex: 552 1 0; min-width: 0; }
    svg { display: block; width: 100%; height: auto; }
    .track { stroke: var(--st-idle-line); stroke-width: 1; stroke-dasharray: 2 4; }
    .l-name { fill: var(--text); font-size: 12px; font-weight: 800; }
    .l-st { fill: var(--st-idle); font-size: 9.5px; font-weight: 700; }
    [data-st='act'] > .l-st { fill: var(--st-act-fg); }
    [data-st='wait'] > .l-st { fill: var(--st-wait-fg); }
    [data-st='ok'] > .l-st { fill: var(--st-ok-fg); }

    .bar rect { stroke-width: 1.5; }
    .bar[data-k='tx'] rect { fill: var(--st-act-bg); stroke: var(--st-act); }
    .bar[data-k='rx'] rect { fill: none; stroke: var(--st-act); stroke-dasharray: 4 3; }
    .bar[data-k='defer'] rect { fill: none; stroke: var(--st-wait); stroke-dasharray: 4 3; }
    .bar[data-k='slot'] rect { fill: var(--st-wait-bg); stroke: var(--st-wait); }
    .bar[data-k='frozen'] rect { fill: var(--st-wait-bg); stroke: var(--st-wait); stroke-dasharray: 5 3; }
    .bar[data-k='ack'] rect { fill: var(--st-ok-bg); stroke: var(--st-ok); }
    .b-l { fill: var(--text); font-size: 10px; font-weight: 700; text-anchor: middle; }
    .bar[data-k='tx'] .b-l, .bar[data-k='rx'] .b-l { fill: var(--st-act-fg); }
    .bar[data-k='defer'] .b-l, .bar[data-k='frozen'] .b-l { fill: var(--st-wait-fg); }
    .bar[data-k='ack'] .b-l { fill: var(--st-ok-fg); }
    .b-n { fill: var(--st-wait-fg); font: 800 12px Consolas, monospace; text-anchor: middle; }
    .gap { fill: none; stroke: var(--st-idle); stroke-width: 1.5; }
    .g-l { fill: var(--text-dim); font: 700 9.5px Consolas, monospace; text-anchor: middle; }
    .ack-arrow { stroke: var(--st-ok); stroke-width: 1.5; stroke-dasharray: 3 3; }
    .ack-head { fill: var(--st-ok); }
    .axis { stroke: var(--st-idle-line); stroke-width: 1.5; }
    .ax-l { fill: var(--st-idle); font-size: 10px; font-weight: 700; text-anchor: end; letter-spacing: 0.06em; text-transform: uppercase; }
    .cursor { stroke: var(--text-dim); stroke-width: 1; stroke-dasharray: 2 3; }

    .lg { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: 6px; font-size: 0.72rem; color: var(--text-dim); }
    .lg span { display: inline-flex; align-items: center; gap: 5px; }
    .sw { display: inline-block; width: 11px; height: 11px; border: 1.5px solid; border-radius: 3px; }
    .sw.tx { border-color: var(--st-act); background: var(--st-act-bg); }
    .sw.slot { border-color: var(--st-wait); background: var(--st-wait-bg); }
    .sw.frozen { border-color: var(--st-wait); border-style: dashed; background: var(--st-wait-bg); }
    .sw.gap { border-color: var(--st-idle); background: transparent; }
    .sw.ack { border-color: var(--st-ok); background: var(--st-ok-bg); }

    .cmp { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .chead b { color: var(--text); }
    .crow { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 6px; font-size: 0.68rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .crow:not(.ch) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; color: var(--text); }
    .crow.ch { font-weight: 700; font-size: 0.6rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--st-idle); }
    .cq { color: var(--text-dim); } .crow ::ng-deep b { color: var(--text); }

    @media (max-width: 700px) { .crow { grid-template-columns: 1fr; gap: 2px; } .crow.ch { display: none; } }
    /* on a phone the lanes keep a readable size and scroll sideways, following the clock */
    @media (max-width: 720px) {
      .names { flex: none; width: 108px; }
      .scroll { overflow-x: auto; }
      .scroll svg { width: 552px; }
    }
  `,
})
export class CsmacaDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEP_MSGS;

  readonly w = W;
  readonly names = NAMES;
  readonly h = H;
  readonly x0 = X0;
  readonly x1 = X1;
  readonly bh = BAR_H;
  readonly axisY = AXIS_Y;
  readonly laneY = LANE_Y;
  readonly acks = ACKS;
  readonly tx = tx;

  protected stepCount(): number {
    return STEP_MSGS.length;
  }
  /** the clock moves at the same pace in every step */
  protected override stepTravel(i: number): number {
    const [a, b] = SEG[i];
    return Math.max(700, (b - a) * 70);
  }
  protected override stepDwell(): number {
    return 3600;
  }

  readonly started = computed(() => this.index() >= 0);
  readonly now = computed(() => {
    const i = this.index();
    if (i < 0) return 0;
    if (this.finished()) return T_END;
    const [a, b] = SEG[i];
    return a + (b - a) * this.progress();
  });

  /** where the clock is along the lanes, from 0 to 1 */
  readonly at = computed(() => (this.started() ? (tx(this.now()) - NAMES) / (W - NAMES) : null));

  private stateText(key: string, n?: number): string {
    const v = this.t().states[key];
    return typeof v === 'function' ? v(n ?? 0) : v;
  }

  readonly lanes = computed(() => {
    const T = this.now();
    const go = this.started();
    return LANES.map((id) => {
      const s = go ? laneState(id, T) : { st: 'idle' as St, key: id === 'b' ? 'busy' : 'quiet' };
      return {
        id,
        y: LANE_Y[id],
        name: this.t().lanes[id],
        st: go ? s.st : 'idle',
        label: go ? this.stateText(s.key, 'n' in s ? s.n : undefined) : '',
      };
    });
  });

  /** the bars started by now, cut at the cursor */
  readonly bars = computed(() => {
    const T = this.now();
    if (!this.started()) return [];
    return BARS.filter((b) => T > b.s).map((b) => ({
      ...b,
      y: LANE_Y[b.lane],
      w: tx(Math.min(b.e, T)) - tx(b.s),
      full: T >= b.e || T - b.s > (b.e - b.s) * 0.6,
    }));
  });

  /** a fixed wait drawn as a bracket: ticks at both ends of a thin line */
  gapPath(b: { s: number; e: number; y: number }): string {
    const T = this.now();
    const xa = tx(b.s);
    const xb = tx(Math.min(b.e, T));
    const y = b.y;
    const end = T >= b.e ? ` M${xb} ${y - 6} V${y + 6}` : '';
    return `M${xa} ${y - 6} V${y + 6} M${xa} ${y} H${xb}${end}`;
  }

  ackHead(a: { at: number; lane: Lane }): string {
    const x = tx(a.at);
    const y = LANE_Y[a.lane] + BAR_H / 2 + 1;
    return `M${x} ${y} l-4 7 h8 z`;
  }

  /** B's backoff counter, the number the whole widget is about */
  readonly counter = computed(() => {
    const t = this.t();
    if (!this.started()) return { n: '-', label: ' · ' + t.notStarted, st: 'idle' };
    const s = laneState('b', this.now());
    const label = s.key === 'count' ? '' : ' · ' + this.stateText(s.key, s.n);
    const n = s.n !== undefined ? String(s.n) : s.key === 'sending' ? '0' : '-';
    const st = s.key === 'frozen' ? 'frozen' : s.st;
    return { n, label, st };
  });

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
