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
}

interface SwStep {
  cards: Card[];
  msg: string;
  rows: number; // filas de tabla visibles al completar el paso
  flashRows?: number[]; // filas resaltadas (insert o lookup)
  static?: boolean;
}

const A: Pos = { x: 13, y: 20 };
const B: Pos = { x: 13, y: 80 };
const C: Pos = { x: 85, y: 50 };
const SW: Pos = { x: 47, y: 50 };

const FRAME_AC = 'trama · src AA:…:11 → dst CC:…:33';
const FRAME_CA = 'trama · src CC:…:33 → dst AA:…:11';
const FRAME_BC = 'trama · src BB:…:22 → dst CC:…:33';

const STEPS: SwStep[] = [
  {
    cards: [{ from: A, to: A, text: FRAME_AC }], rows: 0, static: true,
    msg: '<strong>Host A</strong> (MAC AA:…:11, puerto 1) quiere mandarle una trama a <strong>C</strong>. La tabla del switch está <strong>VACÍA</strong>: recién enchufado, cero configuración. Es <em>plug and play</em>.',
  },
  {
    cards: [{ from: A, to: SW, text: FRAME_AC }], rows: 0,
    msg: 'La trama entra por el <strong>puerto 1</strong>.',
  },
  {
    cards: [{ from: SW, to: SW, text: FRAME_AC }], rows: 1, flashRows: [0], static: true,
    msg: '<strong>SELF-LEARNING</strong>: el switch mira la <strong>MAC ORIGEN</strong> y anota en su tabla: "AA:…:11 vive por el puerto 1" (con timestamp, para el <em>aging</em>). Aprende mirando pasar el tráfico.',
  },
  {
    cards: [
      { from: SW, to: B, text: 'copia →', color: 'var(--st-idle-line)' },
      { from: SW, to: C, text: FRAME_AC },
    ],
    rows: 1,
    msg: 'La MAC <strong>DESTINO</strong> (CC:…:33) <strong>NO está</strong> en la tabla → <strong>FLOODING</strong>: reenvía por TODOS los puertos menos el de entrada. Es el precio de no saber.',
  },
  {
    cards: [{ from: C, to: C, text: FRAME_AC }], rows: 1, static: true,
    msg: '<strong>C</strong> reconoce su MAC y procesa la trama. <strong>B</strong> también la recibió, vio que no era para ella y la <strong>descartó</strong>: tráfico desperdiciado, pero el protocolo funciona.',
  },
  {
    cards: [{ from: C, to: C, text: FRAME_CA }], rows: 1, static: true,
    msg: 'C le responde a A: arma su propia trama con <strong>src CC:…:33 → dst AA:…:11</strong>.',
  },
  {
    cards: [{ from: C, to: SW, text: FRAME_CA }], rows: 1,
    msg: 'La respuesta entra por el <strong>puerto 3</strong>.',
  },
  {
    cards: [{ from: SW, to: SW, text: FRAME_CA }], rows: 2, flashRows: [0, 1], static: true,
    msg: 'Doble jugada: <strong>APRENDE</strong> "CC:…:33 → puerto 3" (fila nueva) y <strong>BUSCA</strong> el destino AA:…:11 → ¡está en la tabla! → puerto 1.',
  },
  {
    cards: [{ from: SW, to: A, text: FRAME_CA }], rows: 2,
    msg: 'Reenvío <strong>SELECTIVO</strong>: la trama sale SOLO por el puerto 1. B ni se entera. Cada host tiene su enlace full-duplex dedicado: <strong>no hay colisiones</strong>.',
  },
  {
    cards: [{ from: B, to: SW, text: FRAME_BC }], rows: 2,
    msg: 'Ahora <strong>B</strong> le habla a C. Su trama entra por el puerto 2…',
  },
  {
    cards: [{ from: SW, to: SW, text: FRAME_BC }], rows: 3, flashRows: [2, 1], static: true,
    msg: 'Aprende "BB:…:22 → puerto 2" y encuentra a CC:…:33 → puerto 3. <strong>Tabla completa</strong>: de acá en más, todo el tráfico entre estos hosts va directo, sin flooding.',
  },
  {
    cards: [{ from: SW, to: C, text: FRAME_BC }], rows: 3,
    msg: 'Entrega directa a C. El switch quedó "entrenado" solo, mirando pasar tramas.',
  },
];

const TABLE_ROWS = [
  { mac: 'AA:…:11', port: '1', who: 'Host A' },
  { mac: 'CC:…:33', port: '3', who: 'Host C' },
  { mac: 'BB:…:22', port: '2', who: 'Host B' },
];

const ES = {
  ...COMMON_ES,
  title: 'Switch self-learning: la tabla se arma sola',
  caption: 'Los 3 casos en vivo: flooding (no sé), reenvío selectivo (sé por qué puerto) y aprendizaje por MAC origen.',
  port: 'puerto',
  swSub: 'capa 2 · transparente',
  tableHead: 'Tabla del switch',
  empty: '(vacía, el switch acaba de encenderse)',
  aging: 'las entradas expiran solas (aging)',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Los 3 casos</strong>: destino en tabla por OTRO puerto → reenvía solo por ahí · destino por el MISMO puerto por el que entró → la descarta (<strong>filtrado</strong>) · no está → floodea. <strong>Seguridad</strong>: si un atacante inunda la tabla con MACs falsas hasta desbordarla, el switch floodea TODO. Lo "convierte" en hub y permite sniffear.',
  idle: 'Presioná Reproducir y mirá la tabla de la derecha: arranca vacía y se completa sola, mirando la MAC ORIGEN de cada trama.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Self-learning switch: the table builds itself',
  caption: 'The 3 cases live: flooding (I don’t know), selective forwarding (I know which port) and learning from the source MAC.',
  port: 'port',
  swSub: 'layer 2 · transparent',
  tableHead: 'Switch table',
  empty: '(empty, the switch was just powered on)',
  aging: 'entries expire on their own (aging)',
  words: {
    [FRAME_AC]: 'frame · src AA:…:11 → dst CC:…:33',
    [FRAME_CA]: 'frame · src CC:…:33 → dst AA:…:11',
    [FRAME_BC]: 'frame · src BB:…:22 → dst CC:…:33',
    'copia →': 'copy →',
  },
  steps: [
    '<strong>Host A</strong> (MAC AA:…:11, port 1) wants to send a frame to <strong>C</strong>. The switch table is <strong>EMPTY</strong>: just plugged in, zero configuration. It is <em>plug and play</em>.',
    'The frame enters through <strong>port 1</strong>.',
    '<strong>SELF-LEARNING</strong>: the switch looks at the <strong>SOURCE MAC</strong> and writes in its table: "AA:…:11 lives on port 1" (with a timestamp, for <em>aging</em>). It learns by watching the traffic go by.',
    'The <strong>DESTINATION</strong> MAC (CC:…:33) is <strong>NOT</strong> in the table → <strong>FLOODING</strong>: it forwards out of ALL ports except the incoming one. That’s the price of not knowing.',
    '<strong>C</strong> recognizes its MAC and processes the frame. <strong>B</strong> also received it, saw it wasn’t for it and <strong>discarded</strong> it: wasted traffic, but the protocol works.',
    'C replies to A: it builds its own frame with <strong>src CC:…:33 → dst AA:…:11</strong>.',
    'The reply enters through <strong>port 3</strong>.',
    'A double move: it <strong>LEARNS</strong> "CC:…:33 → port 3" (a new row) and <strong>LOOKS UP</strong> the destination AA:…:11 → it’s in the table! → port 1.',
    '<strong>SELECTIVE forwarding</strong>: the frame goes out ONLY through port 1. B doesn’t even notice. Each host has its own dedicated full-duplex link: <strong>there are no collisions</strong>.',
    'Now <strong>B</strong> talks to C. Its frame enters through port 2…',
    'It learns "BB:…:22 → port 2" and finds CC:…:33 → port 3. <strong>Table complete</strong>: from now on, all traffic between these hosts goes direct, with no flooding.',
    'Direct delivery to C. The switch “trained” itself, just watching frames go by.',
  ],
  done: '<strong>The 3 cases</strong>: destination in the table on ANOTHER port → forward only there · destination on the SAME port it came in by → discard it (<strong>filtering</strong>) · not there → flood. <strong>Security</strong>: if an attacker floods the table with fake MACs until it overflows, the switch floods EVERYTHING. It “turns” it into a hub and allows sniffing.',
  idle: 'Press Play and watch the table on the right: it starts empty and fills itself, looking at the SOURCE MAC of each frame.',
};

@Component({
  selector: 'app-switch-detail',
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

      <div class="board">
        <div class="canvas">
          <!-- cables -->
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="a.x" [attr.y1]="a.y" [attr.x2]="sw.x" [attr.y2]="sw.y" />
            <line [attr.x1]="b.x" [attr.y1]="b.y" [attr.x2]="sw.x" [attr.y2]="sw.y" />
            <line [attr.x1]="c.x" [attr.y1]="c.y" [attr.x2]="sw.x" [attr.y2]="sw.y" />
          </svg>

          <!-- etiquetas de puerto -->
          <div class="port" style="left: 33%; top: 33%">{{ t().port }} 1</div>
          <div class="port" style="left: 33%; top: 67%">{{ t().port }} 2</div>
          <div class="port" style="left: 63%; top: 44%">{{ t().port }} 3</div>

          <div class="node host" [class.active]="active(a)" [style.left.%]="a.x" [style.top.%]="a.y">
            <strong>Host A</strong><small>AA:…:11</small>
          </div>
          <div class="node host" [class.active]="active(b)" [style.left.%]="b.x" [style.top.%]="b.y">
            <strong>Host B</strong><small>BB:…:22</small>
          </div>
          <div class="node host hostc" [class.active]="active(c)" [style.left.%]="c.x" [style.top.%]="c.y">
            <strong>Host C</strong><small>CC:…:33</small>
          </div>
          <div class="node swbox" [class.active]="active(sw)" [style.left.%]="sw.x" [style.top.%]="sw.y">
            <strong>Switch</strong><small>{{ t().swSub }}</small>
          </div>

          @for (card of cards(); track $index) {
            <div appKeepInside class="frame" [style.left.%]="card.x" [style.top.%]="card.y" [style.border-color]="card.color">
              {{ card.text }}
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().tableHead }}</div>
          <div class="trow th"><span>MAC</span><span>{{ t().port }}</span><span></span></div>
          @for (r of tableRows(); track $index) {
            <div class="trow" [class.flash]="r.flash">
              <span>{{ r.mac }}</span><span class="pt">{{ r.port }}</span><span class="who">{{ r.who }}</span>
            </div>
          }
          @if (tableRows().length === 0) {
            <div class="tempty">{{ t().empty }}</div>
          }
          <div class="tfoot">{{ t().aging }}</div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 300px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .port { position: absolute; transform: translate(-50%, -50%); font-size: 0.6rem; color: var(--st-idle); background: var(--w-stage); padding: 1px 6px; border-radius: 8px; border: 1px solid var(--w-line); z-index: 1; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 96px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.66rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    .frame {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
    }

    .table { width: 240px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .trow { display: grid; grid-template-columns: 1.2fr 0.6fr 1fr; gap: 4px; font-family: Consolas, monospace; font-size: 0.7rem; padding: 6px 8px; border-radius: 6px; color: var(--text); align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.6rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); margin-bottom: 4px; border: 1px solid var(--w-line); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .pt { text-align: center; font-weight: 800; color: var(--text); }
    .who { color: var(--st-idle); font-size: 0.62rem; }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.62rem; font-style: italic; padding-top: 8px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
  `,
})
export class SwitchDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly a = A;
  readonly b = B;
  readonly c = C;
  readonly sw = SW;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return STEPS[i].static ? 3100 : 1900;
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
    }));
  });

  readonly tableRows = computed(() => {
    const i = this.index();
    if (i < 0) return [];
    const s = STEPS[i];
    const prevRows = i > 0 ? STEPS[i - 1].rows : 0;
    const visible = this.finished() ? 3 : this.progress() >= 1 ? s.rows : prevRows;
    return TABLE_ROWS.slice(0, visible).map((r, idx) => ({
      ...r,
      flash: !this.finished() && this.progress() >= 1 && (s.flashRows ?? []).includes(idx),
    }));
  });

  active(p: Pos): boolean {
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
