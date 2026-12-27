import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

/* Gestión de la movilidad (Kurose cap. 7): indirect routing (triángulo) vs direct routing.
   Corresponsal ↔ Home Agent (red hogar) ↔ Foreign Agent + COA (red visitada) ↔ Móvil. */

type NId = 'corr' | 'ha' | 'fa' | 'mob';

const POS: Record<NId, { x: number; y: number }> = {
  corr: { x: 20, y: 12 },
  ha: { x: 20, y: 76 },
  fa: { x: 82, y: 76 },
  mob: { x: 82, y: 43 },
};
const WIRES: [NId, NId][] = [['corr', 'ha'], ['ha', 'fa'], ['fa', 'mob'], ['corr', 'fa']];
// lados del triángulo (indirect): ida corr→ha→fa, vuelta fa→corr
const TRI: [NId, NId][] = [['corr', 'ha'], ['ha', 'fa'], ['corr', 'fa']];

interface MCard { from: NId; via?: NId; to: NId; text: string; color?: string; tunnel?: boolean; }
interface MStep { cards: MCard[]; msg: string; static?: boolean; triangle?: boolean; }

const INDIRECT: MStep[] = [
  {
    cards: [], static: true,
    msg: 'El <strong>móvil</strong> se fue de su <strong>red hogar</strong> y ahora visita una <strong>red foránea</strong>. Ahí consiguió una <strong>COA</strong> (care-of address: una IP temporal) y la <strong>registró en su Home Agent</strong>. Su <strong>home address</strong> permanente NO cambia.',
  },
  {
    cards: [{ from: 'corr', to: 'ha', text: 'datos → home address' }],
    msg: '1. El <strong>corresponsal</strong> le escribe a la <strong>dirección permanente</strong> del móvil (no sabe que se movió). El ruteo normal de Internet lleva el paquete a la <strong>red hogar</strong>.',
  },
  {
    cards: [{ from: 'ha', to: 'fa', text: 'encapsulado', tunnel: true }],
    msg: '2. El <strong>Home Agent</strong> lo <strong>intercepta</strong>, lo <strong>encapsula</strong> (IP dentro de IP) y lo <strong>tunelea</strong> hacia la <strong>COA</strong> en la red foránea.',
  },
  {
    cards: [{ from: 'fa', to: 'mob', text: 'entrega', color: 'var(--st-ok)' }],
    msg: '3. El <strong>Foreign Agent</strong> desencapsula y le entrega el paquete al <strong>móvil</strong>. El corresponsal ni se enteró del desvío.',
  },
  {
    cards: [{ from: 'mob', via: 'fa', to: 'corr', text: 'respuesta DIRECTA' }], triangle: true,
    msg: '4. La <strong>respuesta</strong> del móvil va <strong>directo</strong> al corresponsal. Ida por el hogar, vuelta directa: ruta <strong>asimétrica</strong> = el <strong>problema del triángulo</strong>. Simple, pero ineficiente.',
  },
];

const DIRECT: MStep[] = [
  {
    cards: [], static: true,
    msg: 'Mismo escenario: el móvil está en una red foránea con su <strong>COA</strong> registrada en el Home Agent. La idea ahora: evitar el triángulo.',
  },
  {
    cards: [{ from: 'corr', to: 'ha', text: '¿cuál es la COA?' }],
    msg: '1. En <strong>direct routing</strong>, el corresponsal (o su agente) le pregunta <strong>una sola vez</strong> al Home Agent cuál es la <strong>COA actual</strong> del móvil.',
  },
  {
    cards: [{ from: 'ha', to: 'corr', text: 'COA = 79.x.x.x' }],
    msg: '2. El Home Agent le responde la COA. Ahora el corresponsal <strong>sabe dónde está</strong> el móvil de verdad.',
  },
  {
    cards: [{ from: 'corr', to: 'fa', text: 'túnel DIRECTO a la COA' }],
    msg: '3. <strong>Encapsula</strong> los datos hacia la COA y los manda <strong>directo</strong> a la red foránea, <strong>sin pasar por el hogar</strong>. No hay triángulo → camino óptimo.',
  },
  {
    cards: [{ from: 'fa', to: 'mob', text: 'entrega', color: 'var(--st-ok)' }],
    msg: '4. El Foreign Agent desencapsula y entrega al móvil. <strong>Eficiente</strong>, pero <strong>más complejo</strong>: hay que resolver qué pasa si el móvil <strong>se muda de nuevo</strong> (handoff) mientras el corresponsal usa una COA vieja.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Movilidad: indirect routing (triángulo) vs direct routing',
  caption: 'Cómo le llegan los paquetes a un dispositivo que se fue de su red hogar.',
  indirectBtn: 'Indirect (triángulo)',
  home: 'red hogar',
  foreign: 'red foránea (visitada)',
  triangle: '△ TRIÁNGULO',
  asym: 'ida ≠ vuelta',
  corr: 'Corresponsal',
  corrSub: 'te escribe',
  haSub: 'intercepta + tunelea',
  faSub: 'COA · entrega local',
  mobile: 'Móvil',
  mobileSub: 'de visita',
  legend: ['= IP permanente del móvil', '= IP temporal en la red visitada', 'intercepta y tunelea', 'entrega en la red foránea'],
  words: {} as Record<string, string>,
  indirectSteps: INDIRECT.map((s) => s.msg),
  directSteps: DIRECT.map((s) => s.msg),
  indirectDone: '<strong>Indirect routing</strong>: todo entra por el Home Agent, que tunelea a la COA. Simple y transparente para el corresponsal, pero la ida da la vuelta por el hogar → <strong>triángulo</strong> ineficiente. Probá la vista <strong>Direct</strong>.',
  directDone: '<strong>Direct routing</strong>: el corresponsal pide la COA una vez y manda directo → sin triángulo, camino óptimo. A cambio: más complejo y hay que manejar el <strong>handoff</strong> si el móvil se muda. <strong>Mobile IP</strong> estandariza agentes, registro de la COA y tunneling.',
  idle: 'Presioná Reproducir: seguí cómo un paquete llega a un móvil que dejó su red hogar. Comparás las dos estrategias con el toggle.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Mobility: indirect routing (triangle) vs direct routing',
  caption: 'How packets reach a device that has left its home network.',
  indirectBtn: 'Indirect (triangle)',
  home: 'home network',
  foreign: 'foreign (visited) network',
  triangle: '△ TRIANGLE',
  asym: 'there ≠ back',
  corr: 'Correspondent',
  corrSub: 'writes to you',
  haSub: 'intercepts + tunnels',
  faSub: 'COA · local delivery',
  mobile: 'Mobile',
  mobileSub: 'visiting',
  legend: ['= the mobile’s permanent IP', '= temporary IP in the visited network', 'intercepts and tunnels', 'delivers in the foreign network'],
  words: {
    'datos → home address': 'data → home address',
    'encapsulado': 'encapsulated',
    entrega: 'delivery',
    'respuesta DIRECTA': 'DIRECT reply',
    '¿cuál es la COA?': 'what is the COA?',
    'túnel DIRECTO a la COA': 'tunnel DIRECTLY to the COA',
  },
  indirectSteps: [
    'The <strong>mobile</strong> has left its <strong>home network</strong> and is now visiting a <strong>foreign network</strong>. There it got a <strong>COA</strong> (care-of address: a temporary IP) and <strong>registered it with its Home Agent</strong>. Its permanent <strong>home address</strong> does NOT change.',
    '1. The <strong>correspondent</strong> writes to the mobile’s <strong>permanent address</strong> (it doesn’t know it moved). Normal Internet routing takes the packet to the <strong>home network</strong>.',
    '2. The <strong>Home Agent</strong> <strong>intercepts</strong> it, <strong>encapsulates</strong> it (IP inside IP) and <strong>tunnels</strong> it to the <strong>COA</strong> in the foreign network.',
    '3. The <strong>Foreign Agent</strong> decapsulates it and delivers the packet to the <strong>mobile</strong>. The correspondent never noticed the detour.',
    '4. The mobile’s <strong>reply</strong> goes <strong>straight</strong> to the correspondent. There via home, back direct: an <strong>asymmetric</strong> route = the <strong>triangle routing problem</strong>. Simple, but inefficient.',
  ],
  directSteps: [
    'Same scenario: the mobile is in a foreign network with its <strong>COA</strong> registered with the Home Agent. The idea now: avoid the triangle.',
    '1. In <strong>direct routing</strong>, the correspondent (or its agent) asks the Home Agent <strong>just once</strong> for the mobile’s <strong>current COA</strong>.',
    '2. The Home Agent replies with the COA. Now the correspondent <strong>knows where</strong> the mobile really is.',
    '3. It <strong>encapsulates</strong> the data towards the COA and sends it <strong>straight</strong> to the foreign network, <strong>without going through home</strong>. No triangle → optimal path.',
    '4. The Foreign Agent decapsulates and delivers to the mobile. <strong>Efficient</strong>, but <strong>more complex</strong>: you have to handle what happens if the mobile <strong>moves again</strong> (handoff) while the correspondent is using a stale COA.',
  ],
  indirectDone: '<strong>Indirect routing</strong>: everything comes in through the Home Agent, which tunnels to the COA. Simple and transparent for the correspondent, but the outbound trip detours through home → an inefficient <strong>triangle</strong>. Try the <strong>Direct</strong> view.',
  directDone: '<strong>Direct routing</strong>: the correspondent asks for the COA once and sends directly → no triangle, optimal path. In exchange: more complex, and the <strong>handoff</strong> has to be handled if the mobile moves. <strong>Mobile IP</strong> standardizes the agents, COA registration and tunneling.',
  idle: 'Press Play: follow how a packet reaches a mobile that left its home network. Compare the two strategies with the toggle.',
};

@Component({
  selector: 'app-mobility-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'indirect'" [attr.aria-pressed]="mode() === 'indirect'" (click)="setMode('indirect')">{{ t().indirectBtn }}</button>
            <button type="button" [class.on]="mode() === 'direct'" [attr.aria-pressed]="mode() === 'direct'" (click)="setMode('direct')">Direct</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="canvas">
        <div class="netbox home"><span>{{ t().home }}</span></div>
        <div class="netbox foreign"><span>{{ t().foreign }}</span></div>

        <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
          @for (l of wires; track l[0] + l[1]) {
            <line [attr.x1]="pos[l[0]].x" [attr.y1]="pos[l[0]].y" [attr.x2]="pos[l[1]].x" [attr.y2]="pos[l[1]].y"
                  class="wire" [class.tri]="isTri(l)" [class.dash]="l[0] === 'corr' && l[1] === 'fa'" />
          }
        </svg>

        @if (triangleOn()) {
          <div class="trilbl" [style.left.%]="41" [style.top.%]="52">{{ t().triangle }}<br><small>{{ t().asym }}</small></div>
        }

        <div class="node corr" [class.active]="activeN('corr')" [style.left.%]="pos.corr.x" [style.top.%]="pos.corr.y">
          <strong>{{ t().corr }}</strong><small>{{ t().corrSub }}</small>
        </div>
        <div class="node ha" [class.active]="activeN('ha')" [style.left.%]="pos.ha.x" [style.top.%]="pos.ha.y">
          <strong>Home Agent</strong><small>{{ t().haSub }}</small>
        </div>
        <div class="node fa" [class.active]="activeN('fa')" [style.left.%]="pos.fa.x" [style.top.%]="pos.fa.y">
          <strong>Foreign Agent</strong><small>{{ t().faSub }}</small>
        </div>
        <div class="node mob" [class.active]="activeN('mob')" [style.left.%]="pos.mob.x" [style.top.%]="pos.mob.y">
          <strong>{{ t().mobile }}</strong><small>{{ t().mobileSub }}</small>
        </div>

        @for (card of cards(); track $index) {
          <div appKeepInside class="qcard" [class.tunnel]="card.tunnel" [style.left.%]="card.x" [style.top.%]="card.y"
               [style.border-color]="card.color">
            {{ card.text }}
          </div>
        }
      </div>

      <div class="legend">
        <span class="lg"><b>home address</b> {{ t().legend[0] }}</span>
        <span class="lg"><b>COA</b> {{ t().legend[1] }}</span>
        <span class="lg"><b>Home Agent</b> {{ t().legend[2] }}</span>
        <span class="lg"><b>Foreign Agent</b> {{ t().legend[3] }}</span>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .canvas { position: relative; min-height: 340px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .netbox { position: absolute; z-index: 1; border: 1.5px dashed var(--st-idle-line); border-radius: 14px; }
    .netbox span { position: absolute; top: 4px; left: 5px; padding: 0 4px; background: var(--w-stage); font-size: 0.6rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--st-idle); }
    .netbox.home { left: 4%; top: 56%; width: 30%; height: 42%; }
    .netbox.foreign { right: 3%; top: 26%; width: 30%; height: 72%; }

    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s, stroke-width 0.3s; }
    .wire.dash { stroke-dasharray: 4 3; }
    /* triangle routing: the detour every packet takes, a cost to watch */
    .wire.tri { stroke: var(--st-wait); stroke-width: 2.4; stroke-dasharray: none; }

    .trilbl { position: absolute; transform: translate(-50%,-50%); z-index: 2; text-align: center; font-size: 0.66rem; font-weight: 800; color: var(--st-wait-fg); background: var(--st-wait-bg); border: 1px solid var(--st-wait); border-radius: 8px; padding: 3px 8px; line-height: 1.2; }
    .trilbl small { font-weight: 600; color: var(--text-dim); font-size: 0.56rem; }

    .node { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; text-align: center; border-radius: 10px; padding: 7px 11px; width: max-content; min-width: 96px; background: var(--w-card); border: 1.5px solid var(--st-idle-line); transition: box-shadow 0.25s, border-color 0.25s; }
    .node strong { font-size: 0.76rem; color: var(--text); } .node small { font-size: 0.58rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    /* it travels below the line, so it doesn't cover the node it reaches */
    .qcard { position: absolute; transform: translate(-50%,-50%); margin-top: 46px; z-index: 4; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text); white-space: nowrap; }
    .qcard.tunnel { border-style: double; border-width: 3px; }

    .legend { display: flex; flex-wrap: wrap; gap: 5px 14px; margin-top: 10px; padding: 8px 10px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 8px; font-size: 0.68rem; color: var(--text-dim); }
    .lg b { color: var(--text); font-family: Consolas, monospace; }

    /* on a phone they have to fit in the box of their network */
    @media (max-width: 640px) {
      .node { width: auto; }
      .netbox.foreign span { top: auto; bottom: 100%; }
    }
  `,
})
export class MobilityDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'indirect' | 'direct'>('indirect');
  readonly steps = computed<MStep[]>(() => (this.mode() === 'indirect' ? INDIRECT : DIRECT));
  readonly pos = POS;
  readonly wires = WIRES;

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    const st = this.steps()[i];
    return st.static ? 500 : st.cards.some((c) => c.via) ? 2200 : 1300;
  }
  protected override stepDwell(): number {
    return 3700;
  }

  setMode(m: 'indirect' | 'direct'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [] as { text: string; color: string; tunnel: boolean; x: number; y: number }[];
    const p = this.ease(this.progress());
    return this.steps()[i].cards.map((c) => {
      // the local stretch inside the visited network is the shorter one
      const [a, b, t] = !c.via ? [c.from, c.to, p] : p < 0.3 ? [c.from, c.via, p / 0.3] : [c.via, c.to, (p - 0.3) / 0.7];
      return {
        text: this.t().words[c.text] ?? c.text,
        color: c.color ?? 'var(--st-act)',
        tunnel: !!c.tunnel,
        x: POS[a].x + (POS[b].x - POS[a].x) * t,
        y: POS[a].y + (POS[b].y - POS[a].y) * t,
      };
    });
  });

  triangleOn(): boolean {
    if (this.mode() !== 'indirect') return false;
    if (this.finished()) return true;
    const i = this.index();
    return i >= 0 && !!this.steps()[i].triangle;
  }

  isTri(l: [NId, NId]): boolean {
    if (!this.triangleOn()) return false;
    return TRI.some(([a, b]) => (a === l[0] && b === l[1]) || (a === l[1] && b === l[0]));
  }

  activeN(n: NId): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return this.steps()[i].cards.some((c) => c.from === n || c.to === n);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const indirect = this.mode() === 'indirect';
    if (this.finished()) return indirect ? t.indirectDone : t.directDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (indirect ? t.indirectSteps : t.directSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
