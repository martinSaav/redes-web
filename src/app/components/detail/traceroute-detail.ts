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

interface TrStep {
  from: Pos;
  to: Pos;
  text: string;
  /** Time Exceeded reports a death (red); Port Unreachable means we reached the destination (green) */
  color?: string;
  msg: string;
  static?: boolean;
  boom?: boolean; // TTL agotado en este nodo
  line?: number; // línea de terminal que aparece al completar el paso
}

const PC: Pos = { x: 12, y: 50 };
const R1: Pos = { x: 37, y: 50 };
const R2: Pos = { x: 62, y: 50 };
const DST: Pos = { x: 87, y: 50 };

const STEPS: TrStep[] = [
  {
    from: PC, to: PC, text: '$ traceroute www.ejemplo.com', static: true,
    msg: 'Traceroute quiere descubrir <strong>la ruta salto a salto</strong>. Su truco: mandar datagramas UDP (a un puerto improbable, ej. 33434) con <strong>TTL creciente</strong>, y hacer que "mueran a propósito" en cada router del camino.',
  },
  {
    from: PC, to: R1, text: 'UDP :33434 · TTL=1',
    msg: 'Primer datagrama: <strong>TTL=1</strong>. Cada router decrementa el TTL en 1…',
  },
  {
    from: R1, to: R1, text: 'TTL 1→0', static: true, boom: true,
    msg: 'R1 decrementa: <strong>TTL=0 → DESCARTA el datagrama</strong>. Pero no lo descarta en silencio: le avisa al origen…',
  },
  {
    from: R1, to: PC, text: 'ICMP Time Exceeded (tipo 11)', color: 'var(--st-dead)', line: 0,
    msg: '<strong>ICMP Time Exceeded</strong>, y ese mensaje viene con la <strong>IP de R1</strong>. Traceroute mide el RTT y escribe la línea 1 en la terminal →',
  },
  {
    from: PC, to: R1, text: 'UDP :33435 · TTL=2',
    msg: 'Segundo datagrama, <strong>TTL=2</strong>: este sobrevive a R1…',
  },
  {
    from: R1, to: R2, text: 'TTL=1',
    msg: '…R1 lo decrementa a 1 y lo reenvía…',
  },
  {
    from: R2, to: R2, text: 'TTL 1→0', static: true, boom: true,
    msg: '…y muere en R2. Mismo mecanismo: descarte + aviso ICMP.',
  },
  {
    from: R2, to: PC, text: 'ICMP Time Exceeded (tipo 11)', color: 'var(--st-dead)', line: 1,
    msg: 'Salto 2 identificado: la IP de R2 y su RTT quedan en la terminal.',
  },
  {
    from: PC, to: R1, text: 'UDP :33436 · TTL=3',
    msg: 'Tercer datagrama, <strong>TTL=3</strong>…',
  },
  {
    from: R1, to: R2, text: 'TTL=2',
    msg: '…pasa R1 (TTL=2)…',
  },
  {
    from: R2, to: DST, text: 'TTL=1 → ¡llega!',
    msg: '…pasa R2 (TTL=1) y <strong>LLEGA al destino</strong>. Pero el puerto UDP 33436 no tiene ningún proceso escuchando…',
  },
  {
    from: DST, to: PC, text: 'ICMP Port Unreachable (tipo 3)', color: 'var(--st-ok)', line: 2,
    msg: 'El destino responde <strong>ICMP Port Unreachable</strong> (tipo 3, código puerto): una señal <strong>DISTINTA</strong> a Time Exceeded. Así traceroute sabe que llegó al final y corta.',
  },
];

const TERM_LINES = [
  { n: 1, ip: '10.0.0.1      (R1)', rtt: '2.1 ms' },
  { n: 2, ip: '200.51.3.9    (R2)', rtt: '11.4 ms' },
  { n: 3, ip: '198.51.100.10', rtt: '23.8 ms' },
];

const ES = {
  ...COMMON_ES,
  title: 'Traceroute en detalle: TTL + ICMP, con la terminal en vivo',
  caption: 'Datagramas que mueren a propósito en cada salto, y la salida real que se va imprimiendo.',
  yourPc: 'Tu PC',
  dest: 'Destino',
  closedPort: 'puerto UDP cerrado',
  cmd: '$ traceroute www.ejemplo.com',
  complete: 'traza completa: 3 saltos',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Ruta mapeada</strong> con TTL creciente + dos tipos de ICMP: <strong>Time Exceeded (11)</strong> en cada salto intermedio y <strong>Port Unreachable (3)</strong> como señal de llegada. El mismo ICMP da vida a <code>ping</code> (Echo request/reply, tipos 8/0). En la vida real se mandan 3 sondas por TTL: por eso ves 3 tiempos por línea.',
  idle: 'Presioná Reproducir y mirá la terminal: cada ICMP que vuelve imprime una línea, como el traceroute de verdad.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'Traceroute in detail: TTL + ICMP, with a live terminal',
  caption: 'Datagrams that die on purpose at every hop, and the real output being printed as it goes.',
  yourPc: 'Your PC',
  dest: 'Destination',
  closedPort: 'closed UDP port',
  cmd: '$ traceroute www.example.com',
  complete: 'trace complete: 3 hops',
  words: {
    '$ traceroute www.ejemplo.com': '$ traceroute www.example.com',
    'ICMP Time Exceeded (tipo 11)': 'ICMP Time Exceeded (type 11)',
    'TTL=1 → ¡llega!': 'TTL=1 → it arrives!',
    'ICMP Port Unreachable (tipo 3)': 'ICMP Port Unreachable (type 3)',
  },
  steps: [
    'Traceroute wants to discover <strong>the route hop by hop</strong>. Its trick: send UDP datagrams (to an unlikely port, e.g. 33434) with an <strong>increasing TTL</strong>, and make them "die on purpose" at each router along the way.',
    'First datagram: <strong>TTL=1</strong>. Every router decrements the TTL by 1…',
    'R1 decrements: <strong>TTL=0 → it DISCARDS the datagram</strong>. But it doesn’t discard it silently: it notifies the source…',
    '<strong>ICMP Time Exceeded</strong>, and that message carries <strong>R1’s IP</strong>. Traceroute measures the RTT and writes line 1 in the terminal →',
    'Second datagram, <strong>TTL=2</strong>: this one survives R1…',
    '…R1 decrements it to 1 and forwards it…',
    '…and it dies at R2. Same mechanism: discard + ICMP notice.',
    'Hop 2 identified: R2’s IP and its RTT are left in the terminal.',
    'Third datagram, <strong>TTL=3</strong>…',
    '…it gets past R1 (TTL=2)…',
    '…gets past R2 (TTL=1) and <strong>REACHES the destination</strong>. But no process is listening on UDP port 33436…',
    'The destination replies <strong>ICMP Port Unreachable</strong> (type 3, port code): a <strong>DIFFERENT</strong> signal from Time Exceeded. That’s how traceroute knows it reached the end and stops.',
  ],
  done: '<strong>Route mapped</strong> with an increasing TTL + two kinds of ICMP: <strong>Time Exceeded (11)</strong> at every intermediate hop and <strong>Port Unreachable (3)</strong> as the arrival signal. The same ICMP powers <code>ping</code> (Echo request/reply, types 8/0). In real life 3 probes are sent per TTL: that’s why you see 3 times per line.',
  idle: 'Press Play and watch the terminal: every ICMP that comes back prints a line, just like the real traceroute.',
};

@Component({
  selector: 'app-traceroute-detail',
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

      <div class="board with-panel">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="pc.x" [attr.y1]="pc.y" [attr.x2]="r1.x" [attr.y2]="r1.y" />
            <line [attr.x1]="r1.x" [attr.y1]="r1.y" [attr.x2]="r2.x" [attr.y2]="r2.y" />
            <line [attr.x1]="r2.x" [attr.y1]="r2.y" [attr.x2]="dst.x" [attr.y2]="dst.y" />
          </svg>

          <div class="node pcn" [class.active]="active(pc)" [style.left.%]="pc.x" [style.top.%]="pc.y">
            <strong>{{ t().yourPc }}</strong><small>traceroute</small>
          </div>
          <div class="node rn" [class.boom]="boomAt(r1)" [class.active]="active(r1)" [style.left.%]="r1.x" [style.top.%]="r1.y">
            <strong>R1</strong><small>10.0.0.1</small>
          </div>
          <div class="node rn" [class.boom]="boomAt(r2)" [class.active]="active(r2)" [style.left.%]="r2.x" [style.top.%]="r2.y">
            <strong>R2</strong><small>200.51.3.9</small>
          </div>
          <div class="node dstn" [class.active]="active(dst)" [style.left.%]="dst.x" [style.top.%]="dst.y">
            <strong>{{ t().dest }}</strong><small>{{ t().closedPort }}</small>
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ c.text }}
            </div>
          }
        </div>

        <div class="term">
          <div class="tbar"><span class="wd"></span><span class="wd"></span><span class="wd"></span> terminal</div>
          <div class="tbody">
            <div class="tline cmd">{{ t().cmd }}</div>
            <div class="tline dim">traceroute to 198.51.100.10, 30 hops max</div>
            @for (l of termLines(); track l.n) {
              <div class="tline" [class.flash]="l.flash">
                <span class="hop">{{ l.n }}</span> {{ l.ip }} <span class="rtt">{{ l.rtt }}</span>
              </div>
            }
            @if (finished()) {
              <div class="tline done">{{ t().complete }}</div>
            }
            <div class="cursor">█</div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 270px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 92px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.boom { border-color: var(--st-dead); background: var(--st-dead-bg); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.68rem; color: var(--text);
      white-space: nowrap;
      /* below the line, so it doesn't cover the node it reaches */
      margin-top: 54px;
    }

    .term { width: 300px; flex-shrink: 0; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column; }
    .tbar { background: var(--w-card); border-bottom: 1px solid var(--w-line); padding: 6px 10px; font-size: 0.7rem; color: var(--text-dim); display: flex; align-items: center; gap: 5px; }
    .wd { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--st-idle-line); }
    .tbody { padding: 10px 12px; font-family: Consolas, monospace; font-size: 0.7rem; line-height: 1.7; }
    .tline { color: var(--text-dim); white-space: pre; }
    .tline.cmd { color: var(--text); }
    .tline.dim { color: var(--st-idle); }
    .tline.done { color: var(--st-ok-fg); font-style: italic; }
    .tline.flash { background: var(--st-act-bg); border-radius: 4px; }
    .hop { color: var(--text); font-weight: 700; }
    .rtt { color: var(--st-idle); }
    .cursor { color: var(--text-dim); animation: blink 1s step-end infinite; }
    @keyframes blink { 50% { opacity: 0; } }

    @media (max-width: 640px) { .node { min-width: 0; padding: 7px 8px; } }
  `,
})
export class TracerouteDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly pc = PC;
  readonly r1 = R1;
  readonly r2 = R2;
  readonly dst = DST;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1200;
  }
  protected override stepDwell(i: number): number {
    return 2600;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    return {
      text: this.t().words[s.text] ?? s.text,
      color: s.color ?? 'var(--st-act)',
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
    };
  });

  readonly termLines = computed(() => {
    const i = this.index();
    const p = this.progress();
    const fin = this.finished();
    const out: { n: number; ip: string; rtt: string; flash: boolean }[] = [];
    for (let si = 0; si < STEPS.length; si++) {
      const ln = STEPS[si].line;
      if (ln === undefined) continue;
      const reached = fin || si < i || (si === i && p >= 1);
      if (!reached) continue;
      out.push({ ...TERM_LINES[ln], flash: !fin && si === i && p >= 1 });
    }
    return out;
  });

  boomAt(pos: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = STEPS[i];
    return !!s.boom && s.from.x === pos.x && s.from.y === pos.y && this.progress() >= 1;
  }

  active(p: Pos): boolean {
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
