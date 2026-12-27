import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* La escalera de protocolos de autenticación (Kurose cap. 8): ap1.0 → ap5.0.
   Cada versión cae por un ataque distinto; el nonce es lo que frena el replay. */

type Who = 'A' | 'B' | 'T';
/** tap: Trudy listens to the message above (sniffs or records it); reject: Bob turns it down;
    caught: Bob's message ends at Trudy, who is posing as Alice */
interface Line { who: Who; text: string; evil?: boolean; kind?: 'tap' | 'reject' | 'caught'; }
/** how Bob ends the step: fooled by Trudy, accepts (neutral or as a real proof), or rejects the replay */
type Verdict = 'fooled' | 'accepts' | 'proves' | 'rejects';

interface AStep {
  ver: string;
  idea: string;
  lines: Line[];
  broken: boolean;
  attack?: string;
  verdict: Verdict;
  msg: string;
}

const STEPS: AStep[] = [
  {
    ver: 'ap1.0', idea: 'Alice simplemente dice quién es',
    lines: [{ who: 'A', text: '"Soy Alice"' }],
    broken: true, attack: 'suplantación directa',
    verdict: 'accepts',
    msg: '<strong>ap1.0</strong>: Alice le dice a Bob "soy Alice". <strong>Cualquiera puede decir lo mismo</strong>: no hay nada que probar la identidad. Trudy manda el mismo mensaje y Bob le cree.',
  },
  {
    ver: 'ap1.0', idea: 'Alice simplemente dice quién es',
    lines: [{ who: 'A', text: '"Soy Alice"' }, { who: 'T', text: '"Soy Alice"', evil: true }],
    broken: true, attack: 'suplantación directa',
    verdict: 'fooled',
    msg: '<strong>Roto</strong>. Trudy dice exactamente lo mismo y Bob no tiene forma de distinguirlas. Necesitamos algo que Trudy <em>no pueda</em> producir.',
  },
  {
    ver: 'ap2.0', idea: 'Agregar la dirección IP de origen',
    lines: [{ who: 'A', text: '"Soy Alice" · desde IP 200.1.1.5' }],
    broken: true, attack: 'IP spoofing',
    verdict: 'accepts',
    msg: '<strong>ap2.0</strong>: agreguemos la <strong>IP de origen</strong>. Bob verifica que venga de la IP conocida de Alice. Suena razonable…',
  },
  {
    ver: 'ap2.0', idea: 'Agregar la dirección IP de origen',
    lines: [{ who: 'A', text: '"Soy Alice" · desde IP 200.1.1.5' }, { who: 'T', text: '"Soy Alice" · IP falsificada 200.1.1.5', evil: true }],
    broken: true, attack: 'IP spoofing',
    verdict: 'fooled',
    msg: '<strong>Roto por IP spoofing</strong>: Trudy arma paquetes <strong>poniendo la IP de Alice en el campo de origen</strong>. Nada en IP impide escribir una IP origen falsa.',
  },
  {
    ver: 'ap3.0', idea: 'Agregar una contraseña secreta',
    lines: [{ who: 'A', text: '"Soy Alice" · password: hunter2' }],
    broken: true, attack: 'sniffing',
    verdict: 'accepts',
    msg: '<strong>ap3.0</strong>: usemos un <strong>secreto</strong> que solo conocen Alice y Bob: una <strong>contraseña</strong>. Ahora sí Trudy no debería poder…',
  },
  {
    ver: 'ap3.0', idea: 'Agregar una contraseña secreta',
    lines: [{ who: 'A', text: '"Soy Alice" · password: hunter2' }, { who: 'T', text: 'sniffea la red y LEE la password', evil: true, kind: 'tap' }, { who: 'T', text: '"Soy Alice" · password: hunter2', evil: true }],
    broken: true, attack: 'sniffing',
    verdict: 'fooled',
    msg: '<strong>Roto por sniffing</strong>: la contraseña viaja <strong>en claro</strong>. Trudy escucha el canal una sola vez, la lee, y después la usa cuando quiere.',
  },
  {
    ver: 'ap3.1', idea: 'Cifrar la contraseña',
    lines: [{ who: 'A', text: '"Soy Alice" · K(password)' }],
    broken: true, attack: 'replay attack',
    verdict: 'accepts',
    msg: '<strong>ap3.1</strong>: obvio, <strong>ciframos la contraseña</strong>. Ahora Trudy la escucha pero no puede leerla. Parece resuelto… <strong>y acá está la trampa del oral</strong>.',
  },
  {
    ver: 'ap3.1', idea: 'Cifrar la contraseña',
    lines: [{ who: 'A', text: '"Soy Alice" · K(password)' }, { who: 'T', text: 'graba esos bytes cifrados (sin entenderlos)', evil: true, kind: 'tap' }, { who: 'T', text: '"Soy Alice" · K(password): reenvía igual', evil: true }],
    broken: true, attack: 'replay attack',
    verdict: 'fooled',
    msg: '<strong>Roto por REPLAY</strong>: Trudy <strong>no necesita descifrar nada</strong>. Graba los bytes cifrados tal cual y los <strong>reenvía después</strong>. Bob los descifra, dan bien, y la deja pasar. <strong>Cifrar no alcanza si el mensaje es siempre el mismo.</strong>',
  },
  {
    ver: 'ap4.0', idea: 'Nonce: un número que se usa UNA sola vez',
    lines: [
      { who: 'A', text: '"Soy Alice"' },
      { who: 'B', text: 'nonce R = 7f3a91 (distinto cada vez)' },
      { who: 'A', text: 'K(R): cifra ESE nonce' },
    ],
    broken: false,
    verdict: 'proves',
    msg: '<strong>ap4.0</strong>: Bob manda un <strong>nonce R</strong>. Un número aleatorio <strong>que se usa una sola vez</strong>. Alice debe devolver <span class="f">K(R)</span>. Bob descifra y verifica que sea su R.',
  },
  {
    ver: 'ap4.0', idea: 'Nonce: un número que se usa UNA sola vez',
    lines: [
      { who: 'A', text: '"Soy Alice"' },
      { who: 'B', text: 'nonce R = 7f3a91 (distinto cada vez)' },
      { who: 'A', text: 'K(R): cifra ESE nonce' },
      { who: 'T', text: 'reenvía K(R viejo)… pero Bob mandó OTRO R', evil: true, kind: 'reject' },
    ],
    broken: false,
    verdict: 'rejects',
    msg: '<strong>El replay ya no sirve</strong>: lo que Trudy grabó responde a un R viejo, y Bob <strong>manda un R nuevo cada vez</strong>. El nonce prueba que Alice está <strong>viva y respondiendo AHORA</strong>, no que alguien grabó algo antes.',
  },
  {
    ver: 'ap5.0', idea: 'Lo mismo pero con criptografía asimétrica',
    lines: [
      { who: 'A', text: '"Soy Alice"' },
      { who: 'B', text: 'nonce R' },
      { who: 'A', text: 'priv-A(R): firma el nonce con su PRIVADA' },
      { who: 'A', text: 'pub-A: su clave PÚBLICA' },
    ],
    broken: false,
    verdict: 'proves',
    msg: '<strong>ap5.0</strong>: la misma idea sin secreto compartido. Alice <strong>firma el nonce con su clave privada</strong> y le manda a Bob su pública, con la que él verifica. Ventaja: no hace falta acordar una clave de antemano.',
  },
  {
    ver: 'ap5.0', idea: 'Lo mismo pero con criptografía asimétrica',
    lines: [
      { who: 'T', text: '"Soy Alice"', evil: true },
      { who: 'B', text: 'nonce R', kind: 'caught' },
      { who: 'T', text: 'priv-T(R): firma con SU privada', evil: true },
      { who: 'T', text: 'pub-T: "es la pública de Alice"', evil: true },
    ],
    broken: true, attack: 'MITM sobre la clave pública',
    verdict: 'fooled',
    msg: 'Pero ap5.0 <strong>cae por MITM</strong> si Bob no puede confirmar de quién es esa clave pública: Trudy dice ser Alice, <strong>firma R con su propia privada</strong> y manda <strong>su propia pública</strong> como si fuera la de Alice. La firma verifica, y Bob le cree. <strong>La solución son los certificados</strong>: por eso la cripto asimétrica <strong>siempre viene acompañada de PKI</strong>.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'La escalera de autenticación: ap1.0 → ap5.0',
  caption: 'Cada versión y el ataque exacto que la rompe (ap4.0 resiste).',
  broken: 'ROTO: ',
  resists: 'resiste',
  pressPlay: '(presioná Reproducir)',
  diagram:
    'Diagrama de secuencia: Alice a la izquierda, Bob a la derecha y Trudy en el medio, sobre el cable. Cada mensaje es una flecha de quien lo manda a quien lo recibe; los de Trudy van en rojo, y cuando escucha o graba un mensaje se marca con una línea punteada hasta ella. Al pie de la línea de Bob, lo que Bob concluye.',
  trudySt: { idle: 'al acecho', dead: 'ataca' } as Record<'idle' | 'dead', string>,
  verdicts: {
    fooled: 'le cree a Trudy',
    accepts: 'acepta',
    proves: 'Alice probó quién es',
    rejects: 'rechaza: no es su R',
  } as Record<Verdict, string>,
  recapHead: 'Resumen: qué rompe a cada versión',
  recap: [
    ['ap1.0', '"soy Alice"', 'cualquiera lo dice'],
    ['ap2.0', '+ IP de origen', 'IP spoofing'],
    ['ap3.0', '+ contraseña', 'sniffing'],
    ['ap3.1', '+ contraseña cifrada', 'replay (se reenvía sin descifrar)'],
    ['ap4.0', '+ <b>nonce</b> R → K(R)', 'resiste el replay'],
    ['ap5.0', '+ nonce con clave pública', 'MITM → hacen falta certificados'],
  ],
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>La moraleja de la escalera</strong>: cada arreglo intuitivo cae por un ataque distinto. Las dos ideas que quedan: <strong>(1) el nonce</strong>, que obliga a probar que estás vivo AHORA y mata el <strong>replay</strong>; <strong>(2) los certificados</strong>, porque sin ellos la clave pública se puede sustituir y todo cae por <strong>MITM</strong>. Cifrar, por sí solo, <strong>no autentica</strong>.',
  idle: 'Presioná Reproducir: vas a ver seis intentos de autenticar a Alice, y cuál resiste.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'The authentication ladder: ap1.0 → ap5.0',
  caption: 'Each version and the exact attack that breaks it (ap4.0 holds up).',
  broken: 'BROKEN: ',
  resists: 'holds up',
  pressPlay: '(press Play)',
  diagram:
    'Sequence diagram: Alice on the left, Bob on the right and Trudy in the middle, on the wire. Each message is an arrow from its sender to its receiver; Trudy’s are red, and when she listens to or records a message a dotted line runs down to her. At the foot of Bob’s line, what Bob concludes.',
  trudySt: { idle: 'lurking', dead: 'attacks' },
  verdicts: {
    fooled: 'believes Trudy',
    accepts: 'accepts',
    proves: 'Alice proved who she is',
    rejects: 'rejects: not his R',
  },
  recapHead: 'Summary: what breaks each version',
  recap: [
    ['ap1.0', '"I am Alice"', 'anyone can say it'],
    ['ap2.0', '+ source IP', 'IP spoofing'],
    ['ap3.0', '+ password', 'sniffing'],
    ['ap3.1', '+ encrypted password', 'replay (resent without decrypting)'],
    ['ap4.0', '+ <b>nonce</b> R → K(R)', 'withstands replay'],
    ['ap5.0', '+ nonce with a public key', 'MITM → certificates are needed'],
  ],
  words: {
    'presioná Play para empezar': 'press Play to start',
    'Alice simplemente dice quién es': 'Alice simply says who she is',
    'Agregar la dirección IP de origen': 'Add the source IP address',
    'Agregar una contraseña secreta': 'Add a secret password',
    'Cifrar la contraseña': 'Encrypt the password',
    'Nonce: un número que se usa UNA sola vez': 'Nonce: a number used only ONCE',
    'Lo mismo pero con criptografía asimétrica': 'The same, but with asymmetric cryptography',
    'suplantación directa': 'plain impersonation',
    'MITM sobre la clave pública': 'MITM on the public key',
    '"Soy Alice"': '"I am Alice"',
    '"Soy Alice" · desde IP 200.1.1.5': '"I am Alice" · from IP 200.1.1.5',
    '"Soy Alice" · IP falsificada 200.1.1.5': '"I am Alice" · spoofed IP 200.1.1.5',
    '"Soy Alice" · password: hunter2': '"I am Alice" · password: hunter2',
    'sniffea la red y LEE la password': 'sniffs the network and READS the password',
    '"Soy Alice" · K(password)': '"I am Alice" · K(password)',
    'graba esos bytes cifrados (sin entenderlos)': 'records the encrypted bytes (can’t read them)',
    '"Soy Alice" · K(password): reenvía igual': '"I am Alice" · K(password): resends it as is',
    'nonce R = 7f3a91 (distinto cada vez)': 'nonce R = 7f3a91 (different every time)',
    'K(R): cifra ESE nonce': 'K(R): encrypts THAT nonce',
    'reenvía K(R viejo)… pero Bob mandó OTRO R': 'resends K(old R)… but Bob sent ANOTHER R',
    'priv-A(R): firma el nonce con su PRIVADA': 'priv-A(R): signs the nonce with her PRIVATE key',
    'pub-A: su clave PÚBLICA': 'pub-A: her PUBLIC key',
    'priv-T(R): firma con SU privada': 'priv-T(R): signs with HER OWN private key',
    'pub-T: "es la pública de Alice"': 'pub-T: "this is Alice’s public key"',
  },
  steps: [
    '<strong>ap1.0</strong>: Alice tells Bob "I am Alice". <strong>Anyone can say the same thing</strong>: there is nothing proving the identity. Trudy sends the same message and Bob believes her.',
    '<strong>Broken</strong>. Trudy says exactly the same thing and Bob has no way to tell them apart. We need something Trudy <em>can’t</em> produce.',
    '<strong>ap2.0</strong>: let’s add the <strong>source IP</strong>. Bob checks that it comes from Alice’s known IP. Sounds reasonable…',
    '<strong>Broken by IP spoofing</strong>: Trudy crafts packets <strong>putting Alice’s IP in the source field</strong>. Nothing in IP prevents writing a fake source IP.',
    '<strong>ap3.0</strong>: let’s use a <strong>secret</strong> only Alice and Bob know: a <strong>password</strong>. Now Trudy shouldn’t be able to…',
    '<strong>Broken by sniffing</strong>: the password travels <strong>in the clear</strong>. Trudy listens to the channel once, reads it, and then uses it whenever she wants.',
    '<strong>ap3.1</strong>: obviously, <strong>we encrypt the password</strong>. Now Trudy hears it but can’t read it. Looks solved… <strong>and here is the oral exam trap</strong>.',
    '<strong>Broken by REPLAY</strong>: Trudy <strong>doesn’t need to decrypt anything</strong>. She records the encrypted bytes as they are and <strong>resends them later</strong>. Bob decrypts them, they check out, and he lets her in. <strong>Encrypting isn’t enough if the message is always the same.</strong>',
    '<strong>ap4.0</strong>: Bob sends a <strong>nonce R</strong>. A random number <strong>used only once</strong>. Alice must send back <span class="f">K(R)</span>. Bob decrypts it and checks that it is his R.',
    '<strong>Replay no longer works</strong>: what Trudy recorded answers an old R, and Bob <strong>sends a new R every time</strong>. The nonce proves that Alice is <strong>alive and answering NOW</strong>, not that someone recorded something earlier.',
    '<strong>ap5.0</strong>: the same idea without a shared secret. Alice <strong>signs the nonce with her private key</strong> and sends Bob her public one, which he uses to verify. Advantage: no key needs to be agreed on beforehand.',
    'But ap5.0 <strong>falls to MITM</strong> if Bob can’t confirm whose public key that is: Trudy claims to be Alice, <strong>signs R with her own private key</strong> and sends <strong>her own public key</strong> as if it were Alice’s. The signature checks out, and Bob believes her. <strong>The solution is certificates</strong>: that’s why asymmetric crypto <strong>always comes with a PKI</strong>.',
  ],
  done: '<strong>The moral of the ladder</strong>: every intuitive fix falls to a different attack. The two ideas that remain: <strong>(1) the nonce</strong>, which forces you to prove you are alive NOW and kills <strong>replay</strong>; <strong>(2) certificates</strong>, because without them the public key can be swapped and everything falls to <strong>MITM</strong>. Encryption, on its own, <strong>doesn’t authenticate</strong>.',
  idle: 'Press Play: you’ll see six attempts to authenticate Alice, and which one holds up.',
};

/* SVG geometry: three lifelines, Trudy between Alice and Bob (she sits on the wire) */
const W = 680;
const XA = 80;
const XT = 300;
const XB = 600;
const HEAD_Y = 26;
const Y_FIRST = 96;
const GAP = 42;
const H = 284;
/** time to draw one new message (ms) */
const MSG_MS = 750;

/** how many lines a step adds to the previous one (steps of the same version build on each other) */
function firstNew(i: number): number {
  if (i <= 0) return 0;
  const prev = STEPS[i - 1];
  const cur = STEPS[i];
  if (prev.ver !== cur.ver || prev.lines.length > cur.lines.length) return 0;
  return prev.lines.every((l, k) => l.text === cur.lines[k].text) ? prev.lines.length : 0;
}

@Component({
  selector: 'app-authproto-detail',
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

      <div class="panel">
        <div class="phead">
          <span class="ver">{{ cur().ver }}</span>
          <span class="idea">{{ word(cur().idea) }}</span>
          @if (index() >= 0) {
            <span class="chip badge" [class.ok]="!cur().broken" [class.dead]="cur().broken">
              {{ cur().broken ? t().broken + word(cur().attack ?? '') : t().resists }}
            </span>
          }
        </div>

        <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="t().diagram">
          <defs>
            <marker [attr.id]="mid + '-act'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" class="mk act" />
            </marker>
            <marker [attr.id]="mid + '-dead'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" class="mk dead" />
            </marker>
          </defs>

          @for (p of parties(); track p.id) {
            <g class="party" [attr.data-st]="p.st">
              <line class="life" [attr.x1]="p.x" [attr.y1]="headY + 14" [attr.x2]="p.x" [attr.y2]="h - 10" />
              <rect class="head-box" [attr.x]="p.x - 46" [attr.y]="headY - 14" width="92" height="28" rx="8" />
              <text class="p-name" [attr.x]="p.x" [attr.y]="headY + 4">{{ p.name }}</text>
              @if (p.sub) {
                <text class="p-sub" [attr.x]="p.x" [attr.y]="headY + 28">{{ p.sub }}</text>
              }
            </g>
          }

          @for (m of msgs(); track m.k) {
            <g class="msg" [attr.data-st]="m.st" [style.opacity]="m.p > 0 ? 1 : 0">
              @if (m.tap) {
                <line class="tap" [attr.x1]="xT" [attr.y1]="m.tapFrom" [attr.x2]="xT" [attr.y2]="m.tapFrom + (m.y - m.tapFrom) * m.p" />
                @if (m.p >= 1) { <circle class="tap-end" [attr.cx]="xT" [attr.cy]="m.y" r="4" /> }
                <text class="m-l end" [attr.x]="xT - 10" [attr.y]="m.y + 4">{{ m.text }}</text>
              } @else {
                <line
                  class="arrow"
                  [attr.x1]="m.x1"
                  [attr.y1]="m.y"
                  [attr.x2]="m.x1 + (m.x2 - m.x1) * m.p"
                  [attr.y2]="m.y"
                  [attr.marker-end]="m.p >= 1 && !m.reject ? 'url(#' + mid + '-' + m.st + ')' : null"
                />
                @if (m.p > 0 && m.p < 1) {
                  <rect class="chip" [attr.x]="m.x1 + (m.x2 - m.x1) * m.p - 7" [attr.y]="m.y - 5" width="14" height="10" rx="2" />
                }
                @if (m.reject && m.p >= 1) {
                  <path class="block" [attr.d]="'M' + (m.x2 - 6) + ' ' + (m.y - 6) + ' l12 12 m0 -12 l-12 12'" />
                }
                <text class="m-l" [attr.x]="(m.x1 + m.x2) / 2" [attr.y]="m.y - 7">{{ m.text }}</text>
              }
            </g>
          }

          @if (verdict(); as v) {
            <g class="verdict" [attr.data-st]="v.st">
              <rect [attr.x]="xB - v.w + 46" [attr.y]="v.y - 13" [attr.width]="v.w" height="24" rx="7" />
              <text [attr.x]="xB - v.w / 2 + 46" [attr.y]="v.y + 3">{{ v.text }}</text>
            </g>
          }
          @if (index() < 0) {
            <text class="empty" [attr.x]="w / 2" [attr.y]="yFirst + 8">{{ t().pressPlay }}</text>
          }
        </svg>
      </div>

      <div class="recap">
        <div class="rhead">{{ t().recapHead }}</div>
        @for (r of t().recap; track r[0]) {
          <div class="rrow" [class.ok]="r[0] === 'ap4.0'" [class.on]="cur().ver === r[0]">
            <span class="rv">{{ r[0] }}</span><span [innerHTML]="r[1]"></span><span class="rk" [class.g]="r[0] === 'ap4.0'">{{ r[2] }}</span>
          </div>
        }
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .panel { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .phead { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
    .ver { font-family: Consolas, monospace; font-weight: 800; font-size: 0.9rem; color: var(--text); background: var(--w-stage); border: 1px solid var(--st-idle-line); border-radius: 7px; padding: 3px 10px; }
    .idea { font-size: 0.78rem; color: var(--text); }
    .badge { margin-left: auto; }

    svg { display: block; width: 100%; height: auto; }
    .life { stroke: var(--st-idle-line); stroke-width: 1.5; stroke-dasharray: 3 4; }
    .head-box { fill: var(--w-stage); stroke: var(--st-idle-line); stroke-width: 1.5; transition: fill 0.2s, stroke 0.2s; }
    .party[data-st='dead'] .head-box { fill: var(--st-dead-bg); stroke: var(--st-dead); }
    .p-name { fill: var(--text); font-size: 12px; font-weight: 800; text-anchor: middle; }
    .p-sub { fill: var(--st-idle); font-size: 9.5px; font-weight: 700; text-anchor: middle; }
    .party[data-st='dead'] .p-sub { fill: var(--st-dead-fg); }

    .msg { transition: opacity 0.2s; }
    .arrow { stroke-width: 2; }
    .msg[data-st='act'] .arrow { stroke: var(--st-act); }
    .msg[data-st='dead'] .arrow { stroke: var(--st-dead); }
    .mk.act { fill: var(--st-act); }
    .mk.dead { fill: var(--st-dead); }
    .chip { fill: var(--w-card); stroke: var(--text); stroke-width: 1.2; }
    .msg[data-st='dead'] .chip { stroke: var(--st-dead); }
    .block { stroke: var(--st-ok); stroke-width: 3; stroke-linecap: round; }
    .tap { stroke: var(--st-dead); stroke-width: 1.5; stroke-dasharray: 3 3; }
    .tap-end { fill: var(--st-dead-bg); stroke: var(--st-dead); stroke-width: 1.5; }
    .m-l { fill: var(--text); font: 10.5px Consolas, monospace; text-anchor: middle; }
    .m-l.end { text-anchor: end; }
    .msg[data-st='dead'] .m-l { fill: var(--st-dead-fg); }

    .verdict rect { fill: var(--w-stage); stroke: var(--st-idle-line); stroke-width: 1.5; }
    .verdict text { fill: var(--text-dim); font-size: 10.5px; font-weight: 700; text-anchor: middle; }
    .verdict[data-st='dead'] rect { fill: var(--st-dead-bg); stroke: var(--st-dead); }
    .verdict[data-st='dead'] text { fill: var(--st-dead-fg); }
    .verdict[data-st='ok'] rect { fill: var(--st-ok-bg); stroke: var(--st-ok); }
    .verdict[data-st='ok'] text { fill: var(--st-ok-fg); }
    .empty { fill: var(--st-idle); font-size: 11px; font-style: italic; text-anchor: middle; }

    @media (max-width: 700px) {
      .m-l, .verdict text { font-size: 12px; }
    }
    @media (prefers-reduced-motion: reduce) {
      .msg, .head-box { transition: none; }
    }

    .recap { margin-top: 12px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; }
    .rhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 8px; }
    .rrow { display: grid; grid-template-columns: 0.5fr 1.2fr 1.3fr; gap: 8px; font-size: 0.68rem; padding: 6px 8px; border-radius: 6px; align-items: center; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; color: var(--text); opacity: 0.55; transition: opacity 0.3s, border-color 0.3s; }
    .rrow.on { opacity: 1; border-color: var(--st-dead); background: var(--st-dead-bg); }
    .rrow.ok.on { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .rv { font-family: Consolas, monospace; font-weight: 800; color: var(--text); }
    .rk { color: var(--st-dead-fg); } .rk.g { color: var(--st-ok-fg); font-weight: 700; }
    .rrow ::ng-deep b { color: var(--text); }

    @media (max-width: 700px) { .rrow { grid-template-columns: 0.6fr 1fr; } .rrow span:last-child { grid-column: 1 / -1; } }
    /* on a phone the diagram keeps a readable size and its box scrolls sideways */
    @media (max-width: 720px) {
      .panel { overflow-x: auto; }
      svg { min-width: 560px; }
    }
  `,
})
export class AuthprotoDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;

  readonly w = W;
  readonly h = H;
  readonly xT = XT;
  readonly xB = XB;
  readonly headY = HEAD_Y;
  readonly yFirst = Y_FIRST;
  /** the arrow markers need document-wide ids */
  readonly mid = 'ap-' + Math.random().toString(36).slice(2, 8);

  protected stepCount(): number {
    return STEPS.length;
  }
  /** one beat per new message, so a step with three messages draws them one after another */
  protected override stepTravel(i: number): number {
    return Math.max(1, STEPS[i].lines.length - firstNew(i)) * MSG_MS;
  }
  protected override stepDwell(): number {
    return 4000;
  }

  readonly cur = computed<AStep>(() => {
    const i = this.index();
    if (i < 0) return { ver: 'ap1.0', idea: 'presioná Play para empezar', lines: [], broken: false, verdict: 'accepts', msg: '' };
    return STEPS[Math.min(i, STEPS.length - 1)];
  });

  word(s: string): string {
    return this.t().words[s] ?? s;
  }

  readonly attacking = computed(() => this.cur().lines.some((l) => l.evil));

  readonly parties = computed(() => {
    const evil = this.attacking();
    return [
      { id: 'A', name: 'Alice', x: XA, st: 'idle', sub: '' },
      { id: 'T', name: 'Trudy', x: XT, st: evil ? 'dead' : 'idle', sub: this.index() >= 0 ? this.t().trudySt[evil ? 'dead' : 'idle'] : '' },
      { id: 'B', name: 'Bob', x: XB, st: 'idle', sub: '' },
    ];
  });

  /** the messages of the step: the ones carried over are drawn whole, the new ones one by one */
  readonly msgs = computed(() => {
    const i = this.index();
    if (i < 0) return [];
    const step = this.cur();
    const from = this.finished() ? step.lines.length : firstNew(i);
    const fresh = step.lines.length - from;
    const pr = this.finished() ? 1 : this.progress();
    return step.lines.map((l, k) => {
      const p = k < from ? 1 : Math.min(1, Math.max(0, pr * fresh - (k - from)));
      const y = Y_FIRST + k * GAP;
      const x1 = l.who === 'A' ? XA : l.who === 'B' ? XB : XT;
      const x2 = l.kind === 'caught' ? XT : l.who === 'B' ? XA : XB;
      return {
        k,
        y,
        x1,
        x2,
        p,
        st: l.evil ? 'dead' : 'act',
        tap: l.kind === 'tap',
        tapFrom: y - GAP,
        reject: l.kind === 'reject',
        text: this.word(l.text),
      };
    });
  });

  /** Bob's conclusion, once the last message of the step has arrived */
  readonly verdict = computed(() => {
    const i = this.index();
    if (i < 0) return null;
    const step = this.cur();
    const ms = this.msgs();
    if (ms.length && ms[ms.length - 1].p < 1) return null;
    const text = this.t().verdicts[step.verdict];
    const st = step.verdict === 'fooled' ? 'dead' : step.verdict === 'accepts' ? 'idle' : 'ok';
    return { text, st, y: Y_FIRST + step.lines.length * GAP - 4, w: Math.max(92, text.length * 6.4 + 22) };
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
