import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

/* Redes celulares 4G/LTE: arquitectura all-IP (eNodeB, MME, S-GW, PDN-GW, HSS)
   con separación control/datos; y handover entre estaciones base sin cortar. */

type NId = string;
interface Pkt { from: NId; to: NId; text: string; color?: string; }
interface CStep { pkts: Pkt[]; msg: string; static?: boolean; hi?: NId[]; plane?: 'control' | 'data'; }

/* --- Vista arquitectura --- */
const APOS: Record<NId, { x: number; y: number }> = {
  ue: { x: 12, y: 55 },
  enb: { x: 34, y: 55 },
  mme: { x: 56, y: 22 },
  hss: { x: 80, y: 22 },
  sgw: { x: 56, y: 71 },
  pgw: { x: 78, y: 71 },
  net: { x: 91, y: 49 },
};
const ALINKS: [NId, NId][] = [
  ['ue', 'enb'], ['enb', 'mme'], ['mme', 'hss'], ['enb', 'sgw'], ['sgw', 'pgw'], ['pgw', 'net'],
];
const ARCH: CStep[] = [
  {
    pkts: [{ from: 'ue', to: 'enb', text: 'radio' }], hi: ['ue', 'enb'],
    msg: 'El <strong>UE</strong> (tu celular) se conecta por radio a la <strong>eNodeB</strong>: la estación base LTE. Es el único tramo inalámbrico; de ahí en adelante es una red IP cableada.',
  },
  {
    pkts: [{ from: 'enb', to: 'mme', text: 'attach / auth' }, { from: 'mme', to: 'hss', text: 'verifica' }],
    hi: ['mme', 'hss'], plane: 'control',
    msg: '<strong>Plano de control</strong>: la <strong>MME</strong> autentica al UE consultando la <strong>HSS</strong> (base de datos de suscriptores), y arma los <em>bearers</em> (túneles) para la sesión. La MME NO toca los datos del usuario.',
  },
  {
    pkts: [{ from: 'enb', to: 'sgw', text: 'datos' }, { from: 'sgw', to: 'pgw', text: 'datos' }, { from: 'pgw', to: 'net', text: 'datos' }],
    hi: ['sgw', 'pgw', 'net'], plane: 'data',
    msg: '<strong>Plano de datos</strong>: los paquetes del usuario van eNodeB → <strong>S-GW</strong> (ancla local, sobrevive los handovers) → <strong>PDN-GW</strong> (borde hacia Internet, asigna IP y hace de gateway) → Internet.',
  },
  {
    pkts: [], static: true,
    msg: '<strong>LTE es all-IP</strong> y separa <strong>control</strong> (MME/HSS) de <strong>datos</strong> (S-GW/PDN-GW): igual idea que SDN. 5G profundiza esto (núcleo por microservicios, <em>network slicing</em>) para más capacidad y menor latencia.',
  },
];

/* --- Vista handover --- */
interface XY { x: number; y: number; }
const HPOS: { enbA: XY; enbB: XY; sgw: XY; mme: XY; ueStart: XY } = {
  enbA: { x: 26, y: 40 },
  enbB: { x: 74, y: 40 },
  sgw: { x: 50, y: 12 },
  mme: { x: 86, y: 12 },
  ueStart: { x: 26, y: 78 },
};
const HANDOVER: CStep[] = [
  {
    pkts: [{ from: 'enbA', to: 'ue', text: 'datos' }], hi: ['enbA'], static: true,
    msg: 'El <strong>UE</strong> está en la <strong>celda A</strong>, conectado a <strong>eNodeB-A</strong>, recibiendo datos. Y se está <strong>moviendo</strong> hacia la celda B (auto, subte…).',
  },
  {
    pkts: [], static: true, hi: ['enbA', 'enbB'],
    msg: 'A medida que avanza, la señal de <strong>A se debilita</strong> y la de <strong>B se fortalece</strong>. El UE <strong>mide</strong> ambas y le reporta a eNodeB-A: "estoy viendo mejor a B".',
  },
  {
    pkts: [{ from: 'enbA', to: 'enbB', text: 'handover request' }], hi: ['enbA', 'enbB'],
    msg: '<strong>eNodeB-A decide el handover</strong> y coordina con <strong>eNodeB-B</strong> (le pasa el contexto del UE). Se prepara la nueva celda ANTES de soltar la vieja → sin corte.',
  },
  {
    pkts: [{ from: 'enbB', to: 'mme', text: 'path switch' }], hi: ['enbB', 'mme'],
    msg: 'El UE ya está en la <strong>celda B</strong>. <strong>eNodeB-B le avisa a la MME</strong> que ahora lo atiende ella. Mientras tanto, eNodeB-A le reenvía a B los datos que todavía le llegan.',
  },
  {
    pkts: [{ from: 'mme', to: 'sgw', text: 'nuevo túnel → eNodeB-B' }], hi: ['mme', 'sgw'],
    msg: 'La MME le pide al S-GW que mueva el túnel, y el <strong>S-GW reengancha el camino de datos</strong> hacia eNodeB-B (por eso es el "ancla": no cambia aunque cambie la estación base).',
  },
  {
    pkts: [{ from: 'enbB', to: 'ue', text: 'datos (sin cortar)', color: 'var(--st-ok)' }], hi: ['enbB'],
    msg: '<strong>Handover completo</strong>: la sesión sigue viva, el usuario ni se enteró. Esta continuidad es lo que distingue a la red celular del WiFi (donde pasar a un AP de otra subred te cambia la IP y corta las conexiones).',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Redes celulares 4G/LTE: arquitectura y handover',
  caption: 'El núcleo all-IP (control vs datos) y cómo la conexión salta de celda sin cortarse.',
  archBtn: 'Arquitectura',
  ctrlPlane: 'plano de control',
  dataPlane: 'plano de datos',
  anchor: 'ancla de datos',
  cell: 'celda',
  subs: { ue: 'tu celular', enb: 'estación base', mme: 'control', hss: 'suscriptores', sgw: 'ancla datos', pgw: 'gateway IP', net: '' } as Record<NId, string>,
  words: {} as Record<string, string>,
  archSteps: ARCH.map((s) => s.msg),
  hoSteps: HANDOVER.map((s) => s.msg),
  archDone: '<strong>Núcleo LTE (EPC)</strong>: eNodeB (radio) + MME/HSS (control) + S-GW/PDN-GW (datos) → todo IP. Separar control de datos es lo que permite escalar y evolucionar a 5G. Probá la vista <strong>Handover</strong>.',
  hoDone: '<strong>Handover sin corte</strong>: la clave es preparar la celda destino ANTES de soltar la origen, y que el S-GW (ancla) reenganche el camino de datos. Por eso podés ver un video en el subte cambiando de antena sin que se corte.',
  idle: 'Presioná Reproducir. En "Arquitectura" seguí el control (MME/HSS) vs los datos (S-GW/PDN-GW); en "Handover", el celular saltando de celda.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: '4G/LTE cellular networks: architecture and handover',
  caption: 'The all-IP core (control vs data) and how the connection hops between cells without dropping.',
  archBtn: 'Architecture',
  ctrlPlane: 'control plane',
  dataPlane: 'data plane',
  anchor: 'data anchor',
  cell: 'cell',
  subs: { ue: 'your phone', enb: 'base station', mme: 'control', hss: 'subscribers', sgw: 'data anchor', pgw: 'IP gateway', net: '' },
  words: {
    'attach / auth': 'attach / auth',
    verifica: 'verifies',
    'datos': 'data',
    'datos (sin cortar)': 'data (no drop)',
    'nuevo túnel → eNodeB-B': 'new tunnel → eNodeB-B',
  },
  archSteps: [
    'The <strong>UE</strong> (your phone) connects over the radio to the <strong>eNodeB</strong>: the LTE base station. It is the only wireless stretch; from there on it is a wired IP network.',
    '<strong>Control plane</strong>: the <strong>MME</strong> authenticates the UE by querying the <strong>HSS</strong> (the subscriber database), and sets up the <em>bearers</em> (tunnels) for the session. The MME does NOT touch the user’s data.',
    '<strong>Data plane</strong>: the user’s packets go eNodeB → <strong>S-GW</strong> (local anchor, survives handovers) → <strong>PDN-GW</strong> (the edge towards the Internet, assigns the IP and acts as gateway) → Internet.',
    '<strong>LTE is all-IP</strong> and separates <strong>control</strong> (MME/HSS) from <strong>data</strong> (S-GW/PDN-GW): the same idea as SDN. 5G takes this further (a microservice-based core, <em>network slicing</em>) for more capacity and lower latency.',
  ],
  hoSteps: [
    'The <strong>UE</strong> is in <strong>cell A</strong>, connected to <strong>eNodeB-A</strong>, receiving data. And it is <strong>moving</strong> towards cell B (a car, the subway…).',
    'As it moves on, <strong>A’s signal weakens</strong> and <strong>B’s gets stronger</strong>. The UE <strong>measures</strong> both and reports to eNodeB-A: "I’m seeing B better".',
    '<strong>eNodeB-A decides on the handover</strong> and coordinates with <strong>eNodeB-B</strong> (it hands over the UE’s context). The new cell is prepared BEFORE letting go of the old one → no drop.',
    'The UE is now in <strong>cell B</strong>. <strong>eNodeB-B tells the MME</strong> that it serves the UE from now on. Meanwhile, eNodeB-A forwards to B the data that still reaches it.',
    'The MME asks the S-GW to move the tunnel, and the <strong>S-GW switches the data path</strong> over to eNodeB-B (that’s why it is the "anchor": it doesn’t change even when the base station does).',
    '<strong>Handover complete</strong>: the session stays alive, the user didn’t even notice. This continuity is what sets the cellular network apart from WiFi (where moving to an AP in another subnet changes your IP and drops the connections).',
  ],
  archDone: '<strong>The LTE core (EPC)</strong>: eNodeB (radio) + MME/HSS (control) + S-GW/PDN-GW (data) → all IP. Separating control from data is what lets it scale and evolve into 5G. Try the <strong>Handover</strong> view.',
  hoDone: '<strong>Seamless handover</strong>: the key is preparing the target cell BEFORE letting go of the source one, and having the S-GW (the anchor) switch the data path. That’s why you can watch a video on the subway while switching antennas without it cutting out.',
  idle: 'Press Play. In "Architecture", follow control (MME/HSS) vs data (S-GW/PDN-GW); in "Handover", the phone hopping between cells.',
};

@Component({
  selector: 'app-cellular-detail',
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
          <div class="seg" role="group" [attr.aria-label]="t().mode">
            <button type="button" [class.on]="mode() === 'arch'" [attr.aria-pressed]="mode() === 'arch'" (click)="setMode('arch')">{{ t().archBtn }}</button>
            <button type="button" [class.on]="mode() === 'ho'" [attr.aria-pressed]="mode() === 'ho'" (click)="setMode('ho')">Handover</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="canvas">
        @if (mode() === 'arch') {
          <div class="planelbl ctrl">{{ t().ctrlPlane }}</div>
          <div class="planelbl data">{{ t().dataPlane }}</div>
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            @for (l of alinks; track l[0] + l[1]) {
              <line [attr.x1]="apos[l[0]].x" [attr.y1]="apos[l[0]].y" [attr.x2]="apos[l[1]].x" [attr.y2]="apos[l[1]].y" class="wire" />
            }
          </svg>
          @for (n of anodes; track n) {
            <div class="node" [class]="'a-' + n" [class.hi]="isHi(n)" [style.left.%]="apos[n].x" [style.top.%]="apos[n].y">
              <strong>{{ label(n) }}</strong><small>{{ sub(n) }}</small>
            </div>
          }
          @for (p of pkts(); track $index) {
            <div appKeepInside class="pkt" [style.left.%]="p.x" [style.top.%]="p.y" [style.border-color]="p.color">{{ p.text }}</div>
          }
        } @else {
          <div class="cell ca" [class.dim]="hoIndex() >= 3"></div>
          <div class="cell cb" [class.on]="hoIndex() >= 3"></div>
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="hpos.sgw.x" [attr.y1]="hpos.sgw.y" [attr.x2]="hpos.enbA.x" [attr.y2]="hpos.enbA.y" class="wire" [class.hot]="hoIndex() >= 0 && !switched()" />
            <line [attr.x1]="hpos.sgw.x" [attr.y1]="hpos.sgw.y" [attr.x2]="hpos.enbB.x" [attr.y2]="hpos.enbB.y" class="wire" [class.hot]="switched()" />
            <line [attr.x1]="hpos.mme.x" [attr.y1]="hpos.mme.y" [attr.x2]="hpos.enbB.x" [attr.y2]="hpos.enbB.y" class="wire dash" />
            <line [attr.x1]="hpos.mme.x" [attr.y1]="hpos.mme.y" [attr.x2]="hpos.sgw.x" [attr.y2]="hpos.sgw.y" class="wire dash" />
            <line [attr.x1]="hpos.enbA.x" [attr.y1]="hpos.enbA.y" [attr.x2]="hpos.enbB.x" [attr.y2]="hpos.enbB.y" class="wire dash" [class.hot]="hoIndex() >= 3 && !switched()" />
          </svg>
          <div class="node a-sgw" [class.hi]="isHi('sgw')" [style.left.%]="hpos.sgw.x" [style.top.%]="hpos.sgw.y"><strong>S-GW</strong><small>{{ t().anchor }}</small></div>
          <div class="node a-mme" [class.hi]="isHi('mme')" [style.left.%]="hpos.mme.x" [style.top.%]="hpos.mme.y"><strong>MME</strong><small>{{ sub('mme') }}</small></div>
          <div class="node a-enb" [class.hi]="isHi('enbA')" [style.left.%]="hpos.enbA.x" [style.top.%]="hpos.enbA.y"><strong>eNodeB-A</strong><small>{{ t().cell }} A</small></div>
          <div class="node a-enb" [class.hi]="isHi('enbB')" [style.left.%]="hpos.enbB.x" [style.top.%]="hpos.enbB.y"><strong>eNodeB-B</strong><small>{{ t().cell }} B</small></div>
          <div class="node a-ue" [style.left.%]="ueX()" [style.top.%]="hpos.ueStart.y"><strong>UE</strong></div>
          @for (p of pkts(); track $index) {
            <div appKeepInside class="pkt" [style.left.%]="p.x" [style.top.%]="p.y" [style.border-color]="p.color">{{ p.text }}</div>
          }
        }
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .canvas { position: relative; min-height: 320px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s, stroke-width 0.3s; }
    .wire.dash { stroke-dasharray: 4 3; } .wire.hot { stroke: var(--st-act); stroke-width: 2.4; }

    .planelbl { position: absolute; z-index: 1; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 8px; border-radius: 8px; color: var(--st-idle); background: var(--w-card); border: 1px solid var(--w-line); }
    .planelbl.ctrl { right: 4%; top: 5%; }
    .planelbl.data { right: 4%; bottom: 2.5%; }

    .cell { position: absolute; z-index: 0; border-radius: 50%; border: 1.5px dashed; transition: opacity 0.4s, border-color 0.4s; }
    /* the cell that serves the UE is active; the other one is idle until the handover */
    .cell.ca { left: 1%; top: 14%; width: 58%; height: 84%; border-color: var(--st-act); background: var(--st-act-bg); }
    .cell.cb { right: 1%; top: 14%; width: 58%; height: 84%; border-color: var(--st-idle-line); }
    .cell.ca.dim { opacity: 0.35; }
    .cell.cb.on { border-color: var(--st-act); background: var(--st-act-bg); }

    .node { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; text-align: center; background: var(--w-card); border: 1.5px solid var(--st-idle-line); border-radius: 10px; padding: 6px 10px; width: max-content; min-width: 60px; transition: left 0.2s linear, border-color 0.3s, box-shadow 0.3s; }
    .node strong { font-size: 0.72rem; color: var(--text); } .node small { font-size: 0.55rem; color: var(--st-idle); }
    .node.hi { border-color: var(--st-act); background: var(--st-act-bg); }

    /* it travels below the line, so it doesn't cover the node it reaches */
    .pkt { position: absolute; transform: translate(-50%,-50%); margin-top: 40px; z-index: 4; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 3px 8px; font-family: Consolas, monospace; font-size: 0.64rem; font-weight: 700; color: var(--text); white-space: nowrap; }

  `,
})
export class CellularDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'arch' | 'ho'>('arch');
  readonly steps = computed<CStep[]>(() => (this.mode() === 'arch' ? ARCH : HANDOVER));
  readonly apos = APOS;
  readonly hpos = HPOS;
  readonly alinks = ALINKS;
  readonly anodes: NId[] = ['ue', 'enb', 'mme', 'hss', 'sgw', 'pgw', 'net'];

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    return this.steps()[i].static ? 600 : 1300;
  }
  protected override stepDwell(): number {
    return 3900;
  }

  setMode(m: 'arch' | 'ho'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  label(n: NId): string {
    return ({ ue: 'UE', enb: 'eNodeB', mme: 'MME', hss: 'HSS', sgw: 'S-GW', pgw: 'PDN-GW', net: 'Internet' } as Record<NId, string>)[n] ?? n;
  }
  sub(n: NId): string {
    return this.t().subs[n] ?? '';
  }

  hoIndex(): number {
    if (this.mode() !== 'ho') return -1;
    return this.finished() ? HANDOVER.length - 1 : this.index();
  }

  /** the S-GW moves the tunnel to B when the MME's request reaches it */
  switched(): boolean {
    return this.hoIndex() > 4 || (this.hoIndex() === 4 && this.progress() >= 1);
  }

  ueX(): number {
    // el UE se desplaza de la celda A (eNodeB-A) hacia la B a lo largo de los pasos
    const startX = HPOS.enbA.x, endX = HPOS.enbB.x;
    const n = HANDOVER.length - 1;
    let f: number;
    if (this.mode() !== 'ho' || this.index() < 0) f = 0;
    else if (this.finished()) f = 1;
    else f = Math.min(1, (this.index() + this.progress()) / n);
    return startX + (endX - startX) * f;
  }

  isHi(n: NId): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return (this.steps()[i].hi ?? []).includes(n);
  }

  readonly pkts = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [] as { x: number; y: number; text: string; color: string }[];
    const st = this.steps()[i];
    const p = this.ease(this.progress());
    const POSMAP = this.mode() === 'arch' ? APOS : this.hoPosWithUe();
    return st.pkts.map((k) => {
      const a = POSMAP[k.from]; const b = POSMAP[k.to];
      return { text: this.t().words[k.text] ?? k.text, color: k.color ?? 'var(--st-act)', x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
    });
  });

  private hoPosWithUe(): Record<NId, { x: number; y: number }> {
    return { ...HPOS, ue: { x: this.ueX(), y: HPOS.ueStart.y } };
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const arch = this.mode() === 'arch';
    if (this.finished()) return arch ? t.archDone : t.hoDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (arch ? t.archSteps : t.hoSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
