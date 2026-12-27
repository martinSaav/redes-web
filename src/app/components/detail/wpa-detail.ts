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

interface WStep {
  from: Pos;
  to: Pos;
  text: string;
  color?: string;
  msg: string;
  static?: boolean;
  keys?: number; // filas visibles del panel al completar
  secure?: boolean;
}

const CLI: Pos = { x: 18, y: 45 };
const AP: Pos = { x: 82, y: 45 };

const STEPS: WStep[] = [
  {
    from: CLI, to: CLI, text: 'asociado, pero nada cifrado aún', static: true, keys: 1,
    msg: 'El cliente ya se asoció al AP (beacons → probe → associate). Ambos tienen la <strong>PMK</strong> (clave maestra): derivada de la <strong>passphrase</strong> en WPA-Personal, o entregada tras la autenticación <strong>EAP contra un servidor AS</strong> en WPA-Enterprise. La PMK <strong>nunca viaja por el aire</strong>, y todavía no hay NADA cifrado.',
  },
  {
    from: AP, to: CLI, text: 'msg 1 · ANonce', keys: 2,
    msg: '<strong>Mensaje 1</strong>: el AP manda su <strong>ANonce</strong> (número de un solo uso), en claro. Un nonce no es secreto, es <em>frescura</em>: garantiza que esta sesión no reusa material viejo.',
  },
  {
    from: CLI, to: CLI, text: 'derivando PTK…', static: true, keys: 4,
    msg: 'El cliente genera su <strong>SNonce</strong> y ya puede derivar la <strong>PTK</strong> (Pairwise Transient Key) = f(<strong>PMK</strong>, ANonce, SNonce, MAC<sub>AP</sub>, MAC<sub>cli</sub>). Clave de sesión FRESCA por los dos nonces.',
  },
  {
    from: CLI, to: AP, text: 'msg 2 · SNonce + MIC', keys: 4,
    msg: '<strong>Mensaje 2</strong>: manda el SNonce + un <strong>MIC</strong> (integridad, calculado con la PTK). El MIC <strong>prueba que tiene la PMK sin mandarla</strong>: solo quien conoce la passphrase pudo calcularlo.',
  },
  {
    from: AP, to: AP, text: 'verifica MIC', static: true, keys: 5,
    msg: 'El AP ya tiene los dos nonces → deriva la <strong>MISMA PTK</strong> y verifica el MIC: el cliente es auténtico (autenticación MUTUA: el msg 3 le probará al cliente que el AP también tiene la PMK).',
  },
  {
    from: AP, to: CLI, text: 'msg 3 · GTK cifrada + MIC', color: 'var(--st-ok)', keys: 6,
    msg: '<strong>Mensaje 3</strong>: el AP manda la <strong>GTK</strong> (Group Temporal Key, para el tráfico broadcast/multicast de la celda) <strong>cifrada con la PTK</strong>, y la orden de instalar las claves.',
  },
  {
    from: CLI, to: AP, text: 'msg 4 · ACK + MIC', keys: 6,
    msg: '<strong>Mensaje 4</strong>: confirmación. Ambos <strong>instalan</strong> PTK (unicast) y GTK (grupo). Four-way handshake completo.',
  },
  {
    from: CLI, to: AP, text: 'datos cifrados (AES-CCMP)', color: 'var(--st-ok)', keys: 6, secure: true,
    msg: 'Recién AHORA empieza el tráfico cifrado (AES-CCMP). Cada trama lleva su contador de nonce: <strong>nunca se debe reusar un nonce con la misma clave</strong>… guardá esa frase para el final.',
  },
];

interface KeyRow {
  k: string;
  v: string;
  kind: 'pmk' | 'nonce' | 'ptk' | 'gtk';
}

const KEY_ROWS: KeyRow[] = [
  { k: 'PMK', v: 'de la passphrase / EAP', kind: 'pmk' },
  { k: 'ANonce', v: 'del AP · en claro', kind: 'nonce' },
  { k: 'SNonce', v: 'del cliente', kind: 'nonce' },
  { k: 'PTK (cliente)', v: 'f(PMK, nonces, MACs)', kind: 'ptk' },
  { k: 'PTK (AP)', v: 'la misma (MIC verificado)', kind: 'ptk' },
  { k: 'GTK', v: 'clave de grupo (broadcast)', kind: 'gtk' },
];

const ES = {
  ...COMMON_ES,
  title: 'WPA2: el four-way handshake, clave por clave',
  caption: 'De la PMK compartida a las claves de sesión, sin que la clave maestra viaje jamás.',
  secBand: 'canal cifrado AES-CCMP',
  client: 'Cliente',
  clientSub: 'conoce la passphrase → PMK',
  apSub: 'PMK + emite la GTK del grupo',
  keysHead: 'Material de claves',
  foot: 'la PMK es de LARGO PLAZO; PTK y GTK son <b>temporales</b> y frescas por los nonces: por eso reinstalar claves (KRACK) era tan grave',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>KRACK (2017)</strong>: un atacante retransmitía el <strong>msg 3</strong> y forzaba al cliente a <strong>REINSTALAR la clave</strong>, reseteando el contador de nonces → <strong>reuso de nonce con la misma clave</strong> (el pecado que ya había matado a WEP). <strong>WPA3</strong> no deja reinstalarla, y suma SAE (resistente a diccionario) y claves más largas.',
  idle: 'Presioná Reproducir. Las 4 fases de 802.11i: descubrimiento → autenticación/PMK → este four-way handshake → tráfico cifrado.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'WPA2: the four-way handshake, key by key',
  caption: 'From the shared PMK to the session keys, without the master key ever being sent.',
  secBand: 'AES-CCMP encrypted channel',
  client: 'Client',
  clientSub: 'knows the passphrase → PMK',
  apSub: 'PMK + issues the group GTK',
  keysHead: 'Key material',
  foot: 'the PMK is LONG-TERM; the PTK and GTK are <b>temporary</b> and fresh thanks to the nonces: that is why reinstalling keys (KRACK) was so serious',
  words: {
    'asociado, pero nada cifrado aún': 'associated, but nothing encrypted yet',
    'derivando PTK…': 'deriving PTK…',
    'verifica MIC': 'checks MIC',
    'msg 3 · GTK cifrada + MIC': 'msg 3 · encrypted GTK + MIC',
    'datos cifrados (AES-CCMP)': 'encrypted data (AES-CCMP)',
    'de la passphrase / EAP': 'from the passphrase / EAP',
    'del AP · en claro': 'from the AP · in the clear',
    'del cliente': 'from the client',
    'PTK (cliente)': 'PTK (client)',
    'la misma (MIC verificado)': 'the same one (MIC checked)',
    'clave de grupo (broadcast)': 'group key (broadcast)',
  },
  steps: [
    'The client has already associated with the AP (beacons → probe → associate). Both have the <strong>PMK</strong> (master key): derived from the <strong>passphrase</strong> in WPA-Personal, or delivered after <strong>EAP authentication against an AS server</strong> in WPA-Enterprise. The PMK <strong>is never sent over the air</strong>, and NOTHING is encrypted yet.',
    '<strong>Message 1</strong>: the AP sends its <strong>ANonce</strong> (a single-use number), in the clear. A nonce isn’t secret, it is <em>freshness</em>: it guarantees this session doesn’t reuse old material.',
    'The client generates its <strong>SNonce</strong> and can now derive the <strong>PTK</strong> (Pairwise Transient Key) = f(<strong>PMK</strong>, ANonce, SNonce, MAC<sub>AP</sub>, MAC<sub>cli</sub>). A FRESH session key thanks to the two nonces.',
    '<strong>Message 2</strong>: it sends the SNonce + a <strong>MIC</strong> (integrity, computed with the PTK). The MIC <strong>proves it has the PMK without sending it</strong>: only someone who knows the passphrase could compute it.',
    'The AP now has both nonces → it derives the <strong>SAME PTK</strong> and checks the MIC: the client is authentic (MUTUAL authentication: msg 3 will prove to the client that the AP also has the PMK).',
    '<strong>Message 3</strong>: the AP sends the <strong>GTK</strong> (Group Temporal Key, for the cell’s broadcast/multicast traffic) <strong>encrypted with the PTK</strong>, plus the order to install the keys.',
    '<strong>Message 4</strong>: confirmation. Both <strong>install</strong> the PTK (unicast) and the GTK (group). Four-way handshake complete.',
    'Only NOW does encrypted traffic begin (AES-CCMP). Each frame carries its nonce counter: <strong>a nonce must never be reused with the same key</strong>… keep that sentence in mind for the end.',
  ],
  done: '<strong>KRACK (2017)</strong>: an attacker replayed <strong>msg 3</strong> and forced the client to <strong>REINSTALL the key</strong>, resetting the nonce counter → <strong>nonce reuse with the same key</strong> (the sin that had already killed WEP). <strong>WPA3</strong> doesn’t let it be reinstalled, and adds SAE (dictionary-resistant) and longer keys.',
  idle: 'Press Play. The 4 phases of 802.11i: discovery → authentication/PMK → this four-way handshake → encrypted traffic.',
};

@Component({
  selector: 'app-wpa-detail',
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
            <line [attr.x1]="cli.x" [attr.y1]="cli.y" [attr.x2]="ap.x" [attr.y2]="ap.y" [class.sec]="secure()" />
          </svg>

          @if (secure()) {
            <div class="secband" [style.left.%]="50" [style.top.%]="cli.y - 12">{{ t().secBand }}</div>
          }

          <div class="node clin" [class.active]="activeN(cli)" [style.left.%]="cli.x" [style.top.%]="cli.y">
            <strong>{{ t().client }}</strong><small>{{ t().clientSub }}</small>
          </div>
          <div class="node apn" [class.active]="activeN(ap)" [style.left.%]="ap.x" [style.top.%]="ap.y">
            <strong>Access Point</strong><small>{{ t().apSub }}</small>
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ t().words[c.text] ?? c.text }}
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().keysHead }}</div>
          @for (r of keyRows(); track r.k) {
            <div class="trow" [class.flash]="r.flash" [class]="r.kind">
              <span class="k">{{ t().words[r.k] ?? r.k }}</span>
              <span class="v">{{ t().words[r.v] ?? r.v }}</span>
            </div>
          }
          <div class="tfoot" [innerHTML]="t().foot"></div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 250px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; transition: stroke 0.3s; }
    /* the link once the 4-way handshake installed the keys: protected */
    .wires line.sec { stroke: var(--st-ok); stroke-dasharray: none; stroke-width: 1.4; }
    .secband {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      font-size: 0.64rem; font-weight: 800; color: var(--st-ok-fg);
      background: var(--st-ok-bg); border: 1px solid var(--st-ok); border-radius: 8px; padding: 2px 10px; white-space: nowrap;
    }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 130px; max-width: 190px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.82rem; color: var(--text); }
    .node small { font-size: 0.6rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    /* it travels below the line, so it doesn't cover the node it reaches */
    .qcard {
      position: absolute; transform: translate(-50%, -50%); margin-top: 54px; z-index: 4;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text); white-space: nowrap;
    }

    .table { width: 280px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1fr 1.4fr; gap: 6px; font-family: Consolas, monospace; font-size: 0.66rem; padding: 5px 8px; border-radius: 6px; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; align-items: center; }
    .trow .k { font-weight: 700; color: var(--text); }
    .trow .v { color: var(--text); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.6rem; font-style: italic; padding-top: 8px; line-height: 1.55; }
    .tfoot ::ng-deep b { color: var(--text-dim); }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
    @media (max-width: 640px) { .node { width: max-content; min-width: 0; max-width: 132px; } }
  `,
})
export class WpaDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly cli = CLI;
  readonly ap = AP;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(): number {
    return 3400;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    return {
      text: s.text,
      color: s.color ?? 'var(--st-act)',
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
    };
  });

  private keysVisible = computed(() => {
    if (this.finished()) return KEY_ROWS.length;
    const i = this.index();
    if (i < 0) return 0;
    if (this.progress() >= 1) return STEPS[i].keys ?? 0;
    return i > 0 ? (STEPS[i - 1].keys ?? 0) : 0;
  });

  readonly keyRows = computed(() => {
    const n = this.keysVisible();
    const i = this.index();
    const prev = i > 0 ? (STEPS[i - 1].keys ?? 0) : 0;
    const justAdded = !this.finished() && i >= 0 && this.progress() >= 1 && (STEPS[i].keys ?? 0) > prev;
    return KEY_ROWS.slice(0, n).map((r, idx) => ({ ...r, flash: justAdded && idx >= prev }));
  });

  readonly secure = computed(() => {
    const i = this.index();
    if (this.finished()) return true;
    if (i < 0) return false;
    return !!STEPS[i].secure;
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
