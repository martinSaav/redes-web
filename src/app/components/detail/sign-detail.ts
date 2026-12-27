import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* Integridad y autenticación (Kurose cap. 8): hash → MAC/HMAC → firma digital → certificados/PKI.
   El punto fino: HMAC NO da no repudio (secreto compartido); la firma SÍ (clave privada). */

type Mode = 'hash' | 'firma' | 'pki';

interface Stage { id: string; label: string; sub?: string; }

interface SStep {
  msg: string;
  active?: string[];          // etapas encendidas
  verdict?: 'ok' | 'bad' | null;
  verdictText?: string;
  attack?: string;            // qué hace Trudy
  note?: string;              // nota destacada
  mac?: boolean;              // el diagrama pasa del hash solo al HMAC
}

const HASH_STAGES: Stage[] = [
  { id: 'm', label: 'mensaje', sub: 'm' },
  { id: 'h', label: 'H( )', sub: 'SHA-256' },
  { id: 'd', label: 'huella', sub: 'tamaño fijo' },
  { id: 'send', label: 'se envía', sub: 'm + huella' },
  { id: 'ver', label: 'Bob verifica', sub: 'recalcula y compara' },
];
const MAC_STAGES: Stage[] = [
  { id: 'm', label: 'mensaje + secreto', sub: 'm + s' },
  { id: 'h', label: 'H( )', sub: 'SHA-256' },
  { id: 'd', label: 'MAC', sub: 'H(m + s)' },
  { id: 'send', label: 'se envía', sub: 'm + MAC (sin s)' },
  { id: 'ver', label: 'Bob verifica', sub: 'recalcula con su s' },
];
const SIGN_STAGES: Stage[] = [
  { id: 'm', label: 'mensaje', sub: 'm' },
  { id: 'h', label: 'H( )', sub: 'hash del mensaje' },
  { id: 'sig', label: 'cifrar con PRIVADA', sub: 'de Alice = firmar' },
  { id: 'send', label: 'se envía', sub: 'm + firma' },
  { id: 'ver', label: 'verificar con PÚBLICA', sub: 'de Alice' },
];
const PKI_STAGES: Stage[] = [
  { id: 'id', label: 'identidad', sub: 'quién dice ser' },
  { id: 'pub', label: 'su clave pública', sub: '' },
  { id: 'ca', label: 'la CA firma', sub: 'con su privada' },
  { id: 'cert', label: 'certificado X.509', sub: 'id + pub + validez + firma' },
  { id: 'ver', label: 'el navegador valida', sub: 'con la pública de la CA' },
];

const HASH: SStep[] = [
  {
    msg: 'Objetivo: que Bob <strong>detecte si alguien alteró el mensaje</strong>. Alice calcula un <strong>hash criptográfico</strong> (SHA-256): una <strong>huella de tamaño fijo</strong>, de <strong>una sola vía</strong> (no se puede volver atrás) y resistente a colisiones.',
    active: ['m', 'h', 'd'],
  },
  {
    msg: 'Manda el mensaje junto con su huella. Bob <strong>recalcula el hash</strong> de lo que recibió y lo <strong>compara</strong>: si coincide, el mensaje llegó íntegro.',
    active: ['m', 'h', 'd', 'send', 'ver'], verdict: 'ok', verdictText: 'coincide → íntegro',
  },
  {
    msg: '<strong>Pero el hash solo NO alcanza</strong>: Trudy puede modificar el mensaje <strong>y recalcular la huella</strong>. El hash es público, cualquiera lo computa. Bob compara, coincide, y se come el mensaje falso.',
    active: ['m', 'h', 'd', 'send', 'ver'], verdict: 'bad', verdictText: '¡coincide igual!',
    attack: 'cambia m y recalcula H(m)',
  },
  {
    msg: '<strong>La solución: MAC / HMAC.</strong> Se mezcla el mensaje con un <strong>secreto compartido s</strong> antes de hashear: <span class="f">HMAC = H(m + s)</span>. Trudy <strong>no tiene s</strong> → no puede generar una huella válida.',
    active: ['m', 'h', 'd', 'send', 'ver'], verdict: 'ok', verdictText: 'integridad + origen', mac: true,
    note: 'MAC = Message Authentication Code. ¡OJO! no es la dirección MAC de capa 2.',
  },
  {
    msg: 'Le queda <strong>un límite importante</strong>: como Alice y Bob <strong>comparten el mismo secreto</strong>, <strong>los dos pueden generar el MAC</strong>. Entonces Bob podría fabricar un mensaje y decir que lo mandó Alice. <strong>No hay NO REPUDIO.</strong>',
    active: ['m', 'h', 'd', 'send', 'ver'], verdict: 'bad', verdictText: 'sin no repudio', mac: true,
    note: 'Para no repudio hace falta algo que SOLO el emisor pueda hacer → firma digital.',
  },
];

const FIRMA: SStep[] = [
  {
    msg: 'La <strong>firma digital</strong> resuelve el no repudio. Primero, Alice calcula el <strong>hash del mensaje</strong>. <strong>Se firma el hash y no el mensaje entero</strong>, por eficiencia (la asimétrica es lenta y el hash es chico).',
    active: ['m', 'h'],
  },
  {
    msg: 'Ahora <strong>cifra ese hash con SU CLAVE PRIVADA</strong>. Eso <strong>es</strong> la firma. Ojo al detalle: acá se usa la <strong>privada del emisor</strong>. Al revés que cuando ciframos para confidencialidad (que era la pública del receptor).',
    active: ['m', 'h', 'sig'],
  },
  {
    msg: 'Manda el <strong>mensaje + la firma</strong>. Bob <strong>descifra la firma con la clave PÚBLICA de Alice</strong> y obtiene el hash original.',
    active: ['m', 'h', 'sig', 'send', 'ver'],
  },
  {
    msg: 'Bob recalcula el hash del mensaje recibido y lo compara con el que sacó de la firma. Si coinciden: el mensaje está <strong>íntegro</strong> Y <strong>viene de Alice</strong> (nadie más pudo cifrar con su privada).',
    active: ['m', 'h', 'sig', 'send', 'ver'], verdict: 'ok', verdictText: 'íntegro + auténtico',
  },
  {
    msg: '<strong>Y como SOLO Alice tiene su clave privada, no puede negar haberlo firmado</strong> → <strong>NO REPUDIO</strong>. Esa es exactamente la diferencia con HMAC, y es lo que se pregunta.',
    active: ['m', 'h', 'sig', 'send', 'ver'], verdict: 'ok', verdictText: 'no repudio',
    note: 'Firma = hash cifrado con la privada del emisor. Verificás con su pública.',
  },
];

const PKI: SStep[] = [
  {
    msg: 'Queda un agujero: todo lo anterior asume que Bob tiene la <strong>clave pública REAL de Alice</strong>. ¿Y cómo sabe que esa clave es de Alice y no de un impostor?',
    active: ['id', 'pub'],
  },
  {
    msg: '<strong>Acá entra el MITM</strong>: Trudy le hace llegar a Bob <strong>SU propia clave pública</strong> diciendo que es la de Alice. Después firma mensajes con su privada y <strong>Bob los valida como si fueran de Alice</strong>. Todo el esquema se cae.',
    active: ['id', 'pub'], verdict: 'bad', verdictText: 'Bob confía en el impostor',
    attack: 'sustituye la clave pública',
  },
  {
    msg: 'Solución: los <strong>certificados</strong>. Una <strong>CA (autoridad certificante)</strong> verifica por fuera la identidad de Alice y <strong>firma con su propia clave privada</strong> un documento que ata <strong>identidad ↔ clave pública</strong>.',
    active: ['id', 'pub', 'ca'],
  },
  {
    msg: 'Ese documento es el <strong>certificado X.509</strong>: contiene la <strong>identidad</strong>, la <strong>clave pública</strong>, el <strong>período de validez</strong> y la <strong>firma de la CA</strong>.',
    active: ['id', 'pub', 'ca', 'cert'],
  },
  {
    msg: 'Bob (tu navegador) <strong>valida la firma del certificado con la clave pública de la CA</strong>, que ya tiene preinstalada en su <strong>trust store</strong>. Si valida, la clave pública de adentro es confiable.',
    active: ['id', 'pub', 'ca', 'cert', 'ver'], verdict: 'ok', verdictText: 'certificado válido',
  },
  {
    msg: 'En la práctica hay una <strong>cadena de confianza</strong>: el certificado del sitio lo firma una CA intermedia, a esa la firma otra, hasta llegar a una <strong>CA raíz</strong> del trust store. <strong>Esto es lo que frena el MITM</strong>, y es la razón por la que el navegador te grita cuando un certificado no valida.',
    active: ['id', 'pub', 'ca', 'cert', 'ver'], verdict: 'ok', verdictText: 'cadena hasta la raíz',
    note: 'PKI = toda la infraestructura de CAs, certificados y revocación.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Integridad y autenticación: hash → HMAC → firma → certificados',
  caption: 'Por qué el hash solo no alcanza, y qué agrega cada escalón.',
  modeHash: 'Hash y HMAC',
  modeSign: 'Firma digital',
  modePki: 'Certificados / PKI',
  cmpHead: 'HMAC vs Firma digital: la comparación que se pregunta',
  // [question, HMAC cell, its class, signature cell, its class]
  cmpRows: [
    ['qué usa', '<b>secreto compartido</b>', '', '<b>clave privada</b> del emisor', ''],
    ['integridad', 'sí', 'g', 'sí', 'g'],
    ['autenticación de origen', 'sí', 'g', 'sí', 'g'],
    ['no repudio', 'no (los dos pueden generarlo)', 'r', 'sí (solo el dueño de la privada)', 'g'],
    ['velocidad', 'rápida', 'g', 'lenta (asimétrica)', 'r'],
    ['confidencialidad', 'no cifra', 'r', 'no cifra', 'r'],
  ],
  hnote: 'Ni el HMAC ni la firma <b>ocultan</b> el mensaje: dan integridad/autenticación, <b>no confidencialidad</b>. Para eso hay que cifrar aparte. Integridad y confidencialidad son <b>independientes</b>: una no implica la otra.',
  words: {} as Record<string, string>,
  hashSteps: HASH.map((s) => s.msg),
  signSteps: FIRMA.map((s) => s.msg),
  pkiSteps: PKI.map((s) => s.msg),
  hashDone: '<strong>Escalón 1</strong>: hash = integridad frente a errores, pero <strong>no frente a un atacante</strong>. HMAC (hash + secreto compartido) sí autentica el origen, pero <strong>no da no repudio</strong>. Pasá a <strong>Firma digital</strong>.',
  signDone: '<strong>Escalón 2</strong>: la firma da integridad + autenticación + <strong>no repudio</strong>, porque solo el dueño de la privada pudo generarla. Pero todo esto depende de <strong>tener la clave pública correcta</strong> → mirá <strong>Certificados / PKI</strong>.',
  pkiDone: '<strong>Escalón 3</strong>: el certificado ata <strong>identidad ↔ clave pública</strong> con la firma de una <strong>CA</strong> en la que ya confiás. Sin PKI, toda la criptografía asimétrica es vulnerable a <strong>MITM</strong>: es el cierre del capítulo.',
  idle: 'Presioná Reproducir. Recorré los tres modos en orden: cada uno arregla el agujero que deja el anterior.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Integrity and authentication: hash → HMAC → signature → certificates',
  caption: 'Why a hash alone is not enough, and what each step adds.',
  modeHash: 'Hash and HMAC',
  modeSign: 'Digital signature',
  modePki: 'Certificates / PKI',
  cmpHead: 'HMAC vs digital signature: the comparison exams ask about',
  cmpRows: [
    ['what it uses', '<b>shared secret</b>', '', 'the sender’s <b>private key</b>', ''],
    ['integrity', 'yes', 'g', 'yes', 'g'],
    ['origin authentication', 'yes', 'g', 'yes', 'g'],
    ['non-repudiation', 'no (both sides can generate it)', 'r', 'yes (only the private key’s owner)', 'g'],
    ['speed', 'fast', 'g', 'slow (asymmetric)', 'r'],
    ['confidentiality', 'doesn’t encrypt', 'r', 'doesn’t encrypt', 'r'],
  ],
  hnote: 'Neither HMAC nor a signature <b>hides</b> the message: they provide integrity/authentication, <b>not confidentiality</b>. For that you must encrypt separately. Integrity and confidentiality are <b>independent</b>: one doesn’t imply the other.',
  words: {
    'mensaje': 'message',
    'tamaño fijo': 'fixed size',
    'huella': 'digest',
    'se envía': 'sent',
    'm + huella': 'm + digest',
    'Bob verifica': 'Bob verifies',
    'recalcula y compara': 'recomputes and compares',
    'mensaje + secreto': 'message + secret',
    'm + MAC (sin s)': 'm + MAC (without s)',
    'recalcula con su s': 'recomputes with his s',
    'hash del mensaje': 'hash of the message',
    'cifrar con PRIVADA': 'encrypt with PRIVATE key',
    'de Alice = firmar': 'Alice’s = signing',
    'm + firma': 'm + signature',
    'verificar con PÚBLICA': 'verify with PUBLIC key',
    'de Alice': 'Alice’s',
    'identidad': 'identity',
    'quién dice ser': 'who they claim to be',
    'su clave pública': 'their public key',
    'la CA firma': 'the CA signs',
    'con su privada': 'with its private key',
    'certificado X.509': 'X.509 certificate',
    'id + pub + validez + firma': 'id + pub + validity + signature',
    'el navegador valida': 'the browser validates',
    'con la pública de la CA': 'with the CA’s public key',
    'coincide → íntegro': 'matches → intact',
    '¡coincide igual!': 'it still matches!',
    'cambia m y recalcula H(m)': 'changes m and recomputes H(m)',
    'integridad + origen': 'integrity + origin',
    'MAC = Message Authentication Code. ¡OJO! no es la dirección MAC de capa 2.': 'MAC = Message Authentication Code. CAREFUL! It is not the layer-2 MAC address.',
    'sin no repudio': 'no non-repudiation',
    'Para no repudio hace falta algo que SOLO el emisor pueda hacer → firma digital.': 'Non-repudiation needs something ONLY the sender can do → a digital signature.',
    'íntegro + auténtico': 'intact + authentic',
    'no repudio': 'non-repudiation',
    'Firma = hash cifrado con la privada del emisor. Verificás con su pública.': 'Signature = hash encrypted with the sender’s private key. You verify it with their public key.',
    'Bob confía en el impostor': 'Bob trusts the impostor',
    'sustituye la clave pública': 'swaps the public key',
    'certificado válido': 'valid certificate',
    'cadena hasta la raíz': 'chain up to the root',
    'PKI = toda la infraestructura de CAs, certificados y revocación.': 'PKI = the whole infrastructure of CAs, certificates and revocation.',
  },
  hashSteps: [
    'Goal: let Bob <strong>detect whether someone altered the message</strong>. Alice computes a <strong>cryptographic hash</strong> (SHA-256): a <strong>fixed-size digest</strong>, <strong>one-way</strong> (you can’t go back) and collision-resistant.',
    'She sends the message along with its digest. Bob <strong>recomputes the hash</strong> of what he received and <strong>compares</strong> them: if they match, the message arrived intact.',
    '<strong>But a hash alone is NOT enough</strong>: Trudy can modify the message <strong>and recompute the digest</strong>. The hash is public, anyone can compute it. Bob compares, it matches, and he swallows the fake message.',
    '<strong>The fix: MAC / HMAC.</strong> The message is mixed with a <strong>shared secret s</strong> before hashing: <span class="f">HMAC = H(m + s)</span>. Trudy <strong>doesn’t have s</strong> → she can’t produce a valid digest.',
    'It still has <strong>one important limit</strong>: since Alice and Bob <strong>share the same secret</strong>, <strong>both of them can generate the MAC</strong>. So Bob could forge a message and claim Alice sent it. <strong>There is NO NON-REPUDIATION.</strong>',
  ],
  signSteps: [
    'A <strong>digital signature</strong> solves non-repudiation. First, Alice computes the <strong>hash of the message</strong>. <strong>The hash is signed, not the whole message</strong>, for efficiency (asymmetric crypto is slow and the hash is small).',
    'Now she <strong>encrypts that hash with HER PRIVATE KEY</strong>. That <strong>is</strong> the signature. Note the detail: here the <strong>sender’s private key</strong> is used. The opposite of encrypting for confidentiality (which used the receiver’s public key).',
    'She sends the <strong>message + the signature</strong>. Bob <strong>decrypts the signature with Alice’s PUBLIC key</strong> and gets the original hash.',
    'Bob recomputes the hash of the received message and compares it with the one he got from the signature. If they match: the message is <strong>intact</strong> AND <strong>comes from Alice</strong> (nobody else could encrypt with her private key).',
    '<strong>And since ONLY Alice has her private key, she can’t deny having signed it</strong> → <strong>NON-REPUDIATION</strong>. That is exactly the difference from HMAC, and it is what exams ask.',
  ],
  pkiSteps: [
    'One hole remains: everything above assumes Bob has Alice’s <strong>REAL public key</strong>. How does he know that key belongs to Alice and not to an impostor?',
    '<strong>This is where MITM comes in</strong>: Trudy gets <strong>HER own public key</strong> to Bob, claiming it is Alice’s. Then she signs messages with her private key and <strong>Bob validates them as if they came from Alice</strong>. The whole scheme collapses.',
    'The fix: <strong>certificates</strong>. A <strong>CA (certification authority)</strong> checks Alice’s identity out of band and <strong>signs with its own private key</strong> a document binding <strong>identity ↔ public key</strong>.',
    'That document is the <strong>X.509 certificate</strong>: it holds the <strong>identity</strong>, the <strong>public key</strong>, the <strong>validity period</strong> and the <strong>CA’s signature</strong>.',
    'Bob (your browser) <strong>validates the certificate’s signature with the CA’s public key</strong>, which is preinstalled in its <strong>trust store</strong>. If it validates, the public key inside can be trusted.',
    'In practice there is a <strong>chain of trust</strong>: the site’s certificate is signed by an intermediate CA, that one by another, up to a <strong>root CA</strong> in the trust store. <strong>This is what stops MITM</strong>, and it is why the browser yells at you when a certificate doesn’t validate.',
  ],
  hashDone: '<strong>Step 1</strong>: a hash = integrity against errors, but <strong>not against an attacker</strong>. HMAC (hash + shared secret) does authenticate the origin, but <strong>gives no non-repudiation</strong>. Move on to <strong>Digital signature</strong>.',
  signDone: '<strong>Step 2</strong>: the signature gives integrity + authentication + <strong>non-repudiation</strong>, because only the private key’s owner could have generated it. But all of this depends on <strong>having the right public key</strong> → see <strong>Certificates / PKI</strong>.',
  pkiDone: '<strong>Step 3</strong>: the certificate binds <strong>identity ↔ public key</strong> with the signature of a <strong>CA</strong> you already trust. Without PKI, all asymmetric cryptography is vulnerable to <strong>MITM</strong>: this closes the chapter.',
  idle: 'Press Play. Go through the three modes in order: each one fixes the hole the previous one leaves.',
};

@Component({
  selector: 'app-sign-detail',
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
            <button type="button" [class.on]="mode() === 'hash'" [attr.aria-pressed]="mode() === 'hash'" (click)="setMode('hash')">{{ t().modeHash }}</button>
            <button type="button" [class.on]="mode() === 'firma'" [attr.aria-pressed]="mode() === 'firma'" (click)="setMode('firma')">{{ t().modeSign }}</button>
            <button type="button" [class.on]="mode() === 'pki'" [attr.aria-pressed]="mode() === 'pki'" (click)="setMode('pki')">{{ t().modePki }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="pipe">
        @for (s of stages(); track s.id; let last = $last) {
          <div class="pstage" [class.on]="isOn(s.id)">
            <span class="sl">{{ word(s.label) }}</span>
            @if (s.sub) { <span class="ss">{{ word(s.sub) }}</span> }
          </div>
          @if (!last) { <span class="sep" [class.on]="isOn(s.id)">→</span> }
        }
      </div>

      @if (attack()) {
        <div class="alert attack"><b>Trudy</b>: {{ word(attack()) }}</div>
      }

      @if (verdict()) {
        <div class="verdict" [class.bad]="verdict() === 'bad'">
          <span>{{ word(verdictText()) }}</span>
        </div>
      }

      @if (note()) {
        <div class="note">{{ word(note()) }}</div>
      }

      <div class="cmp">
        <div class="chead">{{ t().cmpHead }}</div>
        <div class="crow ch"><span></span><span class="c1">HMAC</span><span class="c2">{{ t().modeSign }}</span></div>
        @for (r of t().cmpRows; track $index) {
          <div class="crow">
            <span class="cq">{{ r[0] }}</span>
            <span [class]="r[2]" [innerHTML]="r[1]"></span>
            <span [class]="r[4]" [innerHTML]="r[3]"></span>
          </div>
        }
        <div class="hnote" [innerHTML]="t().hnote"></div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .pipe { display: flex; align-items: stretch; gap: 4px; flex-wrap: wrap; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .pstage { flex: 1; min-width: 96px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; text-align: center; padding: 9px 6px; border-radius: 8px; background: var(--w-stage); border: 1px solid var(--w-line); opacity: 0.4; transition: opacity 0.35s, border-color 0.35s, background 0.35s, box-shadow 0.35s; }
    .pstage.on { opacity: 1; background: var(--st-act-bg); border-color: var(--st-act); }
    .sl { font-size: 0.7rem; font-weight: 700; color: var(--text); }
    .ss { font-size: 0.56rem; color: var(--text-dim); font-family: Consolas, monospace; }
    .sep { display: flex; align-items: center; color: var(--st-idle-line); font-weight: 800; transition: color 0.35s; } .sep.on { color: var(--st-act); }

    .attack { display: block; margin-top: 9px; font-size: 0.72rem; font-weight: 400; padding: 7px 11px; } .attack b { color: var(--st-dead-fg); }

    .verdict { margin-top: 9px; display: flex; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 700; color: var(--st-ok-fg); background: var(--st-ok-bg); border: 1px solid var(--st-ok); border-radius: 8px; padding: 8px 11px; }
    .verdict.bad { color: var(--st-dead-fg); background: var(--st-dead-bg); border-color: var(--st-dead); }

    .note { margin-top: 9px; font-size: 0.72rem; line-height: 1.5; color: var(--text-dim); background: var(--w-card); border: 1px solid var(--w-line); border-radius: 8px; padding: 8px 11px; }

    .cmp { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .crow { display: grid; grid-template-columns: 1.1fr 1.1fr 1.4fr; gap: 6px; font-size: 0.68rem; padding: 5px 6px; border-radius: 6px; align-items: center; }
    .crow:not(.ch) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; color: var(--text); }
    .crow.ch { font-size: 0.58rem; text-transform: uppercase; font-weight: 700; color: var(--st-idle); }
    .cq { color: var(--text-dim); } .crow ::ng-deep b { color: var(--text); }
    .crow .g { color: var(--st-ok-fg); font-weight: 700; } .crow .r { color: var(--st-dead-fg); font-weight: 700; }
    .hnote { margin-top: 7px; padding-top: 8px; border-top: 1px solid var(--w-line); font-size: 0.7rem; color: var(--text-dim); line-height: 1.5; } .hnote ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) {
      .sep { display: none; } .pstage { min-width: 84px; }
      .crow { grid-template-columns: 1fr; gap: 2px; } .crow.ch { display: none; }
    }
  `,
})
export class SignDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<Mode>('hash');
  readonly steps = computed<SStep[]>(() =>
    this.mode() === 'hash' ? HASH : this.mode() === 'firma' ? FIRMA : PKI,
  );
  readonly stages = computed<Stage[]>(() =>
    this.mode() === 'hash' ? (this.at()?.mac ? MAC_STAGES : HASH_STAGES) : this.mode() === 'firma' ? SIGN_STAGES : PKI_STAGES,
  );

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(): number {
    return 600;
  }
  protected override stepDwell(): number {
    return 4400;
  }

  setMode(m: Mode): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private at(): SStep | null {
    const i = this.index();
    if (i < 0) return null;
    const list = this.steps();
    if (this.finished()) return list[list.length - 1];
    return list[Math.min(i, list.length - 1)];
  }

  isOn(id: string): boolean {
    return (this.at()?.active ?? []).includes(id);
  }
  verdict(): 'ok' | 'bad' | null {
    return this.at()?.verdict ?? null;
  }
  verdictText(): string {
    return this.at()?.verdictText ?? '';
  }
  attack(): string {
    return this.at()?.attack ?? '';
  }
  note(): string {
    return this.at()?.note ?? '';
  }

  word(s: string | undefined): string {
    if (!s) return '';
    return this.t().words[s] ?? s;
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const m = this.mode();
    if (this.finished()) return m === 'hash' ? t.hashDone : m === 'firma' ? t.signDone : t.pkiDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (m === 'hash' ? t.hashSteps : m === 'firma' ? t.signSteps : t.pkiSteps)[i];
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
