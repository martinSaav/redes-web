import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { Icon } from '../kit/icon';

interface DivRow {
  bits: (0 | 1 | null)[]; // null = celda vacía (antes del alineamiento de G)
  kind: 'dividend' | 'xor' | 'down';
  pos: number; // posición donde se alinea G (para xor)
  hiFrom: number; // rango resaltado
  hiTo: number;
}

type ErrCode = 'noD' | 'shortG' | 'gLead' | 'gTail';

const ES = {
  title: 'CRC: división polinómica módulo 2 (paso a paso)',
  caption: 'El emisor elige R tal que <code>D·2ʳ XOR R</code> sea divisible por G. En módulo 2, restar = XOR.',
  dataD: 'Datos D',
  genG: 'Generador G',
  crcBits: 'bits de CRC',
  errs: {
    noD: 'Ingresá los bits de datos D (solo 0 y 1).',
    shortG: 'El generador G debe tener al menos 2 bits.',
    gLead: 'G debe empezar en 1 (el bit más significativo).',
    gTail: 'G debe terminar en 1: si termina en 0, se le escapan errores de un solo bit.',
  } as Record<ErrCode, string>,
  divisionOf: 'División de',
  by: 'por',
  all: 'todo',
  back: 'Paso anterior',
  fwd: 'Paso siguiente',
  presetsLabel: 'Ejemplos',
  xorAt: (p: number) => `⊕ G en pos ${p}`,
  bringDown: 'bit 0 → bajo',
  remainder: 'Resto R (CRC):',
  transmitted: 'Se transmite D·2ʳ XOR R:',
  flipHint: 'Click para invertir este bit (meter un error)',
  rxHead: 'Receptor: divide lo recibido por G',
  received: 'recibido',
  waiting: 'Todavía no hay nada para dividir: falta R.',
  rest: 'resto',
  ok: 'resto 0 → sin errores detectados',
  undetected: 'resto 0 pese al error → <b>error NO detectado</b> (raro: el error coincide con un múltiplo de G)',
  detected: 'resto ≠ 0 → <b>¡ERROR DETECTADO!</b> El CRC hizo su trabajo.',
  clearErr: 'quitar errores',
  rxNote: 'Un CRC de r bits detecta <b>toda ráfaga de error de longitud ≤ r</b>. Ethernet usa CRC-32. Para engañarlo, invertí justo los bits donde caerían los 1 de G.',
  tip: 'Para el oral: R es el <b>resto</b> de dividir D·2ʳ por G en módulo 2 (sumas y restas son <b>XOR</b>, sin acarreo). El receptor divide lo recibido por G: <b>resto 0 → OK</b>, resto ≠ 0 → error. Se calcula en <b>hardware</b>, por eso es el estándar de la capa de enlace.',
};

const EN: typeof ES = {
  title: 'CRC: modulo-2 polynomial division (step by step)',
  caption: 'The sender picks R so that <code>D·2ʳ XOR R</code> is divisible by G. In modulo 2, subtracting = XOR.',
  dataD: 'Data D',
  genG: 'Generator G',
  crcBits: 'CRC bits',
  errs: {
    noD: 'Enter the data bits D (only 0 and 1).',
    shortG: 'The generator G must have at least 2 bits.',
    gLead: 'G must start with 1 (the most significant bit).',
    gTail: 'G must end in 1: if it ends in 0, it misses some single-bit errors.',
  },
  divisionOf: 'Dividing',
  by: 'by',
  all: 'all',
  back: 'Previous step',
  fwd: 'Next step',
  presetsLabel: 'Examples',
  xorAt: (p) => `⊕ G at pos ${p}`,
  bringDown: 'bit 0 → bring down',
  remainder: 'Remainder R (CRC):',
  transmitted: 'D·2ʳ XOR R is transmitted:',
  flipHint: 'Click to flip this bit (inject an error)',
  rxHead: 'Receiver: divides what it received by G',
  received: 'received',
  waiting: 'Nothing to divide yet: R is missing.',
  rest: 'remainder',
  ok: 'remainder 0 → no errors detected',
  undetected: 'remainder 0 despite the error → <b>error NOT detected</b> (rare: the error matches a multiple of G)',
  detected: 'remainder ≠ 0 → <b>ERROR DETECTED!</b> The CRC did its job.',
  clearErr: 'clear errors',
  rxNote: 'An r-bit CRC detects <b>every error burst of length ≤ r</b>. Ethernet uses CRC-32. To fool it, flip exactly the bits where the 1s of G would fall.',
  tip: 'For the oral exam: R is the <b>remainder</b> of dividing D·2ʳ by G in modulo 2 (additions and subtractions are <b>XOR</b>, no carries). The receiver divides what it received by G: <b>remainder 0 → OK</b>, remainder ≠ 0 → error. It is computed in <b>hardware</b>, which is why it is the link-layer standard.',
};

@Component({
  selector: 'app-crc-detail',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption" [innerHTML]="t().caption"></div>
        </div>
      </div>

      <div class="ctlbar">
        <label class="fld">
          <span>{{ t().dataD }}</span>
          <input class="bitin" [value]="dInput()" (input)="onD($event)" spellcheck="false" maxlength="14" />
        </label>
        <label class="fld">
          <span>{{ t().genG }} <small>(r = {{ r() }} {{ t().crcBits }})</small></span>
          <input class="bitin g" [value]="gInput()" (input)="onG($event)" spellcheck="false" maxlength="9" />
        </label>
        <div class="seg presets" role="group" [attr.aria-label]="t().presetsLabel">
          @for (p of presets; track p.d + p.g) {
            <button type="button" [class.on]="dInput() === p.d && gInput() === p.g" [attr.aria-pressed]="dInput() === p.d && gInput() === p.g" (click)="setPreset(p)">
              {{ p.d }} / {{ p.g }}
            </button>
          }
        </div>
      </div>

      @if (err(); as e) {
        <div class="alert">{{ t().errs[e] }}</div>
      } @else if (calc(); as c) {
        <div class="board">
          <div class="divpanel">
            <div class="dphead">
              {{ t().divisionOf }} <b class="d">D·2ʳ = {{ dStr() }}{{ zerosStr() }}</b> {{ t().by }} <b class="g">G = {{ gStr() }}</b>
              <span class="revctl">
                <button type="button" class="btn icon small" (click)="stepBack()" [disabled]="revealed() <= 0" [title]="t().back" [attr.aria-label]="t().back"><app-icon name="prev" /></button>
                <span class="rn">{{ Math.min(revealed(), c.rows.length) }}/{{ c.rows.length }}</span>
                <button type="button" class="btn icon small" (click)="stepFwd()" [disabled]="revealed() >= c.rows.length" [title]="t().fwd" [attr.aria-label]="t().fwd"><app-icon name="next" /></button>
                <button type="button" class="btn small" (click)="showAll(c.rows.length)">{{ t().all }}</button>
              </span>
            </div>

            <div class="grid" [style.--cols]="c.width">
              @for (row of visibleRows(c); track $index; let last = $last) {
                <div class="drow" [class]="row.kind">
                  @for (b of row.bits; track $index; let j = $index) {
                    <span class="bit"
                          [class.empty]="b === null"
                          [class.hi]="j >= row.hiFrom && j <= row.hiTo && row.kind === 'xor'"
                          [class.rem]="last && j >= c.width - r() && lastVisibleRem(c)">
                      {{ b === null ? '' : b }}
                    </span>
                  }
                  @if (row.kind === 'xor') { <span class="rlab">{{ t().xorAt(row.pos) }}</span> }
                  @if (row.kind === 'down') { <span class="rlab dim">{{ t().bringDown }}</span> }
                </div>
              }
            </div>

            <div class="result">
              <div class="rline">
                <span class="rk">{{ t().remainder }}</span>
                <span class="rv crc">{{ revealed() >= c.rows.length ? c.remStr : '…' }}</span>
              </div>
              <div class="rline">
                <span class="rk">{{ t().transmitted }}</span>
                <span class="rv">
                  @for (b of txWord(); track $index; let j = $index) {
                    <button type="button" class="txbit" [class.d]="j < dLen()" [class.crc]="j >= dLen()"
                            [class.flip]="errors().includes(j)" (click)="flip(j)" [disabled]="!lastVisibleRem(c)"
                            [title]="t().flipHint">{{ j < dLen() || lastVisibleRem(c) ? b : '?' }}</button>
                  }
                </span>
              </div>
            </div>
          </div>

          <div class="rxpanel" [class.ok]="lastVisibleRem(c) && rxOk()" [class.bad]="lastVisibleRem(c) && !rxOk()">
            <div class="rxhead">{{ t().rxHead }}</div>
            @if (!lastVisibleRem(c)) {
              <div class="rxword">{{ t().waiting }}</div>
            } @else if (errors().length === 0) {
              <div class="rxword">{{ t().received }} = {{ txStr() }}</div>
              <div class="rxrem">{{ t().rest }} = <b>{{ rxRem() }}</b></div>
              <div class="rxverdict ok">{{ t().ok }}</div>
            } @else {
              <div class="rxword">{{ t().received }} = <span [innerHTML]="txHtmlWithError()"></span></div>
              <div class="rxrem">{{ t().rest }} = <b>{{ rxRem() }}</b></div>
              @if (rxOk()) {
                <div class="rxverdict warn" [innerHTML]="t().undetected"></div>
              } @else {
                <div class="rxverdict bad" [innerHTML]="t().detected"></div>
              }
            }
            <button type="button" class="btn small clearerr" (click)="clearError()" [disabled]="errors().length === 0"><app-icon name="reset" /> {{ t().clearErr }}</button>
            <div class="rxnote" [innerHTML]="t().rxNote"></div>
          </div>
        </div>

        <div class="tip" [innerHTML]="t().tip"></div>
      }
    </div>
  `,
  styles: `
    .ctlbar { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; background: var(--panel-2); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; }
    .fld { display: flex; flex-direction: column; gap: 5px; }
    .fld > span { font-size: 0.68rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.03em; }
    .fld > span small { text-transform: none; color: var(--st-idle); }
    .bitin { background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 8px; padding: 8px 12px; color: var(--text); font-family: Consolas, monospace; font-size: 1.05rem; letter-spacing: 3px; width: 190px; }
    .bitin.g { width: 120px; }
    .bitin:focus { outline: none; border-color: var(--st-act); }
    .presets { align-self: flex-end; }
    .presets button { font-family: Consolas, monospace; font-size: 0.72rem; }

    .board { display: flex; gap: 12px; align-items: stretch; flex-wrap: wrap; }
    .divpanel { flex: 1; min-width: min(340px, 100%); max-width: 100%; box-sizing: border-box; overflow-x: auto; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .dphead { font-size: 0.82rem; color: var(--text); margin-bottom: 10px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .dphead b { color: var(--text); font-family: Consolas, monospace; }
    .revctl { margin-left: auto; display: flex; align-items: center; gap: 4px; }
    .rn { font-family: Consolas, monospace; font-size: 0.75rem; color: var(--text-dim); min-width: 34px; text-align: center; }

    .grid { display: flex; flex-direction: column; gap: 2px; font-family: Consolas, monospace; overflow-x: auto; padding-bottom: 4px; }
    .drow { display: flex; align-items: center; gap: 0; }
    .drow.xor, .drow.down { opacity: 0.95; }
    .bit { width: 22px; height: 24px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: 700; color: var(--text); }
    .drow.dividend .bit { color: var(--text); }
    .bit.empty { color: transparent; }
    /* the window being XORed right now; the final remainder is the CRC */
    .bit.hi { background: var(--st-act-bg); color: var(--st-act-fg); border-radius: 3px; }
    .bit.rem { background: var(--st-ok-bg); color: var(--st-ok-fg); border-radius: 3px; }
    .rlab { font-size: 0.62rem; color: var(--text-dim); margin-left: 8px; white-space: nowrap; }
    .rlab.dim { color: var(--st-idle); }

    .result { margin-top: 12px; border-top: 1px solid var(--w-line); padding-top: 10px; display: flex; flex-direction: column; gap: 8px; }
    .rline { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .rk { font-size: 0.78rem; color: var(--text-dim); }
    .rv { font-family: Consolas, monospace; font-size: 1rem; font-weight: 800; color: var(--text); letter-spacing: 2px; }
    .rv.crc { color: var(--st-ok-fg); }
    .txbit { background: transparent; border: none; font-family: Consolas, monospace; font-size: 1rem; font-weight: 800; cursor: pointer; padding: 2px 3px; border-radius: 4px; }
    .txbit.d { color: var(--text); } .txbit.crc { color: var(--st-ok-fg); }
    .txbit:enabled:hover { background: var(--w-line); }
    .txbit:disabled { cursor: default; }
    .txbit.flip { background: var(--st-dead); color: #0b1220; }

    .rxpanel { width: 300px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    .rxpanel.ok { border-color: var(--st-ok); } .rxpanel.bad { border-color: var(--st-dead); }
    .rxhead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); }
    .rxword { font-family: Consolas, monospace; font-size: 0.82rem; color: var(--text); letter-spacing: 1px; word-break: break-all; }
    .rxword ::ng-deep b.errbit { color: var(--st-dead-fg); background: var(--st-dead-bg); border-radius: 3px; padding: 0 2px; }
    .rxrem { font-family: Consolas, monospace; font-size: 0.9rem; color: var(--text); }
    .rxrem b { color: var(--text); }
    .rxverdict { font-size: 0.85rem; font-weight: 700; border-radius: 8px; padding: 8px 10px; }
    .rxverdict.ok { background: var(--st-ok-bg); color: var(--st-ok-fg); border: 1px solid var(--st-ok); }
    .rxverdict.bad { background: var(--st-dead-bg); color: var(--st-dead-fg); border: 1px dashed var(--st-dead); }
    /* an error the CRC cannot see: it passed, but it should not have */
    .rxverdict.warn { background: var(--st-wait-bg); color: var(--st-wait-fg); border: 1px dashed var(--st-wait); }
    .clearerr { align-self: flex-start; }
    .rxnote { font-size: 0.68rem; color: var(--text-dim); line-height: 1.5; margin-top: auto; }
    .rxnote ::ng-deep b { color: var(--text); }

    .tip { margin-top: 14px; background: var(--w-card); border-left: 3px solid var(--accent); border-radius: 0 8px 8px 0; padding: 10px 14px; font-size: 0.85rem; line-height: 1.55; }
    .tip ::ng-deep b { color: var(--text); }

    @media (max-width: 780px) { .rxpanel { width: 100%; } }
  `,
})
export class CrcDetail {
  readonly t = injectText(ES, EN);
  readonly Math = Math;
  readonly presets = [
    { d: '101110', g: '1001' },
    { d: '10011010', g: '1101' },
    { d: '110101111', g: '10011' },
  ];

  readonly dInput = signal('101110');
  readonly gInput = signal('1001');
  readonly revealed = signal(99); // por defecto: todo revelado
  /** the positions of the bits flipped on the way */
  readonly errors = signal<number[]>([]);

  onD(ev: Event): void {
    this.dInput.set(this.clean(ev));
    this.revealed.set(99);
    this.errors.set([]);
  }
  onG(ev: Event): void {
    this.gInput.set(this.clean(ev));
    this.revealed.set(99);
    this.errors.set([]);
  }
  setPreset(p: { d: string; g: string }): void {
    this.dInput.set(p.d);
    this.gInput.set(p.g);
    this.revealed.set(99);
    this.errors.set([]);
  }
  /** what the field has, without anything that isn't a bit: it is taken out of the field too */
  private clean(ev: Event): string {
    const el = ev.target as HTMLInputElement;
    const bits = el.value.replace(/[^01]/g, '');
    if (bits !== el.value) {
      const at = Math.max(0, (el.selectionStart ?? bits.length) - (el.value.length - bits.length));
      el.value = bits;
      el.setSelectionRange(at, at);
    }
    return bits;
  }

  readonly dBits = computed(() => this.dInput().split('').map((c) => (c === '1' ? 1 : 0) as 0 | 1));
  readonly gBits = computed(() => this.gInput().split('').map((c) => (c === '1' ? 1 : 0) as 0 | 1));
  readonly dLen = computed(() => this.dBits().length);
  readonly r = computed(() => Math.max(this.gBits().length - 1, 0));
  readonly dStr = computed(() => this.dInput());
  readonly gStr = computed(() => this.gInput());
  readonly zerosStr = computed(() => '0'.repeat(this.r()));

  readonly err = computed<ErrCode | null>(() => {
    if (this.dBits().length < 1) return 'noD';
    if (this.gBits().length < 2) return 'shortG';
    if (this.gBits()[0] !== 1) return 'gLead';
    if (this.gBits()[this.r()] !== 1) return 'gTail';
    return null;
  });

  /** división módulo 2 → filas + resto */
  readonly calc = computed(() => {
    if (this.err()) return null;
    const d = this.dBits();
    const g = this.gBits();
    const r = this.r();
    const width = d.length + r;
    const rem: (0 | 1)[] = [...d, ...Array(r).fill(0) as (0 | 1)[]];
    const rows: DivRow[] = [];
    // fila del dividendo
    rows.push({ bits: [...rem], kind: 'dividend', pos: -1, hiFrom: -1, hiTo: -1 });
    for (let i = 0; i < d.length; i++) {
      if (rem[i] === 1) {
        for (let j = 0; j <= r; j++) rem[i + j] = (rem[i + j] ^ g[j]) as 0 | 1;
        rows.push({ bits: [...rem], kind: 'xor', pos: i, hiFrom: i, hiTo: i + r });
      } else {
        rows.push({ bits: [...rem], kind: 'down', pos: i, hiFrom: -1, hiTo: -1 });
      }
    }
    const remBits = rem.slice(d.length); // últimos r bits = resto
    const remStr = remBits.join('');
    return { rows, width, remStr, remBits };
  });

  visibleRows(c: { rows: DivRow[] }): DivRow[] {
    return c.rows.slice(0, Math.min(this.revealed(), c.rows.length));
  }
  lastVisibleRem(c: { rows: DivRow[] }): boolean {
    return this.revealed() >= c.rows.length;
  }

  stepFwd(): void {
    const c = this.calc();
    if (!c) return;
    this.revealed.update((v) => Math.min(v >= 99 ? c.rows.length : v + 1, c.rows.length));
  }
  stepBack(): void {
    const c = this.calc();
    if (!c) return;
    this.revealed.update((v) => Math.max((v >= 99 ? c.rows.length : v) - 1, 0));
  }
  showAll(n: number): void {
    this.revealed.set(n);
  }

  // palabra transmitida = D + R
  readonly txWord = computed<(0 | 1)[]>(() => {
    const c = this.calc();
    if (!c) return [];
    return [...this.dBits(), ...c.remBits];
  });
  readonly txStr = computed(() => this.txWord().join(''));

  flip(j: number): void {
    this.errors.update((l) => (l.includes(j) ? l.filter((k) => k !== j) : [...l, j]));
  }
  clearError(): void {
    this.errors.set([]);
  }

  /** palabra recibida (con los bits invertidos en el camino) */
  private readonly rxWord = computed<(0 | 1)[]>(() => {
    return this.txWord().map((b, j) => (this.errors().includes(j) ? b ^ 1 : b) as 0 | 1);
  });

  /** resto de dividir lo recibido por G */
  readonly rxRem = computed(() => {
    const c = this.calc();
    if (!c) return '';
    const g = this.gBits();
    const r = this.r();
    const rem = [...this.rxWord()];
    for (let i = 0; i < rem.length - r; i++) {
      if (rem[i] === 1) for (let j = 0; j <= r; j++) rem[i + j] = (rem[i + j] ^ g[j]) as 0 | 1;
    }
    return rem.slice(rem.length - r).join('');
  });
  readonly rxOk = computed(() => /^0*$/.test(this.rxRem()));

  txHtmlWithError(): string {
    return this.rxWord()
      .map((b, j) => (this.errors().includes(j) ? '<b class="errbit">' + b + '</b>' : String(b)))
      .join('');
  }
}
