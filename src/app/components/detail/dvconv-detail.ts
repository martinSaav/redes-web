import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

/* Convergencia de Distance-Vector (Bellman-Ford): ejemplo clásico de Kurose (Fig. 5.6):
   3 nodos x, y, z. Costos: c(x,y)=2, c(y,z)=1, c(x,z)=7.
   Cada nodo arranca sabiendo solo a sus vecinos y converge intercambiando vectores. */

const NODES = ['x', 'y', 'z'] as const;
type NodeId = (typeof NODES)[number];

const COST: Record<NodeId, Record<NodeId, number>> = {
  x: { x: 0, y: 2, z: 7 },
  y: { x: 2, y: 0, z: 1 },
  z: { x: 7, y: 1, z: 0 },
};

const INF = Infinity;

// tabla de distancias de cada nodo por ronda: Dtable[round][node][dest] = costo
interface RoundState {
  D: Record<NodeId, Record<NodeId, number>>; // estimación de cada nodo hacia cada destino
  changed: Record<NodeId, NodeId[]>; // celdas que cambiaron en esta ronda (para resaltar)
  round: number; // 0 = initialization
  ch: string; // the cells that changed, already formatted
  send?: NodeId[]; // nodos que "mandan" su vector al terminar la ronda (flechas)
  converged?: boolean;
}

/** calcula la evolución de DV hasta converger */
function computeRounds(): RoundState[] {
  // ronda 0: cada nodo conoce solo el costo directo a sus vecinos
  const init: Record<NodeId, Record<NodeId, number>> = {
    x: { x: 0, y: COST.x.y, z: COST.x.z },
    y: { x: COST.y.x, y: 0, z: COST.y.z },
    z: { x: COST.z.x, y: COST.z.y, z: 0 },
  };
  const rounds: RoundState[] = [
    {
      D: clone(init),
      changed: { x: [], y: [], z: [] },
      round: 0,
      ch: '',
      send: ['x', 'y', 'z'],
    },
  ];

  let cur = clone(init);
  let round = 1;
  while (round < 10) {
    const next = clone(cur);
    const changed: Record<NodeId, NodeId[]> = { x: [], y: [], z: [] };
    // Bellman-Ford: Dv(dest) = min sobre vecinos w de [ c(v,w) + Dw(dest) ]
    for (const v of NODES) {
      for (const dest of NODES) {
        if (v === dest) continue;
        let best = INF;
        for (const w of NODES) {
          if (w === v) continue;
          const via = COST[v][w] + cur[w][dest];
          if (via < best) best = via;
        }
        if (best !== cur[v][dest]) {
          next[v][dest] = best;
          changed[v].push(dest);
        }
      }
    }
    const anyChange = NODES.some((v) => changed[v].length > 0);
    if (!anyChange) {
      rounds.push({
        D: clone(cur),
        changed: { x: [], y: [], z: [] },
        send: [],
        converged: true,
        round,
        ch: '',
      });
      break;
    }
    const chParts: string[] = [];
    for (const v of NODES) {
      for (const d of changed[v]) {
        chParts.push('D<sub>' + v + '</sub>(' + d + ')=' + fmt(next[v][d]));
      }
    }
    rounds.push({
      D: clone(next),
      changed,
      send: NODES.filter((v) => changed[v].length > 0),
      round,
      ch: chParts.join(', '),
    });
    cur = next;
    round++;
  }
  return rounds;
}

function clone(d: Record<NodeId, Record<NodeId, number>>): Record<NodeId, Record<NodeId, number>> {
  return { x: { ...d.x }, y: { ...d.y }, z: { ...d.z } };
}
function fmt(v: number): string {
  return v === INF ? '∞' : String(v);
}

const ROUNDS = computeRounds();

const POS: Record<NodeId, { x: number; y: number }> = {
  x: { x: 22, y: 30 },
  y: { x: 78, y: 30 },
  z: { x: 50, y: 82 },
};

const ES = {
  ...COMMON_ES,
  title: 'Distance-Vector convergiendo (Bellman-Ford, Fig. 5.6 del Kurose)',
  caption: 'Cada nodo arranca sabiendo solo a sus vecinos. Mirá las 3 tablas converger ronda a ronda.',
  tableOf: 'tabla de',
  to: 'a →',
  cost: 'costo',
  oneTable: '1 tabla = 1 router',
  believes: '(lo que ese router cree saber)',
  dests: 'destinos',
  minCost: 'costo mínimo estimado',
  self: 'a sí mismo',
  unknown: 'aún no sabe',
  changed: 'cambió esta ronda',
  traveling: 'vector viajando',
  init: 'Ronda 0 (inicialización): cada nodo conoce SOLO el costo directo a sus vecinos. Todo lo demás lo estima con esa info. Ahora cada uno le manda su vector de distancias a sus vecinos.',
  round: (n: number, ch: string, who: string) =>
    'Ronda ' + n + ': cada nodo aplica <strong>Bellman-Ford</strong> con los vectores que recibió: ' +
    '<code>D<sub>v</sub>(dest) = min<sub>w</sub> [ c(v,w) + D<sub>w</sub>(dest) ]</code>. ' +
    'Cambió: <strong>' + ch + '</strong>. Solo los que cambiaron (' + who + ') vuelven a mandar su vector.',
  converged: (n: number) =>
    '¡CONVERGIÓ! Esta ronda <strong>no cambió NINGUNA celda</strong> → las tablas son estables. Cada D<sub>v</sub>(dest) es ya el <strong>costo de camino mínimo</strong>. Le tomó ' +
    n + ' ronda(s) de intercambio productiva(s).',
  doneExtra: ' <strong>Buenas noticias viajan rápido</strong>; las malas (caída de enlace) pueden gatillar el count-to-infinity: ese caso está en el otro diagrama.',
  idle: 'Presioná Reproducir: cada nodo empieza sabiendo solo a sus vecinos, y con Bellman-Ford converge al costo mínimo hacia todos.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Distance-vector converging (Bellman-Ford, Kurose Fig. 5.6)',
  caption: 'Each node starts out knowing only its neighbors. Watch the 3 tables converge round by round.',
  tableOf: 'table of',
  to: 'to →',
  cost: 'cost',
  oneTable: '1 table = 1 router',
  believes: '(what that router believes it knows)',
  dests: 'destinations',
  minCost: 'estimated least cost',
  self: 'to itself',
  unknown: 'not known yet',
  changed: 'changed this round',
  traveling: 'vector in transit',
  init: 'Round 0 (initialization): each node knows ONLY the direct cost to its neighbors. Everything else is estimated from that info. Now each one sends its distance vector to its neighbors.',
  round: (n, ch, who) =>
    'Round ' + n + ': each node applies <strong>Bellman-Ford</strong> to the vectors it received: ' +
    '<code>D<sub>v</sub>(dest) = min<sub>w</sub> [ c(v,w) + D<sub>w</sub>(dest) ]</code>. ' +
    'Changed: <strong>' + ch + '</strong>. Only the ones that changed (' + who + ') send their vector again.',
  converged: (n) =>
    'CONVERGED! This round <strong>changed NO cell at all</strong> → the tables are stable. Every D<sub>v</sub>(dest) is now the <strong>least-cost path cost</strong>. It took ' +
    n + ' productive exchange round(s).',
  doneExtra: ' <strong>Good news travels fast</strong>; bad news (a link failure) can trigger count-to-infinity: that case is in the other diagram.',
  idle: 'Press Play: each node starts out knowing only its neighbors, and with Bellman-Ford converges to the least cost towards all of them.',
};

type Text = typeof ES;

function roundMsg(t: Text, r: RoundState): string {
  if (r.converged) return t.converged(r.round - 1);
  if (r.round === 0) return t.init;
  return t.round(r.round, r.ch, (r.send ?? []).join(', '));
}

@Component({
  selector: 'app-dvconv-detail',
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

      <div class="board">
        <div class="graph">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="pos.x.x" [attr.y1]="pos.x.y" [attr.x2]="pos.y.x" [attr.y2]="pos.y.y" class="edge" />
            <line [attr.x1]="pos.y.x" [attr.y1]="pos.y.y" [attr.x2]="pos.z.x" [attr.y2]="pos.z.y" class="edge" />
            <line [attr.x1]="pos.x.x" [attr.y1]="pos.x.y" [attr.x2]="pos.z.x" [attr.y2]="pos.z.y" class="edge" />
            <!-- vectores viajando (envío) -->
            @for (b of beams(); track $index) {
              <line [attr.x1]="b.x1" [attr.y1]="b.y1" [attr.x2]="b.dx" [attr.y2]="b.dy" class="beam" />
            }
          </svg>
          <div class="elabel" [style.left.%]="(pos.x.x + pos.y.x)/2" [style.top.%]="(pos.x.y + pos.y.y)/2 - 4">c(x,y)=2</div>
          <div class="elabel" [style.left.%]="(pos.y.x + pos.z.x)/2 + 4" [style.top.%]="(pos.y.y + pos.z.y)/2">c(y,z)=1</div>
          <div class="elabel" [style.left.%]="(pos.x.x + pos.z.x)/2 - 4" [style.top.%]="(pos.x.y + pos.z.y)/2">c(x,z)=7</div>
          @for (n of nodes; track n) {
            <div class="gnode" [class]="'n-' + n" [class.sending]="isSending(n)" [style.left.%]="pos[n].x" [style.top.%]="pos[n].y">{{ n }}</div>
          }
          @for (b of progress() < 1 ? beams() : []; track 'd' + $index) {
            <div class="vdot" [style.left.%]="b.dx" [style.top.%]="b.dy"></div>
          }
        </div>

        <div class="tables">
          @for (n of nodes; track n) {
            <div class="dtable" [class]="'t-' + n">
              <div class="dthead">{{ t().tableOf }} <b>{{ n }}</b> · D<sub>{{ n }}</sub>(·)</div>
              <div class="dtrow th">
                <span class="dest">{{ t().to }}</span>
                @for (d of nodes; track d) { <span class="cell">{{ d }}</span> }
              </div>
              <div class="dtrow">
                <span class="dest">{{ t().cost }}</span>
                @for (d of nodes; track d) {
                  <span class="cell" [class.self]="d === n" [class.chg]="isChanged(n, d)">{{ cellVal(n, d) }}</span>
                }
              </div>
            </div>
          }
        </div>
      </div>

      <div class="legend">
        <span class="lg"><b>{{ t().oneTable }}</b> {{ t().believes }}</span>
        <span class="lg"><span class="sw dest-sw">{{ t().to }}</span> {{ t().dests }} · <span class="sw cost-sw">{{ t().cost }}</span> {{ t().minCost }}</span>
        <span class="lg"><span class="sw zero-sw">0</span> {{ t().self }} · <span class="sw inf-sw">∞</span> {{ t().unknown }}</span>
        <span class="lg"><span class="sw chg-sw">7→3</span> {{ t().changed }} · <span class="dot-sw"></span> {{ t().traveling }}</span>
      </div>

      <app-step-footer [anim]="this" [total]="rounds.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .graph { position: relative; width: 260px; flex-shrink: 0; background: var(--w-stage); border: 1px solid var(--border); border-radius: 10px; min-height: 240px; }
    .graph svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .edge { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    .beam { stroke: var(--st-act); stroke-width: 1; vector-effect: non-scaling-stroke; opacity: 0.6; }
    .elabel { position: absolute; transform: translate(-50%,-50%); font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text-dim); background: var(--w-stage); padding: 0 5px; border-radius: 5px; border: 1px solid var(--w-line); white-space: nowrap; }
    .gnode { position: absolute; transform: translate(-50%,-50%); z-index: 3; width: 46px; height: 46px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: 'Segoe UI', system-ui, Arial, sans-serif; font-size: 1.4rem; font-style: italic; font-weight: 800; color: var(--text); background: var(--w-card); border: 2px solid var(--st-idle-line); transition: box-shadow 0.3s, border-color 0.3s; }
    .gnode.sending { border-color: var(--st-act); background: var(--st-act-bg); }
    .vdot { position: absolute; transform: translate(-50%,-50%); z-index: 4; width: 11px; height: 11px; border-radius: 50%; background: var(--st-act); border: 1.5px solid var(--w-stage); }

    .tables { flex: 1; display: flex; gap: 10px; flex-wrap: wrap; align-content: flex-start; }
    .dtable { flex: 1; min-width: 150px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .dthead { font-size: 0.8rem; color: var(--text); margin-bottom: 8px; } .dthead b { color: var(--text); }
    .dtrow { display: grid; grid-template-columns: 1.1fr 1fr 1fr 1fr; gap: 4px; align-items: center; margin-bottom: 4px; }
    .dtrow.th .cell { color: var(--st-idle); font-weight: 700; }
    .dest { font-size: 0.66rem; color: var(--text-dim); font-family: Consolas, monospace; }
    .cell { text-align: center; font-family: Consolas, monospace; font-weight: 800; font-size: 0.95rem; color: var(--text); background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 6px; padding: 5px 0; transition: background 0.3s, color 0.3s, box-shadow 0.3s; }
    .cell.self { color: var(--st-idle); background: transparent; border-color: transparent; }
    .cell.chg { background: var(--st-act-bg); color: var(--st-act-fg); }

    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 10px; padding: 8px 10px; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 8px; font-size: 0.72rem; color: var(--text-dim); }
    .lg { display: inline-flex; align-items: center; gap: 5px; } .lg b { color: var(--text); }
    .sw { font-family: Consolas, monospace; font-weight: 800; font-size: 0.72rem; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--w-line); }
    .dest-sw { color: var(--text-dim); background: transparent; } .cost-sw { color: var(--text); background: var(--w-stage); }
    .zero-sw { color: var(--st-idle); background: transparent; } .inf-sw { color: var(--text); background: var(--w-stage); }
    .chg-sw { color: var(--st-act-fg); background: var(--st-act-bg); border-color: var(--st-act); }
    .dot-sw { width: 10px; height: 10px; border-radius: 50%; background: var(--st-act); }

    @media (max-width: 760px) { .board { flex-direction: column; } .graph { width: 100%; } }
  `,
})
export class DvconvDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly rounds = ROUNDS;
  readonly nodes = NODES;
  readonly pos = POS;

  protected stepCount(): number {
    return ROUNDS.length;
  }
  protected override stepTravel(): number {
    return 500;
  }
  protected override stepDwell(): number {
    return 4200;
  }

  readonly cur = computed(() => {
    const i = this.index();
    if (i < 0) return null;
    return ROUNDS[Math.min(i, ROUNDS.length - 1)];
  });

  cellVal(n: NodeId, d: NodeId): string {
    const c = this.cur();
    if (!c) return fmt(ROUNDS[0].D[n][d]);
    return fmt(c.D[n][d]);
  }
  isChanged(n: NodeId, d: NodeId): boolean {
    const c = this.cur();
    if (!c || this.finished()) return false;
    return c.changed[n].includes(d);
  }
  isSending(n: NodeId): boolean {
    const c = this.cur();
    if (!c || this.finished()) return false;
    return (c.send ?? []).includes(n) && this.progress() >= 0.5;
  }

  /** vectores viajando entre vecinos al final de la ronda */
  readonly beams = computed(() => {
    const c = this.cur();
    if (!c || this.finished() || !(c.send ?? []).length) return [];
    const p = this.progress();
    if (p < 0.5) return [];
    const t = (p - 0.5) / 0.5;
    const edges: [NodeId, NodeId][] = [['x', 'y'], ['y', 'z'], ['x', 'z']];
    const out: { x1: number; y1: number; dx: number; dy: number }[] = [];
    for (const [a, b] of edges) {
      // cada nodo que manda, manda por sus dos enlaces
      if (c.send!.includes(a)) out.push({ x1: POS[a].x, y1: POS[a].y, dx: POS[a].x + (POS[b].x - POS[a].x) * t, dy: POS[a].y + (POS[b].y - POS[a].y) * t });
      if (c.send!.includes(b)) out.push({ x1: POS[b].x, y1: POS[b].y, dx: POS[b].x + (POS[a].x - POS[b].x) * t, dy: POS[b].y + (POS[a].y - POS[b].y) * t });
    }
    return out;
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return roundMsg(t, ROUNDS[ROUNDS.length - 1]) + t.doneExtra;
    const c = this.cur();
    if (!c) return t.idle;
    return roundMsg(t, c);
  });

  ngOnDestroy(): void {
    this.destroy();
  }
}
