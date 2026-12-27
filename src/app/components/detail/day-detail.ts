import { ChangeDetectionStrategy, Component, OnDestroy, computed } from '@angular/core';
import { SteppedAnim } from './stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from '../kit/text';
import { injectNarrow } from '../kit/narrow';
import { StepControls } from '../kit/step-controls';
import { StepFooter } from '../kit/step-footer';
import { KeepInside } from '../kit/keep-inside';

interface Pos {
  x: number;
  y: number;
}

interface DayStep {
  from: Pos;
  via?: Pos; // nodo que atraviesa en el camino
  to: Pos;
  text: string;
  color?: string;
  msg: string;
  layer: string; // badge de capa
  static?: boolean;
}

const NB: Pos = { x: 10, y: 74 };
const SW: Pos = { x: 30, y: 74 };
const GW: Pos = { x: 50, y: 74 };
const DNS: Pos = { x: 50, y: 22 };
const JER: Pos = { x: 84, y: 22 };
const SRV: Pos = { x: 84, y: 74 };
/** on a phone: the LAN at the bottom, and the Internet above it */
const SLIM = new Map<Pos, Pos>([
  [NB, { x: 15, y: 80 }],
  [SW, { x: 49, y: 80 }],
  [GW, { x: 84, y: 80 }],
  [DNS, { x: 49, y: 47 }],
  [JER, { x: 19, y: 16 }],
  [SRV, { x: 84, y: 16 }],
]);

const STEPS: DayStep[] = [
  {
    from: NB, to: NB, text: 'sin IP · sin gateway · sin DNS', static: true, layer: 'Arranque',
    msg: 'La notebook recién enchufada <strong>no sabe NADA</strong>: ni su IP, ni quién es el gateway, ni qué DNS usar. Objetivo: cargar <strong>https://www.google.com</strong>. Mirá el checklist de la derecha: se va a completar solo.',
  },
  {
    from: NB, to: GW, text: 'DHCP DISCOVER (broadcast)', layer: 'Aplicación · DHCP/UDP',
    msg: '<strong>DHCP DISCOVER</strong> en broadcast: UDP 68→67, IP origen 0.0.0.0 → destino 255.255.255.255, MAC destino FF:FF:FF:FF:FF:FF. El <strong>switch</strong> del medio floodea el broadcast, y de paso <strong>aprende</strong> por qué puerto vive la notebook.',
  },
  {
    from: GW, to: NB, text: 'DHCP OFFER (broadcast)', layer: 'Aplicación · DHCP/UDP',
    msg: 'El servidor DHCP, que suele ser el propio router, <strong>ofrece</strong> una IP con su configuración. También va en broadcast: la notebook todavía no tiene dirección.',
  },
  {
    from: NB, to: GW, text: 'DHCP REQUEST (broadcast)', layer: 'Aplicación · DHCP/UDP',
    msg: 'La notebook <strong>pide</strong> formalmente esa oferta. Si había otros servidores DHCP, así se enteran de que no fueron elegidos.',
  },
  {
    from: GW, to: NB, text: 'DHCP ACK (broadcast)', color: 'var(--st-ok)', layer: 'Aplicación · DHCP/UDP',
    msg: 'Con el <strong>ACK</strong> termina el ciclo <strong>DORA</strong>: la notebook recibe <strong>IP 192.168.1.10</strong>, máscara /24, <strong>gateway 192.168.1.1</strong> y la IP del <strong>DNS local</strong>. Con un lease renovable. Ya puede hablar.',
  },
  {
    from: NB, to: GW, text: 'ARP: ¿MAC de 192.168.1.1?', layer: 'Enlace · ARP',
    msg: 'Para mandar tramas hacia afuera necesita la <strong>MAC del GATEWAY</strong>, no la del destino final: el broadcast ARP <strong>no sale de la LAN</strong>. Query en broadcast: "¿quién tiene la 192.168.1.1?".',
  },
  {
    from: GW, to: NB, text: 'ARP reply: 5A:CE:2B:…', color: 'var(--st-ok)', layer: 'Enlace · ARP',
    msg: 'El router responde por unicast con su MAC; la notebook la <strong>cachea</strong> (~20 min). Ya puede encapsular tramas con destino al gateway.',
  },
  {
    from: NB, via: GW, to: DNS, text: 'UDP/53: ¿A de www.google.com?', layer: 'Aplicación · DNS/UDP',
    msg: 'La <strong>query DNS</strong> viaja en una trama con <strong>MAC del gateway</strong> pero <strong>IP del DNS local</strong> (¡dos capas, dos destinos!). Al cruzar el router, <strong>NAT</strong> reescribe el origen privado → público y anota su tabla.',
  },
  {
    from: DNS, to: JER, text: 'iterativas: root → .com → auth', layer: 'Aplicación · DNS',
    msg: '<strong>Cache MISS</strong> en el Local → resolución <strong>ITERATIVA</strong> contra la jerarquía: el root deriva al TLD .com, el TLD al authoritative de Google.',
  },
  {
    from: JER, to: DNS, text: 'A: 142.250.79.36 (CDN)', layer: 'Aplicación · DNS + CDN',
    msg: 'El authoritative responde, y la IP <strong>la eligió la CDN para vos</strong>: el cluster más cercano a tu resolver (a veces con IP anycast). DNS haciendo, de paso, balanceo de carga global.',
  },
  {
    from: DNS, via: GW, to: NB, text: 'respuesta (queda cacheada)', layer: 'Aplicación · DNS',
    msg: 'El Local <strong>cachea con TTL</strong> y responde. La notebook ya tiene la <strong>IP destino</strong>. Recién ahora puede empezar HTTP… pero antes: conexión y seguridad.',
  },
  {
    from: NB, via: GW, to: SRV, text: 'TCP SYN (seq=x) → :443', layer: 'Transporte · TCP',
    msg: '<strong>Three-way handshake</strong> contra el puerto 443: SYN con ISN aleatorio. La notebook queda en SYN_SENT.',
  },
  {
    from: SRV, via: GW, to: NB, text: 'SYN-ACK (seq=y, ack=x+1)', layer: 'Transporte · TCP',
    msg: 'El server responde SYN-ACK y <strong>reserva buffers y variables</strong> (SYN_RCVD): el estado que explota un SYN flood, mitigado con SYN cookies.',
  },
  {
    from: NB, via: GW, to: SRV, text: 'ACK: ESTABLISHED', layer: 'Transporte · TCP',
    msg: 'ACK final: conexión <strong>ESTABLISHED</strong> en ambos extremos. La red del medio no guarda NADA: el estado vive solo en los hosts.',
  },
  {
    from: NB, via: GW, to: SRV, text: 'TLS handshake', layer: 'Seguridad · TLS',
    msg: '<strong>Handshake TLS</strong> sobre la conexión: el server presenta su <strong>certificado</strong> (validado contra una CA raíz del trust store, esto frena el MITM), la notebook manda el <strong>PMS cifrado</strong> con la clave pública del server, y ambos derivan las <strong>4 claves de sesión</strong>.',
  },
  {
    from: NB, via: GW, to: SRV, text: 'GET / (cifrado)', layer: 'Todas las capas juntas',
    msg: 'El <strong>GET</strong> baja por la pila: segmento TCP → datagrama IP → trama Ethernet. En <strong>CADA router</strong>: lookup por <strong>LPM</strong>, <strong>TTL−1</strong> (si llega a 0: ICMP Time Exceeded), <strong>MAC reescrita</strong> por enlace. La IP no cambia, salvo en el NAT del router de tu casa. La ruta ya estaba armada por el control plane: <strong>OSPF</strong> adentro de cada AS, <strong>BGP</strong> entre ASes.',
  },
  {
    from: SRV, via: GW, to: NB, text: '200 OK · HTML', color: 'var(--st-ok)', layer: 'Todas las capas juntas',
    msg: 'La respuesta vuelve: <strong>TCP</strong> garantiza orden y repone pérdidas (con su control de congestión regulando la tasa), <strong>NAT</strong> deshace la traducción, <strong>TLS</strong> descifra y verifica integridad.',
  },
  {
    from: NB, to: NB, text: 'renderizando…', static: true, layer: 'Aplicación · HTTP',
    msg: 'El navegador <strong>renderiza la página</strong>. Pasó <strong>menos de un segundo</strong>, y usaste literalmente <strong>todo el programa de la materia</strong>.',
  },
];

interface CheckItem {
  name: string;
  at: number; // paso en el que se tilda
  hint: string;
}

const CHECKS: CheckItem[] = [
  { name: 'DHCP (DORA)', at: 4, hint: 'IP + máscara + gateway + DNS' },
  { name: 'Switch self-learning', at: 1, hint: 'floodea broadcast, aprende MACs' },
  { name: 'ARP', at: 6, hint: 'IP → MAC del gateway' },
  { name: 'DNS + caché', at: 10, hint: 'recursiva + iterativas, UDP/53' },
  { name: 'NAT', at: 7, hint: 'privada ↔ pública por puerto' },
  { name: 'CDN / anycast', at: 9, hint: 'el server más cercano a vos' },
  { name: 'TCP handshake', at: 13, hint: 'SYN → SYN-ACK → ACK' },
  { name: 'TLS', at: 14, hint: 'certificado + claves de sesión' },
  { name: 'IP: LPM + TTL', at: 15, hint: 'en cada router del camino' },
  { name: 'Ruteo OSPF + BGP', at: 15, hint: 'la tabla ya estaba lista' },
  { name: 'HTTP', at: 16, hint: 'GET → 200 OK' },
];

const ES = {
  ...COMMON_ES,
  title: 'Un día en la vida de una petición web: versión completa',
  caption: 'De enchufar la notebook a ver la página: cada paso con su capa y su protocolo. El checklist se completa solo.',
  cloud: 'Internet · routers con OSPF/BGP',
  lan: 'tu LAN',
  laptop: 'Notebook',
  unconfigured: 'sin configurar',
  layer2: 'capa 2',
  localDns: 'DNS Local',
  ispResolver: 'resolver del ISP',
  dnsTree: 'Jerarquía DNS',
  checkHead: 'La materia entera, en un click',
  phasesLabel: 'Fases',
  words: {} as Record<string, string>,
  steps: STEPS.map((s) => s.msg),
  done: '<strong>Checklist completo</strong>: DHCP, switch, ARP, DNS con caché, NAT, CDN, TCP, TLS, IP (LPM+TTL), OSPF/BGP y HTTP. En menos de un segundo pasó el programa entero. Si contás este relato de corrido, nombrando en cada paso <strong>la capa y el protocolo</strong>, demostraste que entendés cómo encaja TODO: exactamente lo que busca un oral integrador.',
  idle: 'Presioná Reproducir (o saltá de fase con los botones). Consejo para el oral: en cada paso, decí en voz alta la CAPA y el PROTOCOLO. La etiqueta de capa te marca cuál toca.',
};

const EN: typeof ES = {
  ...COMMON_EN,
  title: 'A day in the life of a web request: the full version',
  caption: 'From plugging in the laptop to seeing the page: each step with its layer and its protocol. The checklist fills itself in.',
  cloud: 'Internet · routers running OSPF/BGP',
  lan: 'your LAN',
  laptop: 'Laptop',
  unconfigured: 'not configured',
  layer2: 'layer 2',
  localDns: 'Local DNS',
  ispResolver: 'the ISP’s resolver',
  dnsTree: 'DNS hierarchy',
  checkHead: 'The whole course, in one click',
  phasesLabel: 'Phases',
  words: {
    'sin IP · sin gateway · sin DNS': 'no IP · no gateway · no DNS',
    'ARP: ¿MAC de 192.168.1.1?': 'ARP: MAC of 192.168.1.1?',
    'UDP/53: ¿A de www.google.com?': 'UDP/53: A record of www.google.com?',
    'iterativas: root → .com → auth': 'iterative: root → .com → auth',
    'respuesta (queda cacheada)': 'response (gets cached)',
    'GET / (cifrado)': 'GET / (encrypted)',
    'renderizando…': 'rendering…',
    'Arranque': 'Boot',
    'Aplicación · DHCP/UDP': 'Application · DHCP/UDP',
    'Enlace · ARP': 'Link · ARP',
    'Aplicación · DNS/UDP': 'Application · DNS/UDP',
    'Aplicación · DNS': 'Application · DNS',
    'Aplicación · DNS + CDN': 'Application · DNS + CDN',
    'Transporte · TCP': 'Transport · TCP',
    'Seguridad · TLS': 'Security · TLS',
    'Todas las capas juntas': 'All layers together',
    'Aplicación · HTTP': 'Application · HTTP',
    'DNS + caché': 'DNS + cache',
    'Ruteo OSPF + BGP': 'OSPF + BGP routing',
    'IP + máscara + gateway + DNS': 'IP + mask + gateway + DNS',
    'floodea broadcast, aprende MACs': 'floods broadcasts, learns MACs',
    'IP → MAC del gateway': 'IP → gateway’s MAC',
    'recursiva + iterativas, UDP/53': 'recursive + iterative, UDP/53',
    'privada ↔ pública por puerto': 'private ↔ public by port',
    'el server más cercano a vos': 'the server closest to you',
    'certificado + claves de sesión': 'certificate + session keys',
    'en cada router del camino': 'at every router along the way',
    'la tabla ya estaba lista': 'the table was already built',
  },
  steps: [
    'The freshly plugged-in laptop <strong>knows NOTHING</strong>: not its IP, not who the gateway is, not which DNS to use. Goal: load <strong>https://www.google.com</strong>. Watch the checklist on the right: it will fill itself in.',
    '<strong>DHCP DISCOVER</strong> as a broadcast: UDP 68→67, source IP 0.0.0.0 → destination 255.255.255.255, destination MAC FF:FF:FF:FF:FF:FF. The <strong>switch</strong> in the middle floods the broadcast, and along the way <strong>learns</strong> which port the laptop lives on.',
    'The DHCP server, usually the router itself, <strong>offers</strong> an IP with its configuration. It also goes as a broadcast: the laptop has no address yet.',
    'The laptop formally <strong>requests</strong> that offer. If there were other DHCP servers, this is how they learn they weren’t chosen.',
    'The <strong>ACK</strong> completes the <strong>DORA</strong> cycle: the laptop gets <strong>IP 192.168.1.10</strong>, a /24 mask, <strong>gateway 192.168.1.1</strong> and the IP of the <strong>local DNS</strong>. With a renewable lease. Now it can talk.',
    'To send frames outward it needs the <strong>GATEWAY’s MAC</strong>, not the final destination’s: the ARP broadcast <strong>doesn’t leave the LAN</strong>. Broadcast query: "who has 192.168.1.1?".',
    'The router replies by unicast with its MAC; the laptop <strong>caches</strong> it (~20 min). Now it can encapsulate frames addressed to the gateway.',
    'The <strong>DNS query</strong> travels in a frame with the <strong>gateway’s MAC</strong> but the <strong>local DNS’s IP</strong> (two layers, two destinations!). When crossing the router, <strong>NAT</strong> rewrites the private source → public and records it in its table.',
    '<strong>Cache MISS</strong> at the Local server → <strong>ITERATIVE</strong> resolution against the hierarchy: the root refers to the .com TLD, the TLD to Google’s authoritative server.',
    'The authoritative server answers, and the IP <strong>was chosen for you by the CDN</strong>: the cluster closest to your resolver (sometimes an anycast IP). DNS also doing global load balancing along the way.',
    'The Local server <strong>caches with a TTL</strong> and answers. The laptop now has the <strong>destination IP</strong>. Only now can HTTP begin… but first: connection and security.',
    '<strong>Three-way handshake</strong> to port 443: a SYN with a random ISN. The laptop is now in SYN_SENT.',
    'The server answers SYN-ACK and <strong>allocates buffers and variables</strong> (SYN_RCVD): the state a SYN flood exploits, mitigated with SYN cookies.',
    'Final ACK: the connection is <strong>ESTABLISHED</strong> at both ends. The network in between keeps NOTHING: the state lives only on the hosts.',
    '<strong>TLS handshake</strong> over the connection: the server presents its <strong>certificate</strong> (validated against a root CA in the trust store, this stops MITM), the laptop sends the <strong>encrypted PMS</strong> with the server’s public key, and both derive the <strong>4 session keys</strong>.',
    'The <strong>GET</strong> goes down the stack: TCP segment → IP datagram → Ethernet frame. At <strong>EVERY router</strong>: <strong>LPM</strong> lookup, <strong>TTL−1</strong> (if it hits 0: ICMP Time Exceeded), <strong>MAC rewritten</strong> per link. The IP doesn’t change, except at your home router’s NAT. The route was already set up by the control plane: <strong>OSPF</strong> inside each AS, <strong>BGP</strong> between ASes.',
    'The response comes back: <strong>TCP</strong> guarantees order and recovers losses (with its congestion control regulating the rate), <strong>NAT</strong> undoes the translation, <strong>TLS</strong> decrypts and checks integrity.',
    'The browser <strong>renders the page</strong>. <strong>Less than a second</strong> went by, and you used literally <strong>the whole course syllabus</strong>.',
  ],
  done: '<strong>Checklist complete</strong>: DHCP, switch, ARP, DNS with caching, NAT, CDN, TCP, TLS, IP (LPM+TTL), OSPF/BGP and HTTP. The entire syllabus went by in less than a second. If you can tell this story straight through, naming <strong>the layer and the protocol</strong> at each step, you have shown you understand how EVERYTHING fits together: exactly what a comprehensive oral exam is looking for.',
  idle: 'Press Play (or jump between phases with the buttons). Tip for the oral exam: at each step, say the LAYER and the PROTOCOL out loud. The layer tag tells you which one applies.',
};

@Component({
  selector: 'app-day-detail',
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

      <div class="phases">
        <div class="seg" role="group" [attr.aria-label]="t().phasesLabel">
          @for (ph of phases; track ph.i) {
            <button type="button" [class.on]="currentPhase() === ph.i" [attr.aria-pressed]="currentPhase() === ph.i" (click)="jump(ph.i)">{{ ph.label }}</button>
          }
        </div>
        <span class="chip act layer" [class.off]="index() < 0 || finished()">{{ word(curLayer()) }}</span>
      </div>

      <div class="board">
        <div class="canvas">
          <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none">
            @for (w of wires; track $index) {
              <line [attr.x1]="at(w[0]).x" [attr.y1]="at(w[0]).y" [attr.x2]="at(w[1]).x" [attr.y2]="at(w[1]).y" />
            }
          </svg>

          <div class="cloud">{{ t().cloud }}</div>
          <div class="lan">{{ t().lan }}</div>

          <div class="node nbn" [class.active]="active(nb)" [style.left.%]="at(nb).x" [style.top.%]="at(nb).y">
            <strong>{{ t().laptop }}</strong><small>{{ nbSub() }}</small>
          </div>
          <div class="node swn" [class.active]="active(sw)" [style.left.%]="at(sw).x" [style.top.%]="at(sw).y">
            <strong>Switch</strong><small>{{ t().layer2 }}</small>
          </div>
          <div class="node gwn" [class.active]="active(gw)" [style.left.%]="at(gw).x" [style.top.%]="at(gw).y">
            <strong>Gateway</strong><small>DHCP + NAT</small>
          </div>
          <div class="node dnsn" [class.active]="active(dns)" [style.left.%]="at(dns).x" [style.top.%]="at(dns).y">
            <strong>{{ t().localDns }}</strong><small>{{ t().ispResolver }}</small>
          </div>
          <div class="node jern" [class.active]="active(jer)" [style.left.%]="at(jer).x" [style.top.%]="at(jer).y">
            <strong>{{ t().dnsTree }}</strong><small>root → TLD → auth</small>
          </div>
          <div class="node srvn" [class.active]="active(srv)" [style.left.%]="at(srv).x" [style.top.%]="at(srv).y">
            <strong>Google</strong><small>CDN · :443</small>
          </div>

          @if (card(); as c) {
            <div appKeepInside class="qcard" [style.left.%]="c.x" [style.top.%]="c.y"
                 [style.border-color]="c.color">
              {{ word(c.text) }}
            </div>
          }
        </div>

        <div class="checklist">
          <div class="chead">{{ t().checkHead }}</div>
          @for (c of checkStates(); track c.name) {
            <div class="citem" [class.done]="c.done" [class.just]="c.just">
              <span class="cbox">@if (c.done) {<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5 5 9l4.5-6" /></svg>}</span>
              <span class="cname">{{ word(c.name) }}</span>
              <span class="chint">{{ word(c.hint) }}</span>
            </div>
          }
        </div>
      </div>

      <app-step-footer [anim]="this" [total]="steps.length" [msg]="statusMsg()" />
    </div>
  `,
  styles: `
    .phases { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 10px; }
    .phases .layer { margin-left: auto; }
    .phases .layer.off { visibility: hidden; }

    .board { display: flex; gap: 12px; align-items: stretch; }
    .canvas {
      position: relative; flex: 1; min-height: 340px;
      background: var(--w-stage);
      border: 1px solid var(--w-line); border-radius: 10px; overflow: hidden;
    }
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; }
    .wires line { stroke: var(--st-link); stroke-width: 1.5; stroke-dasharray: 4 3; vector-effect: non-scaling-stroke; }
    .cloud, .lan { position: absolute; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--st-idle); background: var(--w-card); border: 1px solid var(--w-line); padding: 2px 10px; border-radius: 10px; }
    .cloud { right: 10px; top: 45%; border-style: dashed; }
    .lan { left: 10px; top: 57%; }

    .node {
      position: absolute; transform: translate(-50%, -50%); z-index: 2;
      display: flex; flex-direction: column; align-items: center; text-align: center;
      border-radius: 10px; padding: 7px 10px; width: max-content; min-width: 92px; background: var(--w-card); border: 1.5px solid var(--st-idle-line);
      transition: box-shadow 0.25s, border-color 0.25s;
    }
    .node strong { font-size: 0.76rem; color: var(--text); }
    .node small { font-size: 0.6rem; color: var(--st-idle); }
    .node.active { border-color: var(--st-act); background: var(--st-act-bg); }

    .qcard {
      position: absolute; transform: translate(-50%, -50%); z-index: 3;
      background: var(--w-card); border: 1.5px solid var(--st-act); border-radius: 8px;
      padding: 5px 9px; font-family: Consolas, monospace; font-size: 0.66rem; color: var(--text);
      white-space: nowrap;
      /* below the line, so it doesn't cover the node it reaches */
      margin-top: 46px;
    }

    .checklist { width: 252px; flex-shrink: 0; background: var(--w-card); border: 1px solid var(--w-line); border-radius: 10px; padding: 10px; overflow-y: auto; }
    .chead { font-weight: 700; font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px; color: var(--st-idle); }
    .citem {
      display: grid; grid-template-columns: 20px 1fr; grid-template-rows: auto auto; column-gap: 7px;
      padding: 4px 6px; border-radius: 6px; margin-bottom: 3px; opacity: 0.8;
      transition: opacity 0.3s, background 0.3s;
    }
    .citem.done { opacity: 1; }
    /* the item this step just ticked */
    .citem.just { background: var(--st-ok-bg); }
    .cbox {
      grid-row: span 2; align-self: center; width: 17px; height: 17px; border-radius: 5px;
      border: 1.5px solid var(--st-idle-line); background: var(--w-stage);
      display: flex; align-items: center; justify-content: center;
    }
    .citem.done .cbox { border-color: var(--st-ok); background: var(--st-ok-bg); }
    .cbox svg { width: 11px; height: 11px; fill: none; stroke: var(--st-ok-fg); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .cname { font-size: 0.74rem; font-weight: 700; color: var(--text); }
    .chint { font-size: 0.62rem; color: var(--st-idle); }


    @media (max-width: 1024px) {
      .board { flex-direction: column; }
      .checklist { width: auto; display: grid; grid-template-columns: 1fr 1fr; column-gap: 8px; }
      .chead { grid-column: 1 / -1; }
    }
    @media (max-width: 640px) {
      .checklist { display: block; }
      .cloud { top: 6px; right: auto; left: 50%; translate: -50%; white-space: nowrap; }
      .lan { top: 65%; }
    }
  `,
})
export class DayDetail extends SteppedAnim implements OnDestroy {
  readonly t = injectText(ES, EN);
  readonly steps = STEPS;
  readonly nb = NB;
  readonly sw = SW;
  readonly gw = GW;
  readonly dns = DNS;
  readonly jer = JER;
  readonly srv = SRV;
  readonly wires = [[NB, SW], [SW, GW], [GW, DNS], [DNS, JER], [GW, SRV]];
  private readonly narrow = injectNarrow();

  /** where a node goes on this screen */
  at(p: Pos): Pos {
    return (this.narrow() && SLIM.get(p)) || p;
  }

  readonly phases = [
    { i: 0, label: 'DHCP' },
    { i: 5, label: 'ARP' },
    { i: 7, label: 'DNS' },
    { i: 11, label: 'TCP + TLS' },
    { i: 15, label: 'HTTP' },
  ];

  protected stepCount(): number {
    return STEPS.length;
  }
  protected override stepTravel(i: number): number {
    const s = STEPS[i];
    return s.static ? 500 : s.via ? 2200 : 1400;
  }
  protected override stepDwell(i: number): number {
    return 3000;
  }

  readonly currentPhase = computed(() => {
    const i = this.index();
    let cur = -1;
    for (const ph of this.phases) if (i >= ph.i) cur = ph.i;
    return cur;
  });

  readonly card = computed(() => {
    const i = this.index();
    if (i < 0 || this.finished()) return null;
    const s = STEPS[i];
    const q = this.ease(this.progress());
    const [from, to, p] = !s.via ? [s.from, s.to, q] : q < 0.5 ? [s.from, s.via, q * 2] : [s.via, s.to, q * 2 - 1];
    const [a, b] = [this.at(from), this.at(to)];
    return {
      text: s.text,
      color: s.color ?? 'var(--st-act)',
      x: a.x + (b.x - a.x) * p,
      y: a.y + (b.y - a.y) * p,
    };
  });

  readonly nbSub = computed(() => {
    const i = this.index();
    // la IP es suya recién cuando llega el ACK (paso 4)
    const mine = i > 4 || (i === 4 && this.progress() >= 1);
    return mine ? '192.168.1.10' : this.t().unconfigured;
  });

  readonly checkStates = computed(() => {
    const i = this.index();
    const p = this.progress();
    const fin = this.finished();
    return CHECKS.map((c) => {
      const done = fin || i > c.at || (i === c.at && p >= 1);
      const just = !fin && i === c.at && p >= 1;
      return { ...c, done, just };
    });
  });

  active(p: Pos): boolean {
    const i = this.index();
    if (i < 0 || this.finished()) return false;
    const s = STEPS[i];
    return s.from === p || s.via === p || s.to === p;
  }

  curLayer(): string {
    return STEPS[Math.max(this.index(), 0)].layer;
  }

  word(s: string): string {
    return this.t().words[s] ?? s;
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
