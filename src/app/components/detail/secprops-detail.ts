import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* Las 5 propiedades de seguridad (Kurose cap. 8): cada una es INDEPENDIENTE
   y se consigue con un mecanismo distinto. Cifrar no resuelve todo. */

interface Prop {
  id: string;
  name: string;
  short: string;
  garantiza: string;
  ataque: string;
  ataqueEj: string;
  mecanismo: string;
  mecEj: string;
}

const PROPS: Prop[] = [
  {
    id: 'conf', name: 'Confidencialidad', short: 'que nadie lo LEA',
    garantiza: 'Solo el emisor y el receptor entienden el contenido del mensaje.',
    ataque: 'Sniffing (escucha pasiva)',
    ataqueEj: 'Trudy captura el tráfico y lee todo lo que pasa por el canal.',
    mecanismo: 'CIFRADO',
    mecEj: 'AES (simétrico) para el volumen · RSA para acordar la clave.',
  },
  {
    id: 'integ', name: 'Integridad', short: 'que nadie lo CAMBIE',
    garantiza: 'Cualquier alteración del mensaje en tránsito se detecta.',
    ataque: 'Modificación en tránsito',
    ataqueEj: 'Trudy intercepta el mensaje, le cambia el monto de la transferencia y lo reenvía.',
    mecanismo: 'HASH + MAC / HMAC',
    mecEj: 'Se manda una huella del mensaje mezclada con un secreto compartido.',
  },
  {
    id: 'auth', name: 'Autenticación', short: 'saber CON QUIÉN hablás',
    garantiza: 'Confirmar la identidad del otro extremo (y el origen de cada mensaje).',
    ataque: 'Suplantación / MITM / replay',
    ataqueEj: 'Trudy se hace pasar por Alice, o reenvía un mensaje válido que grabó antes.',
    mecanismo: 'NONCE + firma/MAC + CERTIFICADOS',
    mecEj: 'El nonce prueba que estás vivo ahora; el certificado, que la clave pública es tuya.',
  },
  {
    id: 'norep', name: 'No repudio', short: 'que no pueda NEGARLO',
    garantiza: 'El emisor no puede negar después haber enviado el mensaje.',
    ataque: 'El propio emisor niega el envío',
    ataqueEj: 'Alice manda una orden de pago sin firmar y después dice "yo nunca mandé eso".',
    mecanismo: 'FIRMA DIGITAL (y solo ella)',
    mecEj: 'Hash cifrado con la clave PRIVADA del emisor: nadie más pudo generarlo.',
  },
  {
    id: 'disp', name: 'Disponibilidad', short: 'que el servicio FUNCIONE',
    garantiza: 'El servicio sigue accesible para los usuarios legítimos.',
    ataque: 'DoS / DDoS',
    ataqueEj: 'SYN flood: se abren miles de conexiones a medias hasta agotar los recursos.',
    mecanismo: 'Redundancia, filtrado, rate limiting',
    mecEj: 'SYN cookies, scrubbing centers, CDNs que absorben el tráfico.',
  },
];

interface SStep { prop: number; phase: 'garantiza' | 'ataque' | 'mecanismo' | 'cierre'; msg: string; }

const STEPS: SStep[] = [
  {
    prop: -1, phase: 'cierre',
    msg: 'La seguridad no es <strong>una</strong> cosa: son <strong>cinco propiedades distintas e independientes</strong>. El error clásico de oral es creer que <strong>cifrar</strong> las resuelve todas: cada una necesita <strong>su propio mecanismo</strong>.',
  },
  ...PROPS.flatMap((p, i): SStep[] => [
    { prop: i, phase: 'garantiza', msg: `<strong>${p.name}</strong>: ${p.garantiza}` },
    { prop: i, phase: 'ataque', msg: `<strong>Si falta</strong>: ${p.ataqueEj} <em>(${p.ataque})</em>` },
    { prop: i, phase: 'mecanismo', msg: `<strong>Se consigue con ${p.mecanismo}</strong>. ${p.mecEj}` },
  ]),
  {
    prop: -1, phase: 'cierre',
    msg: '<strong>Las tres confusiones que se preguntan</strong>: <strong>(1)</strong> integridad ≠ confidencialidad: un mensaje puede llegar íntegro pero leído por todos, o cifrado pero alterado; <strong>(2)</strong> <strong>cifrar no autentica</strong>: cifrar el mensaje no prueba quién lo mandó; <strong>(3)</strong> <strong>HMAC no da no repudio</strong>, porque los dos extremos comparten el secreto y ambos pueden generarlo: para eso hace falta la <strong>firma digital</strong>.',
  },
];

const PROPS_EN: Prop[] = [
  {
    id: 'conf', name: 'Confidentiality', short: 'nobody READS it',
    garantiza: 'Only the sender and the receiver understand the content of the message.',
    ataque: 'Sniffing (passive eavesdropping)',
    ataqueEj: 'Trudy captures the traffic and reads everything that goes through the channel.',
    mecanismo: 'ENCRYPTION',
    mecEj: 'AES (symmetric) for the bulk · RSA to agree on the key.',
  },
  {
    id: 'integ', name: 'Integrity', short: 'nobody CHANGES it',
    garantiza: 'Any alteration of the message in transit is detected.',
    ataque: 'Modification in transit',
    ataqueEj: 'Trudy intercepts the message, changes the amount of the transfer and forwards it.',
    mecanismo: 'HASH + MAC / HMAC',
    mecEj: 'A fingerprint of the message mixed with a shared secret is sent along.',
  },
  {
    id: 'auth', name: 'Authentication', short: 'knowing WHO you’re talking to',
    garantiza: 'Confirming the identity of the other end (and the origin of each message).',
    ataque: 'Impersonation / MITM / replay',
    ataqueEj: 'Trudy pretends to be Alice, or replays a valid message she recorded earlier.',
    mecanismo: 'NONCE + signature/MAC + CERTIFICATES',
    mecEj: 'The nonce proves you are alive right now; the certificate, that the public key is yours.',
  },
  {
    id: 'norep', name: 'Non-repudiation', short: 'they can’t DENY it',
    garantiza: 'The sender can’t later deny having sent the message.',
    ataque: 'The sender itself denies sending it',
    ataqueEj: 'Alice sends an unsigned payment order and later says "I never sent that".',
    mecanismo: 'DIGITAL SIGNATURE (and only that)',
    mecEj: 'A hash encrypted with the sender’s PRIVATE key: nobody else could have produced it.',
  },
  {
    id: 'disp', name: 'Availability', short: 'the service WORKS',
    garantiza: 'The service remains accessible to legitimate users.',
    ataque: 'DoS / DDoS',
    ataqueEj: 'SYN flood: thousands of half-open connections until the resources run out.',
    mecanismo: 'Redundancy, filtering, rate limiting',
    mecEj: 'SYN cookies, scrubbing centers, CDNs that absorb the traffic.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Las 5 propiedades: qué ataca a cada una y con qué se logra',
  caption: 'Son independientes: cifrar no resuelve todo.',
  props: PROPS,
  guarantees: 'garantiza',
  ifMissing: 'si falta',
  mechanism: 'mecanismo',
  mh: ['propiedad', 'la ataca…', 'se logra con…'],
  steps: STEPS.map((s) => s.msg),
  idle: 'Presioná Reproducir: una por una, qué garantiza cada propiedad, qué ataque la rompe y con qué mecanismo se consigue.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'The 5 properties: what attacks each one and how it is achieved',
  caption: 'They are independent: encryption doesn’t solve everything.',
  props: PROPS_EN,
  guarantees: 'guarantees',
  ifMissing: 'if missing',
  mechanism: 'mechanism',
  mh: ['property', 'attacked by…', 'achieved with…'],
  steps: [
    'Security is not <strong>one</strong> thing: it is <strong>five distinct, independent properties</strong>. The classic oral exam mistake is believing that <strong>encryption</strong> solves them all: each one needs <strong>its own mechanism</strong>.',
    ...PROPS_EN.flatMap((p) => [
      `<strong>${p.name}</strong>: ${p.garantiza}`,
      `<strong>If it is missing</strong>: ${p.ataqueEj} <em>(${p.ataque})</em>`,
      `<strong>Achieved with ${p.mecanismo}</strong>. ${p.mecEj}`,
    ]),
    '<strong>The three mix-ups they ask about</strong>: <strong>(1)</strong> integrity ≠ confidentiality: a message can arrive intact but read by everyone, or encrypted but altered; <strong>(2)</strong> <strong>encryption doesn’t authenticate</strong>: encrypting the message doesn’t prove who sent it; <strong>(3)</strong> <strong>HMAC doesn’t give non-repudiation</strong>, because both ends share the secret and either of them could produce it: that takes a <strong>digital signature</strong>.',
  ],
  idle: 'Press Play: one by one, what each property guarantees, which attack breaks it and which mechanism achieves it.',
};

@Component({
  selector: 'app-secprops-detail',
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

      <div class="cards">
        @for (p of t().props; track p.id; let i = $index) {
          <button type="button" class="card" [class.on]="curProp() === i" [class.done]="isSeen(i)" (click)="goTo(i)">
            <span class="cn">{{ p.name }}</span>
            <span class="cs">{{ p.short }}</span>
          </button>
        }
      </div>

      @if (cur(); as p) {
        <div class="detail">
          <div class="dtop"><span class="dn">{{ p.name }}</span></div>
          <div class="drow" [class.on]="phaseAt('garantiza')">
            <span class="dl">{{ t().guarantees }}</span>
            <span class="dv">{{ p.garantiza }}</span>
          </div>
          <div class="drow bad" [class.on]="phaseAt('ataque')">
            <span class="dl">{{ t().ifMissing }}</span>
            <span class="dv"><b>{{ p.ataque }}</b>: {{ p.ataqueEj }}</span>
          </div>
          <div class="drow good" [class.on]="phaseAt('mecanismo')">
            <span class="dl">{{ t().mechanism }}</span>
            <span class="dv"><b>{{ p.mecanismo }}</b>: {{ p.mecEj }}</span>
          </div>
        </div>
      } @else {
        <div class="matrix">
          <div class="mrow mh"><span>{{ t().mh[0] }}</span><span>{{ t().mh[1] }}</span><span>{{ t().mh[2] }}</span></div>
          @for (p of t().props; track p.id) {
            <div class="mrow">
              <span class="mp">{{ p.name }}</span>
              <span class="ma">{{ p.ataque }}</span>
              <span class="mm">{{ p.mecanismo }}</span>
            </div>
          }
        </div>
      }

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .cards { display: flex; gap: 6px; flex-wrap: wrap; }
    .card { flex: 1; min-width: 118px; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; padding: 11px 7px; border-radius: 10px; background: var(--w-stage); border: 1.5px solid var(--w-line); color: inherit; cursor: pointer; opacity: 0.5; transition: all 0.3s; font-family: inherit; }
    .card:hover { opacity: 0.85; }
    .card.done { opacity: 0.85; border-color: var(--st-idle-line); }
    .card.on { opacity: 1; background: var(--st-act-bg); border-color: var(--st-act); }
    .cn { font-size: 0.72rem; font-weight: 800; color: var(--text); }
    .cs { font-size: 0.56rem; color: var(--text-dim); }

    .detail { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .dtop { display: flex; align-items: center; gap: 8px; margin-bottom: 9px; }
    .dn { font-size: 0.9rem; font-weight: 800; color: var(--text); }
    .drow { display: grid; grid-template-columns: 0.5fr 2.5fr; gap: 10px; align-items: start; padding: 8px 10px; border-radius: 8px; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 5px; opacity: 0.35; transition: opacity 0.35s, border-color 0.35s, background 0.35s; }
    .drow.on { opacity: 1; }
    /* what goes wrong without the property, and the mechanism that provides it */
    .drow.bad.on { background: var(--st-dead-bg); border-color: var(--st-dead); }
    .drow.good.on { background: var(--st-ok-bg); border-color: var(--st-ok); }
    .dl { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.06em; color: var(--st-idle); text-transform: uppercase; }
    .dv { font-size: 0.76rem; color: var(--text); line-height: 1.5; }
    .drow.bad .dv b { color: var(--st-dead-fg); } .drow.good .dv b { color: var(--st-ok-fg); }

    .matrix { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .mrow { display: grid; grid-template-columns: 1.1fr 1.2fr 1.3fr; gap: 8px; font-size: 0.7rem; padding: 7px 8px; border-radius: 6px; align-items: center; }
    .mrow.mh { font-size: 0.56rem; text-transform: uppercase; font-weight: 700; color: var(--st-idle); }
    .mrow:not(.mh) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 4px; }
    .mp { font-weight: 700; color: var(--text); } .ma { color: var(--st-dead-fg); } .mm { color: var(--st-ok-fg); font-weight: 600; }

    @media (max-width: 700px) {
      .drow { grid-template-columns: 1fr; gap: 3px; }
      .mrow { grid-template-columns: 1fr; gap: 2px; } .mrow.mh { display: none; }
    }
  `,
})
export class SecpropsDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly props = PROPS;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(): number {
    return 400;
  }
  protected override stepDwell(): number {
    return 3600;
  }

  private at(): SStep | null {
    const i = this.index();
    if (i < 0) return null;
    if (this.finished()) return STEPS[STEPS.length - 1];
    return STEPS[Math.min(i, STEPS.length - 1)];
  }

  curProp(): number {
    return this.at()?.prop ?? -1;
  }

  cur(): Prop | null {
    const p = this.curProp();
    return p >= 0 ? this.t().props[p] : null;
  }

  /** una propiedad ya "vista" si algún paso anterior la mostró */
  isSeen(i: number): boolean {
    if (this.finished()) return true;
    const idx = this.index();
    if (idx < 0) return false;
    for (let s = 0; s <= Math.min(idx, STEPS.length - 1); s++) {
      if (STEPS[s].prop === i) return true;
    }
    return false;
  }

  /** la fase actual habilita las filas de forma acumulativa */
  phaseAt(ph: 'garantiza' | 'ataque' | 'mecanismo'): boolean {
    const st = this.at();
    if (!st || st.prop < 0) return false;
    const order = ['garantiza', 'ataque', 'mecanismo'];
    return order.indexOf(ph) <= order.indexOf(st.phase);
  }

  goTo(i: number): void {
    const s = STEPS.findIndex((st) => st.prop === i);
    if (s >= 0) this.jump(s);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.steps[STEPS.length - 1];
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[i];
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
