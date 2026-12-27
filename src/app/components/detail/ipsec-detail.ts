import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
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

interface Chip {
  text: string;
  kind: 'ip' | 'esp' | 'enc' | 'data' | 'auth';
}

interface IStep {
  from: Pos;
  to: Pos;
  via?: Pos[];
  chips: Chip[];
  msg: string;
  static?: boolean;
  saFlash?: boolean;
}

const A: Pos = { x: 13, y: 25 };
const GW1: Pos = { x: 32, y: 53 };
const GW2: Pos = { x: 68, y: 53 };
const B: Pos = { x: 87, y: 25 };

const CLEAR: Chip[] = [
  { text: 'IP 10.1.0.5 → 10.2.0.9', kind: 'ip' },
  { text: 'TCP + datos', kind: 'data' },
];

const TUNNELED: Chip[] = [
  { text: 'IP 200.1.1.1 → 200.2.2.2', kind: 'ip' },
  { text: 'ESP · SPI 0x1A2B', kind: 'esp' },
  { text: '[cifrado] IP 10.1.0.5→10.2.0.9 + TCP + datos', kind: 'enc' },
  { text: 'auth', kind: 'auth' },
];

/* host a host por Internet: hacen falta direcciones públicas */
const CLEAR_PUB: Chip[] = [
  { text: 'IP 198.51.100.5 → 203.0.113.9', kind: 'ip' },
  { text: 'TCP + datos', kind: 'data' },
];

const TRANSPORTED: Chip[] = [
  { text: 'IP 198.51.100.5 → 203.0.113.9', kind: 'ip' },
  { text: 'ESP · SPI 0x77F0', kind: 'esp' },
  { text: '[cifrado] TCP + datos', kind: 'enc' },
  { text: 'auth', kind: 'auth' },
];

const TUNNEL_STEPS: IStep[] = [
  {
    from: A, to: A, chips: [], static: true,
    msg: 'Dos sedes con rangos <strong>privados</strong> (10.1/16 y 10.2/16) unidas por Internet. Antes de cualquier dato, <strong>IKE</strong> negoció entre los gateways una <strong>SA</strong> (Security Association): un "contrato" <strong>UNIDIRECCIONAL</strong> con claves y algoritmos, identificado por su <strong>SPI</strong> (tabla →).',
  },
  {
    from: A, to: GW1, chips: CLEAR,
    msg: 'El host A manda un datagrama común hacia 10.2.0.9. <strong>Dentro de la sede viaja EN CLARO</strong>: la confianza es interna; A ni sabe que existe IPsec.',
  },
  {
    from: GW1, to: GW1, chips: TUNNELED, static: true, saFlash: true,
    msg: 'El gateway <strong>encapsula (modo TÚNEL)</strong>: el datagrama ORIGINAL <strong>ENTERO</strong> queda cifrado y autenticado, y se le antepone un header <strong>IP NUEVO</strong> (gateway → gateway) + el header <strong>ESP</strong> con el SPI. Las IPs internas <strong>desaparecieron de la vista</strong>.',
  },
  {
    from: GW1, to: GW2, chips: TUNNELED,
    msg: 'Cruza Internet: un sniffer en el medio solo ve <strong>200.1.1.1 → 200.2.2.2</strong> y bytes opacos. Ni quién habla adentro, ni qué dicen. Eso ES la VPN.',
  },
  {
    from: GW2, to: GW2, chips: CLEAR, static: true, saFlash: true,
    msg: 'El gateway destino busca el <strong>SPI 0x1A2B</strong> en su base de SAs → obtiene algoritmos y claves; <strong>verifica la integridad</strong> (ESP la incluye), <strong>descifra</strong> y desencapsula: reaparece el datagrama original.',
  },
  {
    from: GW2, to: B, chips: CLEAR,
    msg: 'Y el original sigue en claro hasta el host B, que tampoco se enteró de nada. IPsec fue <strong>transparente para los extremos</strong>.',
  },
];

const TRANSPORT_STEPS: IStep[] = [
  {
    from: A, to: A, chips: [], static: true,
    msg: 'Modo <strong>TRANSPORTE</strong>: la SA es <strong>host-a-host</strong> (A ↔ B directamente, sin gateways en el medio del juego). Típico para proteger un flujo puntual entre dos máquinas.',
  },
  {
    from: A, to: A, chips: TRANSPORTED, static: true, saFlash: true,
    msg: 'A encapsula: se cifra <strong>SOLO el payload</strong> (TCP + datos) y se inserta el header ESP. El <strong>header IP ORIGINAL queda visible</strong>: hace falta para rutear hasta B.',
  },
  {
    from: A, to: B, via: [GW1, GW2], chips: TRANSPORTED,
    msg: 'En tránsito, cualquiera puede ver <strong>QUIÉNES hablan</strong> (198.51.100.5 → 203.0.113.9: los extremos reales)… pero no <strong>QUÉ dicen</strong>. Menos privacidad de metadatos que el túnel, menos overhead.',
  },
  {
    from: B, to: B, chips: CLEAR_PUB, static: true, saFlash: true,
    msg: 'B busca el SPI, verifica integridad y descifra. Fin: en transporte los <strong>hosts hacen el trabajo</strong>; en túnel lo hacen los <strong>gateways</strong> y los hosts ni se enteran.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'IPsec: modo túnel (VPN) vs modo transporte',
  caption: 'Qué parte del datagrama se cifra, qué queda visible, y quién hace el trabajo.',
  modeTunnel: 'Túnel (VPN)',
  modeTransport: 'Transporte',
  site: 'sede',
  inet: 'Internet (hostil)',
  saHead: (where: string) => `SA en el ${where} (negociada por IKE)`,
  saDest: 'destino',
  saProto: 'protocolo',
  saEnc: 'cifrado',
  saInteg: 'integridad',
  saDir: 'sentido',
  saUni: 'unidireccional →',
  noteEsp: '= integridad + confidencialidad (lo usual)',
  noteAh: '= solo integridad/autenticación, sin cifrar',
  noteIke: '= negocia SAs y claves (el "handshake" de IPsec)',
  noteBack: 'para el tráfico de vuelta hace falta OTRA SA (son unidireccionales)',
  words: {} as Record<string, string>,
  tunnelSteps: TUNNEL_STEPS.map((s) => s.msg),
  transportSteps: TRANSPORT_STEPS.map((s) => s.msg),
  tunnelDone: '<strong>Modo túnel</strong> = el caso VPN: datagrama ENTERO cifrado + header nuevo gateway→gateway; oculta hasta las IPs internas y los hosts ni se enteran. Compará con "Transporte" para ver la diferencia exacta.',
  transportDone: '<strong>Modo transporte</strong>: solo el payload cifrado, header original visible, trabajo en los hosts. Regla mnemotécnica: <strong>túnel = gateways + todo adentro; transporte = hosts + solo el contenido</strong>.',
  idle: 'Presioná Reproducir y mirá los "chips" del datagrama: qué headers se agregan y qué parte queda en verde (cifrada).',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'IPsec: tunnel mode (VPN) vs transport mode',
  caption: 'Which part of the datagram is encrypted, what stays visible, and who does the work.',
  modeTunnel: 'Tunnel (VPN)',
  modeTransport: 'Transport',
  site: 'site',
  inet: 'Internet (hostile)',
  saHead: (where) => `SA at the ${where} (negotiated by IKE)`,
  saDest: 'destination',
  saProto: 'protocol',
  saEnc: 'encryption',
  saInteg: 'integrity',
  saDir: 'direction',
  saUni: 'one-way →',
  noteEsp: '= integrity + confidentiality (the usual choice)',
  noteAh: '= integrity/authentication only, no encryption',
  noteIke: '= negotiates SAs and keys (the IPsec "handshake")',
  noteBack: 'return traffic needs ANOTHER SA (they are one-way)',
  words: {
    'TCP + datos': 'TCP + data',
    '[cifrado] IP 10.1.0.5→10.2.0.9 + TCP + datos': '[encrypted] IP 10.1.0.5→10.2.0.9 + TCP + data',
    '[cifrado] TCP + datos': '[encrypted] TCP + data',
  },
  tunnelSteps: [
    'Two sites with <strong>private</strong> ranges (10.1/16 and 10.2/16) joined over the Internet. Before any data, <strong>IKE</strong> negotiated an <strong>SA</strong> (Security Association) between the gateways: a <strong>ONE-WAY</strong> "contract" with keys and algorithms, identified by its <strong>SPI</strong> (table →).',
    'Host A sends an ordinary datagram to 10.2.0.9. <strong>Inside the site it travels IN THE CLEAR</strong>: trust is internal; A doesn’t even know IPsec exists.',
    'The gateway <strong>encapsulates (TUNNEL mode)</strong>: the <strong>ENTIRE</strong> ORIGINAL datagram is encrypted and authenticated, and a <strong>NEW IP</strong> header (gateway → gateway) + the <strong>ESP</strong> header with the SPI are prepended. The internal IPs <strong>have vanished from view</strong>.',
    'It crosses the Internet: a sniffer in the middle sees only <strong>200.1.1.1 → 200.2.2.2</strong> and opaque bytes. Not who is talking inside, nor what they say. That IS the VPN.',
    'The destination gateway looks up <strong>SPI 0x1A2B</strong> in its SA database → gets the algorithms and keys; it <strong>checks integrity</strong> (ESP includes it), <strong>decrypts</strong> and decapsulates: the original datagram reappears.',
    'And the original continues in the clear to host B, which didn’t notice anything either. IPsec was <strong>transparent to the endpoints</strong>.',
  ],
  transportSteps: [
    '<strong>TRANSPORT</strong> mode: the SA is <strong>host-to-host</strong> (A ↔ B directly, no gateways involved). Typical for protecting a specific flow between two machines.',
    'A encapsulates: <strong>ONLY the payload</strong> (TCP + data) is encrypted and the ESP header is inserted. The <strong>ORIGINAL IP header stays visible</strong>: it is needed to route to B.',
    'In transit, anyone can see <strong>WHO is talking</strong> (198.51.100.5 → 203.0.113.9: the real endpoints)… but not <strong>WHAT they say</strong>. Less metadata privacy than the tunnel, less overhead.',
    'B looks up the SPI, checks integrity and decrypts. Done: in transport mode the <strong>hosts do the work</strong>; in tunnel mode the <strong>gateways</strong> do it and the hosts don’t even notice.',
  ],
  tunnelDone: '<strong>Tunnel mode</strong> = the VPN case: the ENTIRE datagram encrypted + a new gateway→gateway header; it hides even the internal IPs and the hosts don’t notice. Compare with "Transport" to see the exact difference.',
  transportDone: '<strong>Transport mode</strong>: only the payload is encrypted, the original header is visible, the work happens on the hosts. Mnemonic: <strong>tunnel = gateways + everything inside; transport = hosts + only the content</strong>.',
  idle: 'Press Play and watch the datagram’s "chips": which headers are added and which part turns green (encrypted).',
};

@Component({
  selector: 'app-ipsec-detail',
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
            <button type="button" [class.on]="mode() === 'tunnel'" [attr.aria-pressed]="mode() === 'tunnel'" (click)="setMode('tunnel')">{{ t().modeTunnel }}</button>
            <button type="button" [class.on]="mode() === 'transport'" [attr.aria-pressed]="mode() === 'transport'" (click)="setMode('transport')">{{ t().modeTransport }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <div class="zone z1">{{ t().site }} 1 · {{ mode() === 'tunnel' ? '10.1.0.0/16' : '198.51.100.0/24' }}</div>
          <div class="zone z2">{{ t().site }} 2 · {{ mode() === 'tunnel' ? '10.2.0.0/16' : '203.0.113.0/24' }}</div>
          <div class="zone net">{{ t().inet }}</div>

          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="a.x" [attr.y1]="a.y" [attr.x2]="gw1.x" [attr.y2]="gw1.y" />
            <line class="inet" [attr.x1]="gw1.x" [attr.y1]="gw1.y" [attr.x2]="gw2.x" [attr.y2]="gw2.y" [class.tun]="mode() === 'tunnel'" />
            <line [attr.x1]="gw2.x" [attr.y1]="gw2.y" [attr.x2]="b.x" [attr.y2]="b.y" />
          </svg>

          <div class="node hostn" [class.active]="activeN(a)" [style.left.%]="a.x" [style.top.%]="a.y">
            <strong>Host A</strong><small>{{ mode() === 'tunnel' ? '10.1.0.5' : '198.51.100.5' }}</small>
          </div>
          <div class="node gwn" [class.dim]="mode() === 'transport'" [class.active]="activeN(gw1)" [style.left.%]="gw1.x" [style.top.%]="gw1.y">
            <strong>GW 1</strong><small>200.1.1.1</small>
          </div>
          <div class="node gwn" [class.dim]="mode() === 'transport'" [class.active]="activeN(gw2)" [style.left.%]="gw2.x" [style.top.%]="gw2.y">
            <strong>GW 2</strong><small>200.2.2.2</small>
          </div>
          <div class="node hostn" [class.active]="activeN(b)" [style.left.%]="b.x" [style.top.%]="b.y">
            <strong>Host B</strong><small>{{ mode() === 'tunnel' ? '10.2.0.9' : '203.0.113.9' }}</small>
          </div>

          @if (pkt(); as p) {
            @if (p.moving) {
              <i class="mark" [class.enc]="p.enc" [style.left.%]="p.x" [style.top.%]="p.y"></i>
            }
            <div appKeepInside class="pkt" [class.enc]="p.enc" [style.left.%]="p.x">
              @for (ch of p.chips; track $index) {
                <span class="fld" [class]="ch.kind">{{ t().words[ch.text] ?? ch.text }}</span>
              }
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().saHead(mode() === 'tunnel' ? 'gateway' : 'host') }}</div>
          <div class="sarow" [class.flash]="saFlash()">
            <span class="sk">SPI</span><span class="sv">{{ mode() === 'tunnel' ? '0x1A2B' : '0x77F0' }}</span>
            <span class="sk">{{ t().saDest }}</span><span class="sv">{{ mode() === 'tunnel' ? '200.2.2.2' : '203.0.113.9' }}</span>
            <span class="sk">{{ t().saProto }}</span><span class="sv">ESP</span>
            <span class="sk">{{ t().saEnc }}</span><span class="sv">AES-CBC</span>
            <span class="sk">{{ t().saInteg }}</span><span class="sv">HMAC-SHA</span>
            <span class="sk">{{ t().saDir }}</span><span class="sv">{{ t().saUni }}</span>
          </div>
          <div class="notes">
            <div class="nline"><b class="g">ESP</b> {{ t().noteEsp }}</div>
            <div class="nline"><b class="o">AH</b> {{ t().noteAh }}</div>
            <div class="nline"><b class="p">IKE</b> {{ t().noteIke }}</div>
            <div class="nline dim">{{ t().noteBack }}</div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 300px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .zone { position: absolute; top: 8px; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.06em; padding: 2px 10px; border-radius: 10px; z-index: 1; color: var(--st-idle); background: var(--w-card); border: 1px solid var(--st-idle-line); }
    .zone.z1 { left: 10px; }
    .zone.z2 { right: 10px; }
    /* the public Internet: untrusted, dashed */
    .zone.net { left: 50%; transform: translateX(-50%); top: auto; bottom: 8px; border-style: dashed; }

    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
    /* the tunnel: protected traffic */
    .wires line.inet.tun { stroke: var(--st-ok); stroke-width: 2.4; opacity: 0.6; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 11px; min-width: 84px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s, opacity 0.3s;
    }
    .node strong { font-size: 0.78rem; color: var(--text); }
    .node small { font-size: 0.6rem; color: var(--st-idle); font-family: Consolas, monospace; }
    /* only the text fades: the wires must not show through the box */
    .node.gwn.dim strong, .node.gwn.dim small { opacity: 0.45; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    /* where the datagram is, and what it carries there */
    .mark { position: absolute; transform: translate(-50%, -50%); z-index: 2; width: 16px; height: 11px; border-radius: 3px; background: var(--w-card); border: 2px solid var(--st-act); }
    .mark.enc { border-color: var(--st-ok); }
    .pkt.enc { border-color: var(--st-ok); }
    .pkt {
      position: absolute; top: 78%; transform: translate(-50%, -50%); z-index: 4;
      display: flex; flex-wrap: wrap; width: max-content; max-width: calc(100% - 12px); border-radius: 8px; overflow: hidden;
      border: 1.5px solid var(--st-act); background: var(--w-card);
    }
    /* header fields are neutral; the encrypted part is the protected (ok) one */
    .fld { font-family: Consolas, monospace; font-size: 0.6rem; font-weight: 700; padding: 5px 7px; white-space: nowrap; color: var(--text); border-left: 1px solid var(--w-line); }
    .fld:first-child { border-left: none; }
    .fld.esp, .fld.auth { color: var(--text-dim); }
    .fld.enc { background: var(--st-ok-bg); color: var(--st-ok-fg); }

    .table { width: 300px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .sarow { display: grid; grid-template-columns: 0.9fr 1.2fr; gap: 3px 8px; font-family: Consolas, monospace; font-size: 0.66rem; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 8px; padding: 8px 10px; transition: border-color 0.3s, box-shadow 0.3s; }
    .sarow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .sk { color: var(--st-idle); text-transform: uppercase; font-size: 0.56rem; align-self: center; }
    .sv { color: var(--text); }
    .notes { margin-top: 10px; }
    .nline { font-size: 0.68rem; color: var(--text); line-height: 1.65; }
    .nline.dim { color: var(--st-idle); font-style: italic; }
    .nline b { color: var(--text); }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
  `,
})
export class IpsecDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly a = A;
  readonly gw1 = GW1;
  readonly gw2 = GW2;
  readonly b = B;

  readonly mode = signal<'tunnel' | 'transport'>('tunnel');
  readonly steps = computed(() => (this.mode() === 'tunnel' ? TUNNEL_STEPS : TRANSPORT_STEPS));

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    const st = this.steps()[i];
    return st.static ? 500 : st.via ? 2600 : 1500;
  }
  protected override stepDwell(): number {
    return 3500;
  }

  setMode(m: 'tunnel' | 'transport'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  readonly pkt = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = this.steps()[i];
    if (s.chips.length === 0) return null;
    // over the wires, through the nodes in between
    const path = [s.from, ...(s.via ?? []), s.to];
    const at = this.ease(this.progress()) * (path.length - 1);
    const leg = Math.min(Math.floor(at), path.length - 2);
    const [a, b, p] = [path[leg], path[leg + 1], at - leg];
    return {
      chips: s.chips,
      enc: s.chips.some((c) => c.kind === 'enc'),
      moving: !s.static && this.progress() < 1,
      x: a.x + (b.x - a.x) * p,
      y: a.y + (b.y - a.y) * p,
    };
  });

  readonly saFlash = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!this.steps()[i].saFlash && this.progress() >= 1;
  });

  activeN(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = this.steps()[i];
    return (s.from.x === p.x && s.from.y === p.y) || (s.to.x === p.x && s.to.y === p.y);
  }

  readonly statusMsg = computed(() => {
    const t = this.t();
    const tunnel = this.mode() === 'tunnel';
    if (this.finished()) return tunnel ? t.tunnelDone : t.transportDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (tunnel ? t.tunnelSteps : t.transportSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
