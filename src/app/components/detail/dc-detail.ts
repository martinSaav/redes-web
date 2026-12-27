import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { injectNarrow } from '../kit/narrow';

/* Redes de datacenter (Kurose 8ª ed., §6.6, Figs. 6.30 y 6.31).
   Jerarquía clásica vs topología muy interconectada (Clos), con el cálculo del libro:
   N flujos entre racks que comparten el cuello de botella. */

type Topo = 'hier' | 'clos';

interface N { id: string; x: number; y: number; kind: 'br' | 'ar' | 't1' | 't2' | 'tor' | 'lb'; label: string; }
interface L { a: string; b: string; hot?: boolean; }

const NIC = 10; // Gbps de cada host a su ToR

const HIER_N: N[] = [
  { id: 'br', x: 220, y: 16, kind: 'br', label: 'border router' },
  { id: 'ar', x: 220, y: 48, kind: 'ar', label: 'access router' },
  { id: 'B', x: 220, y: 88, kind: 't1', label: 'B' },
  { id: 'lb', x: 318, y: 88, kind: 'lb', label: 'load balancer' },
  { id: 'A', x: 110, y: 140, kind: 't2', label: 'A' },
  { id: 'C', x: 330, y: 140, kind: 't2', label: 'C' },
  ...[1, 2, 3, 4].map((i) => ({ id: 'tor' + i, x: 50 + (i - 1) * 40, y: 196, kind: 'tor' as const, label: '' + i })),
  ...[5, 6, 7, 8].map((i) => ({ id: 'tor' + i, x: 270 + (i - 5) * 40, y: 196, kind: 'tor' as const, label: '' + i })),
];
const HIER_L: L[] = [
  { a: 'br', b: 'ar' }, { a: 'ar', b: 'B' }, { a: 'B', b: 'lb' },
  { a: 'B', b: 'A', hot: true }, { a: 'B', b: 'C', hot: true },
  ...[1, 2, 3, 4].map((i) => ({ a: 'A', b: 'tor' + i, hot: true })),
  ...[5, 6, 7, 8].map((i) => ({ a: 'C', b: 'tor' + i, hot: true })),
];

const T1X = [95, 175, 265, 345];
const CLOS_N: N[] = [
  ...T1X.map((x, i) => ({ id: 's1' + i, x, y: 40, kind: 't1' as const, label: 'T1' })),
  ...T1X.map((x, i) => ({ id: 's2' + i, x, y: 120, kind: 't2' as const, label: 'T2' })),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: 'tor' + (i + 1), x: 45 + i * 50, y: 196, kind: 'tor' as const, label: '' + (i + 1) })),
];
const CLOS_L: L[] = [
  // cada tier-2 conecta con TODOS los tier-1
  ...[0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].map((b) => ({ a: 's2' + a, b: 's1' + b, hot: a === 0 || a === 2 }))),
  // cada ToR conecta con DOS tier-2
  ...[1, 2, 3, 4].flatMap((t) => [{ a: 'tor' + t, b: 's20', hot: true }, { a: 'tor' + t, b: 's21' }]),
  ...[5, 6, 7, 8].flatMap((t) => [{ a: 'tor' + t, b: 's22', hot: true }, { a: 'tor' + t, b: 's23' }]),
];

const ES = {
  ...COMMON_ES,
  title: 'Redes de datacenter: jerarquía vs topología interconectada (§6.6)',
  caption: 'Racks 1–4 le mandan a racks 5–8 (10 hosts por rack). ¿A cuánto le llega a cada flujo?',
  mode: 'Topología',
  hier: 'Jerárquica (Fig. 6.30)',
  clos: 'Interconectada / Clos (Fig. 6.31)',
  neck: 'cuello',
  paths: '4 caminos entre T2 izq. y T2 der. = 400 Gbps',
  racks: 'racks de servidores (ToR arriba de cada uno)',
  flows: 'flujos simultáneos entre racks:',
  cap: { hier: 'capacidad del enlace A–B', clos: 'capacidad entre un T2 izq. y uno der.' },
  share: 'reparto:',
  nic: 'placa de red de cada host',
  rate: 'le llega a cada flujo',
  netNeck: (pct: number) => 'El cuello es la red, no la placa: cada flujo usa el ' + pct + '% de su NIC.',
  fullSpeed: 'Cada flujo anda a la velocidad completa de su placa (10 Gbps).',
  hierText: '<strong>Jerarquía clásica</strong>: racks → switch ToR → switches tier-2 → tier-1 → access router → border router. Escala a cientos de miles de hosts, pero tiene <strong>poca capacidad de host a host</strong>. El ejemplo del libro: 10 hosts de cada uno de los racks 1–4 le mandan a un host de los racks 5–8. Los <strong>40 flujos cruzan el mismo enlace A→B de 100 Gbps</strong> (y el B→C), así que a cada uno le tocan <strong>100 / 40 = 2,5 Gbps</strong>, cuando la placa de cada host da 10. Mové el slider: hacen falta 10 flujos o menos para que el enlace deje de ser el cuello.',
  closText: '<strong>Topología muy interconectada (Clos)</strong>: cada ToR se conecta a <strong>dos</strong> switches tier-2, y cada tier-2 a <strong>todos</strong> los tier-1. Entre el primer y el tercer tier-2 hay <strong>4 caminos disjuntos</strong> → <strong>400 Gbps</strong> agregados. Los mismos 40 flujos ahora reciben 400 / 40 = <strong>10 Gbps</strong>: la red dejó de ser el cuello. Además gana <strong>confiabilidad</strong>, porque si se cae un switch quedan otros caminos. Para aprovechar los caminos se usa <strong>ECMP</strong>, que reparte los flujos al azar entre los caminos de igual costo.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Datacenter networks: hierarchy vs highly interconnected topology (§6.6)',
  caption: 'Racks 1–4 send to racks 5–8 (10 hosts per rack). How much does each flow get?',
  mode: 'Topology',
  hier: 'Hierarchical (Fig. 6.30)',
  clos: 'Interconnected / Clos (Fig. 6.31)',
  neck: 'bottleneck',
  paths: '4 paths between left T2 and right T2 = 400 Gbps',
  racks: 'server racks (a ToR on top of each one)',
  flows: 'simultaneous flows between racks:',
  cap: { hier: 'capacity of the A–B link', clos: 'capacity from a left T2 to a right one' },
  share: 'share:',
  nic: 'each host’s network card',
  rate: 'each flow gets',
  netNeck: (pct) => 'The bottleneck is the network, not the card: each flow uses ' + pct + '% of its NIC.',
  fullSpeed: 'Every flow runs at the full speed of its card (10 Gbps).',
  hierText: '<strong>Classic hierarchy</strong>: racks → ToR switch → tier-2 switches → tier-1 → access router → border router. It scales to hundreds of thousands of hosts, but has <strong>little host-to-host capacity</strong>. The book’s example: 10 hosts from each of racks 1–4 send to a host in racks 5–8. The <strong>40 flows cross the same 100 Gbps A→B link</strong> (and B→C), so each one gets <strong>100 / 40 = 2.5 Gbps</strong>, while each host’s card can do 10. Move the slider: it takes 10 flows or fewer for the link to stop being the bottleneck.',
  closText: '<strong>Highly interconnected topology (Clos)</strong>: each ToR connects to <strong>two</strong> tier-2 switches, and each tier-2 to <strong>all</strong> the tier-1s. Between the first and the third tier-2 there are <strong>4 disjoint paths</strong> → <strong>400 Gbps</strong> in aggregate. The same 40 flows now get 400 / 40 = <strong>10 Gbps</strong>: the network is no longer the bottleneck. It also gains <strong>reliability</strong>, because if a switch fails other paths remain. To make use of the paths, <strong>ECMP</strong> is used, spreading the flows randomly across the equal-cost paths.',
};

@Component({
  selector: 'app-dc-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="seg" role="group" [attr.aria-label]="t().mode">
          <button type="button" [class.on]="topo() === 'hier'" [attr.aria-pressed]="topo() === 'hier'" (click)="topo.set('hier')">{{ t().hier }}</button>
          <button type="button" [class.on]="topo() === 'clos'" [attr.aria-pressed]="topo() === 'clos'" (click)="topo.set('clos')">{{ t().clos }}</button>
        </div>
      </div>

      <div class="board">
        <div class="net">
          <svg [attr.viewBox]="narrow() ? '26 0 390 250' : '0 0 440 248'">
            @for (l of links(); track $index) {
              <line [attr.x1]="l.x1" [attr.y1]="l.y1" [attr.x2]="l.x2" [attr.y2]="l.y2" class="lk" [class.hot]="l.hot" />
            }
            @if (topo() === 'hier') {
              <text x="172" y="107" class="neck end" [class.bad]="rate() < nic">100 Gbps{{ rate() < nic ? ' · ' + t().neck : '' }}</text>
              <text x="276" y="110" class="neck" [class.bad]="rate() < nic">100 Gbps</text>
            } @else {
              <text x="220" y="84" class="neck2">{{ t().paths }}</text>
            }
            @for (n of nodes(); track n.id) {
              <g>
                <rect [attr.x]="n.x - w(n) / 2" [attr.y]="n.y - 10" [attr.width]="w(n)" height="20" rx="5" [attr.class]="'nd ' + n.kind" />
                <text [attr.x]="n.x" [attr.y]="n.y + 4" class="nl">{{ n.label }}</text>
              </g>
            }
            @for (n of tors(); track n.id) {
              <rect [attr.x]="n.x - 13" y="212" width="26" height="18" rx="3" class="rack" />
            }
            <text x="220" y="244" class="cap">{{ t().racks }}</text>
          </svg>
        </div>

        <div class="side">
          <div class="panel">
            <label class="sl">
              <span>{{ t().flows }} <b>{{ flows() }}</b></span>
              <input type="range" min="1" max="40" step="1" [value]="flows()" (input)="onFlows($event)" />
            </label>
            <div class="calc">
              <div class="kv"><span>{{ t().cap[topo()] }}</span><b>{{ cap() }} Gbps</b></div>
              <div class="kv"><span>{{ t().share }} {{ cap() }} / {{ flows() }}</span><b>{{ fmt(share()) }} Gbps</b></div>
              <div class="kv"><span>{{ t().nic }}</span><b>{{ nic }} Gbps</b></div>
              <div class="kv big"><span>{{ t().rate }}</span><b [class.bad]="rate() < nic">{{ fmt(rate()) }} Gbps</b></div>
            </div>
            <div class="bar"><div class="fill" [style.width.%]="(rate() / nic) * 100" [class.bad]="rate() < nic"></div></div>
            <div class="note">{{ rate() < nic ? t().netNeck(pct()) : t().fullSpeed }}</div>
          </div>
        </div>
      </div>

      <div class="status" [innerHTML]="explain()"></div>
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; flex-wrap: wrap; }
    .net { flex: 1 1 340px; min-width: 0; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; padding: 6px; }
    .net svg { width: 100%; height: auto; display: block; }
    .lk { stroke: var(--st-link); stroke-width: 1.2; }
    /* links that carry the inter-rack flows */
    .lk.hot { stroke: var(--st-act); stroke-width: 2; }
    /* switch tiers and the load balancer are told apart by their label, not by colour */
    .nd { stroke-width: 1.2; fill: var(--w-card); stroke: var(--st-idle-line); }
    .nl { fill: var(--text); font-size: 9px; font-weight: 700; text-anchor: middle; }
    .rack { fill: var(--w-card); stroke: var(--st-idle-line); stroke-width: 1; }
    .cap { fill: var(--st-idle); font-size: 8.5px; text-anchor: middle; }
    .neck { fill: var(--text-dim); font-size: 8.5px; font-weight: 700; font-family: Consolas, monospace; }
    .neck.end { text-anchor: end; }
    .neck.bad { fill: var(--st-dead-fg); }
    .neck2 { paint-order: stroke; stroke: var(--w-stage); stroke-width: 5; stroke-linejoin: round; fill: var(--st-ok-fg); font-size: 9px; font-weight: 700; text-anchor: middle; font-family: Consolas, monospace; }

    .side { flex: 1 1 240px; min-width: 0; }
    .panel { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 11px; height: 100%; box-sizing: border-box; }
    .sl { display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem; color: var(--text-dim); }
    .sl b { color: var(--text); font-family: Consolas, monospace; }
    .sl input { width: 100%; accent-color: var(--st-act); }
    .calc { margin-top: 10px; }
    .kv { display: flex; justify-content: space-between; gap: 8px; font-size: 0.74rem; padding: 4px 0; border-bottom: 1px dashed var(--w-line); }
    .kv span { color: var(--text-dim); } .kv b { color: var(--text); font-family: Consolas, monospace; white-space: nowrap; }
    .kv.big { border-bottom: none; font-size: 0.86rem; } .kv.big b { color: var(--st-ok-fg); } .kv.big b.bad { color: var(--st-dead-fg); }
    .bar { height: 10px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 5px; overflow: hidden; margin-top: 6px; }
    .fill { height: 100%; background: var(--st-ok); transition: width 0.25s; } .fill.bad { background: var(--st-dead); }
    .note { margin-top: 7px; font-size: 0.7rem; color: var(--text-dim); line-height: 1.4; }

    @media (max-width: 640px) {
      .nl { font-size: 12px; }
      .neck, .cap { font-size: 11.5px; }
      .neck2 { font-size: 11.5px; letter-spacing: -0.02em; }
    }
  `,
})
export class DcDetail {
  readonly t = injectText(ES, EN);
  readonly topo = signal<Topo>('hier');
  readonly flows = signal(40);
  readonly nic = NIC;
  readonly narrow = injectNarrow();

  private byId = computed(() => {
    const m = new Map<string, N>();
    for (const n of this.topo() === 'hier' ? HIER_N : CLOS_N) m.set(n.id, n);
    return m;
  });
  readonly nodes = computed(() => (this.topo() === 'hier' ? HIER_N : CLOS_N));
  readonly tors = computed(() => this.nodes().filter((n) => n.kind === 'tor'));
  readonly links = computed(() => {
    const m = this.byId();
    return (this.topo() === 'hier' ? HIER_L : CLOS_L).map((l) => {
      const a = m.get(l.a)!;
      const b = m.get(l.b)!;
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, hot: !!l.hot };
    });
  });

  w(n: N): number {
    if (n.kind === 'br' || n.kind === 'ar' || n.kind === 'lb') return this.narrow() ? 94 : 86;
    if (n.kind === 'tor') return 24;
    return 34;
  }

  readonly cap = computed(() => (this.topo() === 'hier' ? 100 : 400));
  readonly share = computed(() => +(this.cap() / this.flows()).toFixed(1));
  readonly rate = computed(() => Math.min(NIC, this.share()));
  readonly pct = computed(() => Math.round((this.rate() / NIC) * 100));

  fmt(n: number): string {
    return String(n).replace('.', this.t().decimal);
  }

  onFlows(e: Event): void {
    this.flows.set(+(e.target as HTMLInputElement).value);
  }

  readonly explain = computed(() => (this.topo() === 'hier' ? this.t().hierText : this.t().closText));
}
