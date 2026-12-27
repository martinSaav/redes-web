import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';

/* CDMA (Kurose 8ª ed., §7.2.1, Figs. 7.5 y 7.6, ecuaciones 7.1–7.3).
   Mismos códigos del libro, M = 8. Los bits de datos se pueden cambiar con click
   y todo se recalcula: codificación, suma en el canal y decodificación. */

const M = 8;
const C1 = [1, 1, 1, -1, 1, -1, -1, -1];
const C2 = [1, -1, 1, 1, 1, -1, 1, 1];

const ES = {
  title: 'CDMA: codificar, sumar en el canal y decodificar (Figs. 7.5–7.6)',
  caption: 'Click en los bits de datos para cambiarlos. Todo se recalcula con las ecuaciones del libro.',
  mode: 'Emisores',
  rxCode: 'Código del receptor',
  right: 'correcto',
  wrong: 'incorrecto',
  one: '1 emisor (Fig. 7.5)',
  two: '2 emisores (Fig. 7.6)',
  sender: 'Emisor',
  code: 'código',
  data: 'datos',
  chSum: 'Canal: las señales se SUMAN. Z* = Z¹ + Z²',
  chOne: 'Canal: pasa Z¹ tal cual',
  rxHead: 'Receptor: decodifica con',
  codes: 'códigos',
  orthogonal: 'ortogonales',
  oneText: '<strong>Un solo emisor</strong>: cada bit de datos (representando el 0 como −1) se multiplica por el código de <strong>M = 8 chips</strong>. Por eso se habla de <strong>tasa de chipping</strong>, 8 veces más rápida que la de datos. El receptor multiplica lo que llega por el <strong>mismo código</strong>, suma y divide por M: como c·c = 1 en cada chip, la suma da exactamente ±8 y recupera el bit. Cambiá los bits y pasá a <strong>2 emisores</strong>.',
  twoText: (sup: string, other: number) =>
    `<strong>Dos emisores a la vez, en la misma frecuencia</strong>: en el canal las señales <strong>se suman</strong> (por eso aparecen 0 y ±2). Aun así, el receptor que decodifica con c${sup} recupera <strong>solo</strong> los datos de ese emisor: la contribución del emisor ${other} se cancela, porque los códigos son <strong>ortogonales</strong> (c¹·c² = 0). Probá cambiar los bits del emisor ${other}: el resultado no se mueve. Es como la fiesta donde cada pareja habla en otro idioma: entendés solo la conversación en el tuyo.`,
};

const EN: typeof ES = {
  title: 'CDMA: encode, add up in the channel and decode (Figs. 7.5–7.6)',
  caption: 'Click on the data bits to change them. Everything is recomputed with the book’s equations.',
  mode: 'Senders',
  rxCode: 'Receiver code',
  right: 'correct',
  wrong: 'wrong',
  one: '1 sender (Fig. 7.5)',
  two: '2 senders (Fig. 7.6)',
  sender: 'Sender',
  code: 'code',
  data: 'data',
  chSum: 'Channel: the signals ADD UP. Z* = Z¹ + Z²',
  chOne: 'Channel: Z¹ goes through as is',
  rxHead: 'Receiver: decodes with',
  codes: 'the codes are',
  orthogonal: 'orthogonal',
  oneText: '<strong>A single sender</strong>: each data bit (representing 0 as −1) is multiplied by the code of <strong>M = 8 chips</strong>. That’s why we talk about a <strong>chipping rate</strong>, 8 times faster than the data rate. The receiver multiplies what arrives by the <strong>same code</strong>, adds up and divides by M: since c·c = 1 on every chip, the sum is exactly ±8 and the bit is recovered. Change the bits and switch to <strong>2 senders</strong>.',
  twoText: (sup, other) =>
    `<strong>Two senders at once, on the same frequency</strong>: in the channel the signals <strong>add up</strong> (that’s why 0 and ±2 show up). Even so, the receiver decoding with c${sup} recovers <strong>only</strong> that sender’s data: sender ${other}’s contribution cancels out, because the codes are <strong>orthogonal</strong> (c¹·c² = 0). Try changing sender ${other}’s bits: the result doesn’t move. It’s like the party where each couple speaks a different language: you only understand the conversation in yours.`,
};

@Component({
  selector: 'app-cdma-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="seg" role="group" [attr.aria-label]="t().mode">
          <button type="button" [class.on]="two() === false" [attr.aria-pressed]="two() === false" (click)="two.set(false); rx.set(1)">{{ t().one }}</button>
          <button type="button" [class.on]="two()" [attr.aria-pressed]="two()" (click)="two.set(true)">{{ t().two }}</button>
        </div>
      </div>

      <div class="grid">
        <!-- EMISOR 1 -->
        <div class="blk">
          <div class="bh s1">{{ t().sender }} 1 · {{ t().code }} c¹ = ({{ c1.join(', ') }})</div>
          <div class="row">
            <span class="rl">{{ t().data }} dᵢ</span>
            @for (slot of [0, 1]; track slot) {
              <button type="button" class="data" [class.neg]="b1()[slot] < 0" (click)="flip(1, slot)">
                d{{ slot === 0 ? '₁' : '₀' }} = {{ b1()[slot] }}
              </button>
            }
          </div>
          <div class="row">
            <span class="rl">{{ t().code }} c¹</span>
            @for (slot of [0, 1]; track slot) {
              <span class="chips">@for (v of c1; track $index) { <i [class]="cls(v)">{{ v }}</i> }</span>
            }
          </div>
          <div class="row">
            <span class="rl">Z¹ = d·c¹</span>
            @for (slot of [0, 1]; track slot) {
              <span class="chips">@for (v of z1()[slot]; track $index) { <i [class]="cls(v)">{{ v }}</i> }</span>
            }
          </div>
        </div>

        @if (two()) {
          <div class="blk">
            <div class="bh s2">{{ t().sender }} 2 · {{ t().code }} c² = ({{ c2.join(', ') }})</div>
            <div class="row">
              <span class="rl">{{ t().data }} dᵢ</span>
              @for (slot of [0, 1]; track slot) {
                <button type="button" class="data" [class.neg]="b2()[slot] < 0" (click)="flip(2, slot)">
                  d{{ slot === 0 ? '₁' : '₀' }} = {{ b2()[slot] }}
                </button>
              }
            </div>
            <div class="row">
              <span class="rl">Z² = d·c²</span>
              @for (slot of [0, 1]; track slot) {
                <span class="chips">@for (v of z2()[slot]; track $index) { <i [class]="cls(v)">{{ v }}</i> }</span>
              }
            </div>
          </div>
        }

        <!-- CANAL -->
        <div class="blk ch">
          <div class="bh">{{ two() ? t().chSum : t().chOne }}</div>
          <div class="row">
            <span class="rl">Z*</span>
            @for (slot of [0, 1]; track slot) {
              <span class="chips">@for (v of zs()[slot]; track $index) { <i [class]="cls(v)">{{ v }}</i> }</span>
            }
          </div>
          <div class="slots"><span></span><span>slot 1</span><span>slot 0</span></div>
        </div>

        <!-- RECEPTOR -->
        <div class="blk rx">
          <div class="bh">
            {{ t().rxHead }}
            @if (two()) {
              <span class="seg" role="group" [attr.aria-label]="t().rxCode">
                <button type="button" [class.on]="rx() === 1" [attr.aria-pressed]="rx() === 1" (click)="rx.set(1)">c¹</button>
                <button type="button" [class.on]="rx() === 2" [attr.aria-pressed]="rx() === 2" (click)="rx.set(2)">c²</button>
              </span>
            } @else { <b>c¹</b> }
          </div>
          <div class="row">
            <span class="rl">Z*·c</span>
            @for (slot of [0, 1]; track slot) {
              <span class="chips">@for (v of prod()[slot]; track $index) { <i [class]="cls(v)">{{ v }}</i> }</span>
            }
          </div>
          <div class="row">
            <span class="rl">Σ / M</span>
            @for (slot of [0, 1]; track slot) {
              <span class="res" [class.ok]="dec()[slot] === sent()[slot]">
                {{ sum()[slot] }} / 8 = <b>{{ dec()[slot] }}</b>
                <small>{{ dec()[slot] === sent()[slot] ? t().right : t().wrong }}</small>
              </span>
            }
          </div>
        </div>
      </div>

      <div class="eqs">
        <span class="eq"><b>(7.1)</b> Z<sub>i,m</sub> = d<sub>i</sub> · c<sub>m</sub></span>
        <span class="eq"><b>(7.3)</b> d<sub>i</sub> = (1/M) · Σ<sub>m</sub> Z*<sub>i,m</sub> · c<sub>m</sub></span>
        @if (two()) {
          <span class="eq orth">c¹ · c² = {{ dot }} → {{ t().codes }} <b>{{ t().orthogonal }}</b></span>
        }
      </div>

      <div class="status" [innerHTML]="explain()"></div>
    </div>
  `,
  styles: `
    .grid { display: flex; flex-direction: column; gap: 8px; }
    .blk { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 9px 10px; }
    .bh { font-size: 0.74rem; font-weight: 700; color: var(--text); margin-bottom: 7px; font-family: Consolas, monospace; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .bh .seg button { padding: 1px 8px; font-family: Consolas, monospace; }
    .row { display: grid; grid-template-columns: 74px 1fr 1fr; gap: 8px; align-items: center; margin-bottom: 4px; }
    .rl { font-size: 0.66rem; color: var(--text-dim); font-family: Consolas, monospace; }
    .chips { display: grid; grid-template-columns: repeat(8, 1fr); gap: 2px; }
    .chips i { font-style: normal; text-align: center; font-family: Consolas, monospace; font-size: 0.66rem; font-weight: 700; padding: 3px 0; border-radius: 3px; }
    /* chip values are signs, written as numbers: no colour, only weight */
    .p, .p2 { background: var(--w-stage); color: var(--text); }
    .n, .n2 { background: var(--w-stage); color: var(--text-dim); }
    .z { background: var(--w-stage); color: var(--st-idle); }
    .p2, .n2 { box-shadow: inset 0 0 0 1px var(--st-idle-line); }
    .data { font-family: Consolas, monospace; font-weight: 800; font-size: 0.74rem; padding: 6px 4px; border-radius: 6px; cursor: pointer; background: var(--w-stage); color: var(--text); border: 1px solid var(--st-idle-line); }
    .data.neg { color: var(--text-dim); }
    .data:hover { border-color: var(--st-act); }
    .slots { display: grid; grid-template-columns: 74px 1fr 1fr; gap: 8px; font-size: 0.62rem; color: var(--st-idle); text-align: center; }
    .res { font-family: Consolas, monospace; font-size: 0.74rem; text-align: center; padding: 5px; border-radius: 6px; background: var(--st-dead-bg); color: var(--st-dead-fg); border: 1px solid var(--st-dead); }
    .res.ok { background: var(--st-ok-bg); color: var(--st-ok-fg); border-color: var(--st-ok); }
    .res small { font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; font-size: 0.56rem; margin-left: 4px; }
    .res b { font-size: 0.86rem; }

    .eqs { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; font-size: 0.78rem; color: var(--text); }
    .eq { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 6px; padding: 3px 9px; font-family: Consolas, monospace; color: var(--text); }
    .eq b { color: var(--text-dim); }
    .eq.orth { color: var(--st-ok-fg); border-color: var(--st-ok); }

    /* on a phone the names go on top, and the two slots keep their columns */
    @media (max-width: 640px) {
      .row, .slots { grid-template-columns: 1fr 1fr; gap: 3px 8px; }
      .rl { grid-column: 1 / -1; }
      .slots span:first-child { display: none; }
      .chips { gap: 1px; }
      .chips i { font-size: 0.62rem; }
      .res small { display: block; margin: 0; }
    }
  `,
})
export class CdmaDetail {
  readonly t = injectText(ES, EN);
  readonly c1 = C1;
  readonly c2 = C2;
  readonly dot = C1.reduce((s, v, i) => s + v * C2[i], 0);

  readonly two = signal(false);
  readonly rx = signal<1 | 2>(1);
  /** [d₁, d₀] (slot 1 primero, como en el libro) */
  readonly b1 = signal<number[]>([-1, 1]);
  readonly b2 = signal<number[]>([1, 1]);

  flip(who: 1 | 2, slot: number): void {
    const s = who === 1 ? this.b1 : this.b2;
    s.update((b) => b.map((v, i) => (i === slot ? -v : v)));
  }

  private enc(bits: number[], code: number[]): number[][] {
    return bits.map((d) => code.map((c) => d * c));
  }

  readonly z1 = computed(() => this.enc(this.b1(), C1));
  readonly z2 = computed(() => this.enc(this.b2(), C2));
  readonly zs = computed(() =>
    this.two() ? this.z1().map((slot, i) => slot.map((v, m) => v + this.z2()[i][m])) : this.z1(),
  );
  private readonly code = computed(() => (this.rx() === 1 ? C1 : C2));
  readonly prod = computed(() => this.zs().map((slot) => slot.map((v, m) => v * this.code()[m])));
  readonly sum = computed(() => this.prod().map((slot) => slot.reduce((a, b) => a + b, 0)));
  readonly dec = computed(() => this.sum().map((s) => s / M));
  /** lo que efectivamente mandó el emisor que estamos decodificando */
  readonly sent = computed(() => (this.rx() === 1 ? this.b1() : this.b2()));

  cls(v: number): string {
    if (v === 0) return 'z';
    if (Math.abs(v) >= 2) return v > 0 ? 'p2' : 'n2';
    return v > 0 ? 'p' : 'n';
  }

  readonly explain = computed(() => {
    const t = this.t();
    if (!this.two()) return t.oneText;
    return t.twoText(this.rx() === 1 ? '¹' : '²', this.rx() === 1 ? 2 : 1);
  });
}
