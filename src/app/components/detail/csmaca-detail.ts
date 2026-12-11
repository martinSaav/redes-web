import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* CSMA/CA con tiempos (Kurose cap. 7): DIFS, backoff aleatorio que se CONGELA
   con el canal ocupado (≠ Ethernet), SIFS más corto que DIFS → el ACK tiene prioridad. */

type SegKind = 'busy' | 'difs' | 'slot' | 'frozen' | 'tx' | 'sifs' | 'ack';
interface Seg { kind: SegKind; label: string; w: number; cnt?: number; }

interface CStep {
  segs: Seg[];
  cnt: number | null;     // valor del contador de backoff
  state: string;          // estado del contador
  stateKind: 'wait' | 'count' | 'frozen' | 'go' | 'done';
  msg: string;
}

const S_BUSY_A: Seg = { kind: 'busy', label: 'A transmitiendo', w: 15 };
const S_DIFS: Seg = { kind: 'difs', label: 'DIFS', w: 5 };
const slot = (n: number): Seg => ({ kind: 'slot', label: '', w: 4, cnt: n });

const STEPS: CStep[] = [
  {
    segs: [S_BUSY_A],
    cnt: null, state: 'canal OCUPADO', stateKind: 'wait',
    msg: 'La estación <strong>A</strong> está transmitiendo. <strong>B</strong> quiere transmitir, escucha el canal (<em>carrier sense</em>) y lo encuentra <strong>ocupado</strong> → <strong>no interrumpe</strong>, espera a que termine.',
  },
  {
    segs: [S_BUSY_A, S_DIFS],
    cnt: null, state: 'esperando DIFS', stateKind: 'wait',
    msg: 'A terminó. Pero B <strong>no transmite de una</strong>: primero espera un <strong>DIFS</strong> (Distributed Inter-Frame Space) con el canal libre. Es el "tiempo de cortesía" antes de que cualquiera pueda pelear por el canal.',
  },
  {
    segs: [S_BUSY_A, S_DIFS, slot(5), slot(4), slot(3)],
    cnt: 3, state: 'contando…', stateKind: 'count',
    msg: 'Pasado el DIFS, B <strong>no transmite todavía</strong>: elige un <strong>backoff aleatorio</strong> (acá 5 slots) y lo va <strong>decrementando de a 1</strong> mientras el canal siga libre. <strong>Este random es el corazón del "CA"</strong>: si dos estaban esperando, van a elegir números distintos y <strong>no chocan</strong>.',
  },
  {
    segs: [S_BUSY_A, S_DIFS, slot(5), slot(4), slot(3), { kind: 'frozen', label: 'C transmite → contador CONGELADO en 2', w: 16 }],
    cnt: 2, state: 'CONGELADO en 2', stateKind: 'frozen',
    msg: '<strong>El detalle que más se pregunta</strong>: llega <strong>otra estación (C)</strong> y ocupa el canal. El contador de B <strong>NO se reinicia</strong>: <strong>se CONGELA</strong> en el valor que iba (2). En Ethernet (CSMA/CD) se sortea de nuevo; acá <strong>se guarda lo ya esperado</strong>.',
  },
  {
    segs: [S_BUSY_A, S_DIFS, slot(5), slot(4), slot(3), { kind: 'frozen', label: 'C transmite → congelado', w: 16 }, S_DIFS, slot(2), slot(1)],
    cnt: 1, state: 'retoma desde 2', stateKind: 'count',
    msg: 'C terminó → otra vez <strong>DIFS</strong>, y B <strong>retoma el conteo desde donde quedó</strong> (2 → 1), no desde 5. Esto le da <strong>equidad</strong>: el que ya esperó mucho tiene ventaja sobre el que recién llega.',
  },
  {
    segs: [S_BUSY_A, S_DIFS, slot(5), slot(4), slot(3), { kind: 'frozen', label: 'C transmite → congelado', w: 16 }, S_DIFS, slot(2), slot(1), slot(0), { kind: 'tx', label: 'B TRANSMITE su trama', w: 18 }],
    cnt: 0, state: '¡0! → transmite', stateKind: 'go',
    msg: 'El contador llega a <strong>0</strong> → <strong>B transmite</strong>. Ojo: como no puede detectar colisiones, transmite la trama <strong>entera</strong> sin saber todavía si llegó bien.',
  },
  {
    segs: [S_BUSY_A, S_DIFS, slot(5), slot(4), slot(3), { kind: 'frozen', label: 'C transmite → congelado', w: 16 }, S_DIFS, slot(2), slot(1), slot(0), { kind: 'tx', label: 'B TRANSMITE', w: 18 }, { kind: 'sifs', label: 'SIFS', w: 3 }, { kind: 'ack', label: 'ACK', w: 7 }],
    cnt: null, state: 'ACK recibido', stateKind: 'done',
    msg: 'El receptor espera un <strong>SIFS</strong> (<strong>más corto que el DIFS</strong>) y manda el <strong>ACK</strong>. Ese detalle es intencional: como SIFS &lt; DIFS, <strong>el ACK sale antes de que nadie más pueda arrancar</strong> → el ACK tiene <strong>prioridad</strong> y nadie se lo pisa.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'CSMA/CA en el tiempo: DIFS, backoff congelado y SIFS',
  caption: 'Por qué el backoff NO se reinicia (≠ Ethernet) y por qué el ACK siempre gana la carrera.',
  timeline: 'línea de tiempo del canal →',
  backoffOfB: 'backoff de B:',
  pressPlay: '(presioná Play)',
  keys: ['canal ocupado (otro transmite)', 'DIFS (espera obligatoria)', 'slot de backoff (cuenta atrás)', 'contador congelado', 'B transmite'],
  cdHead: 'CD · cable',
  caHead: 'CA · aire',
  cmpRows: [
    ['¿detecta la colisión?', 'Sí, y <b>aborta</b>', 'No puede → la <b>evita</b>'],
    ['¿ACK de capa 2?', 'No hace falta', '<b>Sí, obligatorio</b>'],
    ['backoff si el canal se ocupa', 'se <b>reinicia</b>', 'se <b>congela</b> y retoma'],
    ['espera antes de transmitir', 'transmite apenas libre', '<b>DIFS + backoff</b> igual'],
  ],
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Ciclo CSMA/CA completo</strong>: escuchar → DIFS → backoff aleatorio (que <strong>se congela</strong> si el canal se ocupa) → transmitir → SIFS → ACK. Si el <strong>ACK no llega</strong>, se asume colisión: se <strong>duplica la ventana</strong> de backoff (exponencial) y se reintenta. Todo esto existe porque en el aire <strong>no se puede detectar la colisión</strong>.',
  idle: 'Presioná Reproducir: seguí la línea de tiempo del canal y mirá el contador de backoff de B congelarse cuando otro transmite.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'CSMA/CA over time: DIFS, frozen backoff and SIFS',
  caption: 'Why the backoff does NOT restart (≠ Ethernet) and why the ACK always wins the race.',
  timeline: 'channel timeline →',
  backoffOfB: 'B’s backoff:',
  pressPlay: '(press Play)',
  keys: ['channel busy (someone else transmits)', 'DIFS (mandatory wait)', 'backoff slot (countdown)', 'frozen counter', 'B transmits'],
  cdHead: 'CD · cable',
  caHead: 'CA · air',
  cmpRows: [
    ['does it detect the collision?', 'Yes, and it <b>aborts</b>', 'It can’t → it <b>avoids</b> it'],
    ['layer-2 ACK?', 'Not needed', '<b>Yes, mandatory</b>'],
    ['backoff if the channel gets busy', 'it <b>restarts</b>', 'it <b>freezes</b> and resumes'],
    ['wait before transmitting', 'transmits as soon as idle', '<b>DIFS + backoff</b> anyway'],
  ],
  words: {
    'A transmitiendo': 'A transmitting',
    'C transmite → contador CONGELADO en 2': 'C transmits → counter FROZEN at 2',
    'C transmite → congelado': 'C transmits → frozen',
    'B TRANSMITE su trama': 'B TRANSMITS its frame',
    'B TRANSMITE': 'B TRANSMITS',
    'canal OCUPADO': 'channel BUSY',
    'esperando DIFS': 'waiting for DIFS',
    'contando…': 'counting…',
    'CONGELADO en 2': 'FROZEN at 2',
    'retoma desde 2': 'resumes from 2',
    '¡0! → transmite': '0! → transmits',
    'ACK recibido': 'ACK received',
    'sin arrancar': 'not started',
  },
  steps: [
    'Station <strong>A</strong> is transmitting. <strong>B</strong> wants to transmit, listens to the channel (<em>carrier sense</em>) and finds it <strong>busy</strong> → it <strong>doesn’t interrupt</strong>, it waits for it to finish.',
    'A is done. But B <strong>doesn’t transmit right away</strong>: first it waits for a <strong>DIFS</strong> (Distributed Inter-Frame Space) with the channel idle. It is the "courtesy time" before anyone can compete for the channel.',
    'After the DIFS, B <strong>still doesn’t transmit</strong>: it picks a <strong>random backoff</strong> (5 slots here) and <strong>decrements it by 1</strong> as long as the channel stays idle. <strong>This randomness is the heart of "CA"</strong>: if two were waiting, they’ll pick different numbers and <strong>won’t collide</strong>.',
    '<strong>The detail they ask about most</strong>: <strong>another station (C)</strong> shows up and takes the channel. B’s counter is <strong>NOT reset</strong>: it <strong>FREEZES</strong> at the value it had reached (2). In Ethernet (CSMA/CD) a new draw is made; here <strong>the time already waited is kept</strong>.',
    'C is done → <strong>DIFS</strong> again, and B <strong>resumes counting from where it left off</strong> (2 → 1), not from 5. This gives it <strong>fairness</strong>: whoever has already waited a long time has an edge over a newcomer.',
    'The counter reaches <strong>0</strong> → <strong>B transmits</strong>. Note: since it can’t detect collisions, it transmits the <strong>whole</strong> frame without knowing yet whether it arrived correctly.',
    'The receiver waits a <strong>SIFS</strong> (<strong>shorter than the DIFS</strong>) and sends the <strong>ACK</strong>. That detail is intentional: since SIFS &lt; DIFS, <strong>the ACK goes out before anyone else can start</strong> → the ACK has <strong>priority</strong> and nobody steps on it.',
  ],
  done: '<strong>The full CSMA/CA cycle</strong>: listen → DIFS → random backoff (which <strong>freezes</strong> if the channel gets busy) → transmit → SIFS → ACK. If the <strong>ACK doesn’t arrive</strong>, a collision is assumed: the backoff window is <strong>doubled</strong> (exponential) and it retries. All this exists because in the air <strong>the collision can’t be detected</strong>.',
  idle: 'Press Play: follow the channel timeline and watch B’s backoff counter freeze when someone else transmits.',
};

@Component({
  selector: 'app-csmaca-detail',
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

      <div class="tlwrap">
        <div class="tlhead">
          <span>{{ t().timeline }}</span>
          <span class="cnt" [class]="'k-' + cur().stateKind">
            {{ t().backoffOfB }} <b>{{ cur().cnt === null ? '-' : cur().cnt }}</b> · {{ word(cur().state) }}
          </span>
        </div>
        <div class="timeline">
          @for (s of cur().segs; track $index) {
            <div class="tseg" [class]="'s-' + s.kind" [style.flex]="s.w">
              @if (s.kind === 'slot') {
                <span class="slotn">{{ s.cnt }}</span>
              } @else {
                <span class="seglbl">{{ word(s.label) }}</span>
              }
            </div>
          }
          @if (cur().segs.length === 0) { <div class="empty">{{ t().pressPlay }}</div> }
        </div>
        <div class="tlkey">
          <span class="ky"><i class="sw s-busy"></i> {{ t().keys[0] }}</span>
          <span class="ky"><i class="sw s-difs"></i> {{ t().keys[1] }}</span>
          <span class="ky"><i class="sw s-slot"></i> {{ t().keys[2] }}</span>
          <span class="ky"><i class="sw s-frozen"></i> {{ t().keys[3] }}</span>
          <span class="ky"><i class="sw s-tx"></i> {{ t().keys[4] }}</span>
          <span class="ky"><i class="sw s-sifs"></i> SIFS</span>
          <span class="ky"><i class="sw s-ack"></i> ACK</span>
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
    .tlwrap { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .tlhead { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 0.68rem; color: var(--text-dim); margin-bottom: 8px; }
    .cnt { font-family: Consolas, monospace; font-weight: 700; padding: 3px 10px; border-radius: 8px; border: 1px solid var(--w-line); background: var(--w-stage); transition: color 0.3s, border-color 0.3s, background 0.3s; }
    .cnt b { font-size: 1.05rem; }
    .cnt.k-wait { color: var(--text-dim); }
    /* the counter: waiting while it counts or is frozen, active when it transmits, ok once acked */
    .cnt.k-count { color: var(--st-wait-fg); border-color: var(--st-wait); background: var(--st-wait-bg); }
    .cnt.k-frozen { color: var(--st-wait-fg); border-color: var(--st-wait); border-style: dashed; background: var(--st-wait-bg); }
    .cnt.k-go { color: var(--st-act-fg); border-color: var(--st-act); background: var(--st-act-bg); }
    .cnt.k-done { color: var(--st-ok-fg); border-color: var(--st-ok); background: var(--st-ok-bg); }

    .timeline { display: flex; gap: 2px; min-height: 46px; align-items: stretch; overflow-x: auto; padding-bottom: 2px; }
    .tseg { display: flex; align-items: center; justify-content: center; border-radius: 5px; min-width: 0; font-size: 0.6rem; font-weight: 700; text-align: center; padding: 0 3px; border: 1px solid transparent; animation: pop 0.35s ease; }
    @keyframes pop { from { opacity: 0; transform: scaleX(0.4); } to { opacity: 1; transform: scaleX(1); } }
    .seglbl { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .slotn { font-family: Consolas, monospace; font-size: 0.86rem; font-weight: 800; }
    /* busy: another station holds the channel; DIFS/SIFS: fixed gaps; slot/frozen: B waits; tx: B sends; ACK: delivered */
    .s-busy { background: var(--st-idle-line); color: var(--text); border-color: var(--st-idle-line); }
    .s-difs, .s-sifs { background: var(--w-stage); color: var(--text-dim); border-color: var(--st-idle-line); }
    .s-slot { background: var(--st-wait-bg); color: var(--st-wait-fg); border-color: var(--st-wait); }
    .s-frozen { background: var(--st-wait-bg); color: var(--st-wait-fg); border-color: var(--st-wait); border-style: dashed; }
    .s-tx { background: var(--st-act-bg); color: var(--st-act-fg); border-color: var(--st-act); }
    .s-ack { background: var(--st-ok-bg); color: var(--st-ok-fg); border-color: var(--st-ok); }
    .empty { color: var(--st-idle); font-style: italic; font-size: 0.72rem; padding: 12px; }

    .tlkey { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--w-line); font-size: 0.6rem; color: var(--text-dim); }
    .ky { display: inline-flex; align-items: center; gap: 4px; }
    .sw { width: 12px; height: 12px; border-radius: 3px; display: inline-block; border: 1px solid transparent; }

    .cmp { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .chead b { color: var(--text); }
    .crow { display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 6px; font-size: 0.68rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .crow:not(.ch) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; color: var(--text); }
    .crow.ch { font-weight: 700; font-size: 0.6rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--st-idle); }
    .cq { color: var(--text-dim); } .crow ::ng-deep b { color: var(--text); }

    @media (max-width: 700px) { .crow { grid-template-columns: 1fr; gap: 2px; } .crow.ch { display: none; } }
  `,
})
export class CsmacaDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(): number {
    return 600;
  }
  protected override stepDwell(): number {
    return 4200;
  }

  readonly cur = computed<CStep>(() => {
    const i = this.index();
    if (i < 0) return { segs: [], cnt: null, state: 'sin arrancar', stateKind: 'wait', msg: '' } as CStep;
    return STEPS[Math.min(i, STEPS.length - 1)];
  });

  word(s: string): string {
    return this.t().words[s] ?? s;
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
