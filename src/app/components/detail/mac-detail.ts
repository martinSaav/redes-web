import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, afterRenderEffect, computed, signal, viewChild } from '@angular/core';
import { injectText } from '../../i18n';
import { EventLog } from '../kit/event-log';
import { Icon } from '../kit/icon';
import { COMMON_EN, COMMON_ES } from '../kit/text';

type Mode = 'tdma' | 'fdma' | 'aloha';
type SlotOutcome = 'idle' | 'success' | 'collision' | 'reserved-idle' | 'reserved-used';

interface Slot {
  n: number;
  outcome: SlotOutcome;
  node: number | null; // nodo que transmitió con éxito
  nodes?: number[]; // en colisión, quiénes chocaron
  bands?: number[]; // en FDMA, las bandas que se usaron a la vez
}

const NODES = 4;
const P_TX = 0.35; // prob. de que un nodo tenga algo para mandar en un slot
const MAX_SLOTS = 40; // slots drawn on the timeline (the counters keep them all)
/** slots of one automatic run: after them the widget pauses on its own */
const ROUND = 40;
const MAX_LOG = 200;

const ES = {
  ...COMMON_ES,
  title: 'Protocolos de acceso múltiple: partición vs aleatorio',
  caption: '4 nodos, un canal compartido. Correr genera 40 slots y se pausa. Mirá cómo cada familia usa (o desperdicia) los slots, y la eficiencia real.',
  run: 'Correr',
  oneSlot: '1 slot',
  oneSlotTitle: 'Avanzar un slot',
  outOk: 'OK',
  outCol: 'COL',
  efficiency: 'eficiencia (slots útiles)',
  successes: 'éxitos',
  collisions: 'colisiones',
  empties: 'vacíos',
  wasted: 'slots desperdiciados',
  bandsUsed: 'bandas usadas',
  bandsIdle: 'bandas ociosas',
  effBands: 'eficiencia (bandas útiles)',
  total: 'slots totales',
  ceiling: 'techo teórico',
  ceilingVal: '42% con 4 nodos · 1/e ≈ 37% con infinitos',
  lowLoad: 'a carga baja',
  lowLoadVal: 'justo, pero desperdicia lo que no se usa',
  bands: 'bandas',
  nodes: 'nodos',
  headTdma: 'trama TDM: cada nodo tiene su turno fijo',
  headFdma: 'cada nodo tiene su banda de frecuencia fija',
  headAloha: 'todos compiten en cada slot · colisión si ≥2 transmiten',
  empty: 'Presioná Correr o 1 slot para generar slots.',
  intro: 'Elegí una familia y corré la simulación. <strong>TDMA/FDMA</strong>: reparto fijo, sin colisiones, pero desperdicia turnos ociosos. <strong>Slotted ALOHA</strong>: todos compiten → colisiones, y con muchos nodos la eficiencia no pasa del <strong>37% (1/e)</strong>.',
  modeTdma: '<strong>TDMA</strong>: el tiempo se divide en <strong>slots fijos</strong>, uno por nodo, rotando. Cero colisiones y perfectamente justo… pero si un nodo no tiene datos, su slot pasa <strong>VACÍO</strong> (desperdicio a carga baja).',
  modeFdma: '<strong>FDMA</strong>: cada nodo tiene su <strong>banda de frecuencia fija</strong>. Mismo trade-off que TDMA pero en frecuencia: sin colisiones, pero la banda ociosa se desperdicia.',
  modeAloha: '<strong>Slotted ALOHA</strong>: tiempo ranurado, todos transmiten a tasa completa. Si <strong>≥2 nodos</strong> mandan en el mismo slot → <strong>COLISIÓN</strong> (todos los que chocaron reintentan). Eficiencia máxima con muchos nodos: <strong>1/e ≈ 37%</strong>.',
  collision: (n: number, nodes: string) => '<strong>Colisión</strong> en el slot ' + n + ' (nodos ' + nodes + '): las señales se superponen, todas esas tramas se pierden → retransmiten en un slot futuro con probabilidad p.',
  success: (n: number, node: number, eff: number) => 'Slot ' + n + ': solo el nodo ' + node + ' transmitió → <strong>éxito</strong>. Eficiencia acumulada: ' + eff + '% (con 4 nodos, el máximo esperable es 42%).',
  idle: (n: number) => '· Slot ' + n + ' <strong>vacío</strong>: nadie transmitió. Con muchos nodos, ~63% de los slots se pierden entre vacíos y colisiones.',
  reservedIdle: (node: number) => '· Turno del nodo ' + node + ' pero <strong>no tenía datos</strong> → slot <strong>desperdiciado</strong>. Nadie más puede usarlo aunque tenga cosas para mandar.',
  reservedUsed: (node: number) => 'El nodo ' + node + ' usó su turno reservado. Sin colisiones nunca, pero mirá cuántos turnos ociosos se pierden.',
  bandsLog: (n: number, used: string, idle: string) => 'Slot ' + n + ': ' + (used ? 'transmiten <strong>a la vez</strong> ' + used : 'nadie transmite') + '.' + (idle ? ' Bandas ociosas: ' + idle + ' → <strong>desperdiciadas</strong>, nadie más puede usarlas.' : ' Todas las bandas en uso.'),
  roundEnd: (n: number, total: number, eff: number) => '<span class="evlog-end"><strong>Se pausó solo</strong>: ' + n + ' slots más. Eficiencia sobre los ' + total + ' slots: <strong>' + eff + '%</strong>. Correr suma otros ' + n + '.</span>',
  again: (n: number) => 'Otra ronda: ' + n + ' slots más, los contadores siguen sumando.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Multiple access protocols: partitioning vs random',
  caption: '4 nodes, one shared channel. Run generates 40 slots and pauses. Watch how each family uses (or wastes) the slots, and the real efficiency.',
  run: 'Run',
  oneSlot: '1 slot',
  oneSlotTitle: 'Advance one slot',
  outOk: 'OK',
  outCol: 'COL',
  efficiency: 'efficiency (useful slots)',
  successes: 'successes',
  collisions: 'collisions',
  empties: 'empty',
  wasted: 'wasted slots',
  bandsUsed: 'bands used',
  bandsIdle: 'idle bands',
  effBands: 'efficiency (useful bands)',
  total: 'total slots',
  ceiling: 'theoretical ceiling',
  ceilingVal: '42% with 4 nodes · 1/e ≈ 37% with infinitely many',
  lowLoad: 'at low load',
  lowLoadVal: 'fair, but wastes whatever goes unused',
  bands: 'bands',
  nodes: 'nodes',
  headTdma: 'TDM frame: each node has its fixed turn',
  headFdma: 'each node has its fixed frequency band',
  headAloha: 'everyone competes in every slot · collision if ≥2 transmit',
  empty: 'Press Run or 1 slot to generate slots.',
  intro: 'Pick a family and run the simulation. <strong>TDMA/FDMA</strong>: fixed allocation, no collisions, but idle turns are wasted. <strong>Slotted ALOHA</strong>: everyone competes → collisions, and with many nodes the efficiency can’t go over <strong>37% (1/e)</strong>.',
  modeTdma: '<strong>TDMA</strong>: time is divided into <strong>fixed slots</strong>, one per node, in rotation. Zero collisions and perfectly fair… but if a node has no data, its slot goes by <strong>EMPTY</strong> (waste at low load).',
  modeFdma: '<strong>FDMA</strong>: each node has its <strong>fixed frequency band</strong>. Same trade-off as TDMA but in frequency: no collisions, but the idle band is wasted.',
  modeAloha: '<strong>Slotted ALOHA</strong>: slotted time, everyone transmits at the full rate. If <strong>≥2 nodes</strong> send in the same slot → <strong>COLLISION</strong> (all the colliding nodes retry). Maximum efficiency with many nodes: <strong>1/e ≈ 37%</strong>.',
  collision: (n, nodes) => '<strong>Collision</strong> in slot ' + n + ' (nodes ' + nodes + '): the signals overlap, all those frames are lost → they retransmit in a future slot with probability p.',
  success: (n, node, eff) => 'Slot ' + n + ': only node ' + node + ' transmitted → <strong>success</strong>. Cumulative efficiency: ' + eff + '% (with 4 nodes, the most you can expect is 42%).',
  idle: (n) => '· Slot ' + n + ' <strong>empty</strong>: nobody transmitted. With many nodes, ~63% of the slots are lost to empties and collisions.',
  reservedIdle: (node) => '· Node ' + node + '’s turn, but it <strong>had no data</strong> → slot <strong>wasted</strong>. Nobody else can use it, even with things to send.',
  reservedUsed: (node) => 'Node ' + node + ' used its reserved turn. Never any collisions, but look how many idle turns are lost.',
  bandsLog: (n, used, idle) => 'Slot ' + n + ': ' + (used ? used + ' transmit <strong>at the same time</strong>' : 'nobody transmits') + '.' + (idle ? ' Idle bands: ' + idle + ' → <strong>wasted</strong>, nobody else can use them.' : ' Every band is in use.'),
  roundEnd: (n, total, eff) => '<span class="evlog-end"><strong>Paused on its own</strong>: ' + n + ' more slots. Efficiency over the ' + total + ' slots: <strong>' + eff + '%</strong>. Run adds another ' + n + '.</span>',
  again: (n) => 'Another round: ' + n + ' more slots, the counters keep adding up.',
};

type Text = typeof ES;

@Component({
  selector: 'app-mac-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EventLog, Icon],
  template: `
    <div class="anim">
      <div class="head">
        <div class="titles">
          <div class="title">{{ t().title }}</div>
          <div class="caption">{{ t().caption }}</div>
        </div>
        <div class="controls">
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'tdma'" [attr.aria-pressed]="mode() === 'tdma'" (click)="setMode('tdma')">TDMA</button>
            <button type="button" [class.on]="mode() === 'fdma'" [attr.aria-pressed]="mode() === 'fdma'" (click)="setMode('fdma')">FDMA</button>
            <button type="button" [class.on]="mode() === 'aloha'" [attr.aria-pressed]="mode() === 'aloha'" (click)="setMode('aloha')">Slotted ALOHA</button>
          </div>
          <button type="button" class="btn primary" (click)="toggle()">@if (running()) {<app-icon name="pause" /> {{ t().pause }}} @else {<app-icon name="play" /> {{ t().run }}}</button>
          <button type="button" class="btn" (click)="oneStep()" [title]="t().oneSlotTitle"><app-icon name="next" /> {{ t().oneSlot }}</button>
          <button type="button" class="btn icon" (click)="reset()" [title]="t().reset" [attr.aria-label]="t().reset"><app-icon name="reset" /></button>
          <div class="seg" role="group" [attr.aria-label]="t().speed">
            @for (s of speedOptions; track s) {
              <button type="button" [class.on]="speed() === s" [attr.aria-pressed]="speed() === s" (click)="speed.set(s)">{{ fmtSpeed(s) }}×</button>
            }
          </div>
        </div>
      </div>

      <div class="metrics">
        <div class="metric big">
          <span class="mlab">{{ mode() === 'fdma' ? t().effBands : t().efficiency }}</span>
          <span class="mval eff">{{ effPct() }}%</span>
        </div>
        <div class="metric"><span class="mlab">{{ mode() === 'fdma' ? t().bandsUsed : t().successes }}</span><span class="mval ok">{{ successes() }}</span></div>
        @if (mode() === 'aloha') {
          <div class="metric"><span class="mlab">{{ t().collisions }}</span><span class="mval col">{{ collisions() }}</span></div>
          <div class="metric"><span class="mlab">{{ t().empties }}</span><span class="mval">{{ empties() }}</span></div>
        } @else {
          <div class="metric"><span class="mlab">{{ mode() === 'fdma' ? t().bandsIdle : t().wasted }}</span><span class="mval col">{{ empties() }}</span></div>
        }
        <div class="metric"><span class="mlab">{{ t().total }}</span><span class="mval">{{ slots().length }}</span></div>
        @if (mode() === 'aloha') {
          <div class="metric wide"><span class="mlab">{{ t().ceiling }}</span><span class="mval formula">{{ t().ceilingVal }}</span></div>
        } @else {
          <div class="metric wide"><span class="mlab">{{ t().lowLoad }}</span><span class="mval formula">{{ t().lowLoadVal }}</span></div>
        }
      </div>

      <div class="board">
        <div class="tlhead">
          {{ mode() === 'tdma' ? t().headTdma : mode() === 'fdma' ? t().headFdma : t().headAloha }}
        </div>
        <!-- eje de nodos -->
        <div class="axis">
          @for (nd of [0,1,2,3]; track nd) {
            <div class="axnode">{{ mode() === 'fdma' ? 'f' : 'n' }}{{ nd }}</div>
          }
          <div class="axfoot">{{ mode() === 'fdma' ? t().bands : t().nodes }}</div>
        </div>

        <!-- timeline de slots -->
        <div class="timeline">
          <div class="grid" #grid (scroll)="onGridScroll()">
            @for (col of shown(); track col.n) {
              <div class="slotcol" [class]="'oc-' + col.outcome">
                @for (nd of [0,1,2,3]; track nd) {
                  <div class="cell"
                       [class.tx]="cellActive(col, nd)"
                       [class.held]="col.bands && !col.bands.includes(nd)"
                       [class.collide]="col.outcome === 'collision' && (col.nodes?.includes(nd))"></div>
                }
                <div class="slotlab">
                  @switch (col.outcome) {
                    @case ('success') { {{ t().outOk }} }
                    @case ('reserved-used') { {{ col.bands ? col.bands.length + '/4' : t().outOk }} }
                    @case ('collision') { {{ t().outCol }} }
                    @default { · }
                  }
                </div>
              </div>
            }
            @if (slots().length === 0) {
              <div class="empty">{{ t().empty }}</div>
            }
          </div>
        </div>
      </div>

      <app-event-log [entries]="entries()">
        <span empty [innerHTML]="t().intro"></span>
      </app-event-log>
    </div>
  `,
  styles: `
    .metrics { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
    .metric { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 8px 12px; display: flex; flex-direction: column; gap: 3px; min-width: 92px; }
    .metric.big { min-width: 130px; } .metric.wide { flex: 1; min-width: 200px; }
    .mlab { font-size: 0.6rem; color: var(--st-idle); text-transform: uppercase; letter-spacing: 0.03em; }
    .mval { font-family: Consolas, monospace; font-size: 1.05rem; font-weight: 800; color: var(--text); }
    .mval.eff { font-size: 1.6rem; }
    .mval.ok { color: var(--st-ok-fg); } .mval.col { color: var(--st-dead-fg); }
    .mval.formula { font-size: 0.82rem; color: var(--text-dim); }

    .board { display: grid; grid-template-columns: auto 1fr; gap: 6px 10px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; padding: 12px; }
    .axis { display: flex; flex-direction: column; gap: 3px; padding-top: 2px; }
    .axfoot { font-size: 0.6rem; line-height: 16px; color: var(--st-idle); text-align: center; }
    .axnode { width: 40px; height: 22px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-family: Consolas, monospace; font-weight: 800; font-size: 0.72rem; background: var(--w-card); color: var(--text); border: 1px solid var(--st-idle-line); }

    .timeline { min-width: 0; }
    .tlhead { grid-column: 1 / -1; font-size: 0.66rem; color: var(--text-dim); }
    .grid { display: flex; gap: 3px; overflow-x: auto; padding-bottom: 6px; }
    .slotcol { flex-shrink: 0; display: flex; flex-direction: column; gap: 3px; border-radius: 5px; padding: 2px; }
    .slotcol.oc-collision { background: var(--st-dead-bg); }
    .slotcol.oc-success, .slotcol.oc-reserved-used { background: var(--st-ok-bg); }
    /* a reserved slot whose owner had nothing to send: held, waiting, wasted */
    .slotcol.oc-reserved-idle { background: var(--st-wait-bg); }
    .cell { width: 40px; height: 22px; border-radius: 5px; background: var(--w-card); border: 1px solid var(--w-line); transition: background 0.2s; }
    .cell.tx { background: var(--st-ok); border-color: var(--st-ok-fg); }
    .cell.held { background: var(--st-wait-bg); border-color: var(--st-wait); }
    .cell.collide { background: var(--st-dead); border-color: var(--st-dead-fg); }
    .slotlab { text-align: center; font-size: 0.56rem; font-weight: 700; letter-spacing: 0.04em; height: 16px; line-height: 16px; color: var(--st-idle); }
    .oc-collision .slotlab { color: var(--st-dead-fg); } .oc-success .slotlab, .oc-reserved-used .slotlab { color: var(--st-ok-fg); }
    .empty { color: var(--st-idle); font-style: italic; font-size: 0.78rem; padding: 20px; }

  `,
})
export class MacDetail implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly speedOptions = [0.5, 1, 2];
  readonly speed = signal(1);
  readonly mode = signal<Mode>('aloha');
  readonly running = signal(false);
  readonly slots = signal<Slot[]>([]);

  /** the last slots, the ones the timeline draws */
  readonly shown = computed(() => this.slots().slice(-MAX_SLOTS));

  private readonly grid = viewChild.required<ElementRef<HTMLDivElement>>('grid');
  /** false while the reader is looking at older slots */
  private stick = true;

  private tdmaTurn = 0;
  /** slots left in the current automatic run */
  private roundLeft = ROUND;
  private rafId = 0;
  private lastTs = 0;
  private acc = 0;
  private readonly SLOT_MS = 650;

  /** useful slots; in FDMA, useful bands (each slot carries four) */
  readonly successes = computed(() =>
    this.slots().reduce((k, s) => k + (s.bands ? s.bands.length : s.outcome === 'success' || s.outcome === 'reserved-used' ? 1 : 0), 0),
  );
  readonly collisions = computed(() => this.slots().filter((s) => s.outcome === 'collision').length);
  readonly empties = computed(() =>
    this.slots().reduce((k, s) => k + (s.bands ? NODES - s.bands.length : s.outcome === 'idle' || s.outcome === 'reserved-idle' ? 1 : 0), 0),
  );
  readonly effPct = computed(() => {
    const n = this.slots().length * (this.mode() === 'fdma' ? NODES : 1);
    return n === 0 ? 0 : Math.round((this.successes() / n) * 100);
  });

  constructor() {
    afterRenderEffect(() => {
      const el = this.grid().nativeElement;
      if (this.slots().length === 0) this.stick = true;
      if (this.stick) el.scrollLeft = el.scrollWidth;
    });
  }

  onGridScroll(): void {
    const el = this.grid().nativeElement;
    this.stick = el.scrollLeft + el.clientWidth >= el.scrollWidth - 20;
  }

  /** each line is kept as a function of the texts, so the whole log follows the language */
  private readonly events = signal<((t: Text) => string)[]>([]);
  readonly entries = computed(() => {
    const t = this.t();
    return this.events().map((e) => e(t));
  });

  private logEv(e: (t: Text) => string): void {
    this.events.update((l) => [...l.slice(-(MAX_LOG - 1)), e]);
  }

  fmtSpeed(s: number): string {
    return String(s).replace('.', this.t().decimal);
  }

  cellActive(col: Slot, nd: number): boolean {
    if (col.bands) return col.bands.includes(nd);
    if (col.outcome === 'collision') return !!col.nodes?.includes(nd);
    if (col.outcome === 'success' || col.outcome === 'reserved-used') return col.node === nd;
    return false;
  }

  setMode(m: Mode): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
    this.logEv((t) => (m === 'tdma' ? t.modeTdma : m === 'fdma' ? t.modeFdma : t.modeAloha));
  }

  private genSlot(): Slot {
    const n = this.slots().length;
    if (this.mode() === 'fdma') {
      // las cuatro bandas funcionan a la vez: cada nodo usa la suya si tiene datos
      const bands = [0, 1, 2, 3].filter(() => Math.random() < 0.6);
      return { n, outcome: bands.length ? 'reserved-used' : 'reserved-idle', node: null, bands };
    }
    if (this.mode() === 'tdma') {
      // reparto fijo: rota el turno
      const node = this.tdmaTurn % NODES;
      this.tdmaTurn++;
      const hasData = Math.random() < 0.6; // el nodo dueño del turno a veces no tiene datos
      return hasData
        ? { n, outcome: 'reserved-used', node, }
        : { n, outcome: 'reserved-idle', node: null };
    }
    // slotted ALOHA: cada nodo transmite con prob P_TX
    const txers: number[] = [];
    for (let i = 0; i < NODES; i++) if (Math.random() < P_TX) txers.push(i);
    if (txers.length === 0) return { n, outcome: 'idle', node: null };
    if (txers.length === 1) return { n, outcome: 'success', node: txers[0] };
    return { n, outcome: 'collision', node: null, nodes: txers };
  }

  private step(): void {
    const s = this.genSlot();
    this.slots.update((arr) => [...arr, s]);
    if (this.mode() === 'aloha') {
      const eff = this.effPct();
      if (s.outcome === 'collision') this.logEv((t) => t.collision(s.n, s.nodes!.join(', ')));
      else if (s.outcome === 'success') this.logEv((t) => t.success(s.n, s.node!, eff));
      else this.logEv((t) => t.idle(s.n));
    } else if (s.bands) {
      const names = (l: number[]) => l.map((b) => 'f' + b).join(', ');
      const used = names(s.bands);
      const idle = names([0, 1, 2, 3].filter((b) => !s.bands!.includes(b)));
      this.logEv((t) => t.bandsLog(s.n, used, idle));
    } else {
      const turn = (this.tdmaTurn - 1) % NODES;
      if (s.outcome === 'reserved-idle') this.logEv((t) => t.reservedIdle(turn));
      else this.logEv((t) => t.reservedUsed(s.node!));
    }
  }

  oneStep(): void {
    this.step();
  }

  toggle(): void {
    if (this.running()) { this.running.set(false); cancelAnimationFrame(this.rafId); return; }
    // the previous run is over: another ROUND slots, the counters keep adding up
    if (this.roundLeft === 0) {
      this.roundLeft = ROUND;
      this.logEv((t) => t.again(ROUND));
    }
    this.running.set(true);
    this.lastTs = performance.now();
    this.acc = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    if (!this.running()) return;
    this.acc += Math.min(now - this.lastTs, 100) * this.speed();
    this.lastTs = now;
    while (this.acc >= this.SLOT_MS) {
      this.acc -= this.SLOT_MS;
      this.step();
      if (--this.roundLeft === 0) {
        this.running.set(false);
        const total = this.slots().length;
        const eff = this.effPct();
        this.logEv((t) => t.roundEnd(ROUND, total, eff));
        return;
      }
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  reset(): void {
    this.running.set(false);
    cancelAnimationFrame(this.rafId);
    this.slots.set([]);
    this.events.set([]);
    this.tdmaTurn = 0;
    this.roundLeft = ROUND;
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
