import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';

interface Pos {
  x: number;
  y: number;
}

interface NatStep {
  from: Pos;
  to: Pos;
  msg: string;
  title: string;
  src: string;
  dst: string;
  srcOld?: string;
  dstOld?: string;
  rows: number; // filas de la tabla visibles en este paso
  flashRow?: number; // fila resaltada
  back?: boolean; // paquete de respuesta (color distinto)
}

const HOST1: Pos = { x: 13, y: 25 };
const HOST2: Pos = { x: 13, y: 75 };
const NAT: Pos = { x: 50, y: 50 };
const SRV: Pos = { x: 86, y: 50 };

const STEPS: NatStep[] = [
  {
    from: HOST1, to: HOST1, title: 'datagrama · host 1', src: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 0,
    msg: 'El host privado arma el datagrama: origen = su IP privada <strong>192.168.0.10</strong> + puerto efímero <strong>3345</strong>. Esa dirección NO rutea en Internet (rango 192.168/16).',
  },
  {
    from: HOST1, to: NAT, title: 'datagrama · host 1', src: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 0,
    msg: 'Viaja hacia su default gateway: el <strong>router NAT</strong>.',
  },
  {
    from: NAT, to: NAT, title: 'datagrama · host 1', src: '200.1.2.3:5001', srcOld: '192.168.0.10:3345', dst: '128.119.40.186:80', rows: 1, flashRow: 0,
    msg: 'El NAT <strong>reescribe el ORIGEN</strong> → 200.1.2.3:<strong>5001</strong> y anota la fila en su tabla de traducción (mirá la tabla →). También recalcula los checksums de IP y TCP/UDP.',
  },
  {
    from: NAT, to: SRV, title: 'datagrama · host 1', src: '200.1.2.3:5001', dst: '128.119.40.186:80', rows: 1,
    msg: 'Sale a Internet con la IP pública. El servidor <strong>no tiene forma de saber</strong> que atrás hay una red privada entera.',
  },
  {
    from: SRV, to: SRV, title: 'respuesta del server', src: '128.119.40.186:80', dst: '200.1.2.3:5001', rows: 1, back: true,
    msg: 'El servidor responde invirtiendo los pares: destino = <strong>200.1.2.3:5001</strong> (la única cara que conoce).',
  },
  {
    from: SRV, to: NAT, title: 'respuesta del server', src: '128.119.40.186:80', dst: '200.1.2.3:5001', rows: 1, back: true,
    msg: 'La respuesta vuelve y golpea la puerta del router NAT.',
  },
  {
    from: NAT, to: NAT, title: 'respuesta del server', src: '128.119.40.186:80', dst: '192.168.0.10:3345', dstOld: '200.1.2.3:5001', rows: 1, flashRow: 0, back: true,
    msg: 'El NAT busca el puerto <strong>5001</strong> en su tabla (fila resaltada) y <strong>reescribe el DESTINO</strong> de vuelta al par privado.',
  },
  {
    from: NAT, to: HOST1, title: 'respuesta del server', src: '128.119.40.186:80', dst: '192.168.0.10:3345', rows: 1, back: true,
    msg: 'Entrega al host correcto. Para el host 1, el NAT fue <strong>totalmente invisible</strong>.',
  },
  {
    from: HOST2, to: HOST2, title: 'datagrama · host 2', src: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 1,
    msg: '¡Ahora el <strong>host 2</strong> abre una conexión usando el <strong>MISMO puerto privado 3345</strong>! ¿Cómo hace el NAT para no confundir las respuestas de los dos?',
  },
  {
    from: HOST2, to: NAT, title: 'datagrama · host 2', src: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 1,
    msg: 'El datagrama del host 2 llega al NAT…',
  },
  {
    from: NAT, to: NAT, title: 'datagrama · host 2', src: '200.1.2.3:5002', srcOld: '192.168.0.11:3345', dst: '128.119.40.186:80', rows: 2, flashRow: 1,
    msg: 'El NAT le asigna un puerto público <strong>DISTINTO: 5002</strong>. El puerto de 16 bits es LA clave para desambiguar: ~64K conexiones simultáneas con UNA sola IP pública.',
  },
  {
    from: NAT, to: SRV, title: 'datagrama · host 2', src: '200.1.2.3:5002', dst: '128.119.40.186:80', rows: 2,
    msg: 'Las dos conexiones comparten la IP pública 200.1.2.3 pero con puertos distintos: la tabla resuelve todo el tráfico de vuelta.',
  },
];

const TABLE_ROWS = [
  { priv: '192.168.0.10 : 3345', pub: '200.1.2.3 : 5001' },
  { priv: '192.168.0.11 : 3345', pub: '200.1.2.3 : 5002' },
];

const ES = {
  ...COMMON_ES,
  title: 'NAT en detalle: headers reescritos + tabla de traducción viva',
  caption: 'Seguí los campos src/dst del datagrama: lo viejo se tacha, lo nuevo aparece en verde.',
  private: 'red privada 192.168.0.0/24',
  natSub: 'pública: 200.1.2.3',
  server: 'Servidor',
  table: 'Tabla NAT',
  cols: ['privado', 'público'],
  tableEmpty: '(vacía — todavía no salió nada)',
  /** packet card titles (Spanish is the key) */
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Eso es NAT</strong>: toda la red privada multiplexada sobre una IP pública usando puertos. Contras de examen: rompe el modelo <strong>end-to-end</strong> (nadie puede iniciar una conexión hacia adentro sin port forwarding) y <strong>"viola" las capas</strong> (un dispositivo de red manipulando puertos de transporte).',
  idle: 'Presioná Reproducir — y no pierdas de vista los campos src/dst de la tarjeta y la tabla de la derecha.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'NAT in detail: rewritten headers + a live translation table',
  caption: 'Follow the src/dst fields of the datagram: the old value is struck through, the new one appears in green.',
  private: 'private network 192.168.0.0/24',
  natSub: 'public: 200.1.2.3',
  server: 'Server',
  table: 'NAT table',
  cols: ['private', 'public'],
  tableEmpty: '(empty — nothing has gone out yet)',
  words: {
    'datagrama · host 1': 'datagram · host 1',
    'datagrama · host 2': 'datagram · host 2',
    'respuesta del server': 'server reply',
  },
  steps: [
    'The private host builds the datagram: source = its private IP <strong>192.168.0.10</strong> + ephemeral port <strong>3345</strong>. That address does NOT route on the Internet (the 192.168/16 range).',
    'It travels to its default gateway: the <strong>NAT router</strong>.',
    'The NAT <strong>rewrites the SOURCE</strong> → 200.1.2.3:<strong>5001</strong> and writes the row into its translation table (look at the table →). It also recomputes the IP and TCP/UDP checksums.',
    'It goes out to the Internet with the public IP. The server <strong>has no way of knowing</strong> there is a whole private network behind it.',
    'The server replies by swapping the pairs: destination = <strong>200.1.2.3:5001</strong> (the only face it knows).',
    'The reply comes back and knocks on the NAT router’s door.',
    'The NAT looks up port <strong>5001</strong> in its table (highlighted row) and <strong>rewrites the DESTINATION</strong> back to the private pair.',
    'It delivers to the right host. For host 1, the NAT was <strong>completely invisible</strong>.',
    'Now <strong>host 2</strong> opens a connection using the <strong>SAME private port 3345</strong>! How does the NAT avoid mixing up the replies for the two?',
    'Host 2’s datagram reaches the NAT…',
    'The NAT assigns it a <strong>DIFFERENT public port: 5002</strong>. The 16-bit port is THE key to disambiguate: ~64K simultaneous connections with ONE public IP.',
    'Both connections share the public IP 200.1.2.3 but with different ports: the table resolves all the return traffic.',
  ],
  done: '<strong>That is NAT</strong>: the whole private network multiplexed over one public IP using ports. Exam drawbacks: it breaks the <strong>end-to-end</strong> model (nobody can start a connection inwards without port forwarding) and it <strong>"violates" layering</strong> (a network device manipulating transport ports).',
  idle: 'Press Play — and keep an eye on the src/dst fields of the card and the table on the right.',
};

@Component({
  selector: 'app-nat-detail',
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
        <div class="canvas">
          <!-- zona privada / pública -->
          <div class="zone private">{{ t().private }}</div>
          <div class="zone public">Internet</div>
          <div class="divider"></div>

          <!-- nodos -->
          <div class="node host" [class.active]="nodeActive(host1)" [style.left.%]="host1.x" [style.top.%]="host1.y">
            <strong>Host 1</strong><small>192.168.0.10</small>
          </div>
          <div class="node host" [class.active]="nodeActive(host2)" [style.left.%]="host2.x" [style.top.%]="host2.y">
            <strong>Host 2</strong><small>192.168.0.11</small>
          </div>
          <div class="node natbox" [class.active]="nodeActive(natPos)" [style.left.%]="natPos.x" [style.top.%]="natPos.y">
            <strong>Router NAT</strong><small>{{ t().natSub }}</small>
          </div>
          <div class="node srv" [class.active]="nodeActive(srvPos)" [style.left.%]="srvPos.x" [style.top.%]="srvPos.y">
            <strong>{{ t().server }}</strong><small>128.119.40.186</small>
          </div>

          <!-- tarjeta del paquete -->
          @if (card(); as c) {
            <div class="packet" [class.back]="c.back" [style.left.%]="c.x" [style.top.%]="c.y">
              <div class="ptitle">{{ t().words[c.title] ?? c.title }}</div>
              <div class="pfield">
                <span class="k">src</span>
                @if (c.srcOld && showRewrite()) {
                  <span class="old">{{ c.srcOld }}</span>
                  <span class="new">{{ c.src }}</span>
                } @else {
                  <span class="v">{{ c.src }}</span>
                }
              </div>
              <div class="pfield">
                <span class="k">dst</span>
                @if (c.dstOld && showRewrite()) {
                  <span class="old">{{ c.dstOld }}</span>
                  <span class="new">{{ c.dst }}</span>
                } @else {
                  <span class="v">{{ c.dst }}</span>
                }
              </div>
            </div>
          }
        </div>

        <!-- tabla NAT -->
        <div class="table">
          <div class="thead">{{ t().table }}</div>
          <div class="trow th">
            <span>{{ t().cols[0] }}</span>
            <span>{{ t().cols[1] }}</span>
          </div>
          @for (r of tableRows(); track $index) {
            <div class="trow" [class.flash]="r.flash">
              <span>{{ r.priv }}</span>
              <span>{{ r.pub }}</span>
            </div>
          }
          @if (tableRows().length === 0) {
            <div class="tempty">{{ t().tableEmpty }}</div>
          }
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
    .zone { position: absolute; top: 8px; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; padding: 2px 10px; border-radius: 999px; color: var(--st-idle); border: 1px solid var(--st-idle-line); }
    .zone.private { left: 10px; }
    .zone.public { right: 10px; }
    .divider { position: absolute; left: 63%; top: 0; bottom: 0; border-left: 2px dashed var(--st-idle-line); }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 8px 12px; min-width: 96px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.82rem; color: var(--text); }
    .node small { font-size: 0.66rem; color: var(--st-idle); font-family: Consolas, monospace; }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    .packet {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 9px;
      padding: 6px 10px; min-width: 190px;
      font-family: Consolas, monospace;
      transition: none;
    }
    .ptitle { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.4px; color: var(--st-act-fg); text-transform: uppercase; margin-bottom: 3px; }
    .pfield { display: flex; gap: 6px; align-items: baseline; font-size: 0.74rem; flex-wrap: wrap; }
    .k { color: var(--st-idle); width: 22px; }
    .v { color: var(--text); }
    /* the address NAT throws away vs the one it writes in */
    .old { color: var(--st-dead-fg); text-decoration: line-through; }
    .new { color: var(--st-ok-fg); font-weight: 700; }

    .table { width: 250px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; align-self: stretch; }
    .thead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .trow { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-family: Consolas, monospace; font-size: 0.68rem; padding: 6px 8px; border-radius: 6px; color: var(--text); }
    .trow.th { color: var(--st-idle); font-weight: 700; text-transform: uppercase; font-size: 0.62rem; padding-bottom: 2px; }
    .trow:not(.th) { background: var(--w-stage); margin-bottom: 4px; border: 1px solid var(--w-line); }
    .trow.flash { border-color: var(--st-act); background: var(--st-act-bg); }
    .tempty { color: var(--st-idle); font-size: 0.72rem; font-style: italic; padding: 8px; }

    @media (max-width: 720px) {
      .board { flex-direction: column; }
      .table { width: 100%; }
    }
  `,
})
export class NatDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly host1 = HOST1;
  readonly host2 = HOST2;
  readonly natPos = NAT;
  readonly srvPos = SRV;

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    const s = STEPS[i];
    return s.from === s.to ? 500 : 1500;
  }
  protected override stepDwell(i: number): number {
    return STEPS[i].from === STEPS[i].to ? 3100 : 2000;
  }

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const p = this.ease(this.progress());
    return {
      ...s,
      x: s.from.x + (s.to.x - s.from.x) * p,
      y: s.from.y + (s.to.y - s.from.y) * p,
    };
  });

  /** en pasos de reescritura, el valor nuevo aparece a mitad del dwell */
  readonly showRewrite = computed(() => {
    const i = this.index();
    if (i < 0) return false;
    return this.progress() >= 1;
  });

  readonly tableRows = computed(() => {
    const i = this.index();
    if (i < 0) return [];
    const s = STEPS[i];
    const visible = this.finished() ? 2 : this.progress() >= 1 ? s.rows : Math.min(s.rows, i > 0 ? STEPS[i - 1].rows : 0);
    return TABLE_ROWS.slice(0, visible).map((r, idx) => ({
      ...r,
      flash: !this.finished() && s.flashRow === idx && this.progress() >= 1,
    }));
  });

  nodeActive(p: Pos): boolean {
    const c = this.card();
    if (!c) return false;
    const s = STEPS[this.index()];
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
