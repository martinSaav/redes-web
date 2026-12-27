import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* Las tres implementaciones del switching fabric (Kurose 4.2.2):
   por memoria (1ª gen), por bus (2ª gen) y por crossbar / red de interconexión (3ª gen). */

type Mode = 'mem' | 'bus' | 'xbar';

/** un paquete en movimiento: de qué entrada, a qué salida, y en qué tramo va */
interface Moving { id: string; inp: number; out: number; seg: 0 | 1; }

interface FStep {
  msg: string;
  pkts?: Moving[];
  waiting?: { id: string; inp: number; why: string }[];
  hi?: string[];
  parallel?: boolean;
  conflict?: boolean;
}

/* posiciones (viewBox 100×100) */
const IN_Y = [26, 50, 74];
const OUT_Y = [26, 50, 74];
const OUT_X = [38, 55, 72];   // columnas del crossbar
const X_IN = 16;
const X_OUT = 86;
const XBAR_OUT_Y = 90;        // en el crossbar, las salidas están al pie de cada columna

const BUS_X0 = 30; // the shared bus
const BUS_X1 = 72;
const MEM_X = 51; // the system bus, up to the memory
const PORT_GAP = 23; // px between a port's centre and a packet next to it

/** the point at a fraction t of a path of straight stretches, each one taking the same time */
function along(path: [number, number][], t: number): { x: number; y: number } {
  const n = path.length - 1;
  const k = Math.min(Math.floor(t * n), n - 1);
  const u = t * n - k;
  const [a, b] = [path[k], path[k + 1]];
  return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u };
}

const MEM: FStep[] = [
  {
    msg: 'Los routers de <strong>primera generación</strong> eran, literalmente, <strong>computadoras con CPU</strong>. El fabric "es" el <strong>procesador y la memoria del sistema</strong>: no hay hardware dedicado para mover paquetes.',
    hi: ['cpu', 'mem'],
  },
  {
    msg: '<strong>Paso 1</strong>: llega un paquete al puerto de entrada. El <strong>procesador lo copia a la memoria del sistema</strong>: el paquete <strong>cruza el bus del sistema</strong> (primera pasada).',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 0 }], hi: ['cpu', 'mem', 'bus1'],
  },
  {
    msg: '<strong>Paso 2</strong>: el procesador consulta la tabla, decide el puerto de salida y <strong>copia el paquete de la memoria al puerto de salida</strong>. <strong>Segunda pasada por el mismo bus</strong>.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 1 }], hi: ['mem', 'bus1'],
  },
  {
    msg: '<strong>El cuello de botella</strong>: cada paquete <strong>cruza el bus del sistema DOS veces</strong>. Si el ancho de banda de memoria es <strong>B</strong>, la tasa de conmutación total no puede pasar de <strong>B/2</strong>.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 1 }], hi: ['mem', 'bus1'],
  },
  {
    msg: 'Y además <strong>no se pueden hacer dos transferencias a la vez</strong>: hay un solo procesador y una sola memoria. El segundo paquete <strong>espera</strong>, aunque su salida esté libre.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 1 }],
    waiting: [{ id: 'p2', inp: 2, why: 'el procesador está ocupado' }],
    conflict: true,
  },
];

const BUS: FStep[] = [
  {
    msg: '<strong>Segunda generación</strong>: se saca al procesador del camino. Ahora el puerto de entrada transfiere el paquete <strong>DIRECTAMENTE</strong> al de salida por un <strong>bus compartido</strong>, <strong>sin intervención del procesador de ruteo</strong>.',
    hi: ['bus2'],
  },
  {
    msg: 'El paquete sale de la entrada, viaja por el <strong>bus compartido</strong> y llega directo a su puerto de salida. <strong>Una sola pasada</strong>: bastante más rápido que por memoria.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 0 }], hi: ['bus2'],
  },
  {
    msg: '<strong>Pero el bus es UNO SOLO y compartido.</strong> Llega un segundo paquete, de otra entrada y hacia otra salida <em>distinta</em>… y aun así <strong>tiene que esperar</strong>: el bus ya está ocupado.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 0 }],
    waiting: [{ id: 'p2', inp: 2, why: 'el bus está ocupado' }],
    hi: ['bus2'], conflict: true,
  },
  {
    msg: 'Recién cuando el bus se libera, pasa el segundo. Conclusión: <strong>solo un paquete a la vez</strong> → la <strong>velocidad del router queda limitada por la velocidad del bus</strong>.',
    pkts: [{ id: 'p2', inp: 2, out: 0, seg: 0 }], hi: ['bus2'],
  },
];

const XBAR: FStep[] = [
  {
    msg: '<strong>Tercera generación</strong>: la <strong>red de interconexión</strong> o <strong>crossbar</strong>. Es una <strong>matriz de 2N buses</strong> (N horizontales (uno por entrada) y N verticales (uno por salida)) que se cruzan en <strong>puntos de cruce</strong> que el controlador abre y cierra.',
    hi: ['grid'],
  },
  {
    msg: 'Un paquete de la <strong>entrada 1</strong> hacia la <strong>salida 2</strong>: viaja por su bus horizontal hasta la columna 2, ahí se <strong>cierra el punto de cruce (1,2)</strong> y baja por el bus vertical hasta su salida.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 0 }], hi: ['grid'],
  },
  {
    msg: '<strong>Y acá está la ventaja</strong>: <strong>al mismo tiempo</strong>, un paquete de la <strong>entrada 3</strong> puede ir a la <strong>salida 1</strong> usando <strong>otro punto de cruce</strong>. Los dos avanzan <strong>EN PARALELO</strong> sin estorbarse.',
    pkts: [
      { id: 'p1', inp: 0, out: 1, seg: 0 },
      { id: 'p2', inp: 2, out: 0, seg: 0 },
    ],
    hi: ['grid'], parallel: true,
  },
  {
    msg: 'Por eso se dice que el crossbar es <strong>NO BLOQUEANTE</strong>: un paquete <strong>nunca</strong> es bloqueado por otro… <strong>mientras vayan a puertos de salida DISTINTOS</strong>.',
    pkts: [
      { id: 'p1', inp: 0, out: 1, seg: 1 },
      { id: 'p2', inp: 2, out: 0, seg: 1 },
    ],
    hi: ['grid'], parallel: true,
  },
  {
    msg: '<strong>El matiz que se pregunta</strong>: "no bloqueante" <strong>NO</strong> quiere decir que nunca haya conflictos. Si <strong>dos paquetes van a la MISMA salida</strong>, uno tiene que <strong>esperar igual</strong>: el bus vertical es uno solo.',
    pkts: [{ id: 'p1', inp: 0, out: 1, seg: 1 }],
    waiting: [{ id: 'p2', inp: 2, why: 'quiere la MISMA salida 2' }],
    hi: ['grid'], conflict: true,
  },
  {
    msg: 'Y cuando ese conflicto hace que las colas se armen <strong>en la entrada</strong>, aparece el <strong>HOL blocking</strong>: el de adelante espera su salida ocupada y <strong>traba a los de atrás</strong>, aunque la salida de ellos esté libre.',
    waiting: [
      { id: 'p2', inp: 2, why: 'bloqueado: salida ocupada' },
      { id: 'p3', inp: 2, why: '¡su salida está LIBRE pero no puede pasar!' },
    ],
    conflict: true,
  },
];

const ES = {
  ...COMMON_ES,
  title: 'El switching fabric: memoria, bus y crossbar',
  caption: 'Las tres generaciones y el cuello de botella de cada una.',
  modes: ['1· Memoria', '2· Bus', '3· Crossbar'],
  cpu: 'CPU + memoria',
  cpuSub: 'del sistema',
  sysBus: 'bus del sistema<br><b>×2 por paquete</b>',
  sharedBus: 'bus compartido<br><b>1 paquete a la vez</b>',
  grid: 'matriz de 2N buses · los puntos son los <b>cruces</b>',
  inPort: 'E',
  outPort: 'S',
  cmpHead: 'Las tres generaciones',
  cmpCols: ['fabric', 'cómo mueve el paquete', 'cuello de botella'],
  cmpRows: [
    ['Memoria', 'el <b>procesador</b> lo copia a RAM y de RAM a la salida', 'cruza el bus <b>2 veces</b> → tasa ≤ <b>B/2</b>; sin paralelismo'],
    ['Bus', 'entrada → salida <b>directo</b>, sin el procesador', 'bus <b>compartido</b>: 1 paquete a la vez'],
    ['Crossbar', 'matriz de <b>2N buses</b> con puntos de cruce', 'paralelo · <b>no bloqueante</b> salvo misma salida'],
  ],
  cmpNote: 'Para escalar más: se <b>parte el paquete en celdas de longitud fija</b> (conmutar celdas fijas es más rápido) o se ponen <b>varios fabrics en paralelo</b>.',
  /** reasons a packet waits (Spanish is the key) */
  words: {} as Record<string, string>,
  steps: { mem: MEM.map((s) => s.msg), bus: BUS.map((s) => s.msg), xbar: XBAR.map((s) => s.msg) },
  done: {
    mem: '<strong>Por memoria</strong>: el paquete cruza el bus del sistema <strong>dos veces</strong> y todo pasa por un único procesador → tasa limitada a <strong>B/2</strong> y sin paralelismo. Pasá a <strong>2· Bus</strong>.',
    bus: '<strong>Por bus</strong>: se elimina al procesador del camino (una sola pasada), pero el bus <strong>compartido</strong> deja pasar <strong>un paquete a la vez</strong> → la velocidad del bus es el techo del router. Pasá a <strong>3· Crossbar</strong>.',
    xbar: '<strong>Crossbar</strong>: la matriz de 2N buses permite <strong>transferencias en paralelo</strong> → es <strong>no bloqueante</strong>, con la salvedad clave de que <strong>dos paquetes hacia la MISMA salida siguen compitiendo</strong>, y de ahí sale el <strong>HOL blocking</strong> cuando las colas quedan en la entrada.',
  },
  idle: 'Presioná Reproducir. Recorré las tres generaciones en orden: cada una arregla el cuello de botella de la anterior.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'The switching fabric: memory, bus and crossbar',
  caption: 'The three generations and the bottleneck of each one.',
  modes: ['1· Memory', '2· Bus', '3· Crossbar'],
  cpu: 'CPU + system',
  cpuSub: 'memory',
  sysBus: 'system bus<br><b>×2 per packet</b>',
  sharedBus: 'shared bus<br><b>1 packet at a time</b>',
  grid: 'matrix of 2N buses · the dots are the <b>crosspoints</b>',
  inPort: 'I',
  outPort: 'O',
  cmpHead: 'The three generations',
  cmpCols: ['fabric', 'how it moves the packet', 'bottleneck'],
  cmpRows: [
    ['Memory', 'the <b>processor</b> copies it to RAM and from RAM to the output', 'crosses the bus <b>twice</b> → rate ≤ <b>B/2</b>; no parallelism'],
    ['Bus', 'input → output <b>directly</b>, without the processor', '<b>shared</b> bus: 1 packet at a time'],
    ['Crossbar', 'matrix of <b>2N buses</b> with crosspoints', 'parallel · <b>non-blocking</b> except for the same output'],
  ],
  cmpNote: 'To scale further: <b>split the packet into fixed-length cells</b> (switching fixed cells is faster) or put <b>several fabrics in parallel</b>.',
  words: {
    'el procesador está ocupado': 'the processor is busy',
    'el bus está ocupado': 'the bus is busy',
    'quiere la MISMA salida 2': 'wants the SAME output 2',
    'bloqueado: salida ocupada': 'blocked: output busy',
    '¡su salida está LIBRE pero no puede pasar!': 'its output is FREE but it can’t get through!',
  },
  steps: {
    mem: [
      '<strong>First-generation</strong> routers were, literally, <strong>computers with a CPU</strong>. The fabric "is" the <strong>system processor and memory</strong>: there is no dedicated hardware to move packets.',
      '<strong>Step 1</strong>: a packet arrives at the input port. The <strong>processor copies it to system memory</strong>: the packet <strong>crosses the system bus</strong> (first pass).',
      '<strong>Step 2</strong>: the processor looks up the table, decides the output port and <strong>copies the packet from memory to the output port</strong>. <strong>A second pass over the same bus</strong>.',
      '<strong>The bottleneck</strong>: each packet <strong>crosses the system bus TWICE</strong>. If the memory bandwidth is <strong>B</strong>, the total switching rate cannot exceed <strong>B/2</strong>.',
      'On top of that, <strong>two transfers cannot happen at once</strong>: there is a single processor and a single memory. The second packet <strong>waits</strong>, even though its output is free.',
    ],
    bus: [
      '<strong>Second generation</strong>: the processor is taken out of the path. Now the input port transfers the packet <strong>DIRECTLY</strong> to the output over a <strong>shared bus</strong>, <strong>without the routing processor stepping in</strong>.',
      'The packet leaves the input, travels over the <strong>shared bus</strong> and goes straight to its output port. <strong>A single pass</strong>: quite a bit faster than via memory.',
      '<strong>But there is ONLY ONE bus and it is shared.</strong> A second packet arrives, from another input and to a <em>different</em> output… and even so it <strong>has to wait</strong>: the bus is already busy.',
      'Only when the bus is released does the second one go through. Conclusion: <strong>only one packet at a time</strong> → <strong>the router’s speed is limited by the bus speed</strong>.',
    ],
    xbar: [
      '<strong>Third generation</strong>: the <strong>interconnection network</strong> or <strong>crossbar</strong>. It is a <strong>matrix of 2N buses</strong> (N horizontal (one per input) and N vertical (one per output)) that meet at <strong>crosspoints</strong> the controller opens and closes.',
      'A packet from <strong>input 1</strong> to <strong>output 2</strong>: it travels along its horizontal bus to column 2, there <strong>crosspoint (1,2) closes</strong> and it goes down the vertical bus to its output.',
      '<strong>And here is the advantage</strong>: <strong>at the same time</strong>, a packet from <strong>input 3</strong> can go to <strong>output 1</strong> using <strong>another crosspoint</strong>. Both advance <strong>IN PARALLEL</strong> without getting in each other’s way.',
      'That is why the crossbar is called <strong>NON-BLOCKING</strong>: a packet is <strong>never</strong> blocked by another… <strong>as long as they go to DIFFERENT output ports</strong>.',
      '<strong>The nuance exams ask about</strong>: "non-blocking" does <strong>NOT</strong> mean there are never conflicts. If <strong>two packets go to the SAME output</strong>, one of them <strong>has to wait anyway</strong>: there is only one vertical bus.',
      'And when that conflict makes queues build up <strong>at the input</strong>, <strong>HOL blocking</strong> appears: the one in front waits for its busy output and <strong>blocks the ones behind</strong>, even though their output is free.',
    ],
  },
  done: {
    mem: '<strong>Via memory</strong>: the packet crosses the system bus <strong>twice</strong> and everything goes through a single processor → rate limited to <strong>B/2</strong> and no parallelism. Move on to <strong>2· Bus</strong>.',
    bus: '<strong>Via a bus</strong>: the processor is removed from the path (a single pass), but the <strong>shared</strong> bus lets through <strong>one packet at a time</strong> → the bus speed is the router’s ceiling. Move on to <strong>3· Crossbar</strong>.',
    xbar: '<strong>Crossbar</strong>: the matrix of 2N buses allows <strong>parallel transfers</strong> → it is <strong>non-blocking</strong>, with the key caveat that <strong>two packets to the SAME output still compete</strong>, and that is where <strong>HOL blocking</strong> comes from when queues stay at the input.',
  },
  idle: 'Press Play. Go through the three generations in order: each one fixes the bottleneck of the previous one.',
};

@Component({
  selector: 'app-fabric-detail',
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
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'mem'" [attr.aria-pressed]="mode() === 'mem'" (click)="setMode('mem')">{{ t().modes[0] }}</button>
            <button type="button" [class.on]="mode() === 'bus'" [attr.aria-pressed]="mode() === 'bus'" (click)="setMode('bus')">{{ t().modes[1] }}</button>
            <button type="button" [class.on]="mode() === 'xbar'" [attr.aria-pressed]="mode() === 'xbar'" (click)="setMode('xbar')">{{ t().modes[2] }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="canvas" [class.conflict]="conflictOn()" [class.parallel]="parallelOn()">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          @if (mode() === 'xbar') {
            <!-- buses horizontales (entradas) y verticales (salidas) -->
            @for (y of inY; track $index) {
              <line [attr.x1]="xIn" [attr.y1]="y" [attr.x2]="outX[2]" [attr.y2]="y" class="wire grid" />
            }
            @for (x of outX; track $index) {
              <line [attr.x1]="x" [attr.y1]="inY[0]" [attr.x2]="x" [attr.y2]="xbarOutY" class="wire grid" />
            }
            <!-- puntos de cruce -->
            @for (y of inY; track 'r' + $index; let i = $index) {
              @for (x of outX; track 'c' + $index; let j = $index) {
                <path [attr.d]="'M' + x + ',' + y + 'h0'" class="xp" [class.on]="crosspointOn(i, j)" />
              }
            }
          } @else if (mode() === 'bus') {
            <line [attr.x1]="busX0" y1="50" [attr.x2]="busX1" y2="50" class="wire bus" />
            @for (y of inY; track $index) {
              <line [attr.x1]="xIn" [attr.y1]="y" [attr.x2]="busX0" y2="50" class="wire feed" />
              <line [attr.x1]="busX1" y1="50" [attr.x2]="xOut" [attr.y2]="y" class="wire feed" />
            }
          } @else {
            <!-- memoria: todo pasa por el bus del sistema hacia arriba -->
            @for (y of inY; track $index) {
              <line [attr.x1]="xIn" [attr.y1]="y" [attr.x2]="51" [attr.y2]="52" class="wire feed" />
              <line x1="51" y1="52" [attr.x2]="xOut" [attr.y2]="y" class="wire feed" />
            }
            <line x1="51" y1="52" x2="51" y2="24" class="wire bus" />
          }
        </svg>

        @if (mode() === 'mem') {
          <div class="box cpu" [class.hi]="isHi('cpu') || isHi('mem')">{{ t().cpu }}<small>{{ t().cpuSub }}</small></div>
          <div class="buslbl" [class.hi]="isHi('bus1')" [innerHTML]="t().sysBus"></div>
        }
        @if (mode() === 'bus') {
          <div class="buslbl" [class.hi]="isHi('bus2')" [innerHTML]="t().sharedBus"></div>
        }
        @if (mode() === 'xbar') {
          <div class="xlbl" [innerHTML]="t().grid"></div>
        }

        @for (y of inY; track 'i' + $index; let i = $index) {
          <div class="port in" [style.top.%]="y" [style.left.%]="xIn">{{ t().inPort }}{{ i + 1 }}</div>
        }
        @for (y of outY; track 'o' + $index; let i = $index) {
          <div class="port out" [style.top.%]="mode() === 'xbar' ? xbarOutY : y" [style.left.%]="mode() === 'xbar' ? outX[i] : xOut">{{ t().outPort }}{{ i + 1 }}</div>
        }

        @for (p of moving(); track p.id) {
          <div class="pkt" [style.left]="'calc(' + p.x + '% + ' + p.dx + 'px)'" [style.top.%]="p.y">{{ p.id.slice(1) }}</div>
        }

        @for (w of waiting(); track w.id; let k = $index) {
          <div class="wait" [style.top.%]="inY[w.inp] + k * 9" [style.left.%]="xIn + 7">
            <span class="wp">{{ w.id.slice(1) }}</span>
            <span class="wt">{{ t().words[w.why] ?? w.why }}</span>
          </div>
        }
      </div>


      <div class="cmp">
        <div class="chead">{{ t().cmpHead }}</div>
        <div class="crow ch">@for (c of t().cmpCols; track c) {<span>{{ c }}</span>}</div>
        @for (r of t().cmpRows; track $index; let i = $index) {
          <div class="crow" [class.on]="mode() === modes[i]">
            <span class="cf">{{ r[0] }}</span><span [innerHTML]="r[1]"></span>
            <span class="cb" [class.g]="i === 2" [innerHTML]="r[2]"></span>
          </div>
        }
        <div class="hnote" [innerHTML]="t().cmpNote"></div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />

    </div>
  `,
  styles: `
    .canvas { position: relative; min-height: 290px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; transition: border-color 0.3s; }
    .canvas.conflict { border-color: var(--st-dead); }
    .canvas.parallel { border-color: var(--st-ok); }
    .canvas svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .wire.grid { stroke: var(--st-link); stroke-width: 1.5; }
    .wire.bus { stroke: var(--text-dim); stroke-width: 2.2; vector-effect: non-scaling-stroke; }
    .wire.feed { stroke: var(--st-link); stroke-dasharray: 4 3; }
    /* the svg stretches with its box: a line of length 0 with round ends stays a circle */
    .xp { stroke: var(--st-idle); stroke-width: 8; stroke-linecap: round; vector-effect: non-scaling-stroke; transition: stroke 0.25s, stroke-width 0.25s; }
    .xp.on { stroke: var(--st-act); stroke-width: 15; }

    .port { position: absolute; transform: translate(-50%,-50%); z-index: 3; width: 26px; height: 22px; display: flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-size: 0.62rem; font-weight: 800; color: var(--text); background: var(--w-card); border: 1.5px solid var(--st-idle-line); border-radius: 5px; }

    .box { position: absolute; transform: translate(-50%,-50%); z-index: 3; left: 51%; top: 14%; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--w-card); border: 1.5px solid var(--st-idle-line); border-radius: 9px; padding: 7px 12px; font-size: 0.7rem; font-weight: 700; color: var(--text); transition: background 0.3s, border-color 0.3s; }
    .box small { font-size: 0.54rem; font-weight: 400; color: var(--st-idle); }
    .box.hi { border-color: var(--st-act); background: var(--st-act-bg); }

    .buslbl { position: absolute; left: 51%; top: 59%; transform: translateX(-50%); text-align: center; white-space: nowrap; z-index: 2; font-size: 0.58rem; color: var(--text-dim); line-height: 1.3; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 6px; padding: 3px 7px; transition: border-color 0.3s, box-shadow 0.3s; }
    .buslbl ::ng-deep b { color: var(--text); }
    .buslbl.hi { border-color: var(--st-act); background: var(--st-act-bg); }
    .xlbl { position: absolute; left: 50%; top: 4%; transform: translateX(-50%); z-index: 2; font-size: 0.58rem; color: var(--text-dim); white-space: nowrap; }
    .xlbl ::ng-deep b { color: var(--text); }

    /* a packet crossing the fabric is active; one stuck at its input port is waiting */
    .pkt { position: absolute; transform: translate(-50%,-50%); z-index: 5; width: 16px; height: 16px; border-radius: 3px; background: var(--st-act); color: #0b1220; font-family: Consolas, monospace; font-size: 0.58rem; font-weight: 800; display: flex; align-items: center; justify-content: center; }

    .wait { position: absolute; transform: translateY(-50%); z-index: 4; display: flex; align-items: center; gap: 5px; }
    .wp { width: 16px; height: 16px; border-radius: 3px; flex-shrink: 0; background: var(--st-wait-bg); border: 1.5px dashed var(--st-wait); color: var(--st-wait-fg); font-family: Consolas, monospace; font-size: 0.58rem; font-weight: 800; display: flex; align-items: center; justify-content: center; animation: pulse 1.1s ease-in-out infinite; }
    @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.45; } }
    .wt { font-size: 0.56rem; color: var(--st-wait-fg); background: var(--w-card); border: 1px solid var(--st-wait); border-radius: 5px; padding: 1px 6px; white-space: nowrap; }

    .cmp { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .crow { display: grid; grid-template-columns: 0.6fr 1.5fr 1.5fr; gap: 8px; font-size: 0.68rem; padding: 6px 8px; border-radius: 6px; align-items: center; color: var(--text); }
    .crow.ch { font-size: 0.56rem; text-transform: uppercase; font-weight: 700; color: var(--st-idle); }
    .crow:not(.ch) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; opacity: 0.6; transition: opacity 0.3s, border-color 0.3s; }
    .crow.on { opacity: 1; border-color: var(--st-act); background: var(--st-act-bg); }
    /* the bottleneck column: a blocking design vs the non-blocking crossbar */
    .cf { font-weight: 800; color: var(--text); } .cb { color: var(--st-dead-fg); } .cb.g { color: var(--st-ok-fg); }
    .crow ::ng-deep b { color: var(--text); }
    .hnote { margin-top: 7px; padding-top: 8px; border-top: 1px solid var(--w-line); font-size: 0.66rem; color: var(--text-dim); line-height: 1.5; } .hnote ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) { .crow { grid-template-columns: 1fr; gap: 2px; } .crow.ch { display: none; } }
  `,
})
export class FabricDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly modes: Mode[] = ['mem', 'bus', 'xbar'];
  readonly mode = signal<Mode>('mem');
  readonly steps = computed<FStep[]>(() =>
    this.mode() === 'mem' ? MEM : this.mode() === 'bus' ? BUS : XBAR,
  );

  readonly inY = IN_Y;
  readonly outY = OUT_Y;
  readonly outX = OUT_X;
  readonly xIn = X_IN;
  readonly xOut = X_OUT;
  readonly xbarOutY = XBAR_OUT_Y;
  readonly busX0 = BUS_X0;
  readonly busX1 = BUS_X1;

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    if (!this.steps()[i].pkts?.length) return 500;
    return this.mode() === 'xbar' ? 2000 : 1300;
  }
  protected override stepDwell(): number {
    return 4200;
  }

  setMode(m: Mode): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private at(): FStep | null {
    const i = this.index();
    if (i < 0) return null;
    const list = this.steps();
    if (this.finished()) return list[list.length - 1];
    return list[Math.min(i, list.length - 1)];
  }

  isHi(id: string): boolean {
    return (this.at()?.hi ?? []).includes(id);
  }
  conflictOn(): boolean {
    return !!this.at()?.conflict;
  }
  parallelOn(): boolean {
    return !!this.at()?.parallel;
  }
  waiting(): { id: string; inp: number; why: string }[] {
    return this.at()?.waiting ?? [];
  }

  /** un punto de cruce está cerrado si algún paquete lo está usando */
  crosspointOn(i: number, j: number): boolean {
    if (this.mode() !== 'xbar') return false;
    const st = this.at();
    if (!st?.pkts) return false;
    return st.pkts.some((p) => p.inp === i && p.out === j);
  }

  /** posición de cada paquete en movimiento, según el fabric; dx (px) lo separa del puerto en cada punta */
  readonly moving = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [] as { id: string; x: number; y: number; dx: number }[];
    const st = this.steps()[i];
    if (!st.pkts?.length) return [];
    const t = this.ease(this.progress());
    const m = this.mode();

    return st.pkts.map((p) => {
      if (m === 'xbar') {
        // por el bus horizontal hasta la columna, y baja por el vertical hasta la salida
        const y0 = IN_Y[p.inp];
        const cx = OUT_X[p.out];
        if (t < 0.5) return { id: p.id, x: X_IN + (cx - X_IN) * t * 2, y: y0, dx: PORT_GAP * (1 - t * 2) };
        return { id: p.id, x: cx, y: y0 + (XBAR_OUT_Y - 7 - y0) * (t - 0.5) * 2, dx: 0 };
      }
      if (m === 'bus') {
        // entrada → bus → salida, en un solo trayecto
        const y0 = IN_Y[p.inp];
        const y1 = OUT_Y[p.out];
        const at = along([[X_IN, y0], [BUS_X0, 50], [BUS_X1, 50], [X_OUT, y1]], t);
        return { id: p.id, ...at, dx: PORT_GAP * (1 - 2 * t) };
      }
      // memoria: seg 0 = entrada→memoria (sube), seg 1 = memoria→salida (baja)
      const y0 = IN_Y[p.inp];
      const y1 = OUT_Y[p.out];
      const bus: [number, number] = [MEM_X, 52];
      const ram: [number, number] = [MEM_X, 26];
      if (p.seg === 0) return { id: p.id, ...along([[X_IN, y0], bus, ram], t), dx: PORT_GAP * (1 - t) };
      return { id: p.id, ...along([ram, bus, [X_OUT, y1]], t), dx: -PORT_GAP * t };
    });
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.done[this.mode()];
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[this.mode()][i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
