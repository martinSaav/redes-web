import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';

/* Causas y costos de la congestión (Kurose 8ª ed., §3.6.1, Figs. 3.43–3.48).
   Tres escenarios de complejidad creciente; un slider mueve la carga ofrecida
   y se lee el throughput (y la demora) sobre las mismas curvas del libro. */

type Sc = 1 | 2 | 3;
type Sub = 'a' | 'b' | 'c';

const W = 300;
const H = 190;
const PX = 38; // margen izquierdo del gráfico
const PY = 14; // margen superior
const GW = W - PX - 12;
const GH = H - PY - 30;

/** throughput (en unidades de R) para cada curva */
function thr(sc: Sc, sub: Sub, x: number): number {
  if (sc === 1) return Math.min(x, 0.5);
  if (sc === 2) {
    if (sub === 'a') return Math.min(x, 0.5);
    if (sub === 'b') return x - (2 / 3) * x * x; // llega a R/3 en x = R/2
    return x / 2; // cada paquete viaja 2 veces → R/4 en x = R/2
  }
  return x * Math.exp(-Math.pow(x / 0.5, 4)); // sube con pendiente 1, pico < R/2, colapsa a 0
}

/** demora relativa del escenario 1 (crece sin cota al acercarse a R/2) */
function delay(x: number): number {
  if (x >= 0.5) return Infinity;
  return (0.05 * x) / (0.5 - x);
}

const COSTS = [
  { id: 1, t: 'Demoras de cola enormes al acercarse a la capacidad del enlace', sc: [1, 2, 3] },
  { id: 2, t: 'Hay que retransmitir para compensar los paquetes descartados por buffer lleno', sc: [2, 3] },
  { id: 3, t: 'Retransmisiones innecesarias (timeout prematuro): el router gasta enlace en copias que no hacían falta', sc: [2, 3] },
  { id: 4, t: 'Un paquete descartado aguas abajo desperdicia la capacidad de TODOS los enlaces anteriores que ya lo transportaron', sc: [3] },
];

const ES = {
  ...COMMON_ES,
  title: 'Causas y costos de la congestión (§3.6.1)',
  caption: 'Movés la carga ofrecida y ves qué le pasa al throughput: las curvas de las Figs. 3.44, 3.46 y 3.48.',
  mode: 'Escenario',
  variant: 'Variante',
  scs: ['1 · Buffer infinito', '2 · Buffer finito', '3 · Multisalto'],
  bufInf: 'buffer ∞',
  bufFin: 'buffer finito',
  link: 'enlace R',
  compete: 'compiten en R2',
  and: 'y',
  load: 'carga ofrecida',
  subs: ['a · ideal (sin pérdidas)', 'b · retransmite solo lo perdido', 'c · + retransmisiones de más'],
  avgDelay: 'demora media',
  useful: 'de lo enviado, útil',
  retx: 'de lo enviado, retransmisión',
  zone: 'zona',
  zones: ['crece con la carga', 'cerca del pico', 'COLAPSO: más carga → menos throughput'],
  delay: 'demora',
  delayLegend: 'demora (crece sin cota en R/2)',
  delays: ['∞ (la cola crece sin límite)', 'baja', 'moderada', 'alta', 'enorme'],
  costsHead: 'Los costos de la congestión: los que aparecen en este escenario se encienden',
  costs: COSTS.map((c) => c.t),
  s1: '<strong>Escenario 1</strong> (Figs. 3.43–3.44): A y B comparten un enlace de capacidad <strong>R</strong> a través de un router con <strong>buffer infinito</strong>, sin retransmisiones. Hasta <strong>R/2</strong> todo lo que entra sale: el throughput es igual a la tasa de envío. Pero fijate la curva roja: <strong>a medida que te acercás a R/2 la demora se dispara</strong>. Aun en el caso ideal, operar cerca de la capacidad tiene un costo: <strong>colas enormes</strong>.',
  s1Over: 'Pasaste <strong>R/2</strong>: el throughput <strong>se clava en R/2</strong> (el enlace se reparte entre dos conexiones) y la cola <strong>crece sin límite</strong> → demora infinita. Mandar más rápido no sirve para nada: solo agranda la cola.',
  s2a: '<strong>Escenario 2a</strong> (Fig. 3.46a): el buffer ahora es <strong>finito</strong> y los paquetes descartados se retransmiten. En el caso irreal en que A <strong>sabe mágicamente</strong> cuándo hay lugar en el buffer, no hay pérdidas: λ’<sub>in</sub> = λ<sub>in</sub> y el throughput es ideal.',
  s2b: '<strong>Escenario 2b</strong> (Fig. 3.46b): A retransmite <strong>solo cuando el paquete se perdió de verdad</strong>. Con carga ofrecida R/2, al receptor llegan apenas <strong>R/3</strong> de datos originales: de los 0,5R enviados, <strong>0,333R son originales y 0,166R retransmisiones</strong>. Costo nuevo: <strong>hay que retransmitir para compensar los descartes</strong>.',
  s2c: '<strong>Escenario 2c</strong> (Fig. 3.46c): además hay <strong>timeouts prematuros</strong>, así que se retransmiten paquetes que solo estaban demorados. Si cada paquete viaja en promedio <strong>dos veces</strong>, el throughput útil tiende a <strong>R/4</strong>. Costo nuevo: <strong>el router desperdicia enlace en copias innecesarias</strong>.',
  s3Low: '<strong>Escenario 3</strong> (Figs. 3.47–3.48): cuatro emisores, caminos de <strong>dos saltos</strong> que se solapan. Con poca carga casi no hay desbordes: más carga ofrecida = más throughput.',
  s3Peak: 'Cerca del <strong>pico</strong>: el tráfico A→C llega a R2 como mucho a tasa R (lo limita el enlace R1→R2), mientras que el B→D puede llegar mucho más rápido. En R2 empiezan a <strong>competir por el buffer</strong>.',
  s3Collapse: '<strong>Colapso por congestión</strong>: con carga muy alta, R2 se llena de paquetes B→D y casi todo el tráfico A→C se descarta <strong>ahí, en el segundo salto</strong>. El throughput de A→C <strong>tiende a cero</strong>. Peor: todo el trabajo que hizo R1 para transportar esos paquetes <strong>se desperdició</strong>. Más carga → <strong>menos</strong> throughput. Por esto existe el control de congestión.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Causes and costs of congestion (§3.6.1)',
  caption: 'Move the offered load and see what happens to the throughput: the curves of Figs. 3.44, 3.46 and 3.48.',
  mode: 'Scenario',
  variant: 'Variant',
  scs: ['1 · Infinite buffer', '2 · Finite buffer', '3 · Multihop'],
  bufInf: 'buffer ∞',
  bufFin: 'finite buffer',
  link: 'link R',
  compete: 'compete at R2',
  and: 'and',
  load: 'offered load',
  subs: ['a · ideal (no losses)', 'b · resends only what was lost', 'c · + extra retransmissions'],
  avgDelay: 'average delay',
  useful: 'of what is sent, useful',
  retx: 'of what is sent, retransmission',
  zone: 'zone',
  zones: ['grows with the load', 'near the peak', 'COLLAPSE: more load → less throughput'],
  delay: 'delay',
  delayLegend: 'delay (grows without bound at R/2)',
  delays: ['∞ (the queue grows without limit)', 'low', 'moderate', 'high', 'huge'],
  costsHead: 'The costs of congestion: the ones that show up in this scenario light up',
  costs: [
    'Huge queuing delays as you approach the link capacity',
    'Retransmissions are needed to make up for packets dropped because the buffer was full',
    'Unneeded retransmissions (premature timeout): the router spends link capacity on copies that were not needed',
    'A packet dropped downstream wastes the capacity of ALL the upstream links that already carried it',
  ],
  s1: '<strong>Scenario 1</strong> (Figs. 3.43–3.44): A and B share a link of capacity <strong>R</strong> through a router with an <strong>infinite buffer</strong>, no retransmissions. Up to <strong>R/2</strong> everything that goes in comes out: throughput equals the sending rate. But look at the red curve: <strong>as you approach R/2 the delay shoots up</strong>. Even in the ideal case, operating near capacity has a cost: <strong>huge queues</strong>.',
  s1Over: 'You went past <strong>R/2</strong>: the throughput <strong>gets stuck at R/2</strong> (the link is split between two connections) and the queue <strong>grows without limit</strong> → infinite delay. Sending faster is useless: it only makes the queue longer.',
  s2a: '<strong>Scenario 2a</strong> (Fig. 3.46a): the buffer is now <strong>finite</strong> and dropped packets are retransmitted. In the unrealistic case where A <strong>magically knows</strong> when there is room in the buffer, there are no losses: λ’<sub>in</sub> = λ<sub>in</sub> and the throughput is ideal.',
  s2b: '<strong>Scenario 2b</strong> (Fig. 3.46b): A retransmits <strong>only when the packet was really lost</strong>. With an offered load of R/2, only <strong>R/3</strong> of original data reaches the receiver: of the 0.5R sent, <strong>0.333R are originals and 0.166R retransmissions</strong>. New cost: <strong>retransmissions are needed to make up for the drops</strong>.',
  s2c: '<strong>Scenario 2c</strong> (Fig. 3.46c): there are also <strong>premature timeouts</strong>, so packets that were only delayed get retransmitted. If each packet travels <strong>twice</strong> on average, the useful throughput tends to <strong>R/4</strong>. New cost: <strong>the router wastes link capacity on unneeded copies</strong>.',
  s3Low: '<strong>Scenario 3</strong> (Figs. 3.47–3.48): four senders, overlapping <strong>two-hop</strong> paths. With little load there are hardly any overflows: more offered load = more throughput.',
  s3Peak: 'Near the <strong>peak</strong>: the A→C traffic reaches R2 at rate R at most (the R1→R2 link limits it), while the B→D traffic can arrive much faster. At R2 they start <strong>competing for the buffer</strong>.',
  s3Collapse: '<strong>Congestion collapse</strong>: with very high load, R2 fills up with B→D packets and almost all A→C traffic is dropped <strong>there, at the second hop</strong>. The A→C throughput <strong>tends to zero</strong>. Worse: all the work R1 did to carry those packets <strong>was wasted</strong>. More load → <strong>less</strong> throughput. This is why congestion control exists.',
};

@Component({
  selector: 'app-congcost-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="seg" role="group" [attr.aria-label]="t().mode">
          <button type="button" [class.on]="sc() === 1" [attr.aria-pressed]="sc() === 1" (click)="setSc(1)">{{ t().scs[0] }}</button>
          <button type="button" [class.on]="sc() === 2" [attr.aria-pressed]="sc() === 2" (click)="setSc(2)">{{ t().scs[1] }}</button>
          <button type="button" [class.on]="sc() === 3" [attr.aria-pressed]="sc() === 3" (click)="setSc(3)">{{ t().scs[2] }}</button>
        </div>
      </div>

      <div class="board">
        <div class="left">
          <!-- topología resumida -->
          <svg class="topo" viewBox="0 0 300 92" preserveAspectRatio="xMidYMid meet">
            @if (sc() !== 3) {
              <text x="20" y="22" class="hn">A</text>
              <text x="20" y="74" class="hn">B</text>
              <line x1="32" y1="18" x2="88" y2="46" class="ln a" />
              <line x1="32" y1="70" x2="88" y2="46" class="ln b" />
              <!-- un solo enlace de salida para las dos conexiones; se separan recién del otro lado -->
              <line x1="138" y1="43.5" x2="208" y2="43.5" class="ln a" />
              <line x1="138" y1="48.5" x2="208" y2="48.5" class="ln b" />
              <text x="173" y="36" class="cap">{{ t().link }}</text>
              <rect x="86" y="32" width="52" height="28" rx="6" class="rtr" />
              <text x="112" y="44" class="rl">router</text>
              <text x="112" y="55" class="rs">{{ sc() === 1 ? t().bufInf : t().bufFin }}</text>
              <line x1="224" y1="46" x2="268" y2="18" class="ln a" />
              <line x1="224" y1="46" x2="268" y2="70" class="ln b" />
              <rect x="208" y="37" width="18" height="18" rx="5" class="rtr" />
              <text x="282" y="22" class="hn">C</text>
              <text x="282" y="74" class="hn">D</text>
            } @else {
              <rect x="20" y="10" width="260" height="72" rx="8" class="ring" />
              @for (r of ring; track r.n) {
                <rect [attr.x]="r.x - 15" [attr.y]="r.y - 10" width="30" height="20" rx="5" class="rtr" [class.hot]="r.n === 'R2'" />
                <text [attr.x]="r.x" [attr.y]="r.y + 4" class="rl">{{ r.n }}</text>
              }
              <path d="M 20 10 L 150 10 L 280 46" class="path ac" />
              <path d="M 20 82 L 150 82 L 280 46" class="path bd" />
              <text x="8" y="14" class="hn">A</text>
              <text x="8" y="88" class="hn">D</text>
              <text x="292" y="40" class="hn">B</text>
              <text x="292" y="60" class="hn">C</text>
              <text x="150" y="52" class="leg"><tspan class="ac">A→C</tspan> {{ t().and }} <tspan class="bd">B→D</tspan> {{ t().compete }}</text>
            }
          </svg>

          <div class="ctrl">
            <label>
              <span>{{ sc() === 1 ? 'λ_in' : "λ'_in" }} ({{ t().load }}) = <b>{{ fmt(x()) }}</b></span>
              <input type="range" min="0" [attr.max]="maxX()" step="0.005" [value]="x()" (input)="onX($event)" />
            </label>
            @if (sc() === 2) {
              <div class="seg subs" role="group" [attr.aria-label]="t().variant">
                <button type="button" [class.on]="sub() === 'a'" [attr.aria-pressed]="sub() === 'a'" (click)="sub.set('a')">{{ t().subs[0] }}</button>
                <button type="button" [class.on]="sub() === 'b'" [attr.aria-pressed]="sub() === 'b'" (click)="sub.set('b')">{{ t().subs[1] }}</button>
                <button type="button" [class.on]="sub() === 'c'" [attr.aria-pressed]="sub() === 'c'" (click)="sub.set('c')">{{ t().subs[2] }}</button>
              </div>
            }
          </div>

          <div class="readout">
            <div class="ro"><span>throughput λ_out</span><b>{{ fmt(y()) }}</b></div>
            @if (sc() === 1) {
              <div class="ro"><span>{{ t().avgDelay }}</span><b [class.bad]="x() >= 0.45">{{ delayTxt() }}</b></div>
            }
            @if (sc() === 2 && sub() !== 'a' && x() > 0.01) {
              <div class="ro"><span>{{ t().useful }}</span><b>{{ pct(y() / x()) }}</b></div>
              <div class="ro"><span>{{ t().retx }}</span><b class="bad">{{ pct(1 - y() / x()) }}</b></div>
            }
            @if (sc() === 3) {
              <div class="ro"><span>{{ t().zone }}</span><b [class.bad]="x() >= 0.42">{{ x() < 0.3 ? t().zones[0] : x() < 0.42 ? t().zones[1] : t().zones[2] }}</b></div>
            }
          </div>
        </div>

        <div class="right">
          <svg class="chart" [attr.viewBox]="'0 0 ' + w + ' ' + h" preserveAspectRatio="xMidYMid meet">
            <!-- ejes -->
            <line [attr.x1]="px" [attr.y1]="py" [attr.x2]="px" [attr.y2]="py + gh" class="ax" />
            <line [attr.x1]="px" [attr.y1]="py + gh" [attr.x2]="px + gw" [attr.y2]="py + gh" class="ax" />
            <text [attr.x]="px - 6" [attr.y]="sy(0.5) + 3" class="tk end">R/2</text>
            <line [attr.x1]="px" [attr.y1]="sy(0.5)" [attr.x2]="px + gw" [attr.y2]="sy(0.5)" class="grid" />
            @if (sc() === 2) {
              <text [attr.x]="px - 6" [attr.y]="sy(1 / 3) + 3" class="tk end">R/3</text>
              <text [attr.x]="px - 6" [attr.y]="sy(0.25) + 3" class="tk end">R/4</text>
              <line [attr.x1]="px" [attr.y1]="sy(1 / 3)" [attr.x2]="px + gw" [attr.y2]="sy(1 / 3)" class="grid" />
              <line [attr.x1]="px" [attr.y1]="sy(0.25)" [attr.x2]="px + gw" [attr.y2]="sy(0.25)" class="grid" />
            }
            @if (sc() !== 3) {
              <line [attr.x1]="sx(0.5)" [attr.y1]="py" [attr.x2]="sx(0.5)" [attr.y2]="py + gh" class="grid" />
              <text [attr.x]="sx(0.5)" [attr.y]="py + gh + 12" class="tk">R/2</text>
            }
            <text [attr.x]="px + gw / 2" [attr.y]="h - 4" class="axl">{{ sc() === 1 ? 'λ_in' : "λ'_in" }} ({{ t().load }})</text>
            <text [attr.transform]="'translate(10,' + (py + gh / 2) + ') rotate(-90)'" class="axl">λ_out</text>

            <!-- curvas: en el escenario 2 se ven las tres, resaltada la elegida -->
            @for (c of curves(); track c.id) {
              <path [attr.d]="c.d" class="curve" [class.dim]="!c.on" [class.thr]="c.kind === 'thr'" [class.dly]="c.kind === 'dly'" />
              @if (c.label) {
                <text [attr.x]="c.lx" [attr.y]="c.ly" class="clab" [class.dim]="!c.on">{{ c.label }}</text>
              }
            }

            <!-- punto actual -->
            <line [attr.x1]="sx(x())" [attr.y1]="py" [attr.x2]="sx(x())" [attr.y2]="py + gh" class="cur" />
            <circle [attr.cx]="sx(x())" [attr.cy]="sy(y())" r="4.5" class="here" />
          </svg>
          @if (sc() === 1) {
            <div class="legend"><span class="lt"></span> throughput <span class="ld"></span> {{ t().delayLegend }}</div>
          }
        </div>
      </div>

      <div class="status">
        <span [innerHTML]="explain()"></span>
      </div>

      <div class="costs">
        <div class="chead">{{ t().costsHead }}</div>
        @for (c of costs; track c.id; let ci = $index) {
          <div class="cost" [class.on]="c.sc.includes(sc())">
            <span class="cn">{{ c.id }}</span><span>{{ t().costs[ci] }}</span>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; flex-wrap: wrap; }
    .left { flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    .right { flex: 1 1 300px; min-width: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px; }

    .topo { width: 100%; height: auto; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; }
    .hn { fill: var(--text); font-size: 12px; font-weight: 800; text-anchor: middle; }
    /* both flows carry traffic: same state, told apart by the dash */
    .ln { stroke-width: 2.2; stroke: var(--st-act); } .ln.b { stroke-dasharray: 5 3; }
    .rtr { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 1.2; } .rtr.hot { stroke: var(--st-dead); stroke-width: 2; fill: var(--st-dead-bg); }
    .rl { fill: var(--text); font-size: 9px; font-weight: 700; text-anchor: middle; }
    .rs { fill: var(--st-idle); font-size: 7.5px; text-anchor: middle; }
    .cap { fill: var(--st-idle); font-size: 8px; text-anchor: middle; }
    .ring { fill: none; stroke: var(--st-idle-line); stroke-width: 1.2; }
    .path { fill: none; stroke-width: 2.4; stroke: var(--st-act); } .path.bd { stroke-dasharray: 4 3; }
    .leg { fill: var(--st-idle); font-size: 8.5px; text-anchor: middle; }
    .leg .ac, .leg .bd { fill: var(--text); font-weight: 700; }

    .ctrl { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .ctrl label { display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem; color: var(--text-dim); }
    .ctrl b { color: var(--text); font-family: Consolas, monospace; }
    .ctrl input { width: 100%; accent-color: var(--st-act); }
    .seg.subs { display: flex; flex-direction: column; align-items: stretch; margin-top: 8px; }
    .seg.subs button { text-align: left; }

    .readout { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px 10px; }
    .ro { display: flex; justify-content: space-between; gap: 8px; font-size: 0.74rem; padding: 3px 0; }
    .ro span { color: var(--text-dim); } .ro b { color: var(--text); font-family: Consolas, monospace; text-align: right; }
    .ro b.bad { color: var(--st-dead-fg); }

    .chart { width: 100%; height: auto; display: block; }
    .ax { stroke: var(--st-idle-line); stroke-width: 1.2; }
    .grid { stroke: var(--w-line); stroke-width: 1; stroke-dasharray: 3 3; }
    .tk { fill: var(--st-idle); font-size: 9px; text-anchor: middle; font-family: Consolas, monospace; } .tk.end { text-anchor: end; }
    .axl { fill: var(--st-idle); font-size: 9px; text-anchor: middle; }
    .curve { fill: none; stroke-width: 2.4; transition: opacity 0.2s; }
    /* throughput is traffic getting through; the delay curve is the trouble */
    .curve.thr { stroke: var(--st-act); } .curve.dly { stroke: var(--st-dead); }
    .curve.dim { opacity: 0.22; }
    .clab { fill: var(--text); font-size: 9px; font-weight: 700; } .clab.dim { opacity: 0.35; }
    .cur { stroke: var(--text-dim); stroke-width: 1; stroke-dasharray: 2 2; }
    .here { fill: var(--text); stroke: var(--w-stage); stroke-width: 1.5; }
    .legend { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.68rem; color: var(--text-dim); margin-top: 4px; }
    .lt, .ld { display: inline-block; width: 14px; height: 3px; border-radius: 2px; } .lt { background: var(--st-act); } .ld { background: var(--st-dead); }

    .costs { margin-top: 10px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 7px; }
    .cost { display: flex; gap: 8px; align-items: flex-start; font-size: 0.74rem; line-height: 1.4; padding: 6px 8px; border-radius: 6px; border: 1px solid var(--w-line); background: var(--w-stage); margin-bottom: 4px; opacity: 0.4; transition: opacity 0.3s, border-color 0.3s; color: var(--text); }
    .cost.on { opacity: 1; border-color: var(--st-dead); background: var(--st-dead-bg); }
    .cn { flex-shrink: 0; width: 18px; height: 18px; border-radius: 50%; border: 1px solid var(--st-dead); color: var(--st-dead-fg); font-weight: 800; font-size: 0.7rem; display: flex; align-items: center; justify-content: center; }
  `,
})
export class CongcostDetail {
  readonly t = injectText(ES, EN);
  readonly sc = signal<Sc>(1);
  readonly sub = signal<Sub>('b');
  readonly x = signal(0.2);
  readonly costs = COSTS;

  readonly w = W;
  readonly h = H;
  readonly px = PX;
  readonly py = PY;
  readonly gw = GW;
  readonly gh = GH;

  readonly ring = [
    { n: 'R1', x: 150, y: 10 },
    { n: 'R2', x: 280, y: 46 },
    { n: 'R3', x: 150, y: 82 },
    { n: 'R4', x: 20, y: 46 },
  ];

  /** dominio del eje x (en unidades de R) */
  readonly xMax = computed(() => (this.sc() === 3 ? 1 : 0.6));
  maxX(): number {
    return this.sc() === 2 ? 0.5 : this.xMax();
  }

  setSc(s: Sc): void {
    this.sc.set(s);
    this.x.set(s === 3 ? 0.25 : 0.2);
  }

  onX(e: Event): void {
    this.x.set(+(e.target as HTMLInputElement).value);
  }

  sx(v: number): number {
    return PX + (v / this.xMax()) * GW;
  }
  sy(v: number): number {
    return PY + GH - (v / 0.6) * GH; // eje y hasta 0,6R
  }

  readonly y = computed(() => thr(this.sc(), this.sub(), this.x()));

  private path(f: (x: number) => number, x0: number, x1: number): string {
    const pts: string[] = [];
    const n = 80;
    for (let i = 0; i <= n; i++) {
      const xv = x0 + ((x1 - x0) * i) / n;
      const yv = Math.min(f(xv), 0.6);
      pts.push((i ? 'L' : 'M') + this.sx(xv).toFixed(1) + ' ' + this.sy(yv).toFixed(1));
    }
    return pts.join(' ');
  }

  readonly curves = computed(() => {
    const s = this.sc();
    if (s === 1) {
      return [
        { id: 't', kind: 'thr', on: true, d: this.path((v) => thr(1, 'a', v), 0, 0.6), label: '', lx: 0, ly: 0 },
        {
          id: 'd', kind: 'dly', on: true,
          d: this.path((v) => Math.min(delay(v), 0.6), 0, 0.498) + ` L${this.sx(0.5).toFixed(1)} ${PY}`,
          label: this.t().delay, lx: this.sx(0.36), ly: this.sy(0.16),
        },
      ];
    }
    if (s === 2) {
      const sub = this.sub();
      return (['a', 'b', 'c'] as Sub[]).map((k) => ({
        id: k, kind: 'thr', on: k === sub,
        d: this.path((v) => thr(2, k, v), 0, 0.5),
        label: k, lx: this.sx(0.5) + 4, ly: this.sy(thr(2, k, 0.5)) + 3,
      }));
    }
    return [{ id: 's3', kind: 'thr', on: true, d: this.path((v) => thr(3, 'a', v), 0, 1), label: '', lx: 0, ly: 0 }];
  });

  fmt(v: number): string {
    return v.toFixed(2).replace('.', this.t().decimal) + 'R';
  }
  pct(v: number): string {
    return Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
  }
  delayTxt(): string {
    const d = delay(this.x());
    const w = this.t().delays;
    if (!isFinite(d)) return w[0];
    if (d < 0.02) return w[1];
    if (d < 0.1) return w[2];
    if (d < 0.4) return w[3];
    return w[4];
  }

  readonly explain = computed(() => {
    const t = this.t();
    const s = this.sc();
    const x = this.x();
    if (s === 1) return x < 0.5 ? t.s1 : t.s1Over;
    if (s === 2) {
      const sub = this.sub();
      return sub === 'a' ? t.s2a : sub === 'b' ? t.s2b : t.s2c;
    }
    if (x < 0.3) return t.s3Low;
    if (x < 0.42) return t.s3Peak;
    return t.s3Collapse;
  });
}
