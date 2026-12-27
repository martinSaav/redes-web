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

interface TlsStep {
  from: Pos;
  to: Pos;
  text: string;
  enc?: boolean; // viaja cifrado
  msg: string;
  static?: boolean;
  keys?: number; // cuántas filas del panel de claves quedan visibles al completar el paso
  both?: boolean; // lo hacen los dos extremos: se iluminan ambos
  caCheck?: boolean; // la CA se ilumina (verificación de cadena)
}

const CLI: Pos = { x: 16, y: 58 };
const SRV: Pos = { x: 84, y: 58 };
const CA: Pos = { x: 50, y: 14 };
const MID: Pos = { x: 50, y: 58 };

const STEPS: TlsStep[] = [
  {
    from: CLI, to: CLI, text: 'quiero HTTPS con el server', static: true, keys: 0,
    msg: 'Ya hay conexión TCP. Objetivo: un canal con <strong>confidencialidad + integridad + autenticación</strong>. El plan: autenticar al server con su certificado y acordar claves simétricas de sesión (híbrido: la asimétrica solo para el arranque).',
  },
  {
    from: CLI, to: SRV, text: 'ClientHello · versiones + suites + nonce_C', keys: 1,
    msg: '1. <strong>Client Hello</strong>: versiones TLS soportadas, cipher suites, y un <strong>nonce de cliente</strong> (número de un solo uso, mirá el panel: primera pieza del material criptográfico).',
  },
  {
    from: SRV, to: CLI, text: 'ServerHello · cert + nonce_S', keys: 2,
    msg: '2. <strong>Server Hello</strong>: la suite elegida + su <strong>certificado X.509</strong> (identidad + clave pública, firmados por una CA) + el <strong>nonce de server</strong>.',
  },
  {
    from: CLI, to: CLI, text: 'verificando certificado…', static: true, keys: 2, caCheck: true,
    msg: '3. El cliente <strong>valida la cadena de firmas</strong> hasta una CA raíz de su trust store (mirá la CA iluminada). Sin este paso, cualquiera podría meterse en el medio con una clave propia: es lo que frena el <strong>MITM</strong>.',
  },
  {
    from: CLI, to: SRV, text: 'PMS, con la K_pública del server', enc: true, keys: 3,
    msg: '4. El cliente genera el <strong>Pre-Master Secret</strong> y lo manda cifrado con la <strong>clave pública del server</strong>: solo él, con su privada, puede descifrarlo. Trudy en el medio solo ve ruido.',
  },
  {
    from: MID, to: MID, text: 'derivando claves…', static: true, both: true, keys: 8,
    msg: '5. AMBOS derivan el <strong>Master Secret = f(PMS, nonce_C, nonce_S)</strong>: los nonces evitan reusar material de sesiones viejas (anti-replay entre sesiones). Del MS salen <strong>4 claves</strong>: cifrado + MAC, para CADA sentido. El panel quedó completo.',
  },
  {
    from: CLI, to: SRV, text: 'GET / + MAC + seq', enc: true, keys: 8,
    msg: '6. Datos de verdad: cada registro viaja <strong>cifrado</strong> y con <strong>MAC + número de secuencia</strong> implícito (frena reordenamientos y replay DENTRO de la sesión).',
  },
  {
    from: SRV, to: CLI, text: '200 OK + MAC + seq', enc: true, keys: 8,
    msg: 'La respuesta vuelve por el mismo canal seguro, con SUS claves (las del sentido server→cliente).',
  },
  {
    from: CLI, to: SRV, text: 'close-notify', enc: true, keys: 8,
    msg: '7. El cierre es EXPLÍCITO: <strong>close-notify</strong>. Sin él, un atacante podría cortar la conexión TCP y hacerte creer que el mensaje terminó ahí (<strong>truncation attack</strong>).',
  },
];

interface KeyRow {
  k: string;
  v: string;
  kind: 'nonce' | 'pms' | 'ms' | 'key';
}

const KEY_ROWS: KeyRow[] = [
  { k: 'nonce_C', v: 'a91f…03', kind: 'nonce' },
  { k: 'nonce_S', v: '77c2…5e', kind: 'nonce' },
  { k: 'PMS', v: 'secreto compartido', kind: 'pms' },
  { k: 'Master Secret', v: 'f(PMS + nonces)', kind: 'ms' },
  { k: 'k_cifrado C→S', v: 'derivada del MS', kind: 'key' },
  { k: 'k_MAC C→S', v: 'derivada del MS', kind: 'key' },
  { k: 'k_cifrado S→C', v: 'derivada del MS', kind: 'key' },
  { k: 'k_MAC S→C', v: 'derivada del MS', kind: 'key' },
];

const ES = {
  ...COMMON_ES,
  title: 'TLS en detalle: el handshake y las claves derivándose en vivo',
  caption: 'Certificado → PMS → Master Secret → 4 claves de sesión. El panel de claves se completa paso a paso.',
  caRoot: 'CA raíz',
  caSub: 'en el trust store del browser',
  chainOk: 'cadena válida',
  client: 'Cliente',
  server: 'Servidor',
  serverSub: 'con certificado X.509 · :443',
  keysHead: 'Material criptográfico (ambos lados)',
  enc: 'cifrado',
  empty: '(nada todavía, el canal es texto plano)',
  foot: 'Versión simplificada, con RSA como en TLS 1.2. TLS 1.3 acuerda el secreto con Diffie-Hellman: 1-RTT (0-RTT al reconectar) y forward secrecy',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Canal seguro completo</strong>: autenticación (certificado + CA), confidencialidad (cifrado simétrico con claves de sesión) e integridad (MAC + secuencia). <strong>QUIC</strong> integra este handshake con el de transporte: conexión + claves en 1 solo RTT. Y PGP hace el mismo combo para mail: firmar y cifrar.',
  idle: 'Presioná Reproducir y seguí el panel de claves: arranca vacío y termina con las 4 claves de sesión derivadas.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'TLS in detail: the handshake and the keys being derived live',
  caption: 'Certificate → PMS → Master Secret → 4 session keys. The key panel fills in step by step.',
  caRoot: 'Root CA',
  caSub: 'in the browser’s trust store',
  chainOk: 'valid chain',
  client: 'Client',
  server: 'Server',
  serverSub: 'with an X.509 certificate · :443',
  keysHead: 'Cryptographic material (both sides)',
  enc: 'encrypted',
  empty: '(nothing yet, the channel is plain text)',
  foot: 'Simplified version, with RSA as in TLS 1.2. TLS 1.3 agrees on the secret with Diffie-Hellman: 1-RTT (0-RTT when reconnecting) and forward secrecy',
  words: {
    'quiero HTTPS con el server': 'I want HTTPS with the server',
    'ClientHello · versiones + suites + nonce_C': 'ClientHello · versions + suites + nonce_C',
    'verificando certificado…': 'checking the certificate…',
    'PMS, con la K_pública del server': 'PMS, with the server’s public K',
    'derivando claves…': 'deriving keys…',
    'secreto compartido': 'shared secret',
    'k_cifrado C→S': 'k_enc C→S',
    'k_cifrado S→C': 'k_enc S→C',
    'derivada del MS': 'derived from the MS',
  },
  steps: [
    'There is already a TCP connection. Goal: a channel with <strong>confidentiality + integrity + authentication</strong>. The plan: authenticate the server with its certificate and agree on symmetric session keys (hybrid: asymmetric crypto only to get started).',
    '1. <strong>Client Hello</strong>: supported TLS versions, cipher suites, and a <strong>client nonce</strong> (a single-use number, see the panel: the first piece of cryptographic material).',
    '2. <strong>Server Hello</strong>: the chosen suite + its <strong>X.509 certificate</strong> (identity + public key, signed by a CA) + the <strong>server nonce</strong>.',
    '3. The client <strong>validates the chain of signatures</strong> up to a root CA in its trust store (see the CA light up). Without this step, anyone could sit in the middle with their own key: this is what stops <strong>MITM</strong>.',
    '4. The client generates the <strong>Pre-Master Secret</strong> and sends it encrypted with the <strong>server’s public key</strong>: only the server, with its private key, can decrypt it. Trudy in the middle sees only noise.',
    '5. BOTH sides derive the <strong>Master Secret = f(PMS, nonce_C, nonce_S)</strong>: the nonces prevent reusing material from old sessions (anti-replay across sessions). The MS yields <strong>4 keys</strong>: encryption + MAC, for EACH direction. The panel is complete.',
    '6. Real data: each record travels <strong>encrypted</strong> and with a <strong>MAC + sequence number</strong> implicit (it stops reordering and replay WITHIN the session).',
    'The response comes back over the same secure channel, with ITS keys (the ones for the server→client direction).',
    '7. Closing is EXPLICIT: <strong>close-notify</strong>. Without it, an attacker could cut the TCP connection and make you believe the message ended there (<strong>truncation attack</strong>).',
  ],
  done: '<strong>Secure channel complete</strong>: authentication (certificate + CA), confidentiality (symmetric encryption with session keys) and integrity (MAC + sequence). <strong>QUIC</strong> merges this handshake with the transport one: connection + keys in a single RTT. And PGP does the same combo for email: sign and encrypt.',
  idle: 'Press Play and follow the key panel: it starts empty and ends with the 4 derived session keys.',
};

@Component({
  selector: 'app-tls-detail',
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
            <line class="calink" [attr.x1]="ca.x" [attr.y1]="ca.y" [attr.x2]="cli.x" [attr.y2]="cli.y" />
            <line class="calink" [attr.x1]="ca.x" [attr.y1]="ca.y" [attr.x2]="srv.x" [attr.y2]="srv.y" />
          </svg>

          <div class="node can" [class.checking]="caCheck()" [style.left.%]="ca.x" [style.top.%]="ca.y">
            <strong>{{ t().caRoot }}</strong><small>{{ t().caSub }}</small>
            @if (caCheck()) {
              <span class="chip ok">{{ t().chainOk }}</span>
            }
          </div>
          <div class="node clin" [class.active]="activeN(cli)" [style.left.%]="cli.x" [style.top.%]="cli.y">
            <strong>{{ t().client }}</strong><small>browser</small>
          </div>
          <div class="node srvn" [class.active]="activeN(srv)" [style.left.%]="srv.x" [style.top.%]="srv.y">
            <strong>{{ t().server }}</strong><small>{{ t().serverSub }}</small>
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [class.enc]="c.enc" [style.left.%]="c.x" [style.top.%]="c.y">
              @if (c.enc) { <b>{{ t().enc }}</b> }
              {{ t().words[c.text] ?? c.text }}
            </div>
          }
        </div>

        <div class="table">
          <div class="thead">{{ t().keysHead }}</div>
          @for (r of keyRows(); track r.k) {
            <div class="trow" [class.flash]="r.flash" [class.iskey]="r.kind === 'key'" [class.isms]="r.kind === 'ms'">
              <span class="k">{{ t().words[r.k] ?? r.k }}</span>
              <span class="v">{{ t().words[r.v] ?? r.v }}</span>
            </div>
          }
          @if (keyRows().length === 0) {
            <div class="tempty">{{ t().empty }}</div>
          }
          <div class="tfoot">{{ t().foot }}</div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 300px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .wires line.calink { stroke: var(--st-ok); opacity: 0.7; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 116px; max-width: 200px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.8rem; color: var(--text); }
    .node small { font-size: 0.62rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }
    .node.checking { border-color: var(--st-act); background: var(--st-act-bg); }
    .node .chip { margin-top: 3px; font-size: 0.56rem; padding: 1px 8px; }

    /* it travels below the line, so it doesn't cover the node it reaches */
    .qcard {
      position: absolute; transform: translate(-50%, -50%); margin-top: 54px; z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text);
      white-space: nowrap;
    }
    .qcard.enc { border-color: var(--st-ok); }
    .qcard b { margin-right: 6px; font-size: 0.56rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--st-ok-fg); }

    .table { width: 268px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1fr 1.2fr; gap: 6px; font-family: Consolas, monospace; font-size: 0.66rem; padding: 5px 8px; border-radius: 6px; background: var(--w-stage); border: 1px solid var(--w-line); margin-bottom: 3px; align-items: center; }
    .trow .k { color: var(--text); font-weight: 700; }
    .trow .v { color: var(--text); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }
    .tfoot { margin-top: auto; color: var(--st-idle); font-size: 0.62rem; font-style: italic; padding-top: 8px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
  `,
})
export class TlsDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly cli = CLI;
  readonly srv = SRV;
  readonly ca = CA;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    return STEPS[i].static ? 500 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3300;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    return {
      text: s.text,
      enc: !!s.enc,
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
    return KEY_ROWS.slice(0, n).map((r, idx) => ({
      ...r,
      flash: justAdded && idx >= prev,
    }));
  });

  readonly caCheck = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    return !!STEPS[i].caCheck && this.progress() >= 1;
  });

  activeN(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = STEPS[i];
    if (s.both) return p === CLI || p === SRV;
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
