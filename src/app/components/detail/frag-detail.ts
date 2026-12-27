import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

interface Pos {
  x: number;
  y: number;
}

interface FragStep {
  from: Pos;
  to: Pos;
  text: string;
  color?: string;
  msg: string;
  static?: boolean;
  frags?: number; // filas de la tabla de fragmentos visibles
  arrived?: number; // fragmentos ya llegados al destino ()
  reassembled?: boolean;
}

const SRC: Pos = { x: 14, y: 50 };
const R1: Pos = { x: 42, y: 50 };
const DST: Pos = { x: 86, y: 50 };

const STEPS: FragStep[] = [
  {
    from: SRC, to: SRC, text: 'datagrama · 4.000 B · id=777', static: true, frags: 0, arrived: 0,
    msg: 'El origen arma un datagrama de <strong>4.000 bytes</strong> (20 de header + 3.980 de datos), con <strong>identifier = 777</strong>. El primer enlace lo banca (MTU 4.000)…',
  },
  {
    from: SRC, to: R1, text: '4.000 B', frags: 0, arrived: 0,
    msg: 'Viaja entero hasta R1. Pero el <strong>PRÓXIMO enlace es Ethernet: MTU 1.500</strong>. El datagrama no entra.',
  },
  {
    from: R1, to: R1, text: 'fragmentando…', static: true, frags: 3, arrived: 0,
    msg: 'R1 <strong>FRAGMENTA</strong> en 3 datagramas (tabla →): todos con el <strong>mismo identifier 777</strong>, cada uno con su <strong>offset</strong> (posición de sus datos, en unidades de 8 bytes: 1480/8 = 185) y el flag <strong>MF</strong> (more fragments) en 1, salvo el último.',
  },
  {
    from: R1, to: DST, text: 'frag 1 · offset 0 · MF=1', frags: 3, arrived: 1,
    msg: 'Fragmento 1: bytes 0–1479, offset 0, MF=1 ("viene más"). Cada fragmento es un <strong>datagrama IP completo</strong> con su propio header.',
  },
  {
    from: R1, to: DST, text: 'frag 2 · offset 185 · MF=1', frags: 3, arrived: 2,
    msg: 'Fragmento 2: bytes 1480–2959, offset 185 (× 8 = byte 1480), MF=1. Los fragmentos pueden viajar por <strong>caminos distintos</strong> y llegar desordenados.',
  },
  {
    from: R1, to: DST, text: 'frag 3 · offset 370 · MF=0', frags: 3, arrived: 3,
    msg: 'Fragmento 3 (último): offset 370, <strong>MF=0</strong> ("acá termina"). Con offset + MF + longitud, el destino sabe exactamente cómo rearmar.',
  },
  {
    from: DST, to: DST, text: 'reensamblando…', static: true, frags: 3, arrived: 3, reassembled: true,
    msg: 'El <strong>reensamblado se hace ÚNICAMENTE en el host destino</strong>: nunca en routers intermedios (no cargar al núcleo con estado y trabajo: complejidad a los extremos). Junta los 3 por identifier=777, los ordena por offset…',
  },
];

const FRAG_ROWS = [
  { n: 'frag 1', bytes: '1.500 B', id: '777', off: '0', mf: '1' },
  { n: 'frag 2', bytes: '1.500 B', id: '777', off: '185', mf: '1' },
  { n: 'frag 3', bytes: '1.040 B', id: '777', off: '370', mf: '0' },
];

const ES = {
  ...COMMON_ES,
  title: 'Fragmentación IP: 4.000 bytes contra un MTU de 1.500',
  caption: 'Identifier + offset + flag MF, y la regla de oro: reensambla SOLO el destino.',
  mtu1: 'MTU 4.000',
  mtu2: 'MTU 1.500',
  src: 'Origen',
  srcSub: 'datagrama 4.000 B',
  r1Sub: 'acá se fragmenta',
  dst: 'Destino',
  dstSub: 'único que reensambla',
  reassembled: 'reensamblado',
  table: 'Fragmentos (en R1)',
  thousands: '.',
  tableEmpty: '(todavía viaja entero)',
  tableFoot:
    'offset en unidades de <strong>8 bytes</strong> (1480 ÷ 8 = 185) · si falta UN fragmento, se descarta TODO (y TCP repone) · <strong>IPv6 no fragmenta en routers</strong>: ICMPv6 "Packet Too Big" → el origen ajusta (Path MTU Discovery)',
  texts: STEPS.map((s) => s.text),
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Reensamblado completo en el destino.</strong> Los 3 campos que lo hacen posible: <strong>identifier</strong> (mismo datagrama), <strong>offset</strong> (posición, en unidades de 8 bytes) y <strong>MF</strong> (¿viene más?). Si un fragmento se pierde, se descarta el datagrama ENTERO, y TCP lo repone completo. <strong>IPv6 eliminó la fragmentación en routers</strong>: el origen ajusta con Path MTU Discovery.',
  idle: 'Presioná Reproducir: un datagrama de 4.000 bytes se topa con un enlace de MTU 1.500. Mirá la tabla de fragmentos que arma R1.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'IP fragmentation: 4,000 bytes against an MTU of 1,500',
  caption: 'Identifier + offset + MF flag, and the golden rule: ONLY the destination reassembles.',
  mtu1: 'MTU 4,000',
  mtu2: 'MTU 1,500',
  src: 'Source',
  srcSub: '4,000 B datagram',
  r1Sub: 'fragments here',
  dst: 'Destination',
  dstSub: 'the only one that reassembles',
  reassembled: 'reassembled',
  table: 'Fragments (at R1)',
  thousands: ',',
  tableEmpty: '(still traveling whole)',
  tableFoot:
    'offset in units of <strong>8 bytes</strong> (1480 ÷ 8 = 185) · if ONE fragment is missing, EVERYTHING is discarded (and TCP resends it) · <strong>IPv6 does not fragment at routers</strong>: ICMPv6 "Packet Too Big" → the source adjusts (Path MTU Discovery)',
  texts: [
    'datagram · 4,000 B · id=777',
    '4,000 B',
    'fragmenting…',
    'frag 1 · offset 0 · MF=1',
    'frag 2 · offset 185 · MF=1',
    'frag 3 · offset 370 · MF=0',
    'reassembling…',
  ],
  steps: [
    'The source builds a <strong>4,000-byte</strong> datagram (20 of header + 3,980 of data), with <strong>identifier = 777</strong>. The first link can carry it (MTU 4,000)…',
    'It travels whole up to R1. But the <strong>NEXT link is Ethernet: MTU 1,500</strong>. The datagram does not fit.',
    'R1 <strong>FRAGMENTS</strong> it into 3 datagrams (table →): all with the <strong>same identifier 777</strong>, each with its <strong>offset</strong> (position of its data, in units of 8 bytes: 1480/8 = 185) and the <strong>MF</strong> (more fragments) flag set to 1, except the last one.',
    'Fragment 1: bytes 0–1479, offset 0, MF=1 ("more to come"). Each fragment is a <strong>complete IP datagram</strong> with its own header.',
    'Fragment 2: bytes 1480–2959, offset 185 (× 8 = byte 1480), MF=1. Fragments can travel over <strong>different paths</strong> and arrive out of order.',
    'Fragment 3 (last): offset 370, <strong>MF=0</strong> ("this is the end"). With offset + MF + length, the destination knows exactly how to put it back together.',
    '<strong>Reassembly happens ONLY at the destination host</strong>: never at intermediate routers (don’t burden the core with state and work: complexity at the edges). It gathers the 3 by identifier=777, sorts them by offset…',
  ],
  done: '<strong>Reassembly complete at the destination.</strong> The 3 fields that make it possible: <strong>identifier</strong> (same datagram), <strong>offset</strong> (position, in units of 8 bytes) and <strong>MF</strong> (more coming?). If a fragment is lost, the WHOLE datagram is discarded, and TCP resends it in full. <strong>IPv6 removed fragmentation at routers</strong>: the source adjusts with Path MTU Discovery.',
  idle: 'Press Play: a 4,000-byte datagram runs into a link with an MTU of 1,500. Watch the fragment table R1 builds.',
};

@Component({
  selector: 'app-frag-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepControls, StepFooter, KeepInside],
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
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="src.x" [attr.y1]="src.y" [attr.x2]="r1.x" [attr.y2]="r1.y" />
            <line [attr.x1]="r1.x" [attr.y1]="r1.y" [attr.x2]="dst.x" [attr.y2]="dst.y" />
          </svg>

          <div class="linklabel" style="left: 26%; top: 34%">{{ t().mtu1 }}</div>
          <div class="linklabel warn" style="left: 64%; top: 34%">{{ t().mtu2 }}</div>

          <div class="node srcn" [class.active]="activeN(src)" [style.left.%]="src.x" [style.top.%]="src.y">
            <strong>{{ t().src }}</strong><small>{{ t().srcSub }}</small>
          </div>
          <div class="node rn" [class.active]="activeN(r1)" [style.left.%]="r1.x" [style.top.%]="r1.y">
            <strong>R1</strong><small>{{ t().r1Sub }}</small>
          </div>
          <div class="node dstn" [class.reok]="reassembled()" [class.active]="activeN(dst)" [style.left.%]="dst.x" [style.top.%]="dst.y">
            <strong>{{ t().dst }}</strong><small>{{ t().dstSub }}</small>
            @if (reassembled()) {
              <span class="chip ok">{{ t().reassembled }}</span>
            }
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().table }}</div>
          <div class="trow th"><span></span><span>bytes</span><span>id</span><span>offset</span><span>MF</span><span></span></div>
          @for (r of fragRows(); track r.n) {
            <div class="trow" [class.flash]="r.flash">
              <span class="fn">{{ r.n }}</span>
              <span>{{ r.bytes.replace('.', t().thousands) }}</span>
              <span class="id">{{ r.id }}</span>
              <span class="off">{{ r.off }}</span>
              <span class="mf">{{ r.mf }}</span>
              <span class="ok">{{ r.done ? 'OK' : '' }}</span>
            </div>
          }
          @if (fragRows().length === 0) {
            <div class="tempty">{{ t().tableEmpty }}</div>
          }
          <div class="tfoot" [innerHTML]="t().tableFoot"></div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 260px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .linklabel { position: absolute; transform: translate(-50%, -50%); font-size: 0.62rem; color: var(--st-idle); background: var(--w-card); padding: 1px 8px; border-radius: 8px; border: 1px solid var(--w-line); white-space: nowrap; }
    /* the small-MTU link is the one that forces the router to fragment */
    .linklabel.warn { color: var(--st-wait-fg); border-color: var(--st-wait); }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 104px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); white-space: nowrap; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.reok { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .node .chip { margin-top: 3px; }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3; margin-top: 50px;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
    }

    .table { width: 292px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 0.9fr 0.9fr 0.5fr 0.7fr 0.4fr 0.3fr; gap: 3px; font-family: Consolas, monospace; font-size: 0.64rem; padding: 5px 7px; border-radius: 6px; color: var(--text); align-items: center; }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.56rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .fn { color: var(--text); font-weight: 700; }
    .mf { text-align: center; }
    .ok { color: var(--st-ok-fg); font-weight: 800; font-size: 0.58rem; }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.6rem; padding-top: 8px; line-height: 1.55; }
    .tfoot ::ng-deep strong { color: var(--text-dim); }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
    @media (max-width: 640px) {
      .canvas { min-height: 210px; }
      .node { min-width: 88px; padding: 7px 5px; }
      .node small { white-space: normal; }
    }
  `,
})
export class FragDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly src = SRC;
  readonly r1 = R1;
  readonly dst = DST;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1300;
  }
  protected override stepDwell(i: number): number {
    return 3300;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    if (this.reassembled()) return null; // the node says so
    const p = this.ease(this.progress());
    return {
      text: this.t().texts[i],
      color: s.color ?? 'var(--st-act)',
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
    };
  });

  readonly fragRows = computed(() => {
    const i = this.index();
    if (i < 0) return [];
    const p = this.progress();
    const fin = this.finished();
    const cur = STEPS[i];
    const prev = i > 0 ? STEPS[i - 1] : null;
    const frags = fin ? 3 : p >= 1 ? (cur.frags ?? 0) : (prev?.frags ?? 0);
    const arrived = fin ? 3 : p >= 1 ? (cur.arrived ?? 0) : (prev?.arrived ?? 0);
    const justFragmented = !fin && p >= 1 && (cur.frags ?? 0) > (prev?.frags ?? 0);
    return FRAG_ROWS.slice(0, frags).map((r, idx) => ({
      ...r,
      done: idx < arrived,
      flash: justFragmented,
    }));
  });

  readonly reassembled = computed(() => {
    if (this.finished()) return true;
    const i = this.index();
    if (i < 0) return false;
    return !!STEPS[i].reassembled && this.progress() >= 1;
  });

  activeN(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = STEPS[i];
    return (s.from.x === p.x && s.from.y === p.y) || (s.to.x === p.x && s.to.y === p.y);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    if (this.finished()) return t.done;
    const i = this.index();
    if (i < 0) return t.idle;
    return t.steps[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
