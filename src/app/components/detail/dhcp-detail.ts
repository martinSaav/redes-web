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

interface Card {
  from: Pos;
  to: Pos;
  text: string;
  /** border of the card: offered = waiting, confirmed = ok, a broadcast copy the host will ignore = idle */
  color?: string;
}

interface DhcpStep {
  cards: Card[];
  msg: string;
  static?: boolean;
  cfg?: 'none' | 'offered' | 'confirmed'; // estado del panel de config
}

const CLI: Pos = { x: 16, y: 50 };
const SRV: Pos = { x: 74, y: 22 };
const OTRO: Pos = { x: 74, y: 78 };

const STEPS: DhcpStep[] = [
  {
    cards: [{ from: CLI, to: CLI, text: 'src 0.0.0.0, sin identidad' }], static: true, cfg: 'none',
    msg: 'El cliente se acaba de conectar: <strong>no tiene IP</strong> (mirá su panel: todo vacío). Solo puede hablar en <strong>broadcast</strong>, y eso hace.',
  },
  {
    cards: [
      { from: CLI, to: SRV, text: 'DISCOVER · 0.0.0.0 → 255.255.255.255' },
      { from: CLI, to: OTRO, text: 'DISCOVER (broadcast)', color: 'var(--st-idle-line)' },
    ],
    cfg: 'none',
    msg: '1. <strong>DISCOVER</strong>: UDP 68→67, IP origen 0.0.0.0, destino 255.255.255.255, MAC FF:FF:FF:FF:FF:FF + un <strong>transaction ID</strong> para aparear respuestas. Le llega a TODOS los de la LAN.',
  },
  {
    cards: [{ from: OTRO, to: OTRO, text: 'no soy servidor DHCP' }], static: true, cfg: 'none',
    msg: 'El otro host lo recibe (era broadcast), ve que no es servidor DHCP y lo <strong>descarta</strong>. El servidor, en cambio, prepara una oferta…',
  },
  {
    cards: [
      { from: SRV, to: CLI, text: 'OFFER · 192.168.1.10 · lease 24 h', color: 'var(--st-wait)' },
      { from: SRV, to: OTRO, text: 'OFFER (broadcast)', color: 'var(--st-idle-line)' },
    ],
    cfg: 'offered',
    msg: '2. <strong>OFFER</strong>, a 255.255.255.255 porque el cliente todavía no tiene IP: una dirección con su <strong>lease</strong> (préstamo por tiempo limitado) + máscara + gateway + DNS. Mirá el panel: son valores <strong>ofrecidos</strong>, todavía no confirmados. Podría haber VARIOS servidores ofertando.',
  },
  {
    cards: [
      { from: CLI, to: SRV, text: 'REQUEST · "quiero 192.168.1.10"' },
      { from: CLI, to: OTRO, text: 'REQUEST (broadcast)', color: 'var(--st-idle-line)' },
    ],
    cfg: 'offered',
    msg: '3. <strong>REQUEST</strong>, también en broadcast: el cliente elige UNA oferta y la pide formalmente, y de paso los otros servidores DHCP se enteran de que no fueron elegidos y liberan sus ofertas.',
  },
  {
    cards: [
      { from: SRV, to: CLI, text: 'ACK: configuración confirmada', color: 'var(--st-ok)' },
      { from: SRV, to: OTRO, text: 'ACK (broadcast)', color: 'var(--st-idle-line)' },
    ],
    cfg: 'confirmed',
    msg: '4. <strong>ACK</strong>, otra vez en broadcast: ¡confirmado! El panel se completa: <strong>IP + máscara + gateway + DNS local</strong>, todo lo necesario para empezar a hablar. DORA terminado, sin tocar un solo cable.',
  },
];

interface CfgRow {
  k: string;
  v: string;
}

const CFG_ROWS: CfgRow[] = [
  { k: 'IP', v: '192.168.1.10' },
  { k: 'máscara', v: '255.255.255.0 (/24)' },
  { k: 'gateway', v: '192.168.1.1' },
  { k: 'DNS local', v: '192.168.1.1' },
  { k: 'lease', v: '24 h (renovable)' },
];

const ES = {
  ...COMMON_ES,
  title: 'DHCP en detalle: DORA + la config que se completa sola',
  caption: 'Plug and play: de "no sé ni quién soy" a totalmente configurado, en 4 mensajes.',
  client: 'Cliente',
  server: 'Servidor DHCP',
  serverSub: 'a menudo, el propio router',
  other: 'Otro host',
  otherSub: 'también escucha el broadcast',
  cfg: 'Config del cliente',
  cfgFoot: 'antes de vencer el lease, renueva con un REQUEST directo · en redes grandes: relay agent',
  offered: '(ofrecido)',
  noIp: 'sin IP (0.0.0.0)',
  /** card texts and config labels that change with the language (Spanish is the key) */
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>DORA</strong>: Discover, Offer, Request, Ack. Todo sobre UDP 67/68 y casi todo en broadcast (el cliente no tiene IP hasta el final). La contra de la dinámica: tu IP puede cambiar entre sesiones. Por eso los servers usan IP fija o DNS dinámico.',
  idle: 'Presioná Reproducir y mirá el panel de la derecha: el cliente arranca sin NADA y termina con la configuración completa.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'DHCP in detail: DORA + the config that fills itself in',
  caption: 'Plug and play: from "I don’t even know who I am" to fully configured, in 4 messages.',
  client: 'Client',
  server: 'DHCP server',
  serverSub: 'often, the router itself',
  other: 'Another host',
  otherSub: 'also hears the broadcast',
  cfg: 'Client config',
  cfgFoot: 'before the lease expires, it renews with a direct REQUEST · in large networks: relay agent',
  offered: '(offered)',
  noIp: 'no IP (0.0.0.0)',
  words: {
    'src 0.0.0.0, sin identidad': 'src 0.0.0.0, no identity',
    'no soy servidor DHCP': 'I’m not a DHCP server',
    'REQUEST · "quiero 192.168.1.10"': 'REQUEST · "I want 192.168.1.10"',
    'ACK: configuración confirmada': 'ACK: configuration confirmed',
    máscara: 'mask',
    'DNS local': 'local DNS',
    '24 h (renovable)': '24 h (renewable)',
  },
  steps: [
    'The client just connected: <strong>it has no IP</strong> (look at its panel: all empty). It can only speak in <strong>broadcast</strong>, and that is what it does.',
    '1. <strong>DISCOVER</strong>: UDP 68→67, source IP 0.0.0.0, destination 255.255.255.255, MAC FF:FF:FF:FF:FF:FF + a <strong>transaction ID</strong> to match replies. It reaches EVERYONE on the LAN.',
    'The other host receives it (it was a broadcast), sees it is not a DHCP server and <strong>drops</strong> it. The server, on the other hand, prepares an offer…',
    '2. <strong>OFFER</strong>, sent to 255.255.255.255 because the client has no IP yet: an address with its <strong>lease</strong> (a loan for a limited time) + mask + gateway + DNS. Look at the panel: these are <strong>offered</strong> values, not confirmed yet. There could be SEVERAL servers making offers.',
    '3. <strong>REQUEST</strong>, also in broadcast: the client picks ONE offer and formally requests it, and along the way the other DHCP servers learn they were not chosen and release their offers.',
    '4. <strong>ACK</strong>, broadcast again: confirmed! The panel fills in: <strong>IP + mask + gateway + local DNS</strong>, everything it needs to start talking. DORA done, without touching a single cable.',
  ],
  done: '<strong>DORA</strong>: Discover, Offer, Request, Ack. All over UDP 67/68 and almost all in broadcast (the client has no IP until the end). The downside of dynamic addressing: your IP may change between sessions. That is why servers use a fixed IP or dynamic DNS.',
  idle: 'Press Play and watch the panel on the right: the client starts with NOTHING and ends with the full configuration.',
};

@Component({
  selector: 'app-dhcp-detail',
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
            <line [attr.x1]="cli.x" [attr.y1]="cli.y" [attr.x2]="srv.x" [attr.y2]="srv.y" />
            <line [attr.x1]="cli.x" [attr.y1]="cli.y" [attr.x2]="otro.x" [attr.y2]="otro.y" />
            <line [attr.x1]="srv.x" [attr.y1]="srv.y" [attr.x2]="otro.x" [attr.y2]="otro.y" />
          </svg>

          <div class="node clin" [class.active]="active(cli)" [style.left.%]="cli.x" [style.top.%]="cli.y">
            <strong>{{ t().client }}</strong><small>{{ cliSub() }}</small>
          </div>
          <div class="node srvn" [class.active]="active(srv)" [style.left.%]="srv.x" [style.top.%]="srv.y">
            <strong>{{ t().server }}</strong><small>{{ t().serverSub }}</small>
          </div>
          <div class="node otron" [class.active]="active(otro)" [style.left.%]="otro.x" [style.top.%]="otro.y">
            <strong>{{ t().other }}</strong><small>{{ t().otherSub }}</small>
          </div>

          @for (c of cards(); track $index) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ t().words[c.text] ?? c.text }}
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().cfg }}</div>
          @for (r of cfgRows(); track r.k) {
            <div class="trow" [class.flash]="r.flash" [class.offered]="r.offered">
              <span class="k">{{ t().words[r.k] ?? r.k }}</span>
              <span class="v">{{ r.v }}</span>
            </div>
          }
          <div class="tfoot">{{ t().cfgFoot }}</div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 290px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; width: max-content; min-width: 110px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3; margin-top: 45px;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text);
      white-space: nowrap;
    }

    .table { width: 314px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 62px 1fr; gap: 8px; font-family: Consolas, monospace; font-size: 0.68rem; padding: 6px 8px; border-radius: 6px; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 4px; align-items: center; }
    .trow .k { color: var(--st-idle); font-weight: 700; }
    .trow .v { color: var(--text); }
    .trow.offered .v { color: var(--st-wait-fg); font-style: italic; }
    .trow.flash { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.62rem; font-style: italic; padding-top: 8px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
    @media (max-width: 640px) {
      .node { min-width: 92px; padding: 7px 8px; }
      .qcard { margin-top: 38px; }
    }
  `,
})
export class DhcpDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly cli = CLI;
  readonly srv = SRV;
  readonly otro = OTRO;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3200;
  }

  readonly cards = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [];
    const p = this.ease(this.progress());
    return STEPS[i].cards.map((c) => ({
      text: c.text,
      color: c.color ?? 'var(--st-act)',
      x: c.from.x + (c.to.x - c.from.x) * p,
      y: c.from.y + (c.to.y - c.from.y) * p,
    }));
  });

  /** estado del panel según el paso alcanzado */
  private cfgState = computed<'none' | 'offered' | 'confirmed'>(() => {
    if (this.finished()) return 'confirmed';
    const i = this.index();
    if (i < 0) return 'none';
    const done = this.progress() >= 1;
    const st = STEPS[i].cfg ?? 'none';
    if (done) return st;
    return i > 0 ? (STEPS[i - 1].cfg ?? 'none') : 'none';
  });

  readonly cfgRows = computed(() => {
    const st = this.cfgState();
    const t = this.t();
    const i = this.index();
    const justConfirmed = !this.finished() && i >= 0 && STEPS[i].cfg === 'confirmed' && this.progress() >= 1;
    return CFG_ROWS.map((r) => ({
      k: r.k,
      v: st === 'none' ? '-' : (t.words[r.v] ?? r.v) + (st === 'offered' ? ' ' + t.offered : ''),
      offered: st === 'offered',
      flash: justConfirmed,
    }));
  });

  readonly cliSub = computed(() => (this.cfgState() === 'confirmed' ? '192.168.1.10' : this.t().noIp));

  active(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return STEPS[i].cards.some(
      (c) => (c.from.x === p.x && c.from.y === p.y) || (c.to.x === p.x && c.to.y === p.y),
    );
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
