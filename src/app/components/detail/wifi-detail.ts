import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

interface Pos {
  x: number;
  y: number;
}

interface Card {
  from: Pos;
  to: Pos;
  text: string;
  color?: string;
  /** how far from its target it ends (px), when two cards go to the same place */
  dx?: number;
}

interface WifiStep {
  cards: Card[];
  msg: string;
  static?: boolean;
  boom?: boolean; // colisión en el AP
  nav?: boolean; // C en silencio (NAV activo)
}

const A: Pos = { x: 15, y: 55 };
const AP: Pos = { x: 50, y: 55 };
const C: Pos = { x: 85, y: 55 };

const STEPS: WifiStep[] = [
  {
    cards: [{ from: AP, to: AP, text: 'beacons…' }], static: true,
    msg: 'Mirá los <strong>círculos de cobertura</strong>: A y C alcanzan al AP, pero <strong>NO se escuchan entre sí</strong> (ninguno está dentro del círculo del otro). Eso es el <strong>terminal oculto</strong>, y es la receta del desastre.',
  },
  {
    cards: [
      { from: A, to: AP, text: 'DATA de A', dx: -48 },
      { from: C, to: AP, text: 'DATA de C', dx: 48 },
    ],
    msg: 'A escucha el canal: libre. C escucha el canal: libre (¡no puede oír a A!). Los dos transmiten <strong>a la vez</strong>…',
  },
  {
    cards: [{ from: AP, to: AP, text: 'COLISIÓN', color: 'var(--st-dead)' }], static: true, boom: true,
    msg: '<strong>Colisionan EN el AP</strong>: las señales se superponen y ambas tramas se pierden. Peor aún: <strong>ninguno lo detectó</strong>. En wireless tu propia señal (fortísima) tapa la del otro, y al terminal oculto ni lo escuchás. Por eso <strong>NO se puede hacer CSMA/CD</strong>.',
  },
  {
    cards: [
      { from: A, to: A, text: 'sin ACK → reintento' },
      { from: C, to: C, text: 'sin ACK → reintento' },
    ], static: true,
    msg: '¿Cómo se enteran de que falló? Por la <strong>ausencia del ACK</strong>: en 802.11 cada trama bien recibida se confirma con un ACK explícito de capa 2. No llegó → asumen colisión → <strong>backoff aleatorio</strong> y reintento. Ahora, la solución elegante:',
  },
  {
    cards: [{ from: A, to: AP, text: 'RTS (Request To Send)' }],
    msg: 'A pide el canal con un <strong>RTS</strong>: una trama cortita que dice "quiero transmitir X tiempo". Si el RTS colisiona, se pierde poco.',
  },
  {
    cards: [
      { from: AP, to: A, text: 'CTS', color: 'var(--st-ok)' },
      { from: AP, to: C, text: 'CTS (¡C también lo oye!)', color: 'var(--st-wait)' },
    ], nav: true,
    msg: 'El AP responde <strong>CTS</strong> (Clear To Send)… y como el AP SÍ llega a todos, <strong>C también lo escucha</strong>: se entera de que el canal queda reservado aunque jamás haya oído a A.',
  },
  {
    cards: [{ from: A, to: AP, text: 'DATA (canal reservado)' }], nav: true,
    msg: 'A transmite tranquilo. C tiene su <strong>NAV</strong> (Network Allocation Vector) activo: "canal ocupado hasta tal momento" → <strong>se calla</strong> aunque su portadora diga "libre".',
  },
  {
    cards: [{ from: AP, to: A, text: 'ACK', color: 'var(--st-ok)' }], nav: true,
    msg: 'Trama recibida bien → <strong>ACK explícito</strong>. Ciclo completo sin colisión. El costo del RTS/CTS es overhead: por eso es <strong>opcional</strong> y se usa para tramas grandes.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Terminal oculto: la colisión invisible y el arreglo RTS/CTS',
  caption: 'Los círculos de cobertura muestran POR QUÉ A y C no se escuchan, y por qué WiFi evita (CA) en vez de detectar (CD).',
  rangeA: 'alcance de A',
  rangeC: 'alcance de C',
  gap: 'el AP está en los dos círculos',
  terminal: 'Terminal',
  wantsTx: 'quiere transmitir',
  hearsBoth: 'los escucha a AMBOS',
  hidden: 'oculto para A',
  navOn: 'NAV activo: en silencio',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>CSMA/CA completo</strong>: escuchar (DIFS) + backoff aleatorio + ACK explícito + RTS/CTS opcional contra el terminal oculto. Y el detalle de la trama 802.11: usa <strong>3 direcciones MAC</strong> (la 4.ª es solo para el modo ad hoc). Necesita identificar también al AP para el relay hacia la LAN cableada.',
  idle: 'Presioná Reproducir. Primero vas a ver la colisión que nadie detecta; después, cómo RTS/CTS la evita.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Hidden terminal: the invisible collision and the RTS/CTS fix',
  caption: 'The coverage circles show WHY A and C can’t hear each other, and why WiFi avoids (CA) instead of detecting (CD).',
  rangeA: 'A’s range',
  rangeC: 'C’s range',
  gap: 'the AP is inside both circles',
  terminal: 'Terminal',
  wantsTx: 'wants to transmit',
  hearsBoth: 'hears BOTH of them',
  hidden: 'hidden from A',
  navOn: 'NAV on: keeping quiet',
  words: {
    'DATA de A': 'DATA from A',
    'DATA de C': 'DATA from C',
    'COLISIÓN': 'COLLISION',
    'sin ACK → reintento': 'no ACK → retry',
    'CTS (¡C también lo oye!)': 'CTS (C hears it too!)',
    'DATA (canal reservado)': 'DATA (channel reserved)',
  },
  steps: [
    'Look at the <strong>coverage circles</strong>: A and C reach the AP, but they <strong>DON’T hear each other</strong> (neither is inside the other’s circle). That is the <strong>hidden terminal</strong>, and it’s a recipe for disaster.',
    'A listens to the channel: idle. C listens to the channel: idle (it can’t hear A!). Both transmit <strong>at the same time</strong>…',
    '<strong>They collide AT the AP</strong>: the signals overlap and both frames are lost. Worse: <strong>neither of them detected it</strong>. In wireless your own (very strong) signal drowns out the other one, and you can’t even hear the hidden terminal. That’s why <strong>CSMA/CD is NOT possible</strong>.',
    'How do they find out it failed? From the <strong>missing ACK</strong>: in 802.11 every frame received correctly is confirmed with an explicit layer-2 ACK. It didn’t arrive → they assume a collision → <strong>random backoff</strong> and retry. Now, the elegant solution:',
    'A asks for the channel with an <strong>RTS</strong>: a very short frame that says "I want to transmit for X time". If the RTS collides, little is lost.',
    'The AP answers with a <strong>CTS</strong> (Clear To Send)… and since the AP DOES reach everyone, <strong>C hears it too</strong>: it learns the channel is reserved even though it never heard A.',
    'A transmits calmly. C has its <strong>NAV</strong> (Network Allocation Vector) on: "channel busy until such time" → it <strong>keeps quiet</strong> even though its carrier sense says "idle".',
    'Frame received correctly → <strong>explicit ACK</strong>. A full cycle with no collision. The cost of RTS/CTS is overhead: that’s why it is <strong>optional</strong> and used for large frames.',
  ],
  done: '<strong>The full CSMA/CA</strong>: listen (DIFS) + random backoff + explicit ACK + optional RTS/CTS against the hidden terminal. And the detail of the 802.11 frame: it uses <strong>3 MAC addresses</strong> (the 4th is only for ad hoc mode). It also needs to identify the AP for the relay to the wired LAN.',
  idle: 'Press Play. First you’ll see the collision nobody detects; then, how RTS/CTS avoids it.',
};

@Component({
  selector: 'app-wifi-detail',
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
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="canvas">
        <!-- círculos de cobertura -->
        <svg class="ranges" viewBox="0 0 100 100" preserveAspectRatio="none">
          <ellipse [attr.cx]="a.x" [attr.cy]="a.y" rx="44" ry="42" class="range ra" />
          <ellipse [attr.cx]="c.x" [attr.cy]="c.y" rx="44" ry="42" class="range rc" />
        </svg>
        <div class="rlabel la">{{ t().rangeA }}</div>
        <div class="rlabel lc">{{ t().rangeC }}</div>
        <div class="gap">{{ t().gap }}</div>

        <div class="node an" [class.active]="activeN(a)" [style.left.%]="a.x" [style.top.%]="a.y">
          <strong>{{ t().terminal }} A</strong><small>{{ t().wantsTx }}</small>
        </div>
        <div class="node apn" [class.boom]="boom()" [class.active]="activeN(ap)" [style.left.%]="ap.x" [style.top.%]="ap.y">
          <strong>Access Point</strong><small>{{ t().hearsBoth }}</small>
        </div>
        <div class="node cn" [class.active]="activeN(c)" [style.left.%]="c.x" [style.top.%]="c.y">
          <strong>{{ t().terminal }} C</strong><small>{{ t().hidden }}</small>
        </div>
        @if (nav()) {
          <span appKeepInside class="chip want nav" [style.left.%]="c.x" [style.top.%]="c.y">{{ t().navOn }}</span>
        }

        @for (card of cards(); track $index) {
          <div appKeepInside class="qcard" [style.left.%]="card.x" [style.top.%]="card.y"
               [style.margin-left.px]="card.dx" [style.border-color]="card.color">
            {{ card.text }}
          </div>
        }
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .canvas {
      position: relative; min-height: 320px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .ranges { position: absolute; inset: 0; width: 100%; height: 100%; }
    .range { fill: var(--st-idle); fill-opacity: 0.07; stroke-width: 1.5; vector-effect: non-scaling-stroke; stroke-dasharray: 5 4; }
    /* coverage areas are told apart by their label */
    .range.ra, .range.rc { stroke: var(--st-link); }
    .rlabel { position: absolute; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--st-idle); }
    .rlabel.la { left: 6%; top: 4%; }
    .rlabel.lc { right: 6%; top: 4%; }
    .gap { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); padding: 0 6px; background: var(--w-stage); font-size: 0.64rem; color: var(--st-idle); font-style: italic; white-space: nowrap; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 110px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.boom { border-color: var(--st-dead); background: var(--st-dead-bg); }
    .nav { position: absolute; transform: translate(-50%, -50%); margin-top: -44px; z-index: 2; font-size: 0.6rem; padding: 1px 8px; white-space: nowrap; }

    /* it travels below the line, so it doesn't cover the station it reaches */
    .qcard {
      position: absolute; transform: translate(-50%, -50%); margin-top: 48px; z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
    }

  `,
})
export class WifiDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly a = A;
  readonly ap = AP;
  readonly c = C;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3300;
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [];
    const p = this.ease(this.progress());
    return STEPS[i].cards.map((c) => ({
      text: this.t().words[c.text] ?? c.text,
      color: c.color ?? 'var(--st-act)',
      x: c.from.x + (c.to.x - c.from.x) * p,
      y: c.from.y + (c.to.y - c.from.y) * p,
      dx: (c.dx ?? 0) * p,
    }));
  });

  readonly boom = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].boom && this.progress() >= 1;
  });

  /** C sets its NAV when the CTS gets to it, and keeps quiet from then on */
  readonly nav = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[this.progress() >= 1 ? i : i - 1]?.nav;
  });

  activeN(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return STEPS[i].cards.some(
      (c) => (c.from.x === p.x && c.from.y === p.y) || (c.to.x === p.x && c.to.y === p.y),
    );
  }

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
