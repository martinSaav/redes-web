import { ChangeDetectionStrategy, Component, OnDestroy, computed, signal } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

/* Asociación 802.11 (Kurose cap. 7): scanning PASIVO (beacons) vs ACTIVO (probe request/response),
   luego association request/response y DHCP. Dos APs en canales distintos. */

type NId = 'host' | 'ap1' | 'ap6' | 'dhcp';

const POS: Record<NId, { x: number; y: number }> = {
  ap1: { x: 26, y: 21 },
  ap6: { x: 68, y: 21 },
  host: { x: 26, y: 68 },
  dhcp: { x: 86, y: 58 },
};

interface Msg { from: NId; via?: NId; to: NId; text: string; color?: string; }
interface AStep {
  msgs: Msg[];
  msg: string;
  static?: boolean;
  found?: NId[];   // APs descubiertos (aparecen en la lista)
  chosen?: NId;    // AP elegido
  assoc?: boolean; // línea de asociación firme
  ip?: boolean;    // ya tiene IP
}

const PASSIVE: AStep[] = [
  {
    msgs: [], static: true,
    msg: 'Modo <strong>infraestructura</strong>: los hosts se conectan a un <strong>AP</strong> (el AP + sus hosts = <strong>BSS</strong>). Cada AP tiene un <strong>SSID</strong> (el nombre de la red) y opera en un <strong>canal</strong>. Acá hay dos APs, en canales <strong>1</strong> y <strong>6</strong> (no se solapan).',
  },
  {
    msgs: [{ from: 'ap1', to: 'host', text: 'beacon (SSID + MAC)' }], found: ['ap1'],
    msg: '<strong>Scanning PASIVO</strong>: los APs emiten <strong>beacons</strong> periódicamente por su canal, anunciando su SSID y su MAC. El host <strong>solo escucha</strong>, sin transmitir nada.',
  },
  {
    msgs: [{ from: 'ap6', to: 'host', text: 'beacon (SSID + MAC)' }], found: ['ap1', 'ap6'],
    msg: 'También le llega el beacon del <strong>otro AP</strong>. El host va armando una <strong>lista de APs disponibles</strong> con la potencia con que recibe a cada uno.',
  },
  {
    msgs: [], static: true, found: ['ap1', 'ap6'], chosen: 'ap1',
    msg: 'El host <strong>elige</strong>: normalmente el de <strong>mayor potencia de señal</strong> (RSSI). Acá gana <strong>AP-1</strong>, que está más cerca. (El criterio lo decide el sistema operativo, no el estándar.)',
  },
  {
    msgs: [{ from: 'host', to: 'ap1', text: 'Association Request' }], found: ['ap1', 'ap6'], chosen: 'ap1',
    msg: 'Le manda un <strong>Association Request</strong> al AP elegido. (Si la red tiene seguridad, antes/después va la <strong>autenticación</strong>, WPA2/WPA3, que está en la sección de Seguridad.)',
  },
  {
    msgs: [{ from: 'ap1', to: 'host', text: 'Association Response', color: 'var(--st-ok)' }], found: ['ap1', 'ap6'], chosen: 'ap1', assoc: true,
    msg: 'El AP responde <strong>Association Response</strong>. A partir de acá el host está <strong>asociado</strong>: el AP le va a retransmitir sus tramas hacia/desde la LAN cableada.',
  },
  {
    msgs: [{ from: 'host', via: 'ap1', to: 'dhcp', text: 'DHCP Discover' }], found: ['ap1', 'ap6'], chosen: 'ap1', assoc: true,
    msg: 'Ya asociado (capa 2), le falta <strong>capa 3</strong>: corre <strong>DHCP</strong> a través del AP para conseguir <strong>IP, máscara, gateway y DNS</strong>.',
  },
  {
    msgs: [{ from: 'dhcp', via: 'ap1', to: 'host', text: 'DHCP Ack: IP', color: 'var(--st-ok)' }], found: ['ap1', 'ap6'], chosen: 'ap1', assoc: true, ip: true,
    msg: '<strong>Listo para navegar</strong>: asociado en capa 2 + IP en capa 3. Secuencia completa: <strong>scanning → (autenticación) → asociación → DHCP</strong>.',
  },
];

const ACTIVE: AStep[] = [
  {
    msgs: [], static: true,
    msg: 'Misma escena, pero ahora el host <strong>no quiere esperar</strong> a que lleguen los beacons (pueden tardar ~100 ms cada uno, y hay que escuchar canal por canal).',
  },
  {
    msgs: [{ from: 'host', to: 'ap1', text: 'Probe Request' }, { from: 'host', to: 'ap6', text: 'Probe Request' }],
    msg: '<strong>Scanning ACTIVO</strong>: el host <strong>transmite él</strong> un <strong>Probe Request</strong> (broadcast) preguntando "¿qué APs hay acá?". Es la diferencia clave con el pasivo: acá el host habla primero.',
  },
  {
    msgs: [{ from: 'ap1', to: 'host', text: 'Probe Response' }, { from: 'ap6', to: 'host', text: 'Probe Response' }], found: ['ap1', 'ap6'],
    msg: 'Los APs que lo escuchan contestan con <strong>Probe Response</strong>. El host arma la lista <strong>mucho más rápido</strong> que esperando beacons. Costo: consume batería y ocupa el canal.',
  },
  {
    msgs: [], static: true, found: ['ap1', 'ap6'], chosen: 'ap1',
    msg: 'Elige igual que antes: el de <strong>mejor señal</strong> → <strong>AP-1</strong>.',
  },
  {
    msgs: [{ from: 'host', to: 'ap1', text: 'Association Request' }], found: ['ap1', 'ap6'], chosen: 'ap1',
    msg: 'De acá en adelante es <strong>idéntico al pasivo</strong>: <strong>Association Request</strong> al AP elegido.',
  },
  {
    msgs: [{ from: 'ap1', to: 'host', text: 'Association Response', color: 'var(--st-ok)' }], found: ['ap1', 'ap6'], chosen: 'ap1', assoc: true,
    msg: '<strong>Association Response</strong> → asociado. Después, <strong>DHCP</strong> para la IP, igual que en el pasivo.',
  },
];

const ES = {
  ...COMMON_ES,
  title: 'Asociación 802.11: cómo tu host entra a la red',
  caption: 'Scanning pasivo (escuchar beacons) vs activo (preguntar) → asociación → DHCP.',
  passiveBtn: 'Pasivo (beacons)',
  activeBtn: 'Activo (probe)',
  channel: 'canal',
  associated: 'asociado',
  noIp: 'sin IP',
  onLan: 'en la LAN',
  foundHead: 'APs detectados por el host',
  scanning: '(escaneando…)',
  strong: '▮▮▮▮ fuerte',
  weak: '▮▮ débil',
  pickNote: 'Elige por <b>potencia de señal</b>; el criterio lo define el SO, no el estándar.',
  terms: 'Términos',
  termDefs: ['nombre de la red', 'el AP + sus hosts asociados', 'anuncio periódico del AP', '1/6/11 no se solapan en 2.4 GHz'],
  passiveSteps: PASSIVE.map((s) => s.msg),
  activeSteps: ACTIVE.map((s) => s.msg),
  passiveDone: '<strong>Pasivo</strong>: el host solo escucha beacons, no gasta transmisión, pero <strong>tarda más</strong> (hay que esperar el beacon de cada canal). Probá el <strong>Activo</strong> para ver la diferencia.',
  activeDone: '<strong>Activo vs pasivo</strong>: activo = el host <strong>manda probe requests</strong> y los APs contestan → descubrimiento <strong>rápido</strong>, a costa de batería y de ocupar el canal. Pasivo = solo escucha beacons → <strong>lento pero silencioso</strong>. La asociación y el DHCP son iguales en ambos.',
  idle: 'Presioná Reproducir: mirá cómo el host descubre los APs, elige uno, se asocia y recién ahí pide IP por DHCP.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: '802.11 association: how your host joins the network',
  caption: 'Passive scanning (listening to beacons) vs active (asking) → association → DHCP.',
  passiveBtn: 'Passive (beacons)',
  activeBtn: 'Active (probe)',
  channel: 'channel',
  associated: 'associated',
  noIp: 'no IP',
  onLan: 'on the LAN',
  foundHead: 'APs detected by the host',
  scanning: '(scanning…)',
  strong: '▮▮▮▮ strong',
  weak: '▮▮ weak',
  pickNote: 'It picks by <b>signal strength</b>; the criterion is set by the OS, not the standard.',
  terms: 'Terms',
  termDefs: ['the network name', 'the AP + its associated hosts', 'the AP’s periodic announcement', '1/6/11 don’t overlap in 2.4 GHz'],
  passiveSteps: [
    '<strong>Infrastructure</strong> mode: hosts connect to an <strong>AP</strong> (the AP + its hosts = a <strong>BSS</strong>). Each AP has an <strong>SSID</strong> (the network name) and operates on a <strong>channel</strong>. Here there are two APs, on channels <strong>1</strong> and <strong>6</strong> (they don’t overlap).',
    '<strong>PASSIVE scanning</strong>: the APs periodically send <strong>beacons</strong> on their channel, announcing their SSID and their MAC. The host <strong>only listens</strong>, without transmitting anything.',
    'The beacon from the <strong>other AP</strong> arrives too. The host builds a <strong>list of available APs</strong> with the signal strength it receives from each one.',
    'The host <strong>chooses</strong>: normally the one with the <strong>strongest signal</strong> (RSSI). Here <strong>AP-1</strong> wins, since it is closer. (The criterion is decided by the operating system, not by the standard.)',
    'It sends an <strong>Association Request</strong> to the chosen AP. (If the network is secured, <strong>authentication</strong> goes before/after, WPA2/WPA3, which is in the Security section.)',
    'The AP replies with an <strong>Association Response</strong>. From here on the host is <strong>associated</strong>: the AP will relay its frames to/from the wired LAN.',
    'Associated now (layer 2), it is still missing <strong>layer 3</strong>: it runs <strong>DHCP</strong> through the AP to get an <strong>IP, mask, gateway and DNS</strong>.',
    '<strong>Ready to browse</strong>: associated at layer 2 + an IP at layer 3. The full sequence: <strong>scanning → (authentication) → association → DHCP</strong>.',
  ],
  activeSteps: [
    'Same scene, but now the host <strong>doesn’t want to wait</strong> for the beacons to arrive (each one can take ~100 ms, and you have to listen channel by channel).',
    '<strong>ACTIVE scanning</strong>: the host <strong>transmits</strong> a <strong>Probe Request</strong> itself (broadcast) asking "which APs are around here?". That’s the key difference from passive: here the host speaks first.',
    'The APs that hear it answer with a <strong>Probe Response</strong>. The host builds the list <strong>much faster</strong> than by waiting for beacons. The cost: it drains battery and occupies the channel.',
    'It chooses just like before: the one with the <strong>best signal</strong> → <strong>AP-1</strong>.',
    'From here on it is <strong>identical to passive</strong>: an <strong>Association Request</strong> to the chosen AP.',
    '<strong>Association Response</strong> → associated. Then <strong>DHCP</strong> for the IP, same as in passive.',
  ],
  passiveDone: '<strong>Passive</strong>: the host only listens to beacons. It spends nothing on transmitting, but it <strong>takes longer</strong> (it has to wait for each channel’s beacon). Try <strong>Active</strong> to see the difference.',
  activeDone: '<strong>Active vs passive</strong>: active = the host <strong>sends probe requests</strong> and the APs answer → <strong>fast</strong> discovery, at the cost of battery and channel time. Passive = it only listens to beacons → <strong>slow but silent</strong>. Association and DHCP are the same in both.',
  idle: 'Press Play: watch how the host discovers the APs, picks one, associates and only then asks for an IP via DHCP.',
};

@Component({
  selector: 'app-assoc-detail',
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
            <button type="button" [class.on]="mode() === 'passive'" [attr.aria-pressed]="mode() === 'passive'" (click)="setMode('passive')">{{ t().passiveBtn }}</button>
            <button type="button" [class.on]="mode() === 'active'" [attr.aria-pressed]="mode() === 'active'" (click)="setMode('active')">{{ t().activeBtn }}</button>
          </div>
          <app-step-controls [anim]="this" />
        </div>
      </div>

      <div class="board">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line [attr.x1]="pos.host.x" [attr.y1]="pos.host.y" [attr.x2]="pos.ap1.x" [attr.y2]="pos.ap1.y"
                  class="wire" [class.assoc]="assocOn() && chosen() === 'ap1'" />
            <line [attr.x1]="pos.host.x" [attr.y1]="pos.host.y" [attr.x2]="pos.ap6.x" [attr.y2]="pos.ap6.y" class="wire dash" />
            <line [attr.x1]="pos.ap1.x" [attr.y1]="pos.ap1.y" [attr.x2]="pos.dhcp.x" [attr.y2]="pos.dhcp.y" class="wire lan" />
          </svg>

          <div class="node ap" [class.chosen]="chosen() === 'ap1'" [style.left.%]="pos.ap1.x" [style.top.%]="pos.ap1.y">
            <strong>AP-1</strong><small>SSID: FIUBA · {{ t().channel }} 1</small>
            @if (chosen() === 'ap1' && assocOn()) { <span class="chip ok">{{ t().associated }}</span> }
          </div>
          <div class="node ap alt" [class.chosen]="chosen() === 'ap6'" [style.left.%]="pos.ap6.x" [style.top.%]="pos.ap6.y">
            <strong>AP-6</strong><small>SSID: FIUBA · {{ t().channel }} 6</small>
          </div>
          <div class="node host" [style.left.%]="pos.host.x" [style.top.%]="pos.host.y">
            <strong>Host</strong>
            @if (ipOn()) { <span class="chip ok">IP</span> } @else { <small>{{ t().noIp }}</small> }
          </div>
          <div class="node srv" [style.left.%]="pos.dhcp.x" [style.top.%]="pos.dhcp.y">
            <strong>DHCP</strong><small>{{ t().onLan }}</small>
          </div>

          @for (m of msgs(); track $index) {
            <div appKeepInside class="qcard" [style.left.%]="m.x" [style.top.%]="m.y" [style.border-color]="m.color">{{ m.text }}</div>
          }
        </div>

        <div class="side">
          <div class="panel">
            <div class="phead">{{ t().foundHead }}</div>
            @if (found().length === 0) {
              <div class="empty">{{ t().scanning }}</div>
            }
            @for (a of found(); track a) {
              <div class="aprow" [class.win]="chosen() === a">
                <span class="an">{{ a === 'ap1' ? 'AP-1' : 'AP-6' }}</span>
                <span class="ach">{{ t().channel }} {{ a === 'ap1' ? 1 : 6 }}</span>
                <span class="asig">{{ a === 'ap1' ? t().strong : t().weak }}</span>
              </div>
            }
            <div class="pnote" [innerHTML]="t().pickNote"></div>
          </div>
          <div class="panel">
            <div class="phead alt">{{ t().terms }}</div>
            <div class="tline"><b>SSID</b> {{ t().termDefs[0] }}</div>
            <div class="tline"><b>BSS</b> {{ t().termDefs[1] }}</div>
            <div class="tline"><b>beacon</b> {{ t().termDefs[2] }}</div>
            <div class="tline"><b>{{ t().channel }}</b> {{ t().termDefs[3] }}</div>
          </div>
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps().length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas { position: relative; flex: 1; min-width: 0; min-height: 290px; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden; }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wire { stroke: var(--st-link); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke 0.3s, stroke-width 0.3s; }
    .wire.dash { stroke-dasharray: 4 3; opacity: 0.6; }
    .wire.lan { stroke: var(--st-link); }
    /* the association just made: the link is up */
    .wire.assoc { stroke: var(--st-ok); stroke-width: 2.4; }

    .node { position: absolute; transform: translate(-50%,-50%); z-index: 3; display: flex; flex-direction: column; align-items: center; text-align: center; border-radius: 10px; padding: 7px 11px; width: max-content; min-width: 84px; background: var(--w-card); border: 1.5px solid var(--st-idle-line); transition: border-color 0.3s, box-shadow 0.3s; }
    .node strong { font-size: 0.76rem; color: var(--text); } .node small { font-size: 0.56rem; color: var(--st-idle); }
    .node.chosen { border-color: var(--st-act); background: var(--st-act-bg); }
    .node .chip { margin-top: 3px; font-size: 0.54rem; padding: 1px 7px; }

    /* it travels below the line, so it doesn't cover the node it reaches */
    .qcard { position: absolute; transform: translate(-50%,-50%); margin-top: 52px; z-index: 4; background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px; padding: 4px 9px; font-family: Consolas, monospace; font-size: 0.64rem; font-weight: 700; color: var(--text); white-space: nowrap; }

    .side { width: 250px; flex-shrink: 0; display: flex; flex-direction: column; gap: 10px; }
    .panel { background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; }
    .phead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--st-idle); margin-bottom: 7px; }
    .aprow { display: grid; grid-template-columns: 0.7fr 0.8fr 1fr; gap: 4px; align-items: center; font-family: Consolas, monospace; font-size: 0.62rem; background: var(--w-stage); border: 1px solid var(--w-line); border-radius: 6px; padding: 5px 6px; margin-bottom: 4px; }
    .aprow.win { border-color: var(--st-act); background: var(--st-act-bg); }
    .an { color: var(--text); font-weight: 800; } .ach { color: var(--text-dim); } .asig { color: var(--text-dim); text-align: right; }
    .empty { color: var(--st-idle); font-style: italic; font-size: 0.7rem; padding: 4px; }
    .pnote { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--w-line); font-size: 0.6rem; color: var(--text-dim); line-height: 1.4; } .pnote ::ng-deep b { color: var(--text); }
    .tline { font-size: 0.64rem; color: var(--text-dim); line-height: 1.6; } .tline b { color: var(--text); font-family: Consolas, monospace; }

    @media (max-width: 760px) { .board { flex-direction: column; } .side { width: 100%; } }
  `,
})
export class AssocDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly mode = signal<'passive' | 'active'>('passive');
  readonly steps = computed<AStep[]>(() => (this.mode() === 'passive' ? PASSIVE : ACTIVE));
  readonly pos = POS;

  protected stepCount(): number {
    return this.steps().length;
  }
  protected override stepTravel(i: number): number {
    const st = this.steps()[i];
    return st.static ? 500 : st.msgs.some((m) => m.via) ? 2200 : 1300;
  }
  protected override stepDwell(): number {
    return 3800;
  }

  setMode(m: 'passive' | 'active'): void {
    if (m === this.mode()) return;
    this.mode.set(m);
    this.reset();
  }

  private at(): AStep | null {
    return this.steps()[this.index()] ?? null;
  }
  /** the last step whose message already arrived: what the host knows comes from it */
  private arrived(): AStep | null {
    return this.steps()[this.progress() >= 1 ? this.index() : this.index() - 1] ?? null;
  }

  found(): NId[] {
    return this.arrived()?.found ?? [];
  }
  chosen(): NId | null {
    return this.at()?.chosen ?? null;
  }
  assocOn(): boolean {
    return !!this.arrived()?.assoc;
  }
  ipOn(): boolean {
    return !!this.arrived()?.ip;
  }

  readonly msgs = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return [] as { x: number; y: number; text: string; color: string }[];
    const st = this.steps()[i];
    const p = this.ease(this.progress());
    return st.msgs.map((m) => {
      const [a, b, t] = !m.via ? [m.from, m.to, p] : p < 0.5 ? [m.from, m.via, p * 2] : [m.via, m.to, p * 2 - 1];
      return {
        text: m.text,
        color: m.color ?? 'var(--st-act)',
        x: POS[a].x + (POS[b].x - POS[a].x) * t,
        y: POS[a].y + (POS[b].y - POS[a].y) * t,
      };
    });
  });

  readonly statusMsg = computed(() => {
    const t = this.t();
    const passive = this.mode() === 'passive';
    if (this.finished()) return passive ? t.passiveDone : t.activeDone;
    const i = this.index();
    if (i < 0) return t.idle;
    return (passive ? t.passiveSteps : t.activeSteps)[i];
  });

  private ease(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  ngOnDestroy(): void {
    this.destroy();
  }
}
