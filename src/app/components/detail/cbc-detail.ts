import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* Modos de operación de un cifrador de bloque: ECB (inseguro) vs CBC (encadenado con IV).
   El clásico "problema del pingüino": con ECB, bloques iguales → cifrados iguales. */

interface Blk { m: string; c: string; same?: boolean; }

/* m1 y m3 son el MISMO texto plano: ahí está la gracia */
const PLAIN = ['HOLA', 'BOB!', 'HOLA', 'CHAU'];

const ECB_C = ['9F2A61C8', 'C4710EB3', '9F2A61C8', 'E08D5A27']; // c1 === c3
const CBC_C = ['3B7E90D4', 'A105F26C', 'D9C41B8E', '62F1C735']; // todos distintos

interface Step {
  msg: string;
  upto: number;        // cuántos bloques cifrados mostrar
  hi?: number[];       // bloques resaltados
  leak?: boolean;      // marcar la filtración (ECB)
  showImg?: boolean;   // mostrar el panel de la imagen
  ivHi?: boolean;
  chain?: number;      // hasta qué bloque dibujar el encadenamiento
}

const ECB: Step[] = [
  {
    msg: 'Un cifrador de bloque (como <strong>AES</strong>) cifra de a <strong>bloques de tamaño fijo</strong>. El mensaje se parte: acá <strong>m1 y m3 son el MISMO texto</strong> ("HOLA"). Fijate qué pasa con ellos.',
    upto: 0, hi: [0, 2],
  },
  {
    msg: '<strong>ECB (Electronic Code Book)</strong> es lo más obvio: cifrar <strong>cada bloque por separado</strong> con la misma clave, sin relación entre ellos. <span class="f">c_i = K(m_i)</span>.',
    upto: 2,
  },
  {
    msg: 'Se cifran todos… y acá está el desastre: como m1 = m3 y la función es la misma, <strong>c1 y c3 salen IDÉNTICOS</strong>.',
    upto: 4, hi: [0, 2], leak: true,
  },
  {
    msg: '<strong>El problema</strong>: el atacante no descifra nada, pero <strong>ve la ESTRUCTURA</strong> del mensaje. Qué partes se repiten y dónde. Con una imagen se ve dramático: <strong>el pingüino sigue siendo reconocible</strong> aunque esté "cifrado".',
    upto: 4, hi: [0, 2], leak: true, showImg: true,
  },
];

const CBC: Step[] = [
  {
    msg: '<strong>CBC (Cipher Block Chaining)</strong> arregla esto <strong>encadenando</strong> los bloques. Arranca con un <strong>IV</strong> (vector de inicialización) <strong>aleatorio</strong>, que viaja <strong>en claro</strong> junto al mensaje.',
    upto: 0, ivHi: true,
  },
  {
    msg: 'El primer bloque se mezcla con el IV antes de cifrar: <span class="f">c1 = K(m1 ⊕ IV)</span>. El <strong>⊕ es XOR</strong>.',
    upto: 1, chain: 0, ivHi: true,
  },
  {
    msg: 'Y de ahí en más, <strong>cada bloque se mezcla con el CIFRADO ANTERIOR</strong>: <span class="f">c_i = K(m_i ⊕ c_(i−1))</span>. Por eso se llama "encadenado": cada eslabón depende del previo.',
    upto: 2, chain: 1,
  },
  {
    msg: 'Llegamos a m3, que <strong>sigue siendo "HOLA" igual que m1</strong>… pero ahora se mezcla con c2, que es distinto del IV. Resultado: <strong>c3 ≠ c1</strong>. <strong>La repetición desapareció.</strong>',
    upto: 3, chain: 2, hi: [0, 2],
  },
  {
    msg: 'Todos los bloques cifrados son <strong>distintos entre sí</strong> aunque el texto plano se repita. Ahora la imagen sí parece <strong>ruido puro</strong>.',
    upto: 4, chain: 3, showImg: true,
  },
  {
    msg: 'Un beneficio extra: como el IV es <strong>aleatorio por mensaje</strong>, <strong>cifrar dos veces el mismo texto da resultados distintos</strong>. El atacante no puede ni saber si repetiste el mensaje.',
    upto: 4, chain: 3, showImg: true, ivHi: true,
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Modos de cifrado: ECB (roto) vs CBC (encadenado)',
  caption: 'Por qué cifrar bloque por bloque filtra información: el problema del pingüino.',
  iv: 'IV aleatorio (viaja en claro)',
  plain: 'texto plano',
  cipher: 'cifrado',
  chainNote: '↩ cada bloque se mezcla (XOR) con el <b>cifrado anterior</b>, o con el <b>IV</b> el primero',
  leak: '<b>c1 = c3</b> → bloques iguales producen cifrados iguales → <b>se filtra la estructura</b>',
  imgHead: 'La imagen "cifrada"',
  ecbImg: 'ECB: el dibujo se sigue viendo. No cifra la estructura.',
  cbcImg: 'CBC: ruido. No se distingue nada del original.',
  warn: '<b>Regla de oro:</b> <b>NUNCA reusar un IV con la misma clave.</b> Si el IV se repite, vuelven a aparecer los patrones y el cifrado se vuelve atacable. Es exactamente <b>lo que rompió a WEP</b> (IV de 24 bits que se repetía a las pocas horas).',
  ecbSteps: ECB.map((s) => s.msg),
  cbcSteps: CBC.map((s) => s.msg),
  ecbDone: '<strong>ECB no se usa nunca en serio.</strong> Cifra cada bloque aislado, así que <strong>patrones del texto plano sobreviven al cifrado</strong>. Pasá a <strong>CBC</strong> para ver el arreglo.',
  cbcDone: '<strong>CBC</strong>: encadenar cada bloque con el cifrado anterior (y arrancar con un <strong>IV aleatorio</strong>) hace que bloques repetidos den cifrados distintos, y que el mismo mensaje cifrado dos veces se vea diferente. Es el modo que vas a nombrar si te preguntan por AES en la práctica.',
  idle: 'Presioná Reproducir. Mirá primero ECB (y su falla), después CBC.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Cipher modes: ECB (broken) vs CBC (chained)',
  caption: 'Why encrypting block by block leaks information: the penguin problem.',
  iv: 'random IV (travels in the clear)',
  plain: 'plaintext',
  cipher: 'ciphertext',
  chainNote: '↩ each block is mixed (XOR) with the <b>previous ciphertext</b>, or with the <b>IV</b> for the first one',
  leak: '<b>c1 = c3</b> → equal blocks produce equal ciphertexts → <b>the structure leaks</b>',
  imgHead: 'The "encrypted" image',
  ecbImg: 'ECB: the drawing is still visible. It doesn’t encrypt the structure.',
  cbcImg: 'CBC: noise. Nothing of the original can be made out.',
  warn: '<b>Golden rule:</b> <b>NEVER reuse an IV with the same key.</b> If the IV repeats, the patterns come back and the encryption becomes attackable. It is exactly <b>what broke WEP</b> (a 24-bit IV that repeated after a few hours).',
  ecbSteps: [
    'A block cipher (like <strong>AES</strong>) encrypts in <strong>fixed-size blocks</strong>. The message is split up: here <strong>m1 and m3 are the SAME text</strong> ("HOLA"). Watch what happens to them.',
    '<strong>ECB (Electronic Code Book)</strong> is the most obvious thing: encrypt <strong>each block separately</strong> with the same key, with no relation between them. <span class="f">c_i = K(m_i)</span>.',
    'Everything gets encrypted… and here is the disaster: since m1 = m3 and the function is the same, <strong>c1 and c3 come out IDENTICAL</strong>.',
    '<strong>The problem</strong>: the attacker decrypts nothing, but <strong>sees the STRUCTURE</strong> of the message, which parts repeat and where. With an image it’s dramatic: <strong>the penguin is still recognizable</strong> even though it is "encrypted".',
  ],
  cbcSteps: [
    '<strong>CBC (Cipher Block Chaining)</strong> fixes this by <strong>chaining</strong> the blocks. It starts with a <strong>random</strong> <strong>IV</strong> (initialization vector), which travels <strong>in the clear</strong> along with the message.',
    'The first block is mixed with the IV before encrypting: <span class="f">c1 = K(m1 ⊕ IV)</span>. The <strong>⊕ is XOR</strong>.',
    'And from then on, <strong>each block is mixed with the PREVIOUS CIPHERTEXT</strong>: <span class="f">c_i = K(m_i ⊕ c_(i−1))</span>. That’s why it’s called "chaining": each link depends on the previous one.',
    'We reach m3, which <strong>is still "HOLA" just like m1</strong>… but now it is mixed with c2, which is different from the IV. Result: <strong>c3 ≠ c1</strong>. <strong>The repetition is gone.</strong>',
    'All the ciphertext blocks are <strong>different from each other</strong> even though the plaintext repeats. Now the image really does look like <strong>pure noise</strong>.',
    'An extra benefit: since the IV is <strong>random per message</strong>, <strong>encrypting the same text twice gives different results</strong>. The attacker can’t even tell whether you repeated the message.',
  ],
  ecbDone: '<strong>ECB is never used for real.</strong> It encrypts each block in isolation, so <strong>plaintext patterns survive the encryption</strong>. Switch to <strong>CBC</strong> to see the fix.',
  cbcDone: '<strong>CBC</strong>: chaining each block with the previous ciphertext (and starting with a <strong>random IV</strong>) makes repeated blocks give different ciphertexts, and makes the same message encrypted twice look different. It is the mode you’ll name if they ask about AES in practice.',
  idle: 'Press Play. Look at ECB first (and its flaw), then CBC.',
};

@Component({
  selector: 'app-cbc-detail',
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
            <button type="button" [class.on]="mode() === 'ecb'" [attr.aria-pressed]="mode() === 'ecb'" (click)="setMode('ecb')">ECB</button>
            <button type="button" [class.on]="mode() === 'cbc'" [attr.aria-pressed]="mode() === 'cbc'" (click)="setMode('cbc')">CBC</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="diagram">
          @if (mode() === 'cbc') {
            <div class="ivrow">
              <span class="iv" [class.hi]="ivHi()">{{ t().iv }}</span>
            </div>
          }

          <div class="row lbl"><span class="rl">{{ t().plain }}</span></div>
          <div class="row">
            @for (b of blocks; track $index; let i = $index) {
              <div class="blk plain" [class.hi]="isHi(i)">{{ b }}</div>
            }
          </div>

          <div class="row arrows">
            @for (b of blocks; track $index; let i = $index) {
              <div class="arrow">
                @if (mode() === 'cbc' && i <= chain()) { <span class="xor">⊕</span> }
                <span class="ar">↓</span>
                <span class="kk">K</span>
              </div>
            }
          </div>

          <div class="row lbl"><span class="rl">{{ t().cipher }}</span></div>
          <div class="row">
            @for (b of blocks; track $index; let i = $index) {
              <div class="blk cipher" [class.on]="i < upto()" [class.hi]="isHi(i)" [class.leak]="leakOn() && (i === 0 || i === 2)">
                {{ i < upto() ? cipherOf(i) : '····' }}
              </div>
            }
          </div>

          @if (mode() === 'cbc' && chain() >= 0) {
            <div class="chainnote" [innerHTML]="t().chainNote"></div>
          }
          @if (leakOn()) {
            <div class="alert leakmsg" [innerHTML]="t().leak"></div>
          }
        </div>

        @if (showImg()) {
          <div class="imgpanel">
            <div class="ihead">{{ t().imgHead }}</div>
            <div class="grid" [class.noise]="mode() === 'cbc'">
              @for (p of pixels; track $index) {
                <i [class.on]="mode() === 'ecb' ? p : noiseAt($index)"></i>
              }
            </div>
            <div class="inote" [class.bad]="mode() === 'ecb'">
              {{ mode() === 'ecb' ? t().ecbImg : t().cbcImg }}
            </div>
          </div>
        }
      </div>

      <div class="alert warn" [innerHTML]="t().warn"></div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" [bad]="mode() === 'ecb'" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: flex-start; }
    .diagram { flex: 1; min-width: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .ivrow { margin-bottom: 8px; }
    .iv { display: inline-block; font-family: Consolas, monospace; font-size: 0.66rem; font-weight: 700; color: var(--text); background: var(--w-stage); border: 1px solid var(--st-idle-line); border-radius: 6px; padding: 4px 10px; transition: box-shadow 0.3s, border-color 0.3s; }
    .iv.hi { border-color: var(--st-act); color: var(--st-act-fg); background: var(--st-act-bg); }

    .row { display: flex; gap: 6px; }
    .row.lbl { margin: 6px 0 3px; } .rl { font-size: 0.58rem; text-transform: uppercase; color: var(--st-idle); font-weight: 700; }
    .blk { flex: 1; min-width: 0; overflow-wrap: anywhere; text-align: center; font-family: Consolas, monospace; font-weight: 800; font-size: 0.8rem; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--w-line); transition: all 0.3s; }
    .blk.plain { background: var(--w-stage); color: var(--text); }
    /* not yet encrypted: idle; encrypted: plain text colour; the block the step is on: active; a repeated block that leaks: dead */
    .blk.cipher { background: var(--w-stage); color: var(--st-idle-line); }
    .blk.cipher.on { background: var(--w-stage); color: var(--text); border-color: var(--st-idle-line); }
    .blk.plain.hi, .blk.cipher.on.hi { border-color: var(--st-act); background: var(--st-act-bg); }
    .blk.cipher.on.leak { background: var(--st-dead-bg); color: var(--st-dead-fg); border-color: var(--st-dead); }

    .row.arrows { margin: 4px 0; }
    .arrow { flex: 1; display: flex; align-items: center; justify-content: center; gap: 3px; font-size: 0.7rem; color: var(--st-idle); }
    .xor { color: var(--text); font-weight: 800; font-size: 0.8rem; }
    .ar { color: var(--st-idle-line); }
    .kk { font-family: Consolas, monospace; font-size: 0.6rem; font-weight: 800; color: var(--text); background: var(--w-stage); border: 1px solid var(--st-idle-line); border-radius: 4px; padding: 0 4px; }

    .chainnote { margin-top: 9px; font-size: 0.64rem; color: var(--text-dim); } .chainnote ::ng-deep b { color: var(--text); }
    .leakmsg { display: block; margin-top: 9px; font-size: 0.68rem; font-weight: 400; padding: 6px 9px; }

    .imgpanel { width: 168px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .ihead { font-size: 0.66rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 7px; }
    .grid { display: grid; grid-template-columns: repeat(12, 1fr); gap: 1px; }
    .grid i { aspect-ratio: 1; background: var(--w-stage); border-radius: 1px; }
    .grid i.on { background: var(--text-dim); }
    .grid.noise i.on { background: var(--st-idle-line); }
    .inote { margin-top: 8px; font-size: 0.6rem; line-height: 1.35; color: var(--st-ok-fg); } .inote.bad { color: var(--st-dead-fg); }

    .warn { display: block; margin-top: 10px; font-size: 0.72rem; font-weight: 400; line-height: 1.5; color: var(--text); padding: 9px 11px; }
    .warn ::ng-deep b { color: var(--st-dead-fg); }

    @media (max-width: 760px) { .board { flex-direction: column; } .imgpanel { width: 100%; } .blk.cipher { font-size: 0.68rem; } }
  `,
})
export class CbcDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'ecb' | 'cbc'>('ecb');
  readonly steps = computed<Step[]>(() => (this.mode() === 'ecb' ? ECB : CBC));
  readonly blocks = PLAIN;

  /** patrón tipo "pingüino": 12x10, un dibujo simple reconocible */
  readonly pixels: boolean[] = (() => {
    const art = [
      '000011110000',
      '000111111000',
      '001101101100',
      '001111111100',
      '001111111100',
      '011111111110',
      '011100001110',
      '001111111100',
      '000110011000',
      '001100001100',
    ].join('');
    return art.split('').map((c) => c === '1');
  })();

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(): number {
    return 700;
  }
  protected override stepDwell(): number {
    return 4200;
  }

  setMode(m: 'ecb' | 'cbc'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private at(): Step | null {
    const i = this.index();
    if (i < 0) return null;
    const list = this.steps();
    if (this.finished()) return list[list.length - 1];
    return list[Math.min(i, list.length - 1)];
  }

  upto(): number {
    return this.at()?.upto ?? 0;
  }
  chain(): number {
    const c = this.at()?.chain;
    return c === undefined ? -1 : c;
  }
  isHi(i: number): boolean {
    return (this.at()?.hi ?? []).includes(i);
  }
  leakOn(): boolean {
    return !!this.at()?.leak;
  }
  showImg(): boolean {
    return !!this.at()?.showImg;
  }
  ivHi(): boolean {
    return !!this.at()?.ivHi;
  }

  cipherOf(i: number): string {
    return this.mode() === 'ecb' ? ECB_C[i] : CBC_C[i];
  }

  /** ruido fijo para la vista CBC: mezcla los bits de i para que no queden rayas */
  noiseAt(i: number): boolean {
    let x = i + 1;
    x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
    x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
    return ((x ^ (x >>> 15)) >>> 0) % 100 < 50;
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const ecb = this.mode() === 'ecb';
    if (this.finished()) return ecb ? t.ecbDone : t.cbcDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (ecb ? t.ecbSteps : t.cbcSteps)[i];
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
