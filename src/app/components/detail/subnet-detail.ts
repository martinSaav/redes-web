import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { Icon } from '../kit/icon';

interface Parsed {
  ok: boolean;
  a: number;
  b: number;
  c: number;
  d: number;
  prefix: number;
  netInt: number; // dirección de red base (host bits en 0)
  err?: ParseError;
}

type ParseError = 'format' | 'octet' | 'prefix';

interface SubnetRow {
  idx: number;
  netInt: number;
  bcInt: number;
  cidr: string;
  network: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
}

interface Bit {
  v: 0 | 1;
  region: 'net' | 'sub' | 'host';
}

const ES = {
  title: 'Subnetting interactivo: pedís N subredes, se pintan los bits',
  caption: 'Cuántos bits “pedís prestados” a la parte de host, y cómo queda cada subred.',
  base: 'Red base (CIDR)',
  wanted: 'Subredes que necesito',
  fewerNets: 'Menos subredes',
  moreNets: 'Más subredes',
  errs: {
    format: 'Formato inválido. Usá algo como 192.168.1.0/24',
    octet: 'Cada octeto debe estar entre 0 y 255.',
    prefix: 'El prefijo base debe estar entre /1 y /30.',
  } as Record<ParseError, string>,
  tooMany: (want: number, prefix: number, newPrefix: number) =>
    `No entran ${want} subredes en un /${prefix}: harían falta /${newPrefix} (más de 32 bits).`,
  borrowed: (n: number) => `<b>${n}</b> bit${n === 1 ? '' : 's'} prestado${n === 1 ? '' : 's'}`,
  subnets: (n: number, b: number) => `<b>${n}</b> ${n === 1 ? 'subred' : 'subredes'} (2<sup>${b}</sup>)`,
  hosts: (n: number) => `<b>${n}</b> hosts útiles c/u`,
  p2p: '<b>2</b> direcciones c/u, solo para enlaces <b>punto a punto</b>',
  block: (n: number) => `bloque de ${n} direcciones`,
  bitsOf: 'Bits de la subred',
  net: 'red',
  bc: 'broadcast',
  legNet: (n: number) => `red original (${n} bits)`,
  legSub: (n: number) => `subred (${n} prestado${n === 1 ? '' : 's'})`,
  legHost: (n: number) => `host (${n} bits)`,
  note: 'La <b>dirección de red</b> = host bits todos en <b>0</b>; el <b>broadcast</b> = host bits todos en <b>1</b>. Esos 2 no se asignan a máquinas → por eso “−2” en los hosts útiles.',
  subnetsOf: 'Subredes de',
  cols: ['#', 'red / CIDR', 'rango de hosts', 'broadcast'],
  more: (n: number) => `… y ${n} subredes más (mismo patrón)`,
  rowLabel: (i: number, net: string) => `Subred ${i}: ${net}`,
  tip: 'Para el oral: subnetting es <b>robar bits al host para crear jerarquía</b>. Cada bit prestado <b>duplica</b> la cantidad de subredes y <b>parte a la mitad</b> los hosts. El router usa <b>Longest Prefix Match</b>: gana la ruta con la máscara más larga (la más específica).',
};

const EN: typeof ES = {
  title: 'Interactive subnetting: ask for N subnets, the bits light up',
  caption: 'How many bits you “borrow” from the host part, and what each subnet looks like.',
  base: 'Base network (CIDR)',
  wanted: 'Subnets I need',
  fewerNets: 'Fewer subnets',
  moreNets: 'More subnets',
  errs: {
    format: 'Invalid format. Use something like 192.168.1.0/24',
    octet: 'Each octet must be between 0 and 255.',
    prefix: 'The base prefix must be between /1 and /30.',
  },
  tooMany: (want, prefix, newPrefix) =>
    `${want} subnets don’t fit in a /${prefix}: you would need a /${newPrefix} (more than 32 bits).`,
  borrowed: (n) => `<b>${n}</b> bit${n === 1 ? '' : 's'} borrowed`,
  subnets: (n, b) => `<b>${n}</b> subnet${n === 1 ? '' : 's'} (2<sup>${b}</sup>)`,
  hosts: (n) => `<b>${n}</b> usable hosts each`,
  p2p: '<b>2</b> addresses each, only for <b>point-to-point</b> links',
  block: (n) => `block of ${n} addresses`,
  bitsOf: 'Bits of subnet',
  net: 'network',
  bc: 'broadcast',
  legNet: (n) => `original network (${n} bits)`,
  legSub: (n) => `subnet (${n} borrowed)`,
  legHost: (n) => `host (${n} bits)`,
  note: 'The <b>network address</b> = host bits all <b>0</b>; the <b>broadcast</b> = host bits all <b>1</b>. Those 2 are not assigned to machines → hence the “−2” in usable hosts.',
  subnetsOf: 'Subnets of',
  cols: ['#', 'network / CIDR', 'host range', 'broadcast'],
  more: (n) => `… and ${n} more subnets (same pattern)`,
  rowLabel: (i, net) => `Subnet ${i}: ${net}`,
  tip: 'For the oral exam: subnetting is <b>stealing bits from the host to create hierarchy</b>. Each borrowed bit <b>doubles</b> the number of subnets and <b>halves</b> the hosts. The router uses <b>Longest Prefix Match</b>: the route with the longest mask (the most specific one) wins.',
};

@Component({
  selector: 'app-subnet-detail',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
      </div>

      <div class="ctlbar">
        <label class="fld">
          <span>{{ t().base }}</span>
          <input class="ipin" [value]="baseInput()" (input)="onBase($event)" spellcheck="false" />
        </label>
        <div class="seg presets" role="group" [attr.aria-label]="t().base">
          @for (p of presets; track p) {
            <button type="button" [class.on]="baseInput() === p" [attr.aria-pressed]="baseInput() === p" (click)="setBase(p)">{{ p }}</button>
          }
        </div>
        <div class="fld" role="group" [attr.aria-label]="t().wanted">
          <span>{{ t().wanted }}</span>
          <div class="stepper">
            <button type="button" class="btn icon small" (click)="bump(-1)" [title]="t().fewerNets" [attr.aria-label]="t().fewerNets"><app-icon name="minus" /></button>
            <span class="snum">{{ wanted() }}</span>
            <button type="button" class="btn icon small" (click)="bump(1)" [title]="t().moreNets" [attr.aria-label]="t().moreNets"><app-icon name="plus" /></button>
          </div>
        </div>
      </div>

      @if (parsed(); as base) {
        @if (!base.ok) {
          <div class="alert">{{ t().errs[base.err!] }}</div>
        } @else if (calc(); as c) {
          @if (!c.valid) {
            <div class="alert">{{ t().tooMany(c.want, c.prefix, c.newPrefix) }}</div>
          } @else {
            <div class="summary">
              <div class="pill">/{{ base.prefix }} → <b>/{{ c.newPrefix }}</b></div>
              <div class="pill" [innerHTML]="t().borrowed(c.borrowed)"></div>
              <div class="pill" [innerHTML]="t().subnets(c.count, c.borrowed)"></div>
              <div class="pill" [innerHTML]="c.newPrefix === 31 ? t().p2p : t().hosts(c.hosts >= 0 ? c.hosts : 0)"></div>
              <div class="pill dim">{{ t().block(c.block) }}</div>
            </div>

            <div class="board">
              <div class="bitpanel">
                <div class="bphead">{{ t().bitsOf }} <b>#{{ sel() }}</b> ({{ selRow(c)?.cidr }})</div>
                <div class="bitrow">
                  <span class="blab">{{ t().net }}</span>
                  <div class="bits">
                    @for (octet of netBits(base, c); track $index) {
                      <span class="octet">@for (bit of octet; track $index) {<span class="bit" [class]="bit.region">{{ bit.v }}</span>}</span>
                    }
                  </div>
                </div>
                <div class="bitrow">
                  <span class="blab">{{ t().bc }}</span>
                  <div class="bits">
                    @for (octet of bcBits(base, c); track $index) {
                      <span class="octet">@for (bit of octet; track $index) {<span class="bit" [class]="bit.region">{{ bit.v }}</span>}</span>
                    }
                  </div>
                </div>
                <div class="legend">
                  <span class="chip net">{{ t().legNet(base.prefix) }}</span>
                  <span class="chip act">{{ t().legSub(c.borrowed) }}</span>
                  <span class="chip">{{ t().legHost(32 - c.newPrefix) }}</span>
                </div>
                <div class="note" [innerHTML]="t().note"></div>
              </div>

              <div class="tblpanel">
                <div class="tphead">{{ t().subnetsOf }} {{ base.a }}.{{ base.b }}.{{ base.c }}.{{ base.d }}/{{ base.prefix }}</div>
                <div class="srow th">@for (h of t().cols; track h) {<span>{{ h }}</span>}</div>
                @for (r of visibleRows(c); track r.idx) {
                  <div class="srow" role="button" tabindex="0" [class.sel]="r.idx === sel()" [attr.aria-pressed]="r.idx === sel()"
                       [attr.aria-label]="t().rowLabel(r.idx, r.network + '/' + c.newPrefix)"
                       (click)="sel.set(r.idx)" (keydown.enter)="sel.set(r.idx)" (keydown.space)="$event.preventDefault(); sel.set(r.idx)">
                    <span class="si">{{ r.idx }}</span>
                    <span class="sc">{{ r.network }}/{{ c.newPrefix }}</span>
                    <span class="sr">{{ c.hosts > 0 ? r.firstHost + ' – ' + r.lastHost : '-' }}</span>
                    <span class="sb"><i>{{ t().bc }} </i>{{ r.broadcast }}</span>
                  </div>
                }
                @if (c.count > visibleRows(c).length) {
                  <div class="more">{{ t().more(c.count - visibleRows(c).length) }}</div>
                }
              </div>
            </div>

            <div class="tip" [innerHTML]="t().tip"></div>
          }
        }
      }
    </div>
  `,
  styles: `
    .ctlbar { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px; background: var(--panel-2); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 12px; }
    .fld { display: flex; flex-direction: column; gap: 5px; }
    .fld > span { font-size: 0.68rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.03em; }
    .ipin { background: var(--w-stage); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; color: var(--text); font-family: Consolas, monospace; font-size: 0.95rem; width: 190px; }
    .ipin:focus { outline: none; border-color: var(--st-act); }
    .presets { align-self: flex-end; }
    .presets button { font-family: Consolas, monospace; font-size: 0.72rem; }
    .stepper { display: flex; align-items: center; gap: 4px; background: var(--w-stage); border: 1px solid var(--border); border-radius: 8px; padding: 3px; }
    .stepper .btn.icon { width: 30px; }
    .snum { min-width: 44px; text-align: center; font-family: Consolas, monospace; font-size: 1.05rem; font-weight: 700; color: var(--text); }

    .summary { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .pill { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 20px; padding: 6px 14px; font-size: 0.85rem; color: var(--text); }
    .pill ::ng-deep b { color: var(--text); } .pill ::ng-deep sup { font-size: 0.6em; } .pill.dim { color: var(--text-dim); }

    .board { display: flex; gap: 12px; align-items: stretch; flex-wrap: wrap; }
    .bitpanel { flex: 1; min-width: min(300px, 100%); background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .bphead { font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); font-weight: 700; margin-bottom: 10px; }
    .bphead b { color: var(--text); }
    .bitrow { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .blab { width: 74px; flex-shrink: 0; font-size: 0.7rem; color: var(--text-dim); text-align: right; }
    .bits { display: flex; flex-wrap: wrap; gap: 3px 0; }
    .octet { display: flex; gap: 2px; }
    .octet:not(:last-child)::after { content: '.'; width: 7px; align-self: flex-end; color: var(--st-idle); font-weight: 900; text-align: center; }
    .bit { width: 14px; height: 22px; display: inline-flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-size: 0.72rem; font-weight: 700; border-radius: 3px; }
    /* the original network bits are fixed; the borrowed subnet bits are the ones in play; host bits stay free */
    .bit.net { background: var(--st-idle-line); color: var(--text); }
    .bit.sub { background: var(--st-act-bg); color: var(--st-act-fg); box-shadow: inset 0 0 0 1px var(--st-act); }
    .bit.host { background: var(--w-stage); color: var(--st-idle); box-shadow: inset 0 0 0 1px var(--w-line); }
    .legend { margin: 10px 0 8px; }
    .legend .chip.net { background: var(--st-idle-line); color: var(--text); }
    .note { font-size: 0.72rem; color: var(--text-dim); line-height: 1.55; border-top: 1px solid var(--w-line); padding-top: 8px; }
    .note ::ng-deep b { color: var(--text); }

    .tblpanel { width: 380px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .tphead { font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); font-weight: 700; margin-bottom: 8px; }
    .srow { display: grid; grid-template-columns: 2ch 18ch minmax(15ch, 1fr) 15ch; gap: 4px; font-family: Consolas, monospace; font-size: 0.66rem; padding: 5px 6px; border-radius: 6px; align-items: center; cursor: pointer; }
    .srow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; cursor: default; }
    .srow.th span { font-size: 0.54rem; }
    .srow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    .srow:not(.th):hover { border-color: var(--st-idle-line); }
    .srow.sel { border-color: var(--st-act); background: var(--st-act-bg); }
    .srow:focus-visible { outline: 2px solid var(--st-act-fg); outline-offset: 1px; }
    .si { color: var(--st-idle); text-align: center; }
    .sc { color: var(--text); font-weight: 700; }
    .sr { color: var(--text-dim); }
    .sb { color: var(--text-dim); }
    .sb i { display: none; font-style: normal; } /* on a phone, in place of the column's heading */
    .more { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 6px; }

    .tip { margin-top: 14px; background: var(--w-card); border-left: 3px solid var(--accent); border-radius: 0 8px 8px 0; padding: 10px 14px; font-size: 0.85rem; line-height: 1.55; }
    .tip ::ng-deep b { color: var(--text); }

    @media (max-width: 760px) {
      .tblpanel { width: 100%; }
    }
    @media (max-width: 640px) {
      .bitrow { flex-direction: column; align-items: flex-start; gap: 4px; }
      .blab { width: auto; }
      .srow { grid-template-columns: 2ch 1fr; }
      .srow.th { display: none; }
      .srow > :not(.si) { grid-column: 2; }
      .sb i { display: inline; }
    }
  `,
})
export class SubnetDetail {
  readonly t = injectText(ES, EN);
  readonly presets = ['192.168.1.0/24', '10.0.0.0/8', '172.16.0.0/16', '200.5.3.0/26'];

  readonly baseInput = signal('192.168.1.0/24');
  readonly wanted = signal(4);
  readonly sel = signal(0);

  onBase(ev: Event): void {
    this.baseInput.set((ev.target as HTMLInputElement).value.trim());
    this.sel.set(0);
  }
  setBase(p: string): void {
    this.baseInput.set(p);
    this.sel.set(0);
  }
  bump(d: number): void {
    this.wanted.update((w) => Math.min(256, Math.max(1, w + d)));
    this.sel.set(0);
  }

  readonly parsed = computed<Parsed>(() => this.parse(this.baseInput()));

  readonly calc = computed(() => {
    const base = this.parsed();
    if (!base.ok) return null;
    const want = this.wanted();
    const borrowed = want <= 1 ? 0 : Math.ceil(Math.log2(want));
    const newPrefix = base.prefix + borrowed;
    if (newPrefix > 32) {
      return {
        valid: false,
        want,
        prefix: base.prefix,
        newPrefix,
      } as const;
    }
    const hostBits = 32 - newPrefix;
    const block = Math.pow(2, hostBits);
    const count = Math.pow(2, borrowed);
    const hosts = hostBits >= 2 ? block - 2 : 0;
    return { valid: true, borrowed, newPrefix, block, count, hosts } as const;
  });

  private rowFor(base: Parsed, newPrefix: number, block: number, idx: number): SubnetRow {
    const netInt = base.netInt + idx * block;
    const bcInt = netInt + block - 1;
    return {
      idx,
      netInt,
      bcInt,
      cidr: `${this.intToIp(netInt)}/${newPrefix}`,
      network: this.intToIp(netInt),
      firstHost: this.intToIp(netInt + 1),
      lastHost: this.intToIp(bcInt - 1),
      broadcast: this.intToIp(bcInt),
    };
  }

  visibleRows(c: { newPrefix: number; block: number; count: number }): SubnetRow[] {
    const base = this.parsed();
    const max = Math.min(c.count, 16);
    const out: SubnetRow[] = [];
    for (let i = 0; i < max; i++) out.push(this.rowFor(base, c.newPrefix, c.block, i));
    return out;
  }

  selRow(c: { newPrefix: number; block: number; count: number }): SubnetRow | null {
    const base = this.parsed();
    const idx = Math.min(this.sel(), c.count - 1);
    return this.rowFor(base, c.newPrefix, c.block, idx);
  }

  netBits(base: Parsed, c: { newPrefix: number; block: number; count: number }): Bit[][] {
    const r = this.selRow(c);
    return r ? this.bitsOf(r.netInt, base.prefix, c.newPrefix) : [];
  }
  bcBits(base: Parsed, c: { newPrefix: number; block: number; count: number }): Bit[][] {
    const r = this.selRow(c);
    return r ? this.bitsOf(r.bcInt, base.prefix, c.newPrefix) : [];
  }

  /** the 32 bits of an address, octet by octet */
  private bitsOf(n: number, prefix: number, newPrefix: number): Bit[][] {
    const out: Bit[][] = [[], [], [], []];
    for (let i = 0; i < 32; i++) {
      const v = (Math.floor(n / Math.pow(2, 31 - i)) % 2) as 0 | 1;
      const region = i < prefix ? 'net' : i < newPrefix ? 'sub' : 'host';
      out[i >> 3].push({ v, region });
    }
    return out;
  }

  private parse(txt: string): Parsed {
    const bad = (err: ParseError): Parsed => ({ ok: false, a: 0, b: 0, c: 0, d: 0, prefix: 0, netInt: 0, err });
    const m = txt.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!m) return bad('format');
    const oct = [+m[1], +m[2], +m[3], +m[4]];
    if (oct.some((o) => o > 255)) return bad('octet');
    const prefix = +m[5];
    if (prefix < 1 || prefix > 30) return bad('prefix');
    const ipInt = ((oct[0] * 256 + oct[1]) * 256 + oct[2]) * 256 + oct[3];
    const hostBits = 32 - prefix;
    const netInt = Math.floor(ipInt / Math.pow(2, hostBits)) * Math.pow(2, hostBits);
    const [a, b, c, d] = this.intToOctets(netInt);
    return { ok: true, a, b, c, d, prefix, netInt };
  }

  private intToOctets(n: number): [number, number, number, number] {
    return [
      Math.floor(n / 16777216) % 256,
      Math.floor(n / 65536) % 256,
      Math.floor(n / 256) % 256,
      n % 256,
    ];
  }
  private intToIp(n: number): string {
    return this.intToOctets(n).join('.');
  }
}
