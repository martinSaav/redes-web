import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { Follow } from '../kit/follow';

type Hl = 'term' | 'lookup' | 'fabric' | 'oqueue' | 'proc' | 'sched';

interface RStep {
  seg: [number, number] | null; // waypoints origen→destino del paquete (null = oculto)
  hl?: Hl[];
  msg: string;
  outQ?: number; // paquetes en la cola de salida 1 al completar el paso
  land?: boolean; // el paquete entra a la cola al final del viaje
  inQueue?: boolean; // el paquete está adentro de la cola (se dibuja como slot)
  leave?: boolean; // el paquete sale de la cola (scheduling)
  inHOL?: boolean;
  contention?: boolean;
  drop?: boolean;
  tableFlash?: boolean;
}

/* Geometría (viewBox 200×130):
   divider y=30 · proc y=4..22 · fabric x=90..116, y=46..118
   filas de puertos: cy 62 (arriba) y 106 (abajo) */
const CY1 = 62;
const CY2 = 106;

// waypoints del paquete: entrada 1 → fabric → salida 1. Va por el borde de abajo del puerto,
// para no tapar el nombre de la etapa en la que está
const LANE = CY1 + 11;
const WP: { x: number; y: number }[] = [
  { x: -1, y: CY1 }, // 0 entra
  { x: 41, y: LANE }, // 1 term + enlace
  { x: 67, y: LANE }, // 2 lookup
  { x: 103, y: 102 }, // 3 fabric
  { x: 144.5, y: CY1 + 3 }, // 4 cola de salida
  { x: 144.5, y: LANE }, // 5 sale de la cola
  { x: 201, y: CY1 }, // 6 afuera
];

const STEPS: RStep[] = [
  {
    seg: null, hl: ['proc'],
    msg: 'La anatomía del libro (Fig. 4.4): <strong>puertos de entrada</strong> (terminación de línea → enlace → lookup), <strong>switch fabric</strong> en el centro, <strong>puertos de salida</strong> (cola → enlace → terminación) y arriba el <strong>procesador de ruteo</strong>. La línea punteada separa el <strong>control plane (software)</strong> del <strong>data plane (hardware)</strong>.',
  },
  {
    seg: [0, 1], hl: ['term'],
    msg: 'Llega un paquete al <strong>puerto de entrada 1</strong> (Fig. 4.5): la <strong>terminación de línea</strong> recupera los bits del medio físico y el <strong>procesamiento de enlace</strong> valida y <strong>desencapsula</strong> la trama → queda el datagrama. Destino: 138.16.5.9.',
  },
  {
    seg: [1, 2], hl: ['lookup'], tableFlash: true,
    msg: '<strong>Lookup en el propio puerto de entrada</strong>, contra la copia local de la forwarding table: matchean la ruta por defecto, <code>138.16.0.0/16</code> y <code>138.16.5.0/24</code> → gana el más largo (<strong>LPM</strong>) → salida 1. En hardware (<strong>TCAM</strong>): ~1 ciclo, a <em>line speed</em>.',
  },
  {
    seg: [2, 3], hl: ['fabric'],
    msg: 'Cruza el <strong>switch fabric</strong> hacia el puerto elegido. Tres generaciones: por <strong>memoria</strong> (sube a RAM y baja), por <strong>bus</strong> (uno por vez) y por <strong>crossbar</strong> (transferencias en paralelo… si no compiten por la misma salida).',
  },
  {
    seg: [3, 4], hl: ['oqueue'], outQ: 1, land: true,
    msg: 'Llega al <strong>puerto de salida 1</strong> (Fig. 4.7) y entra a la <strong>cola</strong> (buffer management): el enlace transmite de a un paquete (d_trans = L/R por cada uno). Nuestro paquete es el azul.',
  },
  {
    seg: null, hl: ['oqueue', 'fabric'], outQ: 3, inQueue: true, contention: true,
    msg: '<strong>El problema típico</strong>: otras entradas mandan a la <strong>MISMA salida</strong> (mirá los paquetes ámbar cruzando el fabric). El fabric los pasa, pero el enlace no acelera → la <strong>cola de salida crece</strong>. Acá vive el <strong>d_queue</strong>.',
  },
  {
    seg: null, hl: ['lookup'], outQ: 3, inQueue: true, inHOL: true,
    msg: 'Y si el cuello fuera el <strong>fabric</strong>, las colas se arman en la <strong>ENTRADA</strong> → <strong>HOL blocking</strong>: el paquete del frente (ámbar, espera una salida ocupada) <strong>traba al de atrás</strong> (rojo, bloqueado), aunque la salida de ESE esté libre.',
  },
  {
    seg: null, hl: ['oqueue'], outQ: 3, inQueue: true, drop: true,
    msg: 'El buffer es <strong>finito</strong>: llega uno más con la cola llena → <strong>descarte (drop-tail)</strong>. Los <strong>AQM</strong> (RED, CoDel) descartan/marcan <em>antes</em> de llenarse (con <strong>ECN</strong> marcan en vez de tirar). Buffer: <span class="f">B = RTT·C/√N</span>; demasiado = <strong>bufferbloat</strong>.',
  },
  {
    seg: [5, 6], hl: ['sched', 'oqueue'], outQ: 0, leave: true,
    msg: '<strong>Scheduling</strong>: ¿quién sale primero? <strong>FIFO</strong> · <strong>prioridad</strong> (riesgo: inanición) · <strong>round robin</strong> · <strong>WFQ</strong> (garantiza a la clase i una fracción w<sub>i</sub>/Σw<sub>j</sub> del enlace, la base del QoS). El paquete pasa por <strong>enlace (encapsula)</strong> y <strong>terminación de línea</strong>, y afuera.',
  },
];

const TABLE = [
  { pfx: '138.16.0.0/16', out: '2', match: true, win: false },
  { pfx: '138.16.5.0/24', out: '1', match: true, win: true },
  { pfx: '200.23.16.0/20', out: '2', match: false, win: false },
  { pfx: '0.0.0.0/0 (def)', out: '2', match: true, win: false },
];

const PORT_ROWS = [
  { n: 1, cy: CY1 },
  { n: 2, cy: CY2 },
];

const ES = {
  ...COMMON_ES,
  title: 'Adentro de un router (arquitectura del Kurose, Fig. 4.4)',
  caption: 'Puertos de entrada → switch fabric → puertos de salida, con el procesador de ruteo en el control plane.',
  proc: 'procesador de ruteo',
  procSub: 'OSPF/BGP · o controlador SDN',
  inPort: 'puerto de entrada',
  outPort: 'puerto de salida',
  term: ['term. de', 'línea'],
  linkIn: ['enlace', '(desenc.)'],
  lookup: ['lookup +', 'reenvío'],
  queue: 'cola',
  linkOut: ['enlace', '(encap.)'],
  hol: 'HOL: el 1 espera una salida ocupada y traba al 2',
  table: 'Forwarding table (copiada en el puerto)',
  cols: ['prefijo', 'salida'],
  tableFoot: 'la escribe el <b>control plane</b>; la consulta el <b>data plane</b> en ns',
  notesHead: 'Dónde se arman las colas',
  notes: [
    '<b class="y">entrada</b> → HOL blocking (si el fabric es lento)',
    '<b class="o">salida</b> → lo común: d_queue, drops',
    '<b class="r">buffer lleno</b> → drop-tail / AQM (RED, CoDel)',
    '<b class="g">scheduler</b> → FIFO · prioridad · RR · WFQ',
  ],
  steps: STEPS.map((s) => s.msg),
  done: '<strong>El router en una frase</strong>: el <strong>data plane</strong> (entrada → fabric → salida) mueve paquetes en <strong>nanosegundos y en hardware</strong>; el <strong>control plane</strong> (procesador de ruteo, arriba de la línea) arma las tablas en <strong>segundos y en software</strong>. Con OSPF/BGP distribuido, o con un controlador SDN que se las escribe desde afuera.',
  idle: 'Presioná Reproducir: un paquete entra por un puerto, se le hace lookup, cruza el fabric… y en el camino aparecen las colas, el descarte y el scheduling.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Inside a router (Kurose’s architecture, Fig. 4.4)',
  caption: 'Input ports → switch fabric → output ports, with the routing processor in the control plane.',
  proc: 'routing processor',
  procSub: 'OSPF/BGP · or SDN controller',
  inPort: 'input port',
  outPort: 'output port',
  term: ['line', 'term.'],
  linkIn: ['link', '(decap.)'],
  lookup: ['lookup +', 'forward'],
  queue: 'queue',
  linkOut: ['link', '(encap.)'],
  hol: 'HOL: 1 waits for a busy output and blocks 2',
  table: 'Forwarding table (copied to the port)',
  cols: ['prefix', 'output'],
  tableFoot: 'the <b>control plane</b> writes it; the <b>data plane</b> looks it up in ns',
  notesHead: 'Where queues build up',
  notes: [
    '<b class="y">input</b> → HOL blocking (if the fabric is slow)',
    '<b class="o">output</b> → the common case: d_queue, drops',
    '<b class="r">buffer full</b> → drop-tail / AQM (RED, CoDel)',
    '<b class="g">scheduler</b> → FIFO · priority · RR · WFQ',
  ],
  steps: [
    'The book’s anatomy (Fig. 4.4): <strong>input ports</strong> (line termination → link → lookup), the <strong>switch fabric</strong> in the middle, <strong>output ports</strong> (queue → link → termination) and on top the <strong>routing processor</strong>. The dashed line separates the <strong>control plane (software)</strong> from the <strong>data plane (hardware)</strong>.',
    'A packet arrives at <strong>input port 1</strong> (Fig. 4.5): the <strong>line termination</strong> recovers the bits from the physical medium and <strong>link processing</strong> validates and <strong>decapsulates</strong> the frame → the datagram is left. Destination: 138.16.5.9.',
    '<strong>Lookup at the input port itself</strong>, against the local copy of the forwarding table: the default route, <code>138.16.0.0/16</code> and <code>138.16.5.0/24</code> match → the longest one wins (<strong>LPM</strong>) → output 1. In hardware (<strong>TCAM</strong>): ~1 cycle, at <em>line speed</em>.',
    'It crosses the <strong>switch fabric</strong> to the chosen port. Three generations: via <strong>memory</strong> (up to RAM and back down), via a <strong>bus</strong> (one at a time) and via a <strong>crossbar</strong> (parallel transfers… as long as they don’t compete for the same output).',
    'It reaches <strong>output port 1</strong> (Fig. 4.7) and enters the <strong>queue</strong> (buffer management): the link transmits one packet at a time (d_trans = L/R for each one). Our packet is the blue one.',
    '<strong>The typical problem</strong>: other inputs send to the <strong>SAME output</strong> (look at the amber packets crossing the fabric). The fabric lets them through, but the link does not speed up → the <strong>output queue grows</strong>. This is where <strong>d_queue</strong> lives.',
    'And if the bottleneck were the <strong>fabric</strong>, queues would form at the <strong>INPUT</strong> → <strong>HOL blocking</strong>: the packet at the front (amber, waiting for a busy output) <strong>blocks the one behind it</strong> (red, blocked), even though THAT one’s output is free.',
    'The buffer is <strong>finite</strong>: one more arrives while the queue is full → <strong>drop (drop-tail)</strong>. <strong>AQM</strong> schemes (RED, CoDel) drop/mark <em>before</em> it fills up (with <strong>ECN</strong> they mark instead of dropping). Buffer: <span class="f">B = RTT·C/√N</span>; too much = <strong>bufferbloat</strong>.',
    '<strong>Scheduling</strong>: who goes first? <strong>FIFO</strong> · <strong>priority</strong> (risk: starvation) · <strong>round robin</strong> · <strong>WFQ</strong> (guarantees class i a fraction w<sub>i</sub>/Σw<sub>j</sub> of the link, the basis of QoS). The packet goes through the <strong>link (encapsulates)</strong> and the <strong>line termination</strong>, and out.',
  ],
  done: '<strong>The router in one sentence</strong>: the <strong>data plane</strong> (input → fabric → output) moves packets in <strong>nanoseconds and in hardware</strong>; the <strong>control plane</strong> (routing processor, above the line) builds the tables in <strong>seconds and in software</strong>. With distributed OSPF/BGP, or with an SDN controller that writes them from outside.',
  idle: 'Press Play: a packet comes in through a port, gets looked up, crosses the fabric… and along the way queues, drops and scheduling show up.',
};

@Component({
  selector: 'app-router-detail',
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

      <div class="board with-panel">
        <div class="stage" [appFollow]="at()">
          <svg viewBox="-7 0 214 130" preserveAspectRatio="xMidYMid meet">
            <defs>
              <marker id="rarrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                <path d="M0,0 L5,2.5 L0,5 Z" class="ahead" />
              </marker>
            </defs>

            <!-- separador control plane / data plane -->
            <line x1="0" y1="30" x2="200" y2="30" class="divider" />
            <text x="197" y="27" text-anchor="end" class="plane">control plane · software ↑</text>
            <text x="197" y="37" text-anchor="end" class="plane">data plane · hardware ↓</text>

            <!-- procesador de ruteo -->
            <g [class.hot]="hot('proc')">
              <rect x="72" y="4" width="56" height="18" rx="4" class="proc" />
              <text x="100" y="12" text-anchor="middle" class="proc-t">{{ t().proc }}</text>
              <text x="100" y="19" text-anchor="middle" class="proc-s">{{ t().procSub }}</text>
            </g>
            @for (p of portRows; track 'c' + p.n) {
              <line x1="94" y1="22" x2="70" [attr.y2]="p.cy - 12" class="ctrlarrow" />
              <line x1="106" y1="22" x2="138" [attr.y2]="p.cy - 12" class="ctrlarrow" />
            }

            <!-- SWITCH FABRIC -->
            <rect x="90" y="46" width="26" height="72" rx="5" class="fabric" [class.hot]="hot('fabric')" />
            <text x="103" y="76" text-anchor="middle" class="fab-t">switch</text>
            <text x="103" y="84" text-anchor="middle" class="fab-t">fabric</text>
            <text x="103" y="92" text-anchor="middle" class="fab-s">crossbar</text>

            <!-- PUERTOS DE ENTRADA (Fig. 4.5) -->
            @for (p of portRows; track 'in' + p.n) {
              <g>
                <rect x="6" [attr.y]="p.cy - 11" width="78" height="22" rx="5" class="portframe" />
                <text x="10" [attr.y]="p.cy - 14" class="portlab">{{ t().inPort }} {{ p.n }}</text>
                <line x1="0" [attr.y1]="p.cy" x2="5" [attr.y2]="p.cy" class="flow" marker-end="url(#rarrow)" />
                <rect x="9" [attr.y]="p.cy - 8" width="20" height="16" rx="2" class="cell" [class.hot]="hot('term') && p.n === 1" />
                <text x="19" [attr.y]="p.cy - 1" text-anchor="middle" class="cell-t">{{ t().term[0] }}</text>
                <text x="19" [attr.y]="p.cy + 5" text-anchor="middle" class="cell-t">{{ t().term[1] }}</text>
                <rect x="31" [attr.y]="p.cy - 8" width="20" height="16" rx="2" class="cell" [class.hot]="hot('term') && p.n === 1" />
                <text x="41" [attr.y]="p.cy - 1" text-anchor="middle" class="cell-t">{{ t().linkIn[0] }}</text>
                <text x="41" [attr.y]="p.cy + 5" text-anchor="middle" class="cell-t">{{ t().linkIn[1] }}</text>
                <rect x="53" [attr.y]="p.cy - 8" width="28" height="16" rx="2" class="cell" [class.hot]="hot('lookup') && p.n === 1" />
                <text x="67" [attr.y]="p.cy - 1" text-anchor="middle" class="cell-t">{{ t().lookup[0] }}</text>
                <text x="67" [attr.y]="p.cy + 5" text-anchor="middle" class="cell-t">{{ t().lookup[1] }}</text>
                <line x1="84" [attr.y1]="p.cy" x2="89" [attr.y2]="fabY(p.cy)" class="flow" marker-end="url(#rarrow)" />
              </g>
            }

            <!-- PUERTOS DE SALIDA (Fig. 4.7) -->
            @for (p of portRows; track 'out' + p.n) {
              <g>
                <rect x="122" [attr.y]="p.cy - 11" width="74" height="22" rx="5" class="portframe" />
                <text x="126" [attr.y]="p.cy - 14" class="portlab">{{ t().outPort }} {{ p.n }}</text>
                <line x1="116" [attr.y1]="fabY(p.cy)" x2="121" [attr.y2]="p.cy" class="flow" marker-end="url(#rarrow)" />
                <rect x="125" [attr.y]="p.cy - 8" width="26" height="16" rx="2" class="cell" [class.hot]="(hot('oqueue') || hot('sched')) && p.n === 1" />
                <text x="138" [attr.y]="p.cy - 3.5" text-anchor="middle" class="cell-t">{{ t().queue }}</text>
                @if (p.n === 1) {
                  @for (s of [0, 1, 2]; track s) {
                    <rect [attr.x]="142 - s * 7" [attr.y]="p.cy - 0.5" width="5" height="6.5" rx="1"
                          class="qslot"
                          [class.full]="s < queueView().filled"
                          [class.mine]="s === queueView().mine" />
                  }
                  @if (showDrop()) {
                    <rect x="116" [attr.y]="p.cy - 0.5" width="5" height="6.5" rx="1" class="dropped" />
                    <path [attr.d]="'M116.5,' + (p.cy + 0.7) + ' l4,4 m0,-4 l-4,4'" class="dropx" />
                  }
                } @else {
                  <rect x="128" [attr.y]="p.cy - 0.5" width="5" height="6.5" rx="1" class="qslot" />
                  <rect x="135" [attr.y]="p.cy - 0.5" width="5" height="6.5" rx="1" class="qslot" />
                  <rect x="142" [attr.y]="p.cy - 0.5" width="5" height="6.5" rx="1" class="qslot" />
                }
                <rect x="153" [attr.y]="p.cy - 8" width="19" height="16" rx="2" class="cell" />
                <text x="162.5" [attr.y]="p.cy - 1" text-anchor="middle" class="cell-t">{{ t().linkOut[0] }}</text>
                <text x="162.5" [attr.y]="p.cy + 5" text-anchor="middle" class="cell-t">{{ t().linkOut[1] }}</text>
                <rect x="174" [attr.y]="p.cy - 8" width="19" height="16" rx="2" class="cell" />
                <text x="183.5" [attr.y]="p.cy - 1" text-anchor="middle" class="cell-t">{{ t().term[0] }}</text>
                <text x="183.5" [attr.y]="p.cy + 5" text-anchor="middle" class="cell-t">{{ t().term[1] }}</text>
                <line x1="196" [attr.y1]="p.cy" x2="200" [attr.y2]="p.cy" class="flow" marker-end="url(#rarrow)" />
              </g>
            }

            <!-- HOL blocking: cola dentro del puerto de entrada 1 (entre las dos filas) -->
            @if (showHOL()) {
              <g>
                <rect x="70" y="75" width="8" height="6" rx="1.5" class="holpkt blocked" />
                <text x="74" y="79.6" text-anchor="middle" class="holnum">1</text>
                <rect x="59" y="75" width="8" height="6" rx="1.5" class="holpkt waiting" />
                <text x="63" y="79.6" text-anchor="middle" class="holnum">2</text>
                <line x1="78" y1="78" x2="84" y2="78" class="flow" marker-end="url(#rarrow)" />
                <text x="45" y="87.5" text-anchor="middle" class="holtxt">{{ t().hol }}</text>
              </g>
            }

            <!-- paquetes de contención cruzando el fabric hacia la salida 1 -->
            @if (contendPkts(); as cps) {
              @for (c of cps; track $index) {
                <rect [attr.x]="c.x - 4" [attr.y]="c.y - 3" width="8" height="6" rx="1.5" class="cpkt" />
              }
            }

            <!-- paquete principal -->
            @if (pkt(); as p) {
              <g [attr.transform]="'translate(' + p.x + ',' + p.y + ')'">
                <rect x="-5" y="-4" width="10" height="8" rx="1.5" class="pkt" />
              </g>
            }
          </svg>
        </div>

        <div class="side">
          <div class="tbl">
            <div class="thead">{{ t().table }}</div>
            <div class="trow th"><span>{{ t().cols[0] }}</span><span>{{ t().cols[1] }}</span><span></span></div>
            @for (r of tableRows(); track r.pfx) {
              <div class="trow" [class.match]="r.showMatch" [class.win]="r.showWin">
                <span class="pf">{{ r.pfx }}</span>
                <span class="po">{{ r.out }}</span>
                <span class="pk">{{ r.showWin ? 'LPM' : r.showMatch ? 'match' : '' }}</span>
              </div>
            }
            <div class="tfoot" [innerHTML]="t().tableFoot"></div>
          </div>
          <div class="notes">
            <div class="nhead">{{ t().notesHead }}</div>
            @for (n of t().notes; track $index) {
              <div class="nline" [innerHTML]="n"></div>
            }
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .stage {
      position: relative; flex: 1; min-width: 0;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; padding: 6px;
    }
    svg { width: 100%; height: auto; display: block; }

    .divider { stroke: var(--st-idle-line); stroke-width: 0.6; stroke-dasharray: 3 2; vector-effect: non-scaling-stroke; }
    .plane { fill: var(--st-idle); font-size: 3.6px; font-style: italic; }

    .proc { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 0.7; vector-effect: non-scaling-stroke; transition: fill 0.3s, stroke 0.3s; }
    .proc-t { fill: var(--text); font-size: 4.6px; font-weight: 700; }
    .proc-s { fill: var(--st-idle); font-size: 3.2px; }
    g.hot .proc { fill: var(--st-act-bg); stroke: var(--st-act); }
    .ctrlarrow { stroke: var(--st-idle-line); stroke-width: 0.4; stroke-dasharray: 1.5 1.5; vector-effect: non-scaling-stroke; }

    .fabric { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 0.8; vector-effect: non-scaling-stroke; transition: fill 0.3s, stroke 0.3s; }
    .fabric.hot { fill: var(--st-act-bg); stroke: var(--st-act); }
    .fab-t { fill: var(--text); font-size: 5px; font-weight: 800; }
    .fab-s { fill: var(--st-idle); font-size: 3.4px; }

    .portframe { fill: none; stroke: var(--w-line); stroke-width: 0.6; vector-effect: non-scaling-stroke; }
    .portlab { fill: var(--st-idle); font-size: 3.6px; font-weight: 700; }
    .cell { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 0.5; vector-effect: non-scaling-stroke; transition: fill 0.3s, stroke 0.3s; }
    .cell.hot { fill: var(--st-act-bg); stroke: var(--st-act); }
    .cell-t { fill: var(--text-dim); font-size: 3.4px; }

    .flow { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .ahead { fill: var(--st-idle-line); }

    .qslot { fill: var(--w-stage); stroke: var(--w-line); stroke-width: 0.4; vector-effect: non-scaling-stroke; transition: fill 0.35s, stroke 0.35s; }
    /* the backlog waits for the link; our packet is the one we follow (active) */
    .qslot.full { fill: var(--st-wait); stroke: var(--st-wait-fg); }
    .qslot.mine { fill: var(--st-act); stroke: var(--st-act-fg); }
    .dropped { fill: var(--st-dead-bg); stroke: var(--st-dead); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .dropx { stroke: var(--st-dead); stroke-width: 2; stroke-linecap: round; vector-effect: non-scaling-stroke; }

    .holpkt { stroke-width: 0.4; vector-effect: non-scaling-stroke; }
    /* HOL: the front packet waits for a busy output; the one behind is blocked */
    .holpkt.blocked { fill: var(--st-wait-bg); stroke: var(--st-wait); }
    .holpkt.waiting { fill: var(--st-dead-bg); stroke: var(--st-dead); stroke-dasharray: 1 0.6; }
    .holnum { font-size: 4px; font-weight: 900; fill: var(--text); }
    .holtxt { fill: var(--st-dead-fg); font-size: 3.4px; font-weight: 700; }
    .cpkt { fill: var(--st-wait); stroke: var(--st-wait-fg); stroke-width: 0.4; vector-effect: non-scaling-stroke; }

    .pkt { fill: var(--st-act); stroke: var(--st-act-fg); stroke-width: 0.5; vector-effect: non-scaling-stroke; }

    .side { width: 270px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .tbl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1.6fr 0.5fr 0.7fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.63rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.52rem; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    /* every matching prefix is a candidate; the longest one wins */
    .trow.match { border-color: var(--st-wait); border-style: dashed; }
    .trow.win { border-color: var(--st-ok); border-style: solid; background: var(--st-ok-bg); }
    .pf { color: var(--text); } .po { color: var(--text); text-align: center; font-weight: 800; }
    .pk { color: var(--st-wait-fg); font-size: 0.55rem; font-weight: 800; text-align: right; } .trow.win .pk { color: var(--st-ok-fg); }
    .tfoot { margin-top: 6px; border-top: 1px solid var(--w-line); padding-top: 6px; font-size: 0.6rem; color: var(--st-idle); line-height: 1.5; }
    .tfoot ::ng-deep b { color: var(--text); }

    .notes { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .nhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 6px; }
    .nline { font-size: 0.68rem; color: var(--text); line-height: 1.6; }
    .nline ::ng-deep b { color: var(--text); } .nline ::ng-deep b.r { color: var(--st-dead-fg); }

    @media (max-width: 720px) {
      .stage { overflow-x: auto; }
      svg { min-width: 580px; }
    }
  `,
})
export class RouterDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly portRows = PORT_ROWS;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    const s = STEPS[i];
    if (s.contention) return 1300; // los paquetes ámbar cruzan el fabric
    return !s.seg || s.seg[0] === s.seg[1] ? 500 : 1300;
  }
  protected override stepDwell(): number {
    return 3400;
  }

  fabY(cy: number): number {
    // punto de conexión con el fabric, hacia su centro vertical (82)
    return cy < 82 ? cy + 8 : cy - 8;
  }

  hot(h: Hl): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return (STEPS[i].hl ?? []).includes(h);
  }

  /** herencia de outQ del último paso completado */
  private inheritQ(i: number): number {
    for (let s = i; s >= 0; s--) {
      if (STEPS[s].outQ !== undefined) return STEPS[s].outQ!;
    }
    return 0;
  }

  /** cuántos slots llenos y cuál es "nuestro" paquete (azul) */
  readonly queueView = computed<{ filled: number; mine: number }>(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return { filled: 0, mine: -1 };
    const s = STEPS[i];
    // nuestro paquete salió primero; los 2 de atrás siguen esperando su turno
    if (s.leave) return { filled: 2, mine: -1 };
    const done = this.progress() >= 1;
    const filled = done ? (s.outQ ?? this.inheritQ(i - 1)) : this.inheritQ(i - 1);
    const mine = filled > 0 && (s.inQueue || (s.land && done)) ? 0 : -1;
    return { filled, mine };
  });

  showHOL(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].inHOL && this.progress() >= 1;
  }
  showDrop(): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].drop && this.progress() >= 1;
  }

  /** paquetes ámbar que cruzan del puerto de entrada 2 a la cola de salida 1 */
  readonly contendPkts = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished() || !STEPS[i].contention) return null;
    const raw = this.progress();
    const from = { x: 67, y: CY2 };
    const to = { x: 136, y: CY1 + 2 };
    const mk = (p: number) => ({
      x: from.x + (to.x - from.x) * this.ease(p),
      y: from.y + (to.y - from.y) * this.ease(p),
    });
    // the first two become full slots when they arrive; two more are on their way when the step ends
    const p2 = Math.max(0, raw - 0.25) / 0.75;
    return [raw, p2, raw * 0.6, raw * 0.36].filter((p) => p < 1).map(mk);
  });

  readonly tableRows = computed(() => {
    const i = this.index();
    const flash = i >= 0 && !this.finished() && !!STEPS[i].tableFlash && this.progress() >= 1;
    return TABLE.map((r) => ({
      ...r,
      showMatch: flash && r.match && !r.win,
      showWin: flash && r.win,
    }));
  });

  readonly pkt = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    if (!s.seg) return null;
    const p = this.ease(this.progress());
    if (s.land && this.progress() >= 1) return null; // ya está adentro de la cola (slot azul)
    const a = WP[s.seg[0]];
    const b = WP[s.seg[1]];
    return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
  });

  /** the part of the diagram the step is about, from 0 to 1 */
  readonly at = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.pkt();
    if (p) return p.x / 200;
    if (s.inHOL) return 0.3;
    return s.inQueue || s.land ? 0.68 : 0.5;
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
