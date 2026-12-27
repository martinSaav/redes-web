import { REFS, Ref } from './refs';

export interface Topic {
  title: string;
  html: string;
  /** book sections and RFCs to keep reading, at the foot of the topic */
  refs?: Ref[];
  widget?:
    | 'cwnd'
    | 'tcp-seq'
    | 'gbn-sim'
    | 'nat-detail'
    | 'encap'
    | 'switch-detail'
    | 'dns-detail'
    | 'day-detail'
    | 'delays-detail'
    | 'cdn-detail'
    | 'mitm-detail'
    | 'dhcp-detail'
    | 'traceroute-detail'
    | 'arp-detail'
    | 'wifi-detail'
    | 'tls-detail'
    | 'frag-detail'
    | 'dijkstra-detail'
    | 'bgp-detail'
    | 'subnet-detail'
    | 'csmacd-detail'
    | 'quiz-detail'
    | 'router-detail'
    | 'sdn-detail'
    | 'dv-detail'
    | 'http2-detail'
    | 'wpa-detail'
    | 'ipsec-detail'
    | 'playout-detail'
    | 'tcp-sim'
    | 'crc-detail'
    | 'switching-detail'
    | 'flowctl-detail'
    | 'mac-detail'
    | 'cast-detail'
    | 'mux-detail'
    | 'dvconv-detail'
    | 'mobility-detail'
    | 'medium-detail'
    | 'cellular-detail'
    | 'assoc-detail'
    | 'csmaca-detail'
    | 'frame80211-detail'
    | 'crypto-detail'
    | 'cbc-detail'
    | 'sign-detail'
    | 'authproto-detail'
    | 'firewall-detail'
    | 'secprops-detail'
    | 'fabric-detail'
    | 'bgppropag-detail'
    | 'ospf-detail'
    | 'tcpscen-detail'
    | 'congcost-detail'
    | 'socket-detail'
    | 'cdma-detail'
    | 'dc-detail'
    | 'rip-detail'; // componentes a medida
}

export interface Section {
  slug: string;
  title: string;
  short: string;
  icon: string;
  color: string;
  tagline: string;
  layerTag: string;
  topics: Topic[];
}

export const SECTIONS: Section[] = [
  /* ================================================================ */
  {
    slug: 'fundamentos',
    title: 'Fundamentos de Internet',
    short: 'Fundamentos',
    icon: '🌐',
    color: '#64b5f6',
    layerTag: 'Bloque 0 · Cap. 1',
    tagline: 'Qué es Internet, conmutación, retardos, capas y encapsulamiento.',
    topics: [
      {
        title: '¿Qué es Internet? Dos vistas',
        refs: REFS.fundamentos.internet,
        html: `
<p>La <strong>vista de componentes (nuts and bolts)</strong>: una red de redes. En el borde están los <strong>hosts</strong> (end systems), conectados por <strong>enlaces</strong> (fibra, cobre, radio, caracterizados por su ancho de banda en bits/s) y por <strong>switches de paquetes</strong> (routers en el núcleo, switches en el acceso), todo interconectado por <strong>ISPs</strong> jerárquicos (acceso → regionales → tier-1 que forman el backbone).</p>
<p>La <strong>vista de servicios</strong>: una infraestructura que provee servicios a las aplicaciones distribuidas, ofreciendo una <strong>API de sockets</strong>. El "contrato" con la red, como el servicio postal exige sobre, dirección y estampilla.</p>
<p>El concepto que atraviesa toda la materia: un <strong>protocolo</strong> define el <strong>formato</strong> y el <strong>orden</strong> de los mensajes intercambiados, y las <strong>acciones</strong> al transmitir o recibir. Todo rigurosamente especificado (RFCs, IETF).</p>
<span class="tip">Si te piden "definí Internet", mostrá las DOS caras: componentes y servicios.</span>`,
      },
      {
        title: 'Redes de acceso y medios físicos',
        refs: REFS.fundamentos.access,
        html: `
<ul>
<li><strong>DSL</strong>: línea telefónica de cobre, módem ↔ DSLAM. Enlace <strong>dedicado</strong> y asimétrico.</li>
<li><strong>Cable (HFC)</strong>: fibra al barrio + coaxil a las casas, CMTS del lado del operador. Medio <strong>compartido</strong> entre vecinos → necesita protocolo de acceso múltiple (DOCSIS).</li>
<li><strong>FTTH</strong>: fibra hasta el hogar, la de mayor capacidad (PON).</li>
<li><strong>Ethernet y WiFi</strong>: el acceso típico en empresas y hogares.</li>
<li><strong>Celular 4G/5G</strong>: radio a la estación base.</li>
</ul>
<p>Medios <strong>guiados</strong> (par trenzado, coaxil y fibra, que es inmune a la interferencia y domina los backbones) vs <strong>no guiados</strong> (radio, satélite).</p>`,
      },
      {
        title: 'Core: forwarding vs routing',
        refs: REFS.fundamentos.core,
        html: `
<p>Dos palabras que en castellano suenan casi igual y que <strong>siempre</strong> se piden diferenciadas. La distinción es de <strong>alcance</strong> y de <strong>escala de tiempo</strong>:</p>
<ul>
<li><strong>Forwarding (reenvío)</strong>: acción <strong>LOCAL</strong> y de <strong>un solo router</strong>: llega un paquete por una interfaz de entrada, se consulta la tabla y se lo saca por la interfaz de salida correcta. Ocurre en <strong>nanosegundos</strong>, en <strong>hardware</strong>, para <em>cada</em> paquete. Es el <strong>data plane</strong>.</li>
<li><strong>Routing (enrutamiento)</strong>: proceso <strong>GLOBAL</strong> y de <strong>toda la red</strong>: determinar qué camino punta a punta van a seguir los paquetes. Ocurre en <strong>segundos</strong>, en <strong>software</strong>, y solo cuando la topología cambia. Es el <strong>control plane</strong>.</li>
</ul>
<p><strong>La relación entre los dos</strong>: el routing <strong>arma la tabla</strong> que el forwarding después <strong>consulta</strong>. Uno decide el plan; el otro lo ejecuta millones de veces por segundo sin pensar.</p>
<span class="tip">La analogía del libro: el <strong>routing</strong> es <em>planificar el viaje completo</em> en el mapa antes de salir; el <strong>forwarding</strong> es <em>pasar por un cruce concreto y doblar</em> según el cartel. Otra forma de decirlo: forwarding responde "¿por dónde sale <strong>este</strong> paquete?", routing responde "¿cuál es <strong>el camino</strong> hacia esa red?".</span>
<p>Por qué importa separarlos: son los <strong>dos planos</strong> sobre los que se organiza toda la capa de red, y es lo que hace posible <strong>SDN</strong>. Si el control plane está desacoplado, se lo puede <strong>sacar del router</strong> y centralizar en un controlador, dejando al equipo solo con el forwarding.</p>`,
      },
      {
        title: 'Conmutación: paquetes vs circuitos',
        refs: REFS.fundamentos.switching,
        widget: 'switching-detail',
        html: `
<p>Las dos formas de mover datos por una red compartida, y la decisión de diseño que define a Internet.</p>
<h4>Conmutación de circuitos (la telefonía clásica)</h4>
<p>Antes de mandar nada se <strong>establece un circuito</strong>: se <strong>reservan recursos de punta a punta</strong> (ancho de banda en cada enlace, buffers) <strong>para esa conversación y nadie más</strong>. La reserva se hace de dos maneras:</p>
<ul>
<li><strong>FDM</strong> (por frecuencia): cada circuito se queda con <strong>una banda</strong> del espectro del enlace, todo el tiempo.</li>
<li><strong>TDM</strong> (por tiempo): el tiempo se divide en <strong>slots</strong> y cada circuito usa <strong>siempre el mismo slot</strong> de cada trama.</li>
</ul>
<p><strong>La ventaja</strong>: performance <strong>garantizada y constante</strong>. La tasa está reservada, no hay colas ni sorpresas. <strong>La desventaja</strong>: los recursos quedan <strong>reservados aunque no se usen</strong>. En una conversación telefónica hay silencios; en una sesión de datos, largas pausas mientras leés la pantalla. Todo ese tiempo el circuito está <strong>desperdiciado</strong> y nadie más puede aprovecharlo. Además hay que pagar el <strong>tiempo de establecimiento</strong> antes de mandar el primer bit.</p>
<h4>Conmutación de paquetes (Internet)</h4>
<p>No se reserva nada. Los datos se parten en <strong>paquetes independientes</strong> que compiten por los enlaces, y cada router hace <strong>store-and-forward</strong>: <strong>recibe el paquete COMPLETO antes de empezar a reenviarlo</strong> (necesita tenerlo entero para verificar el CRC y leer el header). Por eso atravesar N enlaces con un paquete de L bits cuesta <span class="formula">N · L/R</span>, y no L/R.</p>
<p>Los recursos se usan <strong>on-demand</strong>, con <strong>multiplexación estadística</strong>: quien tiene datos para mandar, manda. Es <strong>mucho más eficiente para tráfico a ráfagas</strong> (que es como se comporta casi todo el tráfico real). El precio: sin reservas, si coinciden muchos a la vez hay <strong>congestión, colas y pérdidas</strong>, y ninguna garantía de tasa ni de demora.</p>
<h4>El argumento cuantitativo (el cálculo clásico)</h4>
<p>Enlace de <strong>1 Mbps</strong>, usuarios que consumen <strong>100 kbps</strong> cuando están activos, y que están activos solo el <strong>10% del tiempo</strong>:</p>
<ul>
<li><strong>Con circuitos</strong>: hay que reservarle 100 kbps a cada uno <em>todo el tiempo</em> → entran exactamente <strong>10 usuarios</strong>. Punto.</li>
<li><strong>Con paquetes</strong>: se pueden admitir <strong>35 usuarios</strong>, porque la probabilidad de que <strong>más de 10 estén activos simultáneamente</strong> es de apenas <strong>≈ 0,0004</strong>. Es decir: el 99,96% del tiempo alcanza para todos.</li>
</ul>
<p><strong>Más del triple de usuarios sobre el mismo enlace</strong>, a cambio de que en un 0,04% de los casos haya congestión. Ese es <strong>el</strong> argumento a favor de la conmutación de paquetes, y explica por qué Internet se diseñó así.</p>
<span class="tip">La objeción que puede aparecer: "¿y si el tráfico <em>no</em> es a ráfagas?". Para flujos constantes y sensibles a la demora, los circuitos son <strong>mejores</strong>: por eso la telefonía los usó durante un siglo. La apuesta de Internet fue que <strong>la mayoría del tráfico ES a ráfagas</strong> y que la simplicidad y eficiencia compensan la falta de garantías. Ganó esa apuesta; y para lo que necesitaba garantías, se inventaron parches encima (QoS, WFQ, MPLS).</span>`,
      },
      {
        title: 'Los 4 retardos nodales',
        refs: REFS.fundamentos.delays,
        widget: 'delays-detail',
        html: `
<p>El retardo total de un paquete al pasar por <strong>un nodo</strong> se descompone en cuatro sumandos. Es de lo más preguntado, y lo importante es saber <strong>de qué depende cada uno</strong>:</p>
<p><span class="formula">d_nodal = d_proc + d_queue + d_trans + d_prop</span></p>
<h4>1 · Retardo de procesamiento (d_proc)</h4>
<p>Examinar el header, verificar errores de bit y <strong>decidir por qué interfaz sale</strong> el paquete. En routers modernos es del orden de <strong>microsegundos</strong>: suele ser despreciable frente a los demás.</p>
<h4>2 · Retardo de cola (d_queue)</h4>
<p>El tiempo que el paquete <strong>espera en el buffer</strong> a que le toque transmitirse, porque el enlace está ocupado con los que llegaron antes. <strong>Es el ÚNICO que varía paquete a paquete</strong>: depende del nivel de congestión <em>en ese instante</em>. Por eso es <strong>la causa del jitter</strong>, y por eso es el más difícil de predecir.</p>
<p>Se caracteriza con la <strong>intensidad de tráfico</strong> <span class="formula">La/R</span>, donde <em>L</em> es el tamaño del paquete, <em>a</em> la tasa promedio de llegadas y <em>R</em> la del enlace:</p>
<ul>
<li><strong>La/R ≈ 0</strong> → casi no hay cola.</li>
<li><strong>La/R → 1</strong> → la cola crece <strong>de forma NO lineal</strong>: tiende a infinito. Esa curva que se dispara cerca de 1 es la que hay que saber dibujar.</li>
<li><strong>La/R &gt; 1</strong> → llega más de lo que puede salir: la cola crece sin límite y <strong>empieza a haber pérdidas</strong>.</li>
</ul>
<h4>3 · Retardo de transmisión (d_trans = L/R)</h4>
<p>El tiempo de <strong>empujar todos los bits del paquete al enlace</strong>, es decir, desde que sale el primer bit hasta que sale el último. Depende del <strong>tamaño del paquete (L)</strong> y del <strong>ancho de banda del enlace (R)</strong>. <strong>No depende de la distancia.</strong></p>
<h4>4 · Retardo de propagación (d_prop = d/s)</h4>
<p>El tiempo que tarda <strong>un bit</strong> en viajar físicamente por el medio, desde el principio del enlace hasta el final. Depende de la <strong>distancia (d)</strong> y de la <strong>velocidad de propagación del medio (s ≈ 2×10⁸ m/s)</strong>. <strong>No depende del ancho de banda</strong> ni del tamaño del paquete.</p>
<span class="warn"><strong>d_trans vs d_prop es LA confusión clásica</strong>, y hay que poder explicarla en una frase: <strong>d_trans</strong> es <em>cuánto tardás en meter el paquete al caño</em>; <strong>d_prop</strong> es <em>cuánto tarda el caño en llevarlo hasta el otro lado</em>. La analogía: una <strong>autopista ancha</strong> (mucho R, d_trans chico) no es lo mismo que una <strong>autopista corta</strong> (poca distancia, d_prop chico). El ejemplo canónico es el <strong>enlace satelital</strong>: tiene <strong>muchísimos bits por segundo</strong> (d_trans chiquísimo) pero el satélite está a 36.000 km, así que cada bit tarda ~<strong>250 ms</strong> en llegar (d_prop enorme). Podés mandar un archivo gigante rapidísimo, pero un <em>ping</em> tarda medio segundo.</span>
<h4>Pérdida de paquetes</h4>
<p>Los buffers son <strong>finitos</strong>. Si llega un paquete y la cola está llena, <strong>se descarta</strong>: se pierde. Desde el punto de vista del nodo, no hay nada más que hacer: no existe "esperar un poquito más". La recuperación, si la hay, la hacen <strong>los extremos</strong> (TCP retransmite), fiel al principio end-to-end. Y para el usuario, un paquete perdido se traduce en un retardo <em>mucho</em> mayor: hay que esperar a que el emisor lo note y lo mande de nuevo.</p>
<span class="tip">Del retardo <strong>nodal</strong> al <strong>punta a punta</strong>: se suma el d_nodal de cada uno de los N nodos del camino. Si todos los enlaces son iguales y no hay colas: <span class="formula">d_end-to-end = N · (d_proc + d_trans + d_prop)</span>. Y esto es exactamente lo que <code>traceroute</code> te deja medir salto por salto.</span>`,
      },
      {
        title: 'Métricas y herramientas',
        refs: REFS.fundamentos.metrics,
        widget: 'playout-detail',
        html: `
<h4>Las cuatro métricas</h4>
<ul>
<li><strong>Latencia / RTT</strong>: el RTT es el tiempo de <strong>ida y vuelta</strong>. Se mide con <code>ping</code> (ICMP Echo request/reply). Ojo: <strong>la demora de ida no es necesariamente la mitad del RTT</strong>, porque los caminos de ida y vuelta pueden ser <strong>asimétricos</strong>. Tiene un piso <strong>físico</strong> insalvable: la velocidad de la luz. Buenos Aires–Madrid son ~10.000 km, así que ni con fibra perfecta bajás de ~100 ms de RTT: <strong>por eso las CDNs acercan el contenido</strong>, no hay optimización de software que gane a la distancia.</li>
<li><strong>Throughput</strong>: la tasa <strong>efectiva</strong> de transferencia (distinta del ancho de banda nominal). En un camino de varios enlaces lo fija el <strong>cuello de botella</strong>: <span class="formula">min(R₁, R₂, …, Rₙ)</span>. Poner un enlace más rápido en cualquier otro lado <strong>no cambia nada</strong>. Hoy el cuello suele estar en el <strong>acceso</strong> (tu conexión de casa), no en el core.</li>
<li><strong>Jitter</strong>: la <strong>variación</strong> de la latencia entre paquetes. Nace del <strong>retardo de cola</strong>, que cambia según la congestión instantánea. Es <strong>crítico en tiempo real</strong>: para una llamada, 100 ms constantes son mejores que un promedio de 50 ms que salta entre 10 y 200. Se compensa con un <strong>playout buffer</strong> (el del diagrama): se acumulan unos milisegundos antes de reproducir, cambiando <em>un poco</em> de latencia por reproducción pareja.</li>
<li><strong>Packet loss</strong>: la fracción de paquetes descartados, casi siempre por <strong>buffers llenos</strong> en los routers. No es una anomalía rara: es la <strong>señal</strong> con la que TCP detecta congestión.</li>
</ul>
<span class="tip">La confusión clásica: <strong>latencia ≠ ancho de banda</strong>. El ancho de banda es <em>cuántos datos por segundo</em>; la latencia es <em>cuánto tarda el primero en llegar</em>. Más ancho de banda no baja la latencia. La analogía: un camión lleno de discos cruzando el país tiene <strong>throughput enorme</strong> y <strong>latencia pésima</strong>.</span>
<h4>Las herramientas</h4>
<ul>
<li><code>ping</code>: RTT y pérdida, con <strong>ICMP Echo</strong>. Si no responde, puede ser que el host esté caído… o que un <strong>firewall bloquee ICMP</strong>.</li>
<li><code>httping</code>, como ping, pero midiendo el tiempo de un <strong>pedido HTTP completo</strong> (conexión + request + respuesta). Sirve cuando ICMP está bloqueado y para ver la latencia que percibe una aplicación web, no solo la de la red.</li>
<li><code>traceroute</code>: el camino salto a salto, mandando paquetes con <strong>TTL creciente</strong> y juntando los <strong>ICMP Time Exceeded</strong> que devuelve cada router.</li>
<li><code>dig</code> / <code>nslookup</code>: consultas DNS: qué responde cada servidor, qué registros hay, cuánto TTL les queda.</li>
<li><code>whois</code>: a quién le pertenece un dominio o un bloque de IPs (útil para ver la asignación RIR → ISP).</li>
<li><strong>Wireshark</strong>: el analizador de paquetes: captura el tráfico real y te deja abrir <strong>capa por capa</strong> el encapsulamiento. Es la herramienta que hace visible todo lo teórico de la materia.</li>
</ul>`,
      },
      {
        title: 'Modelo de capas y encapsulamiento',
        refs: REFS.fundamentos.layers,
        widget: 'encap',
        html: `
<h4>Por qué capas</h4>
<p>Una red es un sistema <strong>enormemente complejo</strong>. Dividirlo en capas da <strong>modularidad</strong>: cada capa ofrece un <strong>servicio</strong> a la de arriba usando el servicio de la de abajo, y <strong>oculta cómo lo hace</strong>. Eso permite <strong>cambiar la implementación de una capa sin tocar las demás</strong>: pasás de cable a WiFi y ni TCP ni HTTP se enteran.</p>
<p><strong>El costo</strong>, que también se pregunta: hay <strong>funcionalidad duplicada</strong> (checksums en enlace, red y transporte) y a veces una capa <strong>necesita información de otra</strong> (el control de congestión de TCP querría saber si la pérdida fue por congestión o por errores de radio, y no puede). Y en la práctica hay <strong>violaciones</strong> deliberadas: <strong>NAT</strong> es capa 3 manipulando puertos de capa 4.</p>
<h4>Los modelos</h4>
<p>El modelo <strong>TCP/IP</strong> tiene <strong>4 capas</strong>: <strong>Aplicación, Transporte, Red y Enlace</strong>. La transmisión de <strong>bits</strong> por el medio queda dentro de la de enlace.</p>
<p>Los otros dos modelos que conviene ubicar:</p>
<ul>
<li><strong>El de 5 capas</strong> (el que usa Kurose): separa la <strong>capa Física</strong> de la de enlace.</li>
<li><strong>OSI</strong> (7 capas): además de la física, suma <strong>Presentación</strong> (cifrado, compresión, formato de los datos, hoy la absorbe la propia aplicación, por ejemplo con TLS) y <strong>Sesión</strong> (sincronización y checkpointing de diálogos). Se lo estudia como referencia conceptual, pero <strong>lo que se implementa realmente es TCP/IP</strong>.</li>
</ul>
<h4>Encapsulamiento (los nombres se preguntan)</h4>
<p>Al bajar por el stack, cada capa <strong>agrega su propio header</strong> a lo que recibió de arriba, que pasa a ser su <em>payload</em>. Y la unidad cambia de nombre en cada nivel:</p>
<ul>
<li>Aplicación → <strong>mensaje</strong></li>
<li>Transporte → <strong>segmento</strong> (header con los <strong>puertos</strong>)</li>
<li>Red → <strong>datagrama</strong> (header con las <strong>IPs</strong>)</li>
<li>Enlace → <strong>trama</strong> (header con las <strong>MACs</strong> + trailer con <strong>CRC</strong>) → sale al medio como <strong>bits</strong></li>
</ul>
<p>En el receptor pasa lo inverso: cada capa <strong>saca su header</strong> y le entrega el resto a la de arriba. Y para saber a quién entregárselo existen los campos "de pegamento": el <strong>tipo</strong> de Ethernet (0x0800 = IP), el <strong>protocol</strong> de IP (6 = TCP) y el <strong>puerto</strong> de TCP.</p>
<span class="tip"><strong>La regla de oro</strong>: los <strong>hosts</strong> implementan las <strong>4 capas</strong>; los <strong>routers</strong> llegan hasta la capa de <strong>RED</strong> (necesitan leer la IP para rutear); los <strong>switches</strong>, solo hasta <strong>ENLACE</strong> (miran MACs y nada más). Consecuencia directa: <strong>ningún dispositivo intermedio "abre" la capa de transporte</strong>, y por eso TCP puede ser un acuerdo puramente entre los dos extremos. (Los <strong>middleboxes</strong> rompen esta regla, y de ahí todos sus problemas.)</span>`,
      },
      {
        title: 'Panorama de amenazas (adelanto)',
        refs: REFS.fundamentos.threats,
        html: `
<p>Internet no fue diseñada con seguridad de base ("usuarios que confiaban entre sí"). Amenazas macro: <strong>malware</strong> (y botnets), <strong>DoS/DDoS</strong> (agotar recursos con tráfico de miles de bots), <strong>sniffing</strong> (interfaces en modo promiscuo, trivial en medios compartidos como WiFi) y <strong>IP spoofing</strong> (dirección origen falsa). Las defensas, en la sección de Seguridad.</p>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'aplicacion',
    title: 'Capa de Aplicación',
    short: 'Aplicación',
    icon: '📱',
    color: '#4caf50',
    layerTag: 'Bloque 1 · Cap. 2',
    tagline: 'HTTP, DNS, mail, P2P, CDN: los protocolos que usan las apps.',
    topics: [
      {
        title: 'Arquitecturas: cliente-servidor vs P2P',
        refs: REFS.aplicacion.architectures,
        html: `
<p>Antes de elegir protocolos hay que elegir <strong>cómo se organizan los procesos</strong>. Hay dos modelos puros (y casi todo lo real es una mezcla).</p>
<h4>Cliente-servidor</h4>
<ul>
<li>Un <strong>servidor siempre encendido</strong>, con <strong>dirección IP fija y conocida</strong>, alojado en un datacenter.</li>
<li>Los <strong>clientes</strong> se conectan de a ratos, pueden tener IP dinámica, y <strong>nunca se comunican entre sí</strong>: todo pasa por el servidor.</li>
<li>Ejemplos: la Web, mail, muchas APIs.</li>
</ul>
<p><strong>La limitación</strong>: un solo servidor <strong>no escala</strong>. Si se suman usuarios, todos golpean la misma máquina y el ancho de banda de subida del servidor se vuelve el cuello de botella. La respuesta de la industria fueron los <strong>datacenters</strong> (miles de servidores + balanceo) y las <strong>CDNs</strong> (replicar el contenido cerca del usuario).</p>
<h4>P2P (peer-to-peer)</h4>
<ul>
<li>No hay (o casi no hay) servidor: los <strong>peers</strong> (máquinas de usuarios comunes, intermitentes y con IP cambiante) <strong>se comunican directamente</strong> entre sí.</li>
<li>Ejemplos: BitTorrent, y el corazón de muchas apps de streaming P2P.</li>
</ul>
<p><strong>La propiedad estrella: la autoescalabilidad.</strong> Es lo que hay que saber explicar. En cliente-servidor, cada usuario nuevo <strong>solo agrega demanda</strong>. En P2P, cada peer nuevo agrega demanda <strong>pero también agrega capacidad</strong>: mientras descarga, también <strong>sirve</strong> pedazos a otros. El sistema <strong>crece con sus propios usuarios</strong>, en vez de ahogarse con ellos: por eso el tiempo de distribución de un archivo a N usuarios <strong>no se dispara linealmente</strong> como en cliente-servidor.</p>
<p><strong>Los contras</strong>, que también se preguntan:</p>
<ul>
<li><strong>Gestión compleja</strong>: los peers entran y salen todo el tiempo (<em>churn</em>), no hay nadie a cargo, y hay que resolver cómo se encuentran entre sí.</li>
<li><strong>Seguridad</strong>: estás recibiendo datos de desconocidos; es difícil garantizar integridad y evitar peers maliciosos.</li>
<li><strong>Incentivos</strong>: hay que evitar el <em>free-riding</em> (bajar sin subir). BitTorrent lo resuelve con la estrategia <strong>tit-for-tat</strong>: le doy prioridad a quien más me da.</li>
<li><strong>ISPs asimétricos</strong>: las conexiones hogareñas tienen <strong>mucha menos subida que bajada</strong>, y P2P depende justamente de la subida.</li>
</ul>
<span class="tip">Casi ninguna app real es 100% pura: lo habitual es <strong>híbrido</strong>. BitTorrent usa un <strong>tracker centralizado</strong> (para que los peers se descubran) y después el <strong>intercambio es P2P</strong>. La parte centralizada resuelve el "¿quién está?", la parte distribuida hace el trabajo pesado.</span>`,
      },
      {
        title: 'Procesos, sockets y puertos',
        refs: REFS.aplicacion.sockets,
        widget: 'socket-detail',
        html: `
<p>Precisión importante: <strong>no se comunican "las máquinas", se comunican PROCESOS</strong>. Un host corre decenas de programas a la vez, y la red tiene que poder entregarle los datos <strong>al correcto</strong>.</p>
<h4>El socket</h4>
<p>Un <strong>socket</strong> es la <strong>puerta</strong> entre la aplicación y la capa de transporte: la app <strong>empuja</strong> mensajes por ahí y los <strong>recibe</strong> por ahí. Es la <strong>interfaz</strong> (la API) entre las dos capas.</p>
<p>Lo interesante es el <strong>reparto de control</strong>: el desarrollador controla <strong>todo lo que pasa del lado de la aplicación</strong>, pero del lado del transporte solo puede elegir <strong>el protocolo (TCP o UDP)</strong> y ajustar algunos parámetros (tamaño de buffers, por ejemplo). El resto (cómo se retransmite, cómo se controla la congestión) <strong>no se toca</strong>: lo decide el sistema operativo.</p>
<p>En toda comunicación hay un proceso <strong>cliente</strong> (el que <strong>inicia</strong> el contacto) y uno <strong>servidor</strong> (el que <strong>espera</strong> a ser contactado). Esa distinción es <strong>por sesión, no por máquina</strong>: en P2P, el mismo programa actúa de cliente en una transferencia y de servidor en otra.</p>
<h4>Cómo se identifica el destino</h4>
<p>Hacen falta <strong>dos cosas</strong>: la <strong>dirección IP</strong> (ubica el <em>host</em>) y el <strong>número de puerto</strong> (identifica el <em>proceso</em> dentro de ese host). Es el mismo razonamiento de siempre: la calle y el departamento.</p>
<p>Los puertos son de <strong>16 bits</strong> (0–65535) y se dividen en:</p>
<ul>
<li><strong>Well-known</strong> (0–1023): reservados para servicios estándar. Están fijos <strong>por convención</strong>, así el cliente sabe a qué puerto conectarse sin preguntar. Los que hay que saber: <strong>HTTP 80 · HTTPS 443 · DNS 53 · SMTP 25 · DHCP 67/68 · BGP 179</strong> (más FTP 20/21, SSH 22, POP3 110, IMAP 143).</li>
<li><strong>Efímeros</strong> (los altos): los que el sistema operativo le asigna <strong>al cliente</strong> automáticamente. Por eso el <em>puerto origen</em> de tu browser es un número raro y distinto en cada conexión.</li>
</ul>
<h4>Qué le puede pedir una app al transporte</h4>
<p>Son <strong>cuatro dimensiones</strong>, y sirven para justificar por qué cada app elige lo que elige:</p>
<ul>
<li><strong>Transferencia confiable</strong>: ¿tolera perder datos o no?</li>
<li><strong>Throughput</strong>: ¿necesita una tasa mínima garantizada?</li>
<li><strong>Timing</strong>: ¿le importa la demora?</li>
<li><strong>Seguridad</strong>: ¿necesita confidencialidad e integridad?</li>
</ul>
<p>Y con eso se separan dos familias:</p>
<ul>
<li><strong>Apps elásticas</strong> (web, mail, transferencia de archivos): necesitan <strong>confiabilidad total</strong> (un archivo al que le faltan bytes no sirve) pero <strong>toleran demora</strong>: si tarda un segundo más, no pasa nada. → <strong>TCP</strong>.</li>
<li><strong>Apps de tiempo real</strong> (VoIP, videollamadas, juegos): <strong>toleran pérdidas</strong> (un audio con algún hueco se entiende igual) pero <strong>odian la demora</strong>, y tienen un <strong>mínimo de throughput</strong> por debajo del cual no funcionan. → <strong>UDP</strong> con control propio.</li>
</ul>
<span class="warn">Lo que Internet <strong>NO</strong> garantiza: <strong>ni throughput ni timing</strong>. No existe un transporte estándar que prometa "te doy 2 Mbps" o "te entrego en menos de 50 ms": eso requeriría reservas de recursos en la red, y el modelo <strong>best-effort</strong> de IP no las tiene. <strong>TCP</strong> te da confiabilidad y control de congestión; <strong>UDP</strong> casi nada (y precisamente por eso sirve para tiempo real); y la <strong>seguridad</strong> no la da ninguno de los dos: la agrega <strong>TLS</strong> por encima.</span>
<h4>Programar con sockets: UDP vs TCP (§2.7)</h4>
<p>El libro implementa la misma aplicación dos veces: el cliente manda una frase y el servidor la devuelve en mayúsculas, en el <strong>puerto 12000</strong>. El diagrama ejecuta ese código línea por línea. Las diferencias que se preguntan:</p>
<ul>
<li><strong>Tipo de socket</strong>: <code>SOCK_DGRAM</code> para UDP, <code>SOCK_STREAM</code> para TCP. El cliente nunca elige su puerto: el sistema operativo le asigna uno <strong>efímero</strong>. El servidor sí: lo fija con <code>bind</code>, porque los clientes tienen que conocerlo.</li>
<li><strong>¿Quién lleva la dirección destino?</strong> En UDP, <strong>cada</strong> <code>sendto</code> adjunta (IP, puerto) destino, y <code>recvfrom</code> devuelve el mensaje <strong>y la dirección del remitente</strong>, que el servidor necesita para contestar. En TCP, <code>connect</code> establece la conexión una vez y después <code>send</code>/<code>recv</code> <strong>no llevan dirección</strong>.</li>
<li><strong>Cuántos sockets tiene el servidor</strong>. En UDP, <strong>uno solo</strong> para todos los clientes. En TCP, <strong>dos clases</strong>: el <strong>welcoming socket</strong> (el que hace <code>listen</code>, la puerta donde golpean los clientes nuevos) y un <strong>connectionSocket por cliente</strong>, que crea <code>accept()</code> cuando termina el handshake (Fig. 2.28).</li>
<li><strong>El handshake</strong>: el <code>connect</code> del cliente dispara el three-way handshake contra el welcoming socket. Lo hace TCP en el sistema operativo; la aplicación no ve los SYN.</li>
</ul>
<span class="warn">La confusión clásica: creer que el servidor TCP atiende a todos por el welcoming socket. No: ese socket <strong>solo acepta conexiones</strong>. Los datos de cada cliente van por <strong>su propio connectionSocket</strong>. Todos comparten el puerto local 12000, y TCP los distingue por la <strong>cuádrupla</strong>.</span>`,
      },
      {
        title: 'HTTP: el protocolo de la Web',
        refs: REFS.aplicacion.http,
        html: `
<p>Una página web <strong>no es un archivo</strong>: es un conjunto de <strong>objetos</strong> (el HTML base más imágenes, CSS, JS…), cada uno con su propia <strong>URL</strong>. El HTML base es el que <em>referencia</em> a los demás, así que el browser primero lo pide, lo parsea y recién ahí sabe qué más tiene que buscar.</p>
<p>HTTP corre sobre <strong>TCP</strong> (puerto <strong>80</strong>; HTTPS <strong>443</strong>): necesita confiabilidad: una página a la que le faltan bytes no sirve.</p>
<h4>Stateless: la decisión de diseño clave</h4>
<p>HTTP es <strong>sin estado</strong>: el servidor <strong>no recuerda nada</strong> de los requests anteriores del mismo cliente. Cada request se atiende como si fuera el primero.</p>
<p><strong>¿Por qué?</strong> Porque mantener estado por cliente es <strong>caro y frágil</strong>: habría que guardar información de millones de usuarios, decidir cuándo descartarla, y resolver qué pasa si el servidor se cae a mitad de una sesión. Sin estado, <strong>cualquier servidor puede atender cualquier request</strong>, que es lo que permite poner mil máquinas detrás de un balanceador. Es simple y <strong>escala</strong>. El costo: si la app necesita recordar algo (un carrito, un login), hay que agregarlo por afuera → <strong>cookies</strong>.</p>
<h4>Conexiones no persistentes vs persistentes</h4>
<ul>
<li><strong>No persistente</strong> (HTTP/1.0): una <strong>conexión TCP nueva por cada objeto</strong>, que se cierra al terminar. Costo: <strong>2 RTT por objeto</strong> (uno para el <em>three-way handshake</em> y otro para el request/response) más el tiempo de transmisión. Y encima cada conexión nueva arranca en <strong>slow start</strong>, así que nunca alcanza velocidad. Con 20 imágenes, son 40 RTT.</li>
<li><strong>Persistente</strong> (HTTP/1.1, el default): la <strong>misma conexión</strong> se reutiliza para varios objetos. El handshake se paga <strong>una sola vez</strong> y TCP puede acelerar. Con <strong>pipelining</strong>, además, el cliente manda los requests seguidos <strong>sin esperar</strong> cada respuesta.</li>
</ul>
<span class="warn">El pipelining de HTTP/1.1 quedó con un problema: las respuestas deben volver <strong>en el mismo orden</strong> que los pedidos, así que un objeto grande adelante <strong>bloquea</strong> a los chicos que están atrás. Es el <strong>head-of-line blocking</strong> a nivel HTTP, y es justamente lo que viene a resolver HTTP/2.</span>
<h4>Anatomía de los mensajes</h4>
<p><strong>Request</strong>: línea de pedido (<strong>método + URL + versión</strong>), headers, línea en blanco y cuerpo opcional. Headers a conocer:</p>
<ul>
<li><code>Host:</code>: <strong>obligatorio en 1.1</strong>. Un mismo servidor (una misma IP) aloja <strong>muchos dominios</strong> (<em>virtual hosting</em>), así que sin este header no sabría qué sitio le están pidiendo.</li>
<li><code>User-agent:</code>: qué browser es (permite servir versiones distintas). <code>Connection: close</code>. Pedir que se cierre al terminar.</li>
</ul>
<p><strong>Métodos</strong>: <strong>GET</strong> (pedir un objeto; los parámetros van en la URL), <strong>POST</strong> (mandar datos <strong>en el cuerpo</strong>, para formularios y para cosas que no deberían quedar en la URL), <strong>HEAD</strong> (igual que GET pero <strong>solo los headers</strong>, sin cuerpo: sirve para chequear si algo cambió o existe, sin bajarlo), <strong>PUT</strong> y <strong>DELETE</strong>.</p>
<p><strong>Response</strong>: línea de estado (versión + código + frase), headers y cuerpo. Los códigos por familia: <strong>2xx</strong> éxito, <strong>3xx</strong> redirección, <strong>4xx</strong> error del cliente, <strong>5xx</strong> error del servidor:</p>
<ul>
<li><strong>200 OK</strong> · <strong>301 Moved Permanently</strong> (el objeto se mudó; la nueva URL viene en <code>Location:</code>)</li>
<li><strong>304 Not Modified</strong>: la respuesta al <em>conditional GET</em>: "no cambió, usá tu copia". <strong>Va sin cuerpo</strong>, y ahí está todo el ahorro.</li>
<li><strong>400 Bad Request</strong> · <strong>404 Not Found</strong> · <strong>505 HTTP Version Not Supported</strong></li>
</ul>`,
      },
      {
        title: 'Cookies y web caching',
        refs: REFS.aplicacion.cookies,
        html: `
<h4>Cookies: estado sobre un protocolo sin estado</h4>
<p>HTTP es stateless, pero el comercio electrónico necesita recordar quién sos. Las cookies agregan esa memoria <strong>sin tocar HTTP</strong>, con <strong>cuatro componentes</strong>:</p>
<ol>
<li>Un header <code>Set-cookie:</code> en la <strong>respuesta</strong> del servidor (la primera vez, con un ID único).</li>
<li>Un header <code>Cookie:</code> en <strong>todos los requests siguientes</strong> del browser a ese sitio.</li>
<li>Un <strong>archivo de cookies</strong> guardado en el host del usuario y gestionado por el browser.</li>
<li>Una <strong>base de datos en el backend</strong>, donde el ID se asocia con el estado real (el carrito, las preferencias, la sesión).</li>
</ol>
<p>Fijate que <strong>el estado no viaja</strong>: lo que viaja es un <strong>identificador</strong>, y el estado vive en el servidor. Habilitan carritos, login persistente y personalización… y también <strong>tracking</strong>: si el mismo tercero (una red de publicidad) está embebido en muchos sitios, puede correlacionar tu recorrido entre todos ellos. De ahí todo el problema de <strong>privacidad</strong> y las cookies de terceros.</p>
<h4>Web caching (proxy)</h4>
<p>Un <strong>web cache</strong> guarda copias de objetos pedidos recientemente y responde él mismo, sin ir al servidor de origen. Su rasgo distintivo: es <strong>servidor para el browser y cliente para el origin</strong>. Actúa de las dos formas según con quién hable.</p>
<p>El flujo: el browser le pide todo al cache; si lo tiene (<strong>hit</strong>), responde al toque; si no (<strong>miss</strong>), lo pide al origen, <strong>guarda una copia</strong> y lo devuelve.</p>
<p><strong>Tres beneficios</strong>: baja el <strong>tiempo de respuesta</strong> (el cache está cerca), baja el <strong>tráfico en el enlace de acceso</strong> de la institución, y (a escala) reduce la carga en los servidores de origen. Los <em>hit rates</em> típicos van de <strong>0,2 a 0,7</strong>.</p>
<span class="tip"><strong>El ejemplo cuantitativo del libro</strong>, que es el que se pide: si el enlace de acceso está al <strong>100% de intensidad de tráfico</strong>, la demora de cola <strong>tiende a infinito</strong> y la red se vuelve inusable. Con un cache que atiende el <strong>40%</strong> de los pedidos, solo el 60% cruza el enlace → la intensidad baja a ~<strong>0,6</strong> y la demora cae a <strong>milisegundos</strong>. La moraleja: <strong>un cache es muchísimo más barato que agrandar el enlace de acceso</strong>, y esa es exactamente la idea que después escala hasta las CDNs.</span>
<h4>Conditional GET: cómo no servir contenido viejo</h4>
<p>El riesgo del caching es entregar una copia <strong>desactualizada</strong>. La solución es barata: el cache manda un GET con el header <code>If-Modified-Since:</code> y la fecha de su copia.</p>
<ul>
<li>Si el objeto <strong>no cambió</strong>: el servidor responde <strong>304 Not Modified</strong> <strong>sin cuerpo</strong>. Se transfieren unos pocos bytes en vez del objeto entero.</li>
<li>Si <strong>cambió</strong>: responde <strong>200 OK</strong> con el objeto nuevo, y el cache actualiza su copia.</li>
</ul>`,
      },
      {
        title: 'HTTP/2 y HTTP/3',
        refs: REFS.aplicacion.http2,
        widget: 'http2-detail',
        html: `
<p>Lo primero para no marearse: <strong>HTTP/2 y HTTP/3 no cambian la semántica de HTTP</strong>. Los métodos, los códigos de estado y los headers son <strong>los mismos</strong>. Lo que cambia es <strong>cómo se transportan</strong> los mensajes por debajo.</p>
<h4>El problema de HTTP/1.1</h4>
<p>Con pipelining, las respuestas tienen que volver <strong>en orden</strong>. Si el primer objeto es un video de 10 MB y detrás vienen tres iconos de 2 KB, los iconos <strong>esperan igual</strong>. Es el <strong>head-of-line blocking a nivel HTTP</strong>. El parche de la época era abrir <strong>varias conexiones TCP en paralelo</strong> (típicamente 6 por dominio), lo cual es un desperdicio: más handshakes, más slow starts, más carga en el servidor.</p>
<h4>HTTP/2: multiplexing real</h4>
<ul>
<li><strong>Framing binario</strong>: los mensajes se parten en <strong>frames</strong> chicos, cada uno etiquetado con el <strong>stream</strong> al que pertenece. Los frames de distintos objetos se <strong>intercalan</strong> sobre <strong>UNA sola conexión TCP</strong>: el video y los iconos avanzan <strong>en paralelo</strong>, y ya no hay bloqueo por orden.</li>
<li><strong>Priorización de streams</strong>: el cliente puede decir qué le importa más (el CSS antes que una imagen del pie de página).</li>
<li><strong>Server push</strong>: el servidor manda objetos que <strong>sabe</strong> que van a pedirse (el CSS referenciado por el HTML) sin esperar el request.</li>
<li><strong>Compresión de headers</strong> (HPACK): los headers HTTP son repetitivos y voluminosos; comprimirlos ahorra bastante.</li>
</ul>
<span class="warn"><strong>El problema que HTTP/2 NO resuelve</strong>, y es la pregunta clásica: el <strong>head-of-line blocking de TCP</strong>. Resolvió el HOL de la capa HTTP, pero abajo sigue habiendo <strong>una sola conexión TCP</strong>, y TCP <strong>entrega en orden</strong>. Si se pierde <em>un</em> segmento, TCP retiene <strong>todo</strong> lo que llegó después hasta retransmitirlo, y como ahora <strong>todos los streams comparten esa conexión</strong>, una sola pérdida <strong>frena a todos</strong>. Irónicamente, en redes con pérdidas HTTP/2 puede andar <em>peor</em> que 1.1 con conexiones paralelas.</span>
<h4>HTTP/3 = HTTP sobre QUIC</h4>
<p>La única forma de arreglar el HOL de TCP es <strong>no usar TCP</strong>. HTTP/3 corre sobre <strong>QUIC</strong>, que va sobre <strong>UDP</strong> e implementa en espacio de usuario todo lo que hacía falta:</p>
<ul>
<li><strong>Multiplexación sin HOL</strong>: QUIC conoce los streams, así que una pérdida en uno <strong>solo bloquea a ese</strong>; los demás siguen.</li>
<li><strong>Seguridad integrada</strong>: TLS 1.3 va <em>adentro</em> de QUIC, no como una capa aparte.</li>
<li><strong>Establecimiento más rápido</strong>: el handshake de transporte y el de seguridad se hacen <strong>juntos</strong> → <strong>1-RTT</strong>, y <strong>0-RTT</strong> al reconectar.</li>
<li><strong>Migración de conexión</strong>: la conexión se identifica por un ID propio y no por la cuádrupla, así que <strong>sobrevive un cambio de red</strong> (pasar de WiFi a datos sin cortar).</li>
</ul>
<span class="tip">La moraleja de diseño: QUIC se implementa <strong>en espacio de usuario, sobre UDP</strong>, y eso es deliberado. Cambiar TCP significaría actualizar <strong>kernels y middleboxes de todo el mundo</strong> (tardaría décadas, como IPv6); cambiar una biblioteca del browser tarda <strong>semanas</strong>. Es el mismo argumento de "la aplicación evoluciona rápido, la red no".</span>`,
      },
      {
        title: 'Mail: SMTP e IMAP',
        refs: REFS.aplicacion.mail,
        html: `
<p><strong>Tres componentes</strong>: los <strong>user agents</strong> (el cliente de correo), los <strong>mail servers</strong> (cada usuario tiene ahí su <strong>buzón</strong>, y una <strong>cola de mensajes salientes</strong>) y el protocolo <strong>SMTP</strong>, que mueve el correo <strong>entre servidores</strong> sobre <strong>TCP puerto 25</strong>.</p>
<h4>Cómo viaja un mail</h4>
<p>Alice escribe → su user agent se lo entrega a <strong>su</strong> mail server → el mensaje va a la <strong>cola de salida</strong> → el servidor de Alice abre una conexión SMTP <strong>DIRECTA</strong> con el servidor de Bob → se lo transfiere → queda en el <strong>buzón</strong> de Bob → Bob lo lee cuando quiere.</p>
<p><strong>Dos detalles que se preguntan</strong>: (1) la conexión es <strong>directa entre los dos servidores</strong>, sin intermediarios saltando de servidor en servidor; (2) si el servidor de Bob está caído, el de Alice <strong>no descarta el mensaje</strong>: lo deja en la cola y <strong>reintenta</strong> cada ~30 minutos durante días.</p>
<h4>El diálogo SMTP</h4>
<p>Es un protocolo de <strong>texto legible</strong> (se puede hacer a mano con telnet): <code>HELO</code> (presentarse), <code>MAIL FROM</code> (remitente), <code>RCPT TO</code> (destinatario), <code>DATA</code> (acá va el mensaje, terminado con una línea con un solo punto) y <code>QUIT</code>. El servidor responde con códigos numéricos (250 OK, 354…), igual que HTTP.</p>
<p><strong>Restricción histórica</strong>: el cuerpo debe ser <strong>ASCII de 7 bits</strong>. SMTP es de 1982. Por eso los adjuntos y los caracteres no ASCII se codifican con <strong>MIME / base64</strong>, que empaqueta datos binarios en texto imprimible (a costa de ~33% más de tamaño).</p>
<span class="tip"><strong>El contraste que siempre cae: SMTP es PUSH, HTTP es PULL.</strong> En SMTP el emisor <strong>empuja</strong> el mensaje hacia el servidor destino por iniciativa propia; en HTTP el receptor <strong>va a buscar</strong> lo que quiere. Tiene sentido: querés que el mail llegue aunque el destinatario no esté mirando.</span>
<h4>Para LEER el correo hace falta otro protocolo</h4>
<p>SMTP <strong>no sirve</strong> para que Bob lea su buzón: es un protocolo de <em>envío</em> (push), y Bob necesita <em>traer</em> mensajes que ya están en el servidor (pull). Por eso existe una segunda familia:</p>
<ul>
<li><strong>IMAP</strong>: los mensajes <strong>quedan en el servidor</strong>, organizados en carpetas, y el <strong>estado</strong> (leído, respondido, en qué carpeta está) también. Eso es lo que permite ver el mismo buzón <strong>igual desde el celular y la notebook</strong>. Es el que se usa hoy.</li>
<li><strong>POP3</strong>: el modelo viejo: <strong>descargar y borrar</strong> del servidor. Simple, pero sin estado compartido: cada dispositivo ve algo distinto.</li>
<li><strong>Webmail</strong>: el user agent es el browser, y el transporte entre vos y el servidor es <strong>HTTP</strong>. Pero entre servidores <strong>sigue siendo SMTP</strong>.</li>
</ul>
<p>Comparación fina con HTTP: los dos usan diálogos de texto con códigos, pero HTTP encapsula <strong>cada objeto en su propia respuesta</strong>, mientras que SMTP mete <strong>todos los objetos del mensaje en uno solo</strong> (multipart MIME).</p>`,
      },
      {
        title: 'DNS: nombres → IPs',
        refs: REFS.aplicacion.dns,
        widget: 'dns-detail',
        html: `
<p>Los humanos usamos nombres; las máquinas, IPs. DNS es una <strong>base de datos distribuida y jerárquica</strong> + protocolo de consulta, sobre <strong>UDP/53</strong> (consultas chicas, sin gastar el RTT del handshake). Centralizado sería: punto único de falla, cuello de botella, lejos de todos, inmantenible. No es una app de usuario: es <strong>infraestructura para las demás apps</strong>. HTTP no arranca hasta que DNS respondió.</p>
<p><strong>Jerarquía</strong>: <strong>Root</strong> (13 lógicos, más de mil réplicas por IP anycast) → <strong>TLD</strong> (.com, .ar) → <strong>Authoritative</strong> (registros definitivos de cada organización). El <strong>Local DNS</strong> (resolver del ISP, configurado por DHCP) no pertenece a la jerarquía: es proxy + <strong>caché</strong>.</p>
<p><strong>Recursiva vs iterativa</strong>: el host consulta recursivo al Local ("resolvémelo todo"); el Local resuelve iterativo ("no sé, preguntale a este otro").</p>
<p><strong>Resource Records</strong> (name, value, type, TTL): <strong>A</strong> (nombre→IPv4; AAAA para v6), <strong>NS</strong> (delegación), <strong>CNAME</strong> (alias→canónico), <strong>MX</strong> (mail server). El <strong>caching con TTL</strong> descarga a los roots, y por eso los cambios de DNS "tardan en propagarse".</p>
<p>Además de traducir: aliasing de hosts, aliasing de mail y <strong>distribución de carga</strong> (un nombre → varias IPs rotadas).</p>`,
      },
      {
        title: 'P2P: por qué escala + BitTorrent',
        refs: REFS.aplicacion.p2p,
        html: `
<h4>El análisis que demuestra la autoescalabilidad</h4>
<p>Es el <strong>cálculo estrella</strong> del tema: cuánto tarda en distribuirse un archivo de tamaño <strong>F</strong> a <strong>N</strong> peers. Se compara el <strong>tiempo mínimo posible</strong> en cada arquitectura, mirando dónde está el cuello de botella.</p>
<p><strong>Cliente-servidor</strong>: <span class="formula">D_cs ≥ max( N·F/u_s , F/d_min )</span></p>
<ul>
<li><strong>N·F/u_s</strong>: el servidor tiene que subir <strong>N copias</strong> del archivo, una por cliente, con su ancho de banda de subida <em>u_s</em>. Este término <strong>crece linealmente con N</strong>.</li>
<li><strong>F/d_min</strong>: el cliente <strong>más lento</strong> no puede terminar antes de bajarse el archivo a su propia velocidad.</li>
</ul>
<p><strong>P2P</strong>: <span class="formula">D_p2p ≥ max( F/u_s , F/d_min , N·F/(u_s + Σu_i) )</span></p>
<ul>
<li><strong>F/u_s</strong>: el servidor tiene que subir el archivo <strong>al menos una vez</strong> (no N veces: los peers se lo pasan entre ellos).</li>
<li><strong>F/d_min</strong>: igual que antes, el más lento manda.</li>
<li><strong>N·F/(u_s + Σu_i)</strong>: la capacidad total de subida ahora es la del servidor <strong>MÁS la de todos los peers</strong>.</li>
</ul>
<span class="tip"><strong>La comparación que hay que saber decir</strong>: en cliente-servidor, N está en el <strong>numerador</strong> y nada crece abajo → el tiempo se dispara <strong>linealmente</strong> con la cantidad de usuarios. En P2P, N está arriba <strong>pero el denominador también crece con N</strong> (cada peer nuevo aporta su <em>u_i</em>) → el tiempo <strong>tiende a estabilizarse</strong>. Eso es la <strong>autoescalabilidad</strong>, y es la respuesta a "¿por qué P2P escala y cliente-servidor no?".</span>
<h4>BitTorrent</h4>
<p>El archivo se parte en <strong>chunks</strong> de ~256 KB. Un <strong>tracker</strong> centralizado mantiene la lista de peers del <strong>torrent</strong> (el enjambre); cuando entrás, te da un subconjunto al azar para conectarte. De ahí en más, el intercambio es <strong>puramente P2P</strong>.</p>
<p>Los peers se avisan periódicamente <strong>qué chunks tiene cada uno</strong>, y con eso funcionan las dos políticas inteligentes del protocolo:</p>
<ul>
<li><strong>Rarest first</strong>: pedir primero los chunks <strong>más escasos</strong> del enjambre. El objetivo es <strong>igualar la disponibilidad</strong>: si un chunk lo tiene un solo peer y ese se va, <strong>el archivo queda incompleto para todos</strong>. Replicando primero lo raro, el torrent se vuelve robusto y ningún chunk se convierte en cuello de botella.</li>
<li><strong>Tit-for-tat</strong>: la respuesta al <em>free-riding</em>. Cada peer le sube preferentemente a los <strong>4 peers que más rápido le están enviando a él</strong> (sus <em>unchoked</em>), y recalcula ese ranking cada <strong>~10 segundos</strong>. Quien no sube, deja de recibir: la reciprocidad está <strong>incentivada por el protocolo</strong>, no por buena voluntad.</li>
<li><strong>Optimistic unchoke</strong>: cada <strong>~30 segundos</strong> se elige además <strong>un peer al azar</strong> y se le sube sin que haya dado nada todavía. Cumple dos funciones imprescindibles: <strong>descubrir socios mejores</strong> que los actuales, y permitir que los <strong>recién llegados arranquen</strong>, sin esto, un peer que no tiene <em>nada</em> nunca podría dar nada, y jamás recibiría (un problema del huevo y la gallina).</li>
</ul>
<p>Terminología: un peer con el archivo completo que solo sube es un <strong>seed</strong>; el que todavía está bajando, un <strong>leecher</strong>.</p>`,
      },
      {
        title: 'CDN y streaming (DASH)',
        refs: REFS.aplicacion.cdn,
        widget: 'cdn-detail',
        html: `
<h4>El problema</h4>
<p>El video es, por lejos, <strong>el grueso del tráfico de Internet</strong>, y tiene dos exigencias molestas: <strong>volumen enorme</strong> y <strong>heterogeneidad</strong> (cada usuario tiene un ancho de banda distinto, y el suyo propio varía minuto a minuto). Servir eso a millones desde <strong>un</strong> datacenter no escala: ni el enlace de salida alcanza, ni tiene sentido mandar los mismos bytes miles de veces a la misma región, ni se puede pelear contra la <strong>distancia física</strong> (la velocidad de la luz no se negocia).</p>
<p>La solución es <strong>replicar el contenido</strong> en servidores distribuidos por el mundo y entregarlo <strong>desde el más cercano</strong>. Dos filosofías opuestas:</p>
<ul>
<li><strong>Enter deep</strong> (Akamai): <strong>miles de clusters chicos metidos DENTRO de las redes de los ISPs</strong>, lo más cerca posible del usuario. Máxima cercanía y mínimo tráfico de tránsito; a cambio, muchísimos sitios que gestionar.</li>
<li><strong>Bring home</strong> (Limelight): <strong>menos clusters, pero grandes</strong>, ubicados en los <strong>IXPs</strong> (puntos de intercambio). Más fácil de administrar, un poco más lejos del usuario.</li>
</ul>
<h4>Cómo te mandan al servidor correcto: DNS</h4>
<p>El truco es elegante: la redirección se hace con <strong>DNS</strong>. Cuando pedís <code>video.ejemplo.com</code>, el DNS de ejemplo.com no te da una IP: te devuelve un <strong>CNAME</strong> que delega en el dominio de la CDN. Tu resolver entonces le pregunta al <strong>DNS de la CDN</strong>, que <strong>elige el cluster para vos</strong> y responde <em>esa</em> IP.</p>
<p>¿Con qué criterio elige? Por <strong>cercanía al resolver que preguntó</strong> (asumiendo que estás cerca de tu DNS) y por <strong>mediciones de latencia y carga en tiempo real</strong>. Es, en los hechos, <strong>DNS haciendo balanceo de carga global</strong>: un uso que no estaba en su diseño original.</p>
<span class="warn">El punto débil de ese supuesto: si usás un DNS público (8.8.8.8), la CDN ve <strong>al resolver, no a vos</strong>, y puede mandarte a un cluster lejano. Por eso existe la extensión <strong>EDNS Client Subnet</strong>, que pasa parte de tu subred en la consulta.</span>
<h4>DASH: streaming adaptativo</h4>
<p><strong>DASH</strong> (Dynamic Adaptive Streaming over HTTP) resuelve la heterogeneidad:</p>
<ul>
<li>El video se <strong>codifica en varias calidades</strong> (tasas de bits distintas) y cada versión se parte en <strong>chunks</strong> de pocos segundos.</li>
<li>Un <strong>manifest</strong> le dice al cliente qué versiones existen y dónde está cada chunk.</li>
<li><strong>El CLIENTE mide su ancho de banda</strong> y decide, <strong>chunk a chunk</strong>, qué calidad pedir. Si la conexión mejora, sube de calidad; si empeora, baja, <strong>sin cortar la reproducción</strong>. Es lo que ves cuando YouTube pasa de borroso a nítido solo.</li>
</ul>
<span class="tip">Las dos decisiones de diseño que se preguntan: <strong>(1) la inteligencia está en el CLIENTE</strong>, no en el servidor. El servidor solo sirve archivos por HTTP, así que se puede usar <strong>infraestructura web común y CDNs existentes</strong>, sin servidores de streaming especiales ni estado por usuario; <strong>(2) va sobre HTTP/TCP</strong>, lo que le permite <strong>atravesar NATs y firewalls sin problema</strong> (el puerto 80/443 está abierto en todos lados). Es un caso donde ir "sobre lo que ya funciona" ganó a diseñar un protocolo a medida.</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'transporte',
    title: 'Capa de Transporte',
    short: 'Transporte',
    icon: '🚚',
    color: '#f59e0b',
    layerTag: 'Bloque 2 · Cap. 3',
    tagline: 'UDP, RDT, TCP, control de flujo y congestión, QUIC.',
    topics: [
      {
        title: 'Rol: de host-a-host a proceso-a-proceso',
        refs: REFS.transporte.role,
        widget: 'mux-detail',
        html: `
<p>La capa de red entrega datagramas <strong>de host a host</strong>: sabe llevar un paquete hasta una máquina, pero no tiene idea de <em>qué programa</em> adentro lo estaba esperando. La capa de transporte <strong>extiende esa entrega hasta el proceso</strong>: es la diferencia entre "llegó a tu edificio" y "llegó a tu departamento".</p>
<p><strong>Dónde vive</strong>: <strong>solo en los hosts</strong>. Los routers intermedios <strong>no miran</strong> la capa de transporte: abren hasta el header IP y nada más. Es la primera capa <strong>punta a punta pura</strong> del stack, y por eso todo lo que TCP hace (confiabilidad, control de flujo, congestión) se implementa <strong>en los extremos</strong>, según el principio end-to-end.</p>
<span class="warn">Cuidado con esto último: los <strong>middleboxes</strong> (NAT, firewalls) <strong>sí</strong> miran y hasta modifican puertos de capa 4, y justamente por eso se dice que "violan las capas".</span>
<h4>Multiplexing y demultiplexing</h4>
<ul>
<li><strong>Multiplexing</strong> (en el emisor): recolectar los datos de <strong>varios sockets</strong>, ponerle a cada chunk su <strong>header</strong> con los puertos, y entregárselos a la capa de red. Muchos procesos hablando, <strong>un solo canal</strong> hacia abajo.</li>
<li><strong>Demultiplexing</strong> (en el receptor): tomar cada segmento que sube de la capa de red y <strong>entregarlo al socket correcto</strong>. El header dice a quién le corresponde.</li>
</ul>
<img class="fig" src="figs/mux-es.svg" alt="Multiplexing en el emisor: los datos de tres procesos (navegador, DNS, ssh) bajan a la capa de transporte, que les pone el header con los puertos y los manda por un solo canal a la capa de red. Demultiplexing en el receptor: el segmento sube de la capa de red y la capa de transporte lee los puertos del header para entregarlo al socket correcto." width="820" height="330" loading="lazy">
<h4>Cómo demultiplexa cada uno</h4>
<p>Acá está la diferencia conceptual grande entre los dos protocolos:</p>
<ul>
<li><strong>UDP</strong> demultiplexa por <strong>2 valores</strong>: <strong>(IP destino, puerto destino)</strong>. Es decir: <strong>dos segmentos con distinto origen pero el mismo puerto destino van al MISMO socket</strong>. A UDP no le importa quién los mandó: si la app quiere saberlo, tiene que leer la IP origen que le informa la API.</li>
<li><strong>TCP</strong> demultiplexa por la <strong>cuádrupla completa</strong>: <strong>(IP origen, puerto origen, IP destino, puerto destino)</strong>. Dos clientes distintos que se conectan al mismo <code>:80</code> forman cuádruplas <strong>distintas</strong> → van a <strong>sockets distintos</strong>.</li>
</ul>
<span class="tip">De ahí sale la respuesta a "¿cómo hace un servidor web para atender miles de clientes en el puerto 80?". Tiene <strong>un socket de escucha</strong> (<em>listening socket</em>) en el :80, y cada vez que se completa un handshake, <code>accept()</code> crea un <strong>socket nuevo y dedicado</strong> para esa conexión. El puerto destino es el mismo 80 para todos, pero <strong>la cuádrupla es única</strong> en cada caso, y eso alcanza para no confundirlos. Es la diferencia entre estar "orientado a conexión" (TCP) o no (UDP), vista desde el demultiplexing.</span>`,
      },
      {
        title: 'UDP: transporte sin adornos',
        refs: REFS.transporte.udp,
        html: `
<p><strong>UDP</strong> hace lo <em>mínimo</em> que puede hacer una capa de transporte: <strong>multiplexing/demultiplexing</strong> (los puertos) y <strong>detección de errores</strong> (el checksum). Nada más. Es <strong>sin conexión</strong> (no hay handshake) y <strong>best-effort</strong>: los segmentos pueden perderse, llegar desordenados o duplicados, y UDP <strong>no hace nada al respecto</strong>.</p>
<p><strong>Header de 8 bytes</strong>, cuatro campos de 16 bits: <strong>puerto origen</strong>, <strong>puerto destino</strong>, <strong>longitud</strong> (header + datos) y <strong>checksum</strong>.</p>
<h4>¿Por qué alguien elegiría esto?</h4>
<p>La pregunta parece tonta pero tiene cuatro respuestas concretas, y todas son "porque TCP te <em>obliga</em> a cosas que a veces no querés":</p>
<ul>
<li><strong>No gasta un RTT en handshake</strong>. Para una consulta DNS (un mensajito y una respuesta) el <em>three-way handshake</em> de TCP <strong>duplicaría</strong> el tiempo total (2 RTT en vez de 1). Por eso DNS usa UDP.</li>
<li><strong>No mantiene estado</strong>: sin buffers, ni números de secuencia, ni timers por conexión. Un servidor aguanta <strong>muchísimos más clientes</strong> con los mismos recursos.</li>
<li><strong>Header chico</strong>: 8 bytes contra los 20 de TCP.</li>
<li><strong>Sin control de congestión</strong>, y esta es la razón más importante. TCP, ante pérdidas, <strong>baja su tasa</strong> quieras o no. Una app de <strong>tiempo real</strong> (voz, video, juegos) prefiere <strong>mandar a tasa constante y perder algo</strong> antes que frenar: un audio con algún hueco es mejor que un audio que se corta y se atrasa.</li>
</ul>
<span class="warn">El contrapunto que se pregunta: que UDP no tenga control de congestión es una <strong>ventaja para la app y un riesgo para la red</strong>. Si todo el mundo mandara UDP a tasa fija, la red podría entrar en <strong>colapso por congestión</strong>: los flujos TCP se harían a un lado (son "educados") y los UDP se quedarían con todo. Se lo llama el problema de la <strong>equidad (fairness)</strong>, y por eso las apps de streaming serias implementan <strong>su propio</strong> control de tasa por encima de UDP.</span>
<h4>Dónde se usa</h4>
<p>DNS, streaming, VoIP, videojuegos, <strong>DHCP</strong>, SNMP, NFS… y sobre todo: es la base de <strong>QUIC</strong>. Y si una app quiere confiabilidad pero no quiere TCP, <strong>se la implementa ella misma arriba de UDP</strong>, que es exactamente lo que hace QUIC: reconstruye confiabilidad, control de congestión y hasta seguridad, pero <strong>en espacio de usuario</strong>, donde puede evolucionar sin tocar el kernel ni los middleboxes.</p>
<h4>El checksum</h4>
<p>Se suman las palabras de <strong>16 bits</strong> en <strong>complemento a 1</strong> (con el acarreo sumado de vuelta) y se transmite el <strong>complemento</strong> del resultado. El receptor suma todo, incluido el checksum: si da <strong>todo unos</strong>, está bien. <strong>Detecta</strong> errores pero <strong>no los corrige</strong>: si falla, el segmento se descarta (o se pasa a la app con una advertencia, según la implementación).</p>
<span class="tip">¿Por qué UDP tiene checksum si la capa de enlace ya hace CRC? Por el principio <strong>end-to-end</strong>: el CRC protege <strong>cada enlace</strong>, pero <strong>no protege lo que pasa DENTRO de los routers</strong> (un error en la memoria del router mientras el paquete está encolado, por ejemplo). La única verificación que cubre todo el camino es la que hacen <strong>los extremos</strong>. Es el ejemplo canónico del argumento end-to-end.</span>`,
      },
      {
        title: 'RDT: construyendo la confiabilidad (rdt1.0 → 3.0)',
        refs: REFS.transporte.rdt,
        html: `
<p>Uno de los clásicos de la materia. La idea es <strong>construir un canal confiable paso a paso</strong>, arrancando de un canal perfecto y agregando <strong>de a una</strong> las cosas que pueden salir mal. Lo importante no es memorizar los nombres sino <strong>qué problema resuelve cada versión</strong> y <strong>qué mecanismo aparece</strong>.</p>
<h4>rdt1.0: canal perfecto</h4>
<p>Se asume que <strong>nada se corrompe ni se pierde</strong>. El emisor manda, el receptor recibe. <strong>No hace falta ningún mecanismo</strong>. Sirve como punto de partida.</p>
<h4>rdt2.0: aparecen errores de bit</h4>
<p>El canal puede <strong>corromper</strong> bits (pero no perder paquetes). Mecanismos nuevos:</p>
<ul>
<li><strong>Checksum</strong> para <em>detectar</em> el error.</li>
<li><strong>ACK</strong> ("llegó bien") y <strong>NAK</strong> ("llegó mal, mandalo de nuevo") para que el receptor <em>avise</em>.</li>
<li><strong>Retransmisión</strong> ante un NAK.</li>
</ul>
<p>Estos protocolos basados en retransmisión se llaman <strong>ARQ</strong> (Automatic Repeat reQuest). El esquema es <strong>stop-and-wait</strong>: el emisor manda uno y <strong>se queda quieto</strong> hasta tener respuesta.</p>
<h4>rdt2.1 y 2.2: ¿y si se corrompe el ACK?</h4>
<p><strong>La falla fatal de rdt2.0</strong>: si el que se corrompe es el <em>ACK/NAK</em>, el emisor no sabe qué pasó. Si retransmite "por las dudas" y el paquete <strong>sí</strong> había llegado bien, el receptor termina con un <strong>duplicado</strong> y no tiene forma de saber que lo es.</p>
<p>La solución: <strong>números de secuencia</strong>. El receptor mira el número y, si es el que ya recibió, <strong>descarta el duplicado</strong> (pero igual manda ACK, porque el emisor claramente no se enteró). Detalle elegante: en stop-and-wait <strong>alcanza con 1 bit</strong> (0 y 1 alternando), porque solo puede haber un paquete en vuelo.</p>
<p><strong>rdt2.2</strong> elimina el NAK: en vez de mandar un NAK, el receptor manda un <strong>ACK del último paquete que sí recibió bien</strong>. Si al emisor le llega un <strong>ACK duplicado</strong>, entiende que el siguiente vino mal. <strong>Esto anticipa exactamente a TCP</strong>, que tampoco tiene NAK y usa ACKs duplicados como señal.</p>
<h4>rdt3.0: además hay pérdidas</h4>
<p>Ahora el canal puede <strong>perder</strong> paquetes (y ACKs). Si un paquete se pierde, no llega ningún ACK ni NAK: el emisor <strong>se quedaría esperando para siempre</strong>. Mecanismo nuevo: un <strong>temporizador (timer)</strong>. Si el ACK no llega antes del <strong>timeout</strong>, se retransmite.</p>
<p>Es el <strong>protocolo de bit alternante</strong> (<em>alternating-bit</em>), y ya es correcto: maneja corrupción, pérdida y duplicados. El único costo es que un timeout demasiado corto genera <strong>retransmisiones innecesarias</strong>, pero como hay números de secuencia, los duplicados no rompen nada.</p>
<h4>El problema que queda: la performance</h4>
<p>rdt3.0 <strong>funciona</strong>, pero <strong>desperdicia el enlace</strong>, porque después de mandar un paquete se queda esperando un RTT entero sin hacer nada. La utilización es:</p>
<p><span class="formula">U = (L/R) / (RTT + L/R)</span></p>
<p><strong>El cálculo de examen</strong>: enlace de <strong>1 Gbps</strong>, <strong>RTT 30 ms</strong>, paquetes de <strong>8000 bits</strong>. El tiempo de transmisión es L/R = 8 μs, así que <span class="formula">U = 0,008 / (30 + 0,008) ≈ 0,00027</span> → <strong>0,027%</strong>. Un enlace de mil millones de bits por segundo usado como si fueran <strong>270 kbps</strong>: el protocolo, no el enlace, es el cuello de botella.</p>
<span class="tip">La conclusión que hay que decir: <strong>stop-and-wait es correcto pero inutilizable</strong> en enlaces rápidos o de RTT alto. La solución es dejar de esperar de a uno y tener <strong>varios paquetes en vuelo</strong> a la vez: <strong>pipelining</strong>, y de ahí salen Go-Back-N y Selective Repeat.</span>`,
      },
      {
        title: 'Pipelining: Go-Back-N vs Selective Repeat',
        refs: REFS.transporte.pipelining,
        widget: 'gbn-sim',
        html: `
<p><strong>Pipelining</strong>: permitir <strong>varios paquetes en vuelo</strong> sin esperar el ACK de cada uno. Eso exige tres cosas: un <strong>rango más grande de números de secuencia</strong>, <strong>buffers</strong> en emisor (y quizá receptor), y una política de qué hacer ante pérdidas. Hay dos respuestas clásicas a eso último.</p>
<h4>Go-Back-N (GBN)</h4>
<ul>
<li>El emisor puede tener hasta <strong>N paquetes sin confirmar</strong>: la <strong>ventana deslizante</strong>, que avanza a medida que llegan ACKs.</li>
<li><strong>ACK acumulativo</strong>: "ACK n" significa <strong>"recibí todo hasta n inclusive"</strong>. Un solo ACK puede confirmar varios paquetes.</li>
<li><strong>Receptor simplísimo</strong>: solo acepta paquetes <strong>en orden</strong>. Si llega uno fuera de orden, lo <strong>descarta</strong> (¡aunque esté perfecto!) y re-ACKea el último en orden que tenía. <strong>No necesita buffer</strong>: solo recuerda cuál espera.</li>
<li><strong>UN solo timer</strong>, el del paquete más viejo sin confirmar. Si vence, retransmite <strong>toda la ventana</strong> desde ahí ("volvé N atrás", de ahí el nombre).</li>
</ul>
<p><strong>El costo</strong>: si se pierde un paquete pero los N−1 siguientes llegaron bien, <strong>igual se retransmiten todos</strong>. Con ventanas grandes o mucho ancho de banda, es un desperdicio enorme.</p>
<h4>Selective Repeat (SR)</h4>
<ul>
<li><strong>ACK individual</strong>: se confirma <strong>cada paquete por separado</strong>, esté en orden o no.</li>
<li>El <strong>receptor bufferea</strong> los que llegan fuera de orden y los entrega a la app cuando se completa el hueco.</li>
<li><strong>Un timer por paquete</strong>.</li>
<li>Ante un timeout se retransmite <strong>solo el paquete perdido</strong>.</li>
</ul>
<p><strong>El costo</strong>: mucha más complejidad y estado en ambos extremos (buffers y timers por paquete). Es el clásico intercambio <strong>eficiencia ↔ complejidad</strong>.</p>
<span class="warn"><strong>El detalle que se pregunta siempre</strong>: en SR la ventana debe ser <strong>≤ la mitad del espacio de números de secuencia</strong>. ¿Por qué? Porque los números <strong>se reciclan</strong>. Si la ventana fuera muy grande, el receptor <strong>no podría distinguir</strong> un paquete <em>nuevo</em> de la <strong>retransmisión de uno viejo</strong> con el mismo número: el emisor y el receptor tendrían visiones incompatibles de dónde está la ventana, y se aceptaría un duplicado como si fuera dato nuevo. Con ventana ≤ mitad del espacio, esa ambigüedad es imposible.</span>
<h4>Y TCP, ¿cuál es?</h4>
<p>Ninguno de los dos puros: TCP es <strong>híbrido</strong>, y conviene decirlo así:</p>
<ul>
<li><strong>De GBN</strong>: usa <strong>ACKs acumulativos</strong> y tiene <strong>un solo timer</strong> (el del segmento más viejo sin confirmar).</li>
<li><strong>De SR</strong>: el receptor <strong>sí bufferea</strong> los segmentos fuera de orden (no los tira), y ante un timeout retransmite <strong>solo un segmento</strong>, no toda la ventana.</li>
<li>Y con la opción <strong>SACK</strong> el receptor puede informar <em>exactamente</em> qué bloques recibió, con lo que TCP se parece todavía más a Selective Repeat.</li>
</ul>`,
      },
      {
        title: 'TCP: conexión, header y byte-stream',
        refs: REFS.transporte.tcp,
        widget: 'tcp-seq',
        html: `
<p>Las cinco características que lo definen: <strong>orientado a conexión</strong> (con <em>handshake</em> previo, y el estado vive <strong>SOLO en los extremos</strong>, los routers no saben que la conexión existe), <strong>confiable</strong> y en orden, <strong>full-duplex</strong> (datos en ambos sentidos por la misma conexión), <strong>punto a punto</strong> (un emisor, un receptor: <strong>no hay multicast en TCP</strong>) y con <strong>control de flujo y de congestión</strong>.</p>
<h4>Byte-stream: por qué numera bytes</h4>
<p>TCP no ve "mensajes": ve un <strong>flujo continuo de bytes</strong>. Por eso los números de secuencia <strong>cuentan BYTES, no segmentos</strong>. Con un <strong>MSS</strong> de 1000, los segmentos llevan seq <strong>0, 1000, 2000…</strong>: cada uno numerado por <strong>el primer byte que transporta</strong>.</p>
<span class="warn">Consecuencia práctica: TCP <strong>no preserva los límites de los mensajes</strong>. Si la app hace dos <code>send()</code> de 100 bytes, el receptor puede recibirlos en <strong>un solo</strong> <code>recv()</code> de 200, o en tres pedazos. Si la aplicación necesita mensajes, <strong>tiene que delimitarlos ella</strong> (por longitud o por separador). Con UDP no pasa: ahí <strong>un datagrama = un mensaje</strong>.</span>
<h4>El header (20 bytes sin opciones)</h4>
<ul>
<li><strong>Puertos</strong> origen y destino (16 bits cada uno): el demultiplexing.</li>
<li><strong>Número de secuencia</strong>: el del <strong>primer byte</strong> del segmento.</li>
<li><strong>Número de ACK</strong>: <strong>el próximo byte que se espera</strong> (no el último recibido). Es <strong>acumulativo</strong>: "ack = 1000" significa "tengo todo hasta el 999".</li>
<li><strong>Flags</strong>: <strong>SYN</strong> (abrir), <strong>ACK</strong> (el campo ack es válido), <strong>FIN</strong> (cerrar ordenadamente), <strong>RST</strong> (abortar), PSH, URG, más <strong>ECE/CWR</strong> para ECN.</li>
<li><strong>rwnd</strong> (receive window): el control de flujo.</li>
<li><strong>Checksum</strong>, y el puntero de urgentes (prácticamente sin uso).</li>
</ul>
<p><strong>Opciones</strong> importantes: <strong>MSS</strong> (típicamente <strong>1460</strong> = MTU 1500 − 20 de IP − 20 de TCP), <strong>window scaling</strong> (el rwnd de 16 bits se queda corto en enlaces rápidos: escala hasta 1 GB), <strong>SACK</strong> (informar qué bloques sueltos llegaron) y <strong>timestamps</strong> (mejores muestras de RTT).</p>
<h4>Apertura: three-way handshake</h4>
<ol>
<li>Cliente → <strong>SYN</strong>, con su número de secuencia inicial (<strong>ISN</strong>) elegido al azar.</li>
<li>Servidor → <strong>SYN-ACK</strong>, con <em>su</em> ISN y confirmando el del cliente.</li>
<li>Cliente → <strong>ACK</strong>, confirmando el del servidor. Este ya puede llevar datos.</li>
</ol>
<p><strong>¿Por qué tres y no dos?</strong> Porque la conexión es <strong>full-duplex</strong> y hay que sincronizar <strong>dos</strong> números de secuencia (uno por sentido) y cada extremo necesita saber que <em>el otro recibió el suyo</em>. Con dos mensajes, el servidor nunca sabría si su ISN llegó. Además, el tercer paso evita que un <strong>SYN viejo y demorado</strong> de una conexión anterior abra una conexión fantasma.</p>
<p><strong>¿Y por qué los ISN son aleatorios?</strong> Por seguridad: si fueran predecibles, un atacante podría <strong>inyectar segmentos</strong> en una conexión ajena o hacer <em>spoofing</em> del handshake sin ver el tráfico.</p>
<h4>Cierre: cuatro mensajes</h4>
<p>Como cada sentido se cierra por separado (<strong>half-close</strong>): <strong>FIN → ACK</strong> de un lado, y <strong>FIN → ACK</strong> del otro. El que cierra primero queda en <strong>TIME_WAIT</strong> unos <strong>2×MSL</strong>: espera por si el ACK final se perdió y hay que retransmitirlo, y para que segmentos viejos y demorados no contaminen una conexión nueva con la misma cuádrupla.</p>
<h4>SYN flood</h4>
<p><strong>El ataque</strong>: el atacante manda miles de <strong>SYN</strong> y <strong>nunca completa</strong> el handshake. El servidor reserva memoria por cada conexión <strong>half-open</strong> hasta agotarse → <strong>DoS</strong>.</p>
<p><strong>La mitigación (SYN cookies)</strong>: ante un SYN, el servidor <strong>no guarda NADA</strong>. Calcula el ISN del SYN-ACK como un <strong>hash con clave secreta de la cuádrupla</strong> (más un timestamp): esa es la "cookie". Si después llega el ACK, verifica que <code>ack − 1</code> sea la cookie que él habría generado, y <strong>recién ahí</strong> crea la conexión y reserva memoria. Elegante: el <strong>estado se guarda en el número de secuencia</strong>, que el propio cliente devuelve.</p>`,
      },
      {
        title: 'RTT, timeout y retransmisión',
        refs: REFS.transporte.rtt,
        widget: 'tcp-sim',
        html: `
<p><strong>El problema</strong>: TCP retransmite cuando vence un timeout, pero <strong>¿cuánto hay que esperar?</strong> Si el timeout es <strong>muy corto</strong>, se retransmite de gusto y se <em>agrava</em> la congestión. Si es <strong>muy largo</strong>, se reacciona tardísimo a las pérdidas. Y el RTT <strong>cambia todo el tiempo</strong> según la congestión, así que no puede ser un valor fijo: hay que <strong>estimarlo dinámicamente</strong>.</p>
<h4>El cálculo (típico de examen)</h4>
<p>Se mide el <strong>SampleRTT</strong> de algunos segmentos y se lo suaviza con una <strong>media móvil exponencial (EWMA)</strong>, que le da más peso a las muestras recientes:</p>
<ul>
<li><span class="formula">EstimatedRTT = (1−α)·EstimatedRTT + α·SampleRTT</span> &nbsp; con <strong>α = 0,125</strong></li>
<li><span class="formula">DevRTT = (1−β)·DevRTT + β·|SampleRTT − EstimatedRTT|</span> &nbsp; con <strong>β = 0,25</strong></li>
<li><span class="formula">TimeoutInterval = EstimatedRTT + 4·DevRTT</span></li>
</ul>
<p><strong>¿Por qué el DevRTT y ese margen de 4?</strong> Porque no alcanza con el promedio: lo que importa es <strong>cuánto varía</strong>. Si el RTT es muy estable, el margen puede ser chico; si salta mucho, hay que ser generoso para no disparar timeouts falsos. El <strong>DevRTT mide esa variabilidad</strong> (es un desvío promedio), y el "+4·DevRTT" es el <strong>colchón de seguridad</strong>. Por eso al timeout se lo llama <strong>conservador</strong>: siempre queda <em>por encima</em> del RTT esperado.</p>
<h4>El algoritmo de Karn</h4>
<p>Dos reglas, y las dos tienen su porqué:</p>
<ul>
<li><strong>No medir SampleRTT de segmentos retransmitidos.</strong> Si mandaste un segmento dos veces y llega un ACK, <strong>no sabés a cuál de los dos corresponde</strong>: medir desde el primer envío daría un RTT enorme, y desde el segundo, uno diminuto. Ante la <strong>ambigüedad</strong>, mejor no medir.</li>
<li><strong>Ante un timeout, duplicar el RTO</strong> (backoff exponencial). Como un timeout suele ser síntoma de <strong>congestión</strong>, insistir con la misma frecuencia solo empeoraría las cosas. Al llegar un ACK de un segmento no retransmitido, el RTO vuelve a calcularse con la fórmula.</li>
</ul>
<h4>Los dos disparadores de retransmisión</h4>
<ol>
<li><strong>Timeout</strong>: venció el temporizador. Es la señal <strong>lenta</strong>, y TCP la interpreta como congestión seria (por eso Tahoe y Reno bajan cwnd a 1 y vuelven a slow start).</li>
<li><strong>Tres ACKs duplicados → fast retransmit</strong>: el receptor sigue pidiendo el mismo byte porque le falta un segmento del medio. El emisor <strong>retransmite de inmediato</strong>, sin esperar el timeout. Es la señal <strong>rápida</strong>, y como implica que <em>los demás segmentos sí están llegando</em>, la red no está tan mal → Reno hace <strong>fast recovery</strong> en vez de irse a 1.</li>
</ol>
<span class="tip"><strong>¿Por qué 3 ACKs duplicados y no 1?</strong> Porque la red puede <strong>reordenar</strong> paquetes: un ACK duplicado suelto puede significar simplemente que un segmento tomó otro camino y llegó tarde, no que se perdió. Esperar <strong>tres</strong> es el compromiso entre reaccionar rápido y no retransmitir de gusto ante un simple reordenamiento.</span>`,
      },
      {
        title: 'TCP: los escenarios de retransmisión (Figs. 3.34–3.37)',
        refs: REFS.transporte.scenarios,
        widget: 'tcpscen-detail',
        html: `
<p>El cronograma lo nombra literal: <strong>"distintos escenarios"</strong>. Son las cuatro figuras del libro, y se preguntan dibujando el diagrama de secuencia. En todas, el emisor sigue tres reglas del pseudocódigo de la Fig. 3.33:</p>
<ul>
<li><strong>Datos de la aplicación</strong> → arma el segmento con <code>NextSeqNum</code>, lo manda, y si el timer estaba apagado lo arranca.</li>
<li><strong>Timeout</strong> → retransmite <strong>solo el segmento más viejo sin confirmar</strong> (el de <code>SendBase</code>) y reinicia el timer.</li>
<li><strong>Llega un ACK con valor y</strong> → si <code>y &gt; SendBase</code>, avanza <code>SendBase = y</code> (ACK acumulativo) y, si queda algo sin confirmar, rearranca el timer.</li>
</ul>
<p>Hay <strong>un solo timer</strong>, asociado al segmento más viejo sin confirmar, no uno por segmento como en Selective Repeat.</p>

<h4>1 · ACK perdido (Fig. 3.34)</h4>
<p>A manda <strong>Seq=92, 8 bytes</strong>. B lo recibe y contesta <strong>ACK=100</strong>, que <strong>se pierde</strong>. A no recibe nada, <strong>vence el timer</strong> y retransmite Seq=92. B ya tenía esos bytes: por el <strong>número de secuencia</strong> detecta el duplicado, <strong>descarta los datos</strong> y vuelve a mandar ACK=100. La lección: los números de secuencia permiten retransmitir <strong>sin duplicar datos en la aplicación</strong>.</p>

<h4>2 · Timeout prematuro (Fig. 3.35)</h4>
<p>A manda Seq=92 (8 bytes) y Seq=100 (20 bytes). Los dos llegan bien y B manda ACK=100 y ACK=120, pero <strong>vienen demorados</strong> y el timer de Seq=92 vence antes. A retransmite <strong>solo el 92</strong> y reinicia el timer. Llegan los ACKs, <strong>SendBase = 120</strong>, y como ACK=120 llegó antes del nuevo timeout, <strong>el segmento 100 nunca se retransmite</strong>. No se perdió nada: el problema fue un timeout corto.</p>

<h4>3 · El ACK acumulativo evita la retransmisión (Fig. 3.36)</h4>
<p>Mismo arranque, pero ahora <strong>ACK=100 se pierde</strong> y <strong>ACK=120 llega antes del timeout</strong>. Como ACK=120 significa "recibí <em>todo</em> hasta el byte 119", A sabe que los dos segmentos llegaron y <strong>no retransmite ninguno</strong>. Un ACK posterior tapa la pérdida de uno anterior.</p>

<h4>Duplicar el intervalo de timeout</h4>
<p>Cada vez que vence el timer, TCP retransmite y fija el próximo intervalo en el <strong>doble del anterior</strong>, en lugar de recalcularlo con EstimatedRTT y DevRTT. El ejemplo del libro: <strong>0,75 s → 1,5 s → 3,0 s</strong>, crecimiento exponencial. En cuanto vuelve a llegar un ACK o datos nuevos de la aplicación, el intervalo se vuelve a calcular con la fórmula. ¿Por qué duplicar? Porque un timeout suele indicar <strong>congestión</strong>, y retransmitir cada vez más espaciado es una forma limitada de control de congestión: la misma idea que el backoff de Ethernet.</p>

<h4>4 · Fast retransmit (Fig. 3.37)</h4>
<p>El problema del timeout es que <strong>es largo</strong>. Pero muchas veces la pérdida se puede detectar antes, con los <strong>ACKs duplicados</strong>. A manda cinco segmentos (92, 100, 120, 135, 141) y <strong>se pierde el 100</strong>. B recibe el 92 (ack=100) y después 120, 135 y 141 <strong>fuera de orden</strong>: como TCP no tiene NAK, por cada uno <strong>re-ACKea el último byte en orden</strong> → tres ack=100 duplicados. Al tercero, A <strong>retransmite el 100 de inmediato</strong>, mucho antes del timeout. B tapa el hueco y contesta <strong>ack=157</strong>: un solo ACK acumulativo confirma los cinco segmentos.</p>

<h4>Tabla 3.2: cuándo genera ACKs el receptor (RFC 5681)</h4>
<ul>
<li>Llega un segmento <strong>en orden</strong> y todo lo anterior ya fue confirmado → <strong>ACK demorado</strong>: espera hasta <strong>500 ms</strong> por si llega otro, y si no, ACKea.</li>
<li>Llega en orden y <strong>hay otro esperando su ACK</strong> → manda <strong>ya</strong> un único ACK acumulativo por los dos.</li>
<li>Llega <strong>fuera de orden</strong> (hueco) → manda <strong>ya</strong> un <strong>ACK duplicado</strong> con el byte esperado.</li>
<li>Llega un segmento que <strong>tapa total o parcialmente el hueco</strong> → manda <strong>ya</strong> un ACK, si el segmento empieza en el borde inferior del hueco.</li>
</ul>
<span class="tip">Si te piden comparar: TCP se parece a <strong>Go-Back-N</strong> en el ACK acumulativo y el timer único, pero a <strong>Selective Repeat</strong> en que guarda los segmentos fuera de orden y retransmite <strong>uno solo</strong>, no toda la ventana. Por eso en la Fig. 3.37 se reenvían 20 bytes y no los tres segmentos posteriores.</span>`,
      },
      {
        title: 'Control de flujo (rwnd)',
        refs: REFS.transporte.flow,
        widget: 'flowctl-detail',
        html: `
<p><strong>El problema</strong>: el emisor puede mandar más rápido de lo que la <strong>aplicación receptora</strong> consume. Los datos que llegan se guardan en el <strong>buffer de recepción</strong> mientras la app los lee; si el emisor no frena, ese buffer <strong>se desborda</strong> y los datos se pierden, no por culpa de la red, sino por culpa del receptor.</p>
<span class="warn"><strong>La distinción que SIEMPRE se pregunta: control de flujo ≠ control de congestión.</strong> El <strong>control de flujo</strong> protege <strong>al RECEPTOR</strong> (que no se le llene el buffer) y lo regula el <strong>rwnd</strong>, que el receptor anuncia explícitamente. El <strong>control de congestión</strong> protege <strong>a la RED</strong> (que no se saturen los routers intermedios) y lo regula el <strong>cwnd</strong>, que el emisor <strong>estima solo</strong>, porque la red no le avisa nada. Son mecanismos <strong>independientes</strong> y actúan a la vez.</span>
<h4>Cómo funciona</h4>
<p>El receptor calcula cuánto espacio libre le queda:</p>
<p><span class="formula">rwnd = RcvBuffer − (LastByteRcvd − LastByteRead)</span></p>
<p>donde <code>LastByteRcvd − LastByteRead</code> es lo que ya llegó pero la aplicación <strong>todavía no leyó</strong>. Ese <strong>rwnd</strong> viaja en el campo <em>receive window</em> del header de <strong>cada segmento</strong> que el receptor manda (incluidos los ACKs), así que el emisor tiene el dato siempre fresco. El emisor entonces respeta:</p>
<p><span class="formula">LastByteSent − LastByteAcked ≤ rwnd</span></p>
<p>es decir, mantiene los <strong>bytes en vuelo</strong> (mandados y no confirmados) por debajo del espacio que el receptor declaró. En conjunto con la congestión, la ventana efectiva es <span class="formula">min(rwnd, cwnd)</span>: <strong>manda el más restrictivo de los dos</strong>.</p>
<span class="tip"><strong>El caso borde que se pregunta</strong>: si <code>rwnd = 0</code> el emisor se detiene… y quedaría <strong>bloqueado para siempre</strong>. ¿Por qué? Porque cuando la app finalmente lea y se libere espacio, el receptor <strong>no tendría cómo avisarle</strong>: TCP solo manda ACKs <em>en respuesta</em> a datos recibidos, y no está recibiendo nada. Es un <strong>deadlock</strong>. La solución: con rwnd = 0 el emisor sigue mandando <strong>sondas de 1 byte</strong> cada tanto, y el ACK de esas sondas trae el rwnd actualizado.</span>
<p>Detalle histórico: UDP <strong>no tiene control de flujo</strong>. Puede desbordar el buffer del receptor sin enterarse. Es parte del mismo paquete de "UDP no hace nada por vos".</p>`,
      },
      {
        title: 'Causas y costos de la congestión (los 3 escenarios)',
        refs: REFS.transporte.congestionCauses,
        widget: 'congcost-detail',
        html: `
<p>Antes de ver <em>cómo</em> TCP controla la congestión, el libro (§3.6.1) se pregunta <strong>por qué la congestión es mala</strong> y cuánto cuesta. Lo hace con tres escenarios de complejidad creciente, y cada uno destapa un costo nuevo. La idea de fondo: retransmitir <strong>trata el síntoma</strong> (un paquete perdido), pero no la <strong>causa</strong>: demasiadas fuentes mandando demasiado rápido.</p>

<h4>Escenario 1: dos emisores, un router con buffer infinito (Figs. 3.43–3.44)</h4>
<p>A y B mandan a tasa <strong>λ<sub>in</sub></strong> y comparten un enlace de salida de capacidad <strong>R</strong>. No hay retransmisiones ni pérdidas: el buffer es infinito.</p>
<ul>
<li><strong>Throughput</strong>: hasta R/2, todo lo que se manda llega (λ<sub>out</sub> = λ<sub>in</sub>). Por encima de R/2 se <strong>clava en R/2</strong>, porque el enlace se reparte entre las dos conexiones. Mandar más rápido no aumenta lo que llega.</li>
<li><strong>Demora</strong>: a medida que λ<sub>in</sub> se acerca a R/2, la demora <strong>crece sin cota</strong>. Pasado R/2 la cola crece para siempre y la demora es infinita.</li>
</ul>
<p><strong>Costo 1</strong>: aun en este caso idealizado, operar cerca de la capacidad del enlace produce <strong>demoras de cola enormes</strong>. Lo que es óptimo para el throughput es pésimo para la demora.</p>

<h4>Escenario 2: buffer finito y retransmisiones (Figs. 3.45–3.46)</h4>
<p>Ahora el buffer es <strong>finito</strong>, así que hay descartes, y las conexiones son confiables, así que los descartados se retransmiten. Hay que distinguir dos tasas: <strong>λ<sub>in</sub></strong> (datos originales que manda la aplicación) y <strong>λ'<sub>in</sub></strong> (originales + retransmisiones que entran a la red, la <strong>carga ofrecida</strong>).</p>
<ul>
<li><strong>(a) Caso ideal</strong>: A sabe mágicamente cuándo hay lugar en el buffer y nunca pierde. λ'<sub>in</sub> = λ<sub>in</sub> y el throughput es perfecto.</li>
<li><strong>(b) Retransmite solo lo realmente perdido</strong>: con carga ofrecida R/2, al receptor llegan apenas <strong>R/3</strong> de datos útiles (lo que se suele llamar <strong>goodput</strong>: el throughput descontando las retransmisiones). De los 0,5R enviados, <strong>0,333R son datos originales y 0,166R retransmisiones</strong>. <strong>Costo 2</strong>: el emisor tiene que retransmitir para compensar lo que se descarta por buffer lleno.</li>
<li><strong>(c) Además hay timeouts prematuros</strong>: se retransmiten paquetes que solo estaban demorados, y el receptor recibe copias que descarta. Si cada paquete viaja en promedio dos veces, el throughput tiende a <strong>R/4</strong>. <strong>Costo 3</strong>: el router gasta ancho de banda en <strong>copias innecesarias</strong>.</li>
</ul>

<h4>Escenario 3: cuatro emisores y caminos multisalto (Figs. 3.47–3.48)</h4>
<p>Cuatro hosts en un anillo de routers, cada conexión atraviesa <strong>dos saltos</strong> y las conexiones se solapan: la A→C pasa por R1 y R2, y en R2 compite con la B→D.</p>
<ul>
<li>Con <strong>poca carga</strong> casi no hay desbordes: más carga, más throughput.</li>
<li>Con <strong>mucha carga</strong>, el tráfico A→C llega a R2 como máximo a tasa R (lo limita el enlace R1→R2), mientras que el B→D puede llegar mucho más rápido. En R2 los dos compiten por el buffer, y el A→C pierde cada vez más.</li>
<li>En el límite, el throughput de A→C <strong>tiende a CERO</strong>: es el <strong>colapso por congestión</strong>. La curva sube, hace un pico y <strong>se desploma</strong>.</li>
</ul>
<p><strong>Costo 4</strong>: cuando un paquete se descarta en el segundo salto, <strong>toda la capacidad que gastaron los enlaces anteriores</strong> para llevarlo hasta ahí se desperdicia. Hubiera dado lo mismo descartarlo en el primer router.</p>

<span class="tip">El resumen que se pide: <strong>(1)</strong> demoras de cola enormes cerca de la capacidad, <strong>(2)</strong> retransmisiones para compensar descartes, <strong>(3)</strong> retransmisiones innecesarias que ocupan enlace, <strong>(4)</strong> capacidad aguas arriba desperdiciada cuando el paquete muere más adelante. El escenario 3 es el que justifica que exista el control de congestión: sin él, <strong>agregar carga puede bajar el throughput total</strong>.</span>

<h4>Dos enfoques para controlar la congestión (§3.6.2)</h4>
<ul>
<li><strong>End-to-end</strong>: la red no avisa nada y los extremos <strong>infieren</strong> la congestión por las pérdidas y la demora. Es el enfoque clásico de TCP.</li>
<li><strong>Asistido por la red</strong>: los routers le avisan al emisor, con un bit o una tasa explícita. Es lo que hace <strong>ECN</strong>, y lo que hacía ATM ABR.</li>
</ul>`,
      },
      {
        title: 'Control de congestión: slow start, AIMD, Tahoe vs Reno',
        refs: REFS.transporte.congestion,
        widget: 'cwnd',
        html: `
<p>Acá el problema no es el receptor sino <strong>la RED</strong>: los buffers de los routers intermedios. Y hay una dificultad de fondo: <strong>la red no le avisa nada al emisor</strong>. No existe un mensaje "che, estoy congestionado": el emisor tiene que <strong>deducirlo solo</strong>, y la única pista que tiene es que <strong>se pierden paquetes</strong>.</p>
<p>El emisor mantiene una <strong>ventana de congestión (cwnd)</strong> y limita: <span class="formula">bytes en vuelo ≤ min(cwnd, rwnd)</span>, con una tasa aproximada de <span class="formula">cwnd / RTT</span>. La filosofía es <strong>sondear</strong>: subir mientras los ACKs sigan llegando, bajar apenas se pierde algo.</p>

<h4>Los dos estados</h4>
<ul>
<li><strong>Slow start</strong>: arranca en <strong>cwnd = 1 MSS</strong> y la <strong>duplica cada RTT</strong>: crecimiento <strong>EXPONENCIAL</strong>. Dura hasta llegar a <strong>ssthresh</strong> o hasta que se pierda un paquete.</li>
<li><strong>Congestion avoidance</strong>: <strong>+1 MSS por RTT</strong>: crecimiento <strong>LINEAL</strong> (<em>additive increase</em>). Se entra acá cuando cwnd alcanza ssthresh.</li>
</ul>
<span class="warn">Trampa de nombre: <strong>"slow start" NO significa que crezca lento</strong>. Crece exponencialmente, es la fase más agresiva. Lo "lento" es el <strong>punto de partida</strong>: arranca desde 1 MSS en vez de mandar de golpe una ventana grande.</span>

<h4>Qué es exactamente ssthresh</h4>
<p><strong>ssthresh</strong> (<em>slow start threshold</em>) es la frontera entre las dos fases: mientras <span class="formula">cwnd &lt; ssthresh</span> se crece exponencial; al llegar, se pasa a lineal. Es la estimación de "hasta acá me parece seguro ir rápido".</p>
<p><strong>Y no es un valor fijo</strong>: se <strong>recalcula en CADA pérdida</strong> como <span class="formula">ssthresh = cwnd / 2</span>, o sea la mitad de la ventana <em>que había en el momento de perder</em>. Al abrir la conexión se inicializa <strong>muy alto</strong> (prácticamente infinito), porque el emisor todavía no tiene ni idea de cuánto aguanta la red.</p>

<h4>¿Y si se pierde un paquete ANTES de llegar a ssthresh?</h4>
<p>Es decir, <strong>durante el slow start</strong>. Es un caso muy común: de hecho, en la <strong>primera</strong> conexión es casi siempre lo que pasa, porque ssthresh arranca altísimo y nunca se alcanza: <strong>el slow start termina por una pérdida, no por llegar al umbral</strong>.</p>
<p>Qué ocurre, paso a paso:</p>
<ol>
<li>Se detecta la pérdida (por <strong>timeout</strong> o por <strong>3 ACKs duplicados</strong>).</li>
<li><strong>ssthresh = cwnd / 2</strong>, usando la cwnd <em>del momento de la pérdida</em>. No importa que no hubieras llegado al ssthresh anterior: el umbral se <strong>redefine igual</strong>, y queda <strong>MÁS BAJO</strong> que antes. La red te acaba de decir "hasta acá no llegabas".</li>
<li>Después, según la versión:
<ul>
<li><strong>Tahoe</strong>: <strong>cwnd = 1</strong> y vuelve a slow start, pero ahora, con el ssthresh nuevo (más bajo), <strong>saldrá de la fase exponencial mucho antes</strong>.</li>
<li><strong>Reno</strong>: si fue por <strong>3 ACKs duplicados</strong>, hace <strong>fast recovery</strong>: <strong>cwnd = ssthresh nuevo</strong> y pasa <strong>DIRECTO a congestion avoidance</strong>, <em>sin volver a 1 ni rehacer el slow start</em>. (En detalle, Fig. 3.51: mientras dura la recuperación, cwnd vale ssthresh <strong>+ 3 MSS</strong>, por los tres segmentos que ya llegaron, y suma 1 MSS con cada duplicado más; con el ACK nuevo baja a ssthresh.) Si fue por <strong>timeout</strong>, sí va a cwnd = 1 y slow start.</li>
</ul>
</li>
</ol>
<span class="tip">La conclusión que conviene decir: en ese ciclo <strong>nunca se llegó a congestion avoidance</strong>. Se perdió estando todavía en la fase exponencial. Y el efecto neto es que <strong>ssthresh "aprende" y baja</strong>: cada pérdida ajusta el umbral hacia abajo, acercándolo al punto real donde la red se satura. Ese ajuste continuo es el mecanismo por el que TCP <strong>encuentra la capacidad disponible sin conocerla de antemano</strong>.</span>

<h4>Tahoe vs Reno</h4>
<ul>
<li><strong>Tahoe</strong>: <strong>TODA</strong> pérdida (timeout o 3 dup ACK) → ssthresh = cwnd/2, <strong>cwnd = 1</strong>, slow start. No distingue la gravedad.</li>
<li><strong>Reno</strong>: <strong>distingue la señal</strong>. <strong>3 ACKs duplicados</strong> = congestión <em>leve</em>, porque si llegan ACKs es que <strong>los demás segmentos SÍ están pasando</strong> → cwnd = mitad y <strong>fast recovery</strong>. <strong>Timeout</strong> = congestión <em>grave</em> (dejó de llegar todo) → cwnd = 1.</li>
</ul>
<p>Por eso en el gráfico Tahoe cae siempre a 1 y Reno solo cae a la mitad cuando la pérdida fue por ACKs duplicados. <strong>Ojo con la coincidencia numérica</strong>: si tras una pérdida cwnd vuelve a 1, el salto 1 → 2 es <strong>slow start (×2)</strong>, aunque numéricamente parezca un +1 de congestion avoidance.</p>

<h4>AIMD y equidad</h4>
<p>El resultado es <strong>AIMD</strong> (<em>additive increase, multiplicative decrease</em>): el <strong>diente de sierra</strong> característico. Se puede demostrar que es <strong>justo</strong>: dos flujos que comparten un cuello de botella <strong>convergen al reparto igualitario</strong>. La bajada a la mitad conserva la proporción entre ellos, y la subida aditiva los acerca en diagonal a 45°.</p>
<p><strong>Salvedades</strong>: el flujo con <strong>RTT más chico</strong> crece más rápido y se queda con más banda; <strong>UDP no participa</strong> del reparto; y abrir <strong>muchas conexiones paralelas</strong> es una forma de "hacer trampa" (cada una recibe su parte).</p>

<h4>ECN</h4>
<p>La alternativa a esperar la pérdida: el <strong>router MARCA</strong> el paquete (2 bits en el header IP) en vez de descartarlo, el <strong>receptor</strong> prende el flag <strong>ECE</strong> en sus ACKs, y el <strong>emisor</strong> reduce la ventana como si hubiera perdido (y confirma con <strong>CWR</strong>). Se consigue <strong>señalar congestión sin pérdidas ni retransmisiones</strong>: la red avisa <em>antes</em> de tener que tirar nada.</p>`,
      },
      {
        title: 'CUBIC y BBR (8ª edición)',
        refs: REFS.transporte.cubic,
        html: `
<h4>CUBIC: el problema del AIMD lineal</h4>
<p>El <strong>+1 MSS por RTT</strong> de Reno se pensó para enlaces modestos. En redes de <strong>alto producto ancho de banda × demora</strong> (mucha capacidad y RTT grande) la ventana necesaria para llenar el caño es <strong>enorme</strong>, y crecer de a un segmento por RTT tarda <strong>una eternidad</strong>: después de una sola pérdida, un enlace de 10 Gbps puede necesitar <em>horas</em> para volver a saturarse. El enlace queda desaprovechado casi todo el tiempo.</p>
<p><strong>CUBIC</strong> (el default en <strong>Linux y Windows</strong>) cambia la forma de crecer: en vez de una recta, usa una <strong>función cúbica del tiempo transcurrido desde la última pérdida</strong>, centrada en <strong>W_max</strong> (la ventana que había cuando se perdió). El resultado es una curva con forma de S:</p>
<ul>
<li><strong>Lejos de W_max</strong> (recién después de la pérdida): crece <strong>rápido</strong>, para recuperar el terreno perdido sin demora.</li>
<li><strong>Cerca de W_max</strong>: <strong>se aplana</strong>. Sondea con cautela justo en el punto donde <em>ya sabemos</em> que la red se congestionó. Se queda un rato ahí, "tanteando".</li>
<li><strong>Pasado W_max</strong>: si no hubo pérdida, vuelve a <strong>acelerar</strong> para descubrir si ahora hay más capacidad disponible.</li>
</ul>
<p>Y otra ventaja fina: el crecimiento depende del <strong>tiempo</strong>, no de la cantidad de RTTs. Eso lo hace <strong>más justo entre flujos con RTT distinto</strong>: en Reno, el flujo con RTT chico crece más rápido y se queda con más banda solo por estar más cerca.</p>
<h4>Vegas y BBR: cambiar la señal de congestión</h4>
<p>Todos los anteriores usan la <strong>pérdida</strong> como señal. El problema: <strong>la pérdida llega tarde</strong>. Para cuando un router descarta un paquete, sus <strong>colas ya están desbordadas</strong>: es decir, ya venís hace rato agregando latencia a todo el mundo. Es exactamente el mecanismo que produce el <strong>bufferbloat</strong>.</p>
<p><strong>Vegas</strong> y <strong>BBR</strong> miran el <strong>RTT</strong> en su lugar: si el RTT medido empieza a <strong>crecer por encima del mínimo observado</strong>, es que <strong>se están formando colas</strong> → hay que bajar <strong>ANTES</strong> de que se pierda nada. La señal llega <em>antes</em> del daño.</p>
<p><strong>BBR</strong> (Google, 2016) va más allá: estima por separado el <strong>ancho de banda disponible</strong> y el <strong>RTT mínimo</strong> del camino, y apunta a operar exactamente en el punto óptimo. Su lema es <em>"mantener el caño lleno, pero no más que lleno"</em>. Corre en el backbone <strong>B4</strong> de Google y en <strong>YouTube</strong>.</p>
<span class="warn">El costo de ser "educado": un algoritmo basado en demora <strong>cede terreno</strong> frente a uno basado en pérdida. Si un flujo Vegas comparte enlace con uno Reno/CUBIC, el Vegas frena al ver crecer el RTT mientras el otro <strong>sigue empujando hasta llenar el buffer</strong> → el prudente sale perdiendo. Es el problema de <strong>equidad entre algoritmos distintos</strong>, y la razón por la que migrar el ecosistema es difícil.</span>
<span class="tip"><strong>El panorama completo</strong>, ordenado por señal de congestión: <strong>pérdida</strong> → Tahoe, Reno, CUBIC · <strong>demora (RTT)</strong> → Vegas, BBR · <strong>señal explícita de la red</strong> → <strong>ECN</strong> (el router <em>marca</em> el paquete en vez de tirarlo, y el receptor se lo informa al emisor, la única señal que no requiere ni perder ni adivinar).</span>`,
      },
      {
        title: 'QUIC: el cierre perfecto del capítulo',
        refs: REFS.transporte.quic,
        html: `
<p>Se lo llama "el cierre perfecto del capítulo" porque <strong>junta todo</strong>: es un protocolo de <strong>capa de aplicación</strong>, corriendo sobre <strong>UDP</strong>, que <strong>reconstruye TCP + TLS</strong> desde cero. Es la base de <strong>HTTP/3</strong>.</p>
<h4>Qué mejora, punto por punto</h4>
<ul>
<li><strong>Handshake combinado</strong>: el establecimiento de la conexión y el criptográfico (<strong>TLS 1.3</strong>) se hacen <strong>juntos, no uno después del otro</strong> → conexión + claves listas en <strong>1 RTT</strong>, contra los 2–3 de TCP+TLS por separado. Y <strong>0-RTT</strong> al reconectar con un servidor ya conocido.</li>
<li><strong>Streams múltiples con retransmisión POR STREAM</strong>: QUIC <strong>sabe</strong> que hay streams independientes, así que si se pierde un paquete <strong>solo espera ese stream</strong>. Los demás siguen entregándose. Es la solución al <strong>HOL blocking de TCP</strong> que HTTP/2 no podía resolver.</li>
<li><strong>Control de congestión en espacio de usuario</strong>: usa algoritmos estilo NewReno/CUBIC/BBR, pero implementados en una <strong>biblioteca</strong>, no en el kernel. Se actualiza <strong>con un deploy de la aplicación</strong>.</li>
<li><strong>Migración de conexión</strong>: la conexión se identifica por un <strong>Connection ID propio</strong> y no por la cuádrupla IP/puerto. Si cambiás de WiFi a datos móviles, <strong>la conexión sobrevive</strong>: con TCP se cortaría, porque cambia la IP y con ella la identidad de la conexión.</li>
<li><strong>Casi todo va cifrado</strong>, incluida la mayor parte del header de transporte. Eso protege la privacidad y, de paso, <strong>impide que los middleboxes se metan</strong>.</li>
</ul>
<h4>Por qué UDP y no un protocolo nuevo</h4>
<p>Esta es <strong>la</strong> pregunta de diseño. Lo lógico habría sido crear un protocolo de transporte nuevo al lado de TCP y UDP… pero sería <strong>indesplegable</strong>:</p>
<ul>
<li>Los <strong>middleboxes</strong> (NATs, firewalls) <strong>descartan</strong> lo que no reconocen: un número de protocolo IP nuevo simplemente <strong>no pasaría</strong> por media Internet. UDP, en cambio, pasa en todos lados.</li>
<li>TCP vive en el <strong>kernel</strong>: cambiarlo implica que <strong>todo el mundo actualice su sistema operativo</strong>. Décadas, como pasó con IPv6. Una biblioteca en el browser se actualiza en <strong>semanas</strong>.</li>
</ul>
<p>Es <strong>ossification</strong> (osificación) de la red: el núcleo de Internet está tan cementado que la única forma de innovar en transporte es <strong>hacerlo arriba, disfrazado de UDP</strong>.</p>
<span class="tip"><strong>La pregunta trampa</strong>: "¿UDP no era no confiable? ¿Cómo puede HTTP/3 correr sobre UDP?". La respuesta: <strong>la confiabilidad la pone QUIC, no UDP</strong>. QUIC implementa <strong>encima</strong> de UDP sus propios números de secuencia, ACKs, retransmisiones, control de flujo, control de congestión y cifrado. Usa UDP <strong>solo como envoltorio</strong> para atravesar la red: le interesan sus puertos y su capacidad de pasar por cualquier lado, no su (inexistente) servicio. Es el ejemplo perfecto de que <strong>si el transporte no te da lo que necesitás, lo construís vos arriba</strong>.</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'red-data',
    title: 'Capa de Red: Data Plane',
    short: 'Red · Data',
    icon: '📦',
    color: '#38bdf8',
    layerTag: 'Bloque 3 · Cap. 4',
    tagline: 'Routers por dentro, IP, subnetting, NAT, DHCP, IPv6, SDN (match+action).',
    topics: [
      {
        title: 'Los dos planos y el servicio best-effort',
        refs: REFS['red-data'].planes,
        html: `
<ul>
<li><strong>Data plane</strong> (por router, local): <strong>forwarding</strong>. Mover el paquete de entrada a salida según la tabla. Nanosegundos, hardware.</li>
<li><strong>Control plane</strong> (red completa): <strong>routing</strong>. Poblar las tablas. Segundos, software. Tradicional (distribuido) o SDN (controlador central).</li>
</ul>
<p>El servicio de IP es <strong>best-effort</strong>: ni entrega, ni orden, ni demora, ni banda garantizadas. Suena pobre, pero es lo que la hizo simple, barata y universal ("el que quiera más, que lo construya arriba", TCP).</p>`,
      },
      {
        title: 'Adentro de un router: los cuatro componentes',
        refs: REFS['red-data'].router,
        widget: 'router-detail',
        html: `
<p>La arquitectura del libro (<strong>Fig. 4.4</strong>) tiene <strong>cuatro componentes</strong>, y una línea que los parte en dos mundos: <strong>puertos de entrada</strong>, <strong>switching fabric</strong> y <strong>puertos de salida</strong> viven en el <strong>data plane</strong> (hardware, nanosegundos, a <em>line speed</em>); el <strong>procesador de ruteo</strong> vive en el <strong>control plane</strong> (software, milisegundos o segundos).</p>

<h4>1 · Puertos de entrada</h4>
<p>Cada puerto de entrada hace <strong>tres funciones en cadena</strong>:</p>
<ul>
<li><strong>Terminación de línea</strong> (<em>line termination</em>): la <strong>capa física</strong>: recupera los bits del medio (óptico, cobre, radio). Es el punto donde el enlace "termina" físicamente en el router.</li>
<li><strong>Procesamiento de enlace</strong> (<em>link layer processing</em>): la <strong>capa 2</strong>: verifica la trama (CRC), la <strong>desencapsula</strong> y extrae el datagrama IP que lleva adentro.</li>
<li><strong>Lookup, forwarding y encolado</strong>: la <strong>capa 3</strong>: se busca la IP destino en la <strong>tabla de reenvío</strong> para decidir <strong>por qué puerto de salida</strong> sale, y se lo manda al fabric.</li>
</ul>
<p><strong>El detalle que más se pregunta: el lookup es DESCENTRALIZADO.</strong> Cada puerto de entrada tiene su <strong>propia copia local</strong> de la tabla de reenvío (una <em>shadow copy</em> que el procesador de ruteo le baja y le mantiene actualizada). ¿Por qué? Porque si cada paquete tuviera que consultar una tabla central en el procesador, <strong>ese procesador sería el cuello de botella</strong> de todo el router. Con la copia local, <strong>cada puerto decide solo y en paralelo</strong> con los demás, y se puede reenviar a <em>line speed</em> (a la velocidad de la línea, sin frenar el flujo de entrada).</p>
<p>La búsqueda usa <strong>LPM</strong> (longest prefix match): si la IP matchea varios prefijos, gana <strong>el más específico</strong>. Para hacerlo en un ciclo de reloj se usan memorias <strong>TCAM</strong> (<em>ternary content-addressable memory</em>): en vez de buscar por dirección, se presenta la IP y la memoria <strong>devuelve el resultado en ~1 ciclo</strong>, comparando contra todas las entradas a la vez (y soportando "comodines" para los prefijos).</p>
<p>Conceptualmente, lo que hace el puerto es un <strong>"match + action"</strong>: matchea campos del paquete y ejecuta una acción. Esa es la idea que después se generaliza en <strong>OpenFlow/SDN</strong> (último tema de la sección).</p>

<h4>2 · Switching fabric (matriz de conmutación)</h4>
<p>Es el <strong>corazón</strong> del router: el que efectivamente <strong>mueve</strong> el paquete del puerto de entrada al de salida. Tiene tres implementaciones históricas (memoria, bus y crossbar): están en detalle en el diagrama del tema siguiente.</p>

<h4>3 · Puertos de salida</h4>
<p>Hacen el camino inverso, más una función nueva y crítica:</p>
<ul>
<li><strong>Buffer / gestión de cola</strong>: si los paquetes llegan del fabric <strong>más rápido</strong> de lo que el enlace puede transmitirlos, <strong>se encolan</strong>. Acá vive el <strong>retardo de cola</strong> y acá es donde <strong>se pierden</strong> paquetes.</li>
<li><strong>Planificador de paquetes</strong> (<em>packet scheduler</em>): decide <strong>a cuál de los encolados le toca salir</strong>. Es donde se implementa la <strong>calidad de servicio</strong>.</li>
<li><strong>Procesamiento de enlace</strong>: <strong>encapsula</strong> el datagrama en una trama nueva, con las direcciones MAC del próximo salto.</li>
<li><strong>Terminación de línea</strong>: pone los bits en el medio.</li>
</ul>

<h4>4 · Procesador de ruteo</h4>
<p>Es la "computadora" del router y <strong>el único que está del lado del control plane</strong>. Sus tareas:</p>
<ul>
<li><strong>Ejecuta los protocolos de ruteo</strong> (OSPF, BGP, RIP): mantiene las tablas de ruteo y el estado de los enlaces vecinos.</li>
<li><strong>Calcula la tabla de reenvío</strong> a partir de esa información, y se la <strong>baja a cada puerto de entrada</strong>.</li>
<li><strong>Funciones de gestión</strong>: responder ICMP, SNMP, la consola de administración.</li>
</ul>
<span class="tip">Ojo con la distinción, que se pregunta: la <strong>tabla de RUTEO</strong> (grande, la arma el control plane con los protocolos) no es lo mismo que la <strong>tabla de REENVÍO</strong> (compacta, optimizada para consulta rápida, es la que realmente usan los puertos). En un router <strong>SDN</strong> este procesador sigue ahí, pero <strong>ya no calcula rutas</strong>: las tablas las calcula un <strong>controlador remoto</strong>, y el procesador las recibe y las instala en los puertos.</span>

<h4>Dónde se encola y dónde se pierde</h4>
<p><strong>Colas de entrada</strong>: aparecen si el <strong>fabric es más lento</strong> que la suma de los puertos de entrada. Su patología es el <strong>HOL blocking</strong> (<em>head-of-the-line</em>): el paquete <strong>del frente</strong> de la cola está esperando una salida ocupada, y <strong>traba a los de atrás</strong> aunque la salida de ellos esté libre. Es un bloqueo "por estar atrás del equivocado".</p>
<p><strong>Colas de salida</strong> (el caso normal): el fabric entrega más rápido de lo que el enlace transmite. Si el buffer se llena → <strong>drop-tail</strong> (se descarta el que llega). Los <strong>AQM</strong> (RED, CoDel) descartan o <strong>marcan</strong> <em>antes</em> de llenarse: con <strong>ECN</strong> marcan en vez de tirar, avisándole a TCP que baje sin perder el paquete.</p>
<p><strong>¿Cuánto buffer poner?</strong> Regla clásica <span class="formula">B = RTT × C</span> (para que el enlace no quede ocioso mientras TCP se recupera); refinada para N flujos desincronizados: <span class="formula">B = RTT × C / √N</span>. <strong>Más buffer NO es mejor</strong>: buffers gigantes producen <strong>bufferbloat</strong>. Colas persistentemente llenas, latencia enorme, y TCP que tarda una eternidad en enterarse de la congestión.</p>
<p><strong>Scheduling de salida</strong>: <strong>FIFO</strong> (el orden de llegada) · <strong>por prioridad</strong> (siempre sale primero la clase alta, riesgo: <strong>inanición</strong> de las bajas) · <strong>round robin</strong> (turnos cíclicos entre clases) · <strong>WFQ</strong> (<em>weighted fair queueing</em>: garantiza a la clase <em>i</em> al menos <span class="formula">w_i / Σw_j</span> del ancho de banda, es la base del <strong>QoS</strong>).</p>`,
      },
      {
        title: 'El switching fabric: memoria, bus y crossbar',
        refs: REFS['red-data'].fabric,
        widget: 'fabric-detail',
        html: `
<p>El fabric es <strong>el componente que mueve el paquete</strong> de la entrada a la salida, y su velocidad define la del router entero. Se mide con la <strong>tasa de conmutación</strong>: la velocidad a la que puede transferir paquetes. Tres generaciones:</p>
<ul>
<li><strong>Por memoria</strong> (1ª generación): los routers más viejos eran literalmente <strong>computadoras con CPU</strong>. El paquete lo copia el <strong>procesador</strong> a la <strong>memoria del sistema</strong> y después lo copia de nuevo al puerto de salida. <strong>Cuello de botella</strong>: cada paquete <strong>cruza el bus del sistema DOS veces</strong>, así que la velocidad total está limitada por el <strong>ancho de banda de la memoria</strong>, y <strong>no se pueden hacer dos transferencias a la vez</strong>. (Muchos switches modernos siguen usando esto, pero con el lookup y la copia hechos por el procesador del <em>puerto</em>, no por el central.)</li>
<li><strong>Por bus</strong> (2ª generación): el puerto de entrada transfiere el paquete <strong>directamente</strong> al de salida por un <strong>bus compartido</strong>, <strong>sin intervención del procesador</strong>. Más rápido, pero como el bus es <strong>uno solo y compartido</strong>, <strong>solo puede pasar un paquete a la vez</strong>: la velocidad del router queda limitada por la <strong>velocidad del bus</strong>.</li>
<li><strong>Por red de interconexión / crossbar</strong> (3ª generación): una <strong>matriz de 2N buses</strong> (N horizontales para las entradas, N verticales para las salidas) con <strong>puntos de cruce</strong> que se abren y cierran. Permite <strong>varias transferencias EN PARALELO</strong>: es un fabric <strong>no bloqueante</strong>: un paquete nunca es bloqueado por otro <em>mientras vayan a puertos de salida distintos</em>.</li>
</ul>
<span class="warn">El matiz que se pregunta sobre el crossbar: <strong>"no bloqueante" NO significa que nunca haya conflictos.</strong> Si <strong>dos paquetes van a la MISMA salida</strong>, uno tiene que esperar igual. El fabric solo garantiza que no se estorben cuando los destinos son distintos. Cuando el conflicto ocurre y las colas se arman en la entrada, aparece el <strong>HOL blocking</strong>.</span>
<p>Para escalar más, los routers de alta gama <strong>parten el paquete en celdas de longitud fija</strong> y las mandan por el fabric (conmutar celdas fijas es mucho más rápido), o directamente ponen <strong>varios fabrics en paralelo</strong>.</p>`,
      },
      {
        title: 'El datagrama IPv4 y la fragmentación',
        refs: REFS['red-data'].ipv4,
        widget: 'frag-detail',
        html: `
<h4>El header (20 bytes sin opciones)</h4>
<ul>
<li><strong>Versión</strong> (4) y <strong>longitud del header</strong>, porque las opciones lo hacen variable.</li>
<li><strong>TOS / DSCP</strong> + <strong>2 bits de ECN</strong>: tipo de servicio y notificación explícita de congestión (los bits con los que un router <em>marca</em> en vez de descartar).</li>
<li><strong>Longitud total</strong> del datagrama.</li>
<li><strong>Campos de fragmentación</strong>: <strong>identifier</strong>, <strong>flags</strong> y <strong>offset</strong>.</li>
<li><strong>TTL</strong>: se <strong>decrementa en 1 por cada router</strong>. Si llega a <strong>0</strong>, el paquete <strong>se descarta</strong> y se manda un <strong>ICMP Time Exceeded</strong>. Existe para que un paquete atrapado en un <strong>bucle de ruteo no circule para siempre</strong>, y de yapa es la base de <strong>traceroute</strong>.</li>
<li><strong>Protocol</strong>: a qué protocolo de arriba entregar el payload: <strong>6 = TCP, 17 = UDP, 1 = ICMP</strong>. Es <strong>el pegamento entre la capa de red y la de transporte</strong>, el análogo del campo <em>tipo</em> de Ethernet.</li>
<li><strong>Header checksum</strong>: cubre <strong>solo el header, no los datos</strong>, y <strong>se recalcula en CADA router</strong> (porque el TTL cambió). Que no cubra los datos es deliberado: verificarlos es tarea de los extremos (TCP/UDP).</li>
<li><strong>IP origen</strong> e <strong>IP destino</strong> (32 bits cada una).</li>
</ul>
<h4>Fragmentación</h4>
<p><strong>El problema</strong>: cada tecnología de enlace impone un <strong>MTU</strong> (Maximum Transmission Unit) distinto. Ethernet, 1500 bytes. Un datagrama que venía por un enlace de MTU grande puede <strong>no entrar</strong> en el siguiente.</p>
<p><strong>La solución en IPv4</strong>: el router lo <strong>parte en fragmentos</strong>, cada uno con su propio header IP:</p>
<ul>
<li>Todos los fragmentos llevan el <strong>MISMO identifier</strong>, así el destino sabe que son del mismo datagrama original.</li>
<li>El <strong>offset</strong> indica en qué posición va cada uno, medido en <strong>unidades de 8 bytes</strong> (por eso los fragmentos, salvo el último, tienen tamaño múltiplo de 8).</li>
<li>El flag <strong>more-fragments</strong> vale 1 en todos <strong>menos en el último</strong>: así el destino sabe cuándo terminó.</li>
</ul>
<span class="tip"><strong>El reensamblado ocurre SOLO en el host destino</strong>, nunca en los routers intermedios. ¿Por qué? Por el principio de <strong>mantener la complejidad en los extremos</strong>: si cada router tuviera que reensamblar, debería <strong>esperar y guardar todos los fragmentos</strong> (que además pueden llegarle por caminos distintos), lo cual sería lentísimo y requeriría estado. Así el router hace lo mínimo y sigue.</span>
<span class="warn">La consecuencia fea: si <strong>falta un solo fragmento</strong>, el destino <strong>descarta el datagrama ENTERO</strong>. Los demás fragmentos que sí llegaron se tiran. Y IP no retransmite fragmentos sueltos. Por eso la fragmentación es <strong>cara y frágil</strong>, y se la trata de evitar.</span>
<p><strong>IPv6 la eliminó de los routers</strong>: si un datagrama no entra en el próximo enlace, el router lo <strong>descarta</strong> y manda un <strong>ICMPv6 "Packet Too Big"</strong>; es <strong>el origen</strong> el que debe achicar (<strong>Path MTU Discovery</strong>). Otra vez la misma filosofía: sacarle trabajo al núcleo de la red y dárselo a los extremos.</p>`,
      },
      {
        title: 'Direccionamiento, CIDR, subnetting y LPM',
        refs: REFS['red-data'].addressing,
        widget: 'subnet-detail',
        html: `
<h4>La dirección identifica una INTERFAZ, no un host</h4>
<p>IPv4 usa <strong>32 bits</strong>, y el matiz importa: la dirección identifica <strong>una interfaz</strong>. Un <strong>router tiene varias IPs</strong> (una por interfaz) porque está en varias redes a la vez; y un host con WiFi y cable tiene <strong>dos</strong>. No es "la dirección de la máquina".</p>
<p>Una <strong>subred</strong> es un conjunto de interfaces que <strong>se alcanzan entre sí sin pasar por un router</strong>. Truco para identificarlas en un diagrama: <strong>sacá los routers</strong> y cada "isla" que quede aislada es una subred.</p>
<h4>CIDR</h4>
<p>La notación <code>a.b.c.d/x</code> dice que los <strong>primeros x bits son la parte de red</strong> (el prefijo) y el resto identifica al host dentro de ella. Entonces:</p>
<ul>
<li>Direcciones totales en un /x: <span class="formula">2^(32−x)</span></li>
<li>Hosts útiles: <span class="formula">2^(32−x) − 2</span>. Se restan <strong>dos</strong>: la de <strong>red</strong> (todos los bits de host en 0) y la de <strong>broadcast</strong> (todos en 1), que están reservadas.</li>
</ul>
<p><strong>CIDR reemplazó al esquema de clases A/B/C</strong>, que era rígido y derrochón: si necesitabas 300 direcciones, una clase C (254) no alcanzaba y una clase B te daba <strong>65.534</strong>. Se desperdiciaban decenas de miles. CIDR permite elegir <strong>el tamaño justo</strong>.</p>
<p>Y habilita lo más importante: la <strong>agregación de rutas</strong>. Un ISP con un bloque <strong>/20</strong> lo reparte internamente en <strong>/23</strong> entre sus clientes, pero <strong>hacia afuera anuncia UN solo /20</strong>. El resto de Internet guarda <strong>una entrada</strong> en lugar de ocho. Sin agregación, las tablas de BGP serían inmanejables.</p>
<h4>Longest Prefix Match</h4>
<p>Si una IP destino matchea <strong>varios</strong> prefijos de la tabla, gana <strong>el más largo</strong> (el más específico). Es lo que permite que <strong>convivan la agregación y las excepciones</strong>: el caso típico es el cliente que <strong>se cambió de ISP conservando su bloque</strong>. El ISP viejo sigue anunciando el /20 agregado, el nuevo anuncia el /23 específico del cliente, y como el /23 es más largo, <strong>gana</strong> y el tráfico va al lugar correcto.</p>
<h4>Ejemplo resuelto de subnetting</h4>
<p>Partir <strong>192.168.1.0/24</strong> en <strong>4 subredes</strong>: hacen falta <strong>2 bits</strong> más de red (2² = 4), así que se pasa de /24 a <strong>/26</strong>. Cada una tiene <strong>2⁶ = 64 direcciones</strong>:</p>
<ul>
<li><code>192.168.1.0/26</code> → .0 red, .1–.62 hosts, .63 broadcast</li>
<li><code>192.168.1.64/26</code> · <code>192.168.1.128/26</code> · <code>192.168.1.192/26</code></li>
</ul>
<p><strong>62 hosts útiles</strong> por subred (64 − 2). Y para <strong>enlaces punto a punto</strong> entre routers se usa un <strong>/30</strong>: 4 direcciones, <strong>2 útiles</strong>. Exactamente las dos puntas, sin desperdicio. (Aunque hoy se usa también /31 para ese caso.)</p>
<h4>Cómo se asignan</h4>
<p>La cadena es jerárquica: <strong>ICANN → RIRs</strong> (regionales: <strong>LACNIC</strong> para América Latina, RIPE para Europa, ARIN para Norteamérica) <strong>→ ISPs → clientes</strong>. Esa jerarquía es la que hace posible la agregación geográfica de prefijos.</p>
<p>El <strong>agotamiento de IPv4</strong> (los RIRs ya no tienen bloques libres para repartir) es lo que empujó a <strong>NAT</strong> como parche y a <strong>IPv6</strong> como solución de fondo.</p>`,
      },
      {
        title: 'NAT',
        refs: REFS['red-data'].nat,
        widget: 'nat-detail',
        html: `
<p><strong>NAT</strong> (Network Address Translation) permite que <strong>toda una red privada</strong> salga a Internet detrás de <strong>una sola IP pública</strong>. Adentro se usan los <strong>rangos privados</strong>, que <strong>no son ruteables</strong> en Internet: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> y <code>192.168.0.0/16</code>.</p>
<h4>Cómo funciona</h4>
<p>El router NAT mantiene una <strong>tabla de traducción</strong> con pares <strong>(IP:puerto privado ↔ IP:puerto público)</strong>:</p>
<ul>
<li><strong>Al salir</strong>: reemplaza la IP origen privada por la <strong>IP pública</strong> del router, y el puerto origen por <strong>un puerto nuevo elegido por él</strong>. Anota la correspondencia en la tabla.</li>
<li><strong>Al volver</strong>: mira el <strong>puerto destino</strong> de la respuesta, lo busca en la tabla y <strong>deshace</strong> la traducción para entregársela al host interno correcto.</li>
</ul>
<p><strong>El puerto es la clave de todo</strong>: es lo que permite distinguir a decenas de hosts internos que comparten la misma IP pública. Por eso el número de puerto de 16 bits alcanza para ~65.000 conexiones simultáneas. (Técnicamente esto es <strong>NAPT</strong> o <em>PAT</em>, que es el NAT que todos usamos.)</p>
<h4>Ventajas</h4>
<ul>
<li><strong>Ahorra direcciones IPv4</strong>: una casa o una empresa entera consume <strong>una sola</strong> IP pública. Es lo que estiró la vida de IPv4 dos décadas.</li>
<li><strong>Cambiás de ISP sin renumerar</strong>: las IPs internas no dependen del proveedor.</li>
<li><strong>Oculta la topología interna</strong>, y de yapa actúa como un firewall rudimentario (de afuera no se ve nada).</li>
</ul>
<h4>Objeciones (esto es lo que se pregunta)</h4>
<ul>
<li><strong>Rompe el modelo end-to-end</strong>: desde afuera <strong>nadie puede iniciar una conexión hacia adentro</strong>, no hay entrada en la tabla todavía, así que el NAT no sabe a quién entregársela. Rompe P2P, videollamadas y servidores caseros. Parches: <strong>port forwarding</strong> (entrada fija a mano), <strong>UPnP</strong> (que la app se autoconfigure el mapeo) y <strong>STUN/TURN</strong> (<em>NAT traversal</em>, lo que usan WebRTC y los juegos).</li>
<li><strong>Viola la separación de capas</strong>: un dispositivo de <strong>capa 3</strong> está leyendo y reescribiendo <strong>puertos, que son de capa 4</strong> (y recalculando checksums de ambas). Es exactamente lo que las capas prometían no hacer.</li>
<li><strong>Los puertos no son "de la red"</strong>: conceptualmente identifican procesos en un host, no son un recurso que un router deba administrar.</li>
</ul>
<span class="tip">La moraleja: <strong>NAT fue un parche que resultó permanente</strong>. Funcionó tan bien para el problema del agotamiento de IPv4 que le quitó urgencia a la solución de fondo, y esa es una de las razones por las que <strong>IPv6 tardó décadas</strong> en desplegarse. Es el ejemplo canónico de <strong>middlebox</strong> que vive en tensión con el diseño original de Internet.</span>`,
      },
      {
        title: 'DHCP',
        refs: REFS['red-data'].dhcp,
        widget: 'dhcp-detail',
        html: `
<p><strong>DHCP</strong> (Dynamic Host Configuration Protocol) le da a un host, apenas se conecta, <strong>todo lo que necesita para funcionar en la red</strong>, sin que nadie configure nada. Es el "<strong>plug and play</strong>" de la capa de red. Corre sobre <strong>UDP</strong>, puertos <strong>67 (servidor) y 68 (cliente)</strong>.</p>
<p><strong>Qué entrega</strong>, y son cuatro cosas, no solo la IP:</p>
<ul>
<li>La <strong>dirección IP</strong>, en préstamo por un tiempo determinado (<strong>lease</strong>).</li>
<li>La <strong>máscara de subred</strong>, sin ella el host no sabe qué es local y qué no.</li>
<li>La IP del <strong>default gateway</strong> (el primer salto hacia afuera).</li>
<li>La IP del <strong>servidor DNS local</strong>.</li>
</ul>
<h4>DORA: los cuatro mensajes</h4>
<ol>
<li><strong>DISCOVER</strong>: el cliente, que <strong>todavía no tiene IP</strong>, manda un <strong>broadcast</strong> (origen <code>0.0.0.0</code>, destino <code>255.255.255.255</code>) preguntando si hay algún servidor DHCP. Tiene que ser broadcast justamente porque no sabe ni su IP ni la del servidor.</li>
<li><strong>OFFER</strong>: uno o más servidores responden <strong>ofreciendo</strong> una IP con su lease y demás parámetros. También va en broadcast, porque el cliente aún no tiene dirección.</li>
<li><strong>REQUEST</strong>: el cliente <strong>elige una</strong> de las ofertas y la pide formalmente. Este paso existe porque <strong>puede haber varios servidores</strong>: el request en broadcast le avisa al elegido que sí, y a los otros que liberen la IP que habían reservado.</li>
<li><strong>ACK</strong>: el servidor confirma. Recién ahí el cliente puede usar la dirección.</li>
</ol>
<h4>Lease, renovación y relay</h4>
<p>La IP es un <strong>préstamo con vencimiento</strong>: si el equipo se va sin avisar, el lease vence y la dirección <strong>vuelve al pool</strong> (por eso funciona en redes con equipos que entran y salen). Para renovar, el cliente manda un <strong>REQUEST directo</strong> al servidor que ya conoce, no repite todo DORA.</p>
<p>Y como los mensajes son <strong>broadcast</strong>, no cruzan routers. En redes grandes no se pone un servidor DHCP por subred: se usa un <strong>relay agent</strong> en el router, que <strong>recibe el broadcast local y lo reenvía en unicast</strong> al servidor central.</p>
<span class="tip">Dos observaciones: <strong>(1)</strong> DHCP es de capa de aplicación (usa UDP) pero <strong>configura la capa de red</strong>. Otra costura entre capas, como ARP. <strong>(2)</strong> Es el <strong>primer protocolo que corre</strong> cuando enchufás una máquina: sin DHCP no hay IP, sin IP no hay DNS, y sin DNS no hay web. Por eso es el arranque del "día en la vida" del integrador.</span>`,
      },
      {
        title: 'IPv6 y la transición',
        refs: REFS['red-data'].ipv6,
        widget: 'cast-detail',
        html: `
<p>La motivación original fue el <strong>agotamiento de IPv4</strong>, pero de paso se aprovechó para <strong>simplificar el header</strong> con 20 años de experiencia encima.</p>
<h4>Direcciones</h4>
<p><strong>128 bits</strong>: unas <strong>3,4×10³⁸</strong> direcciones, el famoso "una IP por cada grano de arena de la Tierra". Tres tipos:</p>
<ul>
<li><strong>Unicast</strong>: una interfaz concreta.</li>
<li><strong>Multicast</strong>: un grupo: todos los miembros reciben.</li>
<li><strong>Anycast</strong>: la misma dirección en <strong>varios lugares</strong>; el ruteo entrega al <strong>más cercano</strong>. Es lo que usan los root servers de DNS y las CDNs.</li>
</ul>
<span class="warn"><strong>No hay broadcast en IPv6.</strong> Es una decisión deliberada: el broadcast <strong>molesta a TODOS</strong> los equipos del segmento, incluso a los que no les interesa (tienen que subir la trama hasta descartarla). Se reemplaza por <strong>multicast a grupos específicos</strong>, que es más eficiente. Por eso <strong>ARP no existe</strong> en IPv6 (su pregunta es un broadcast): lo reemplaza <strong>Neighbor Discovery</strong> sobre ICMPv6, usando multicast.</span>
<h4>El header: fijo de 40 bytes</h4>
<p>Es <strong>más largo</strong> que el de IPv4 (por las direcciones de 128 bits) pero <strong>mucho más simple</strong>, y sobre todo <strong>de tamaño FIJO</strong>, lo que permite procesarlo más rápido en hardware. Qué se sacó y por qué:</p>
<ul>
<li><strong>Sin fragmentación en routers</strong>: la hace el origen, avisado por <em>Packet Too Big</em>. Le saca trabajo y estado al núcleo.</li>
<li><strong>Sin checksum</strong>: por dos razones: era <strong>redundante</strong> (enlace ya tiene CRC y transporte tiene su checksum) y era <strong>caro</strong>, porque había que <strong>recalcularlo en CADA router</strong> al cambiar el TTL. Eliminarlo acelera el forwarding.</li>
<li><strong>Sin campo de opciones</strong> en el header base: lo que antes eran <em>options</em> ahora va en <strong>extension headers</strong> encadenados, que los routers intermedios <strong>pueden ignorar</strong>. El header base queda predecible.</li>
</ul>
<p>Lo que se agregó o renombró: <strong>flow label</strong> (etiquetar paquetes de un mismo flujo para tratarlos igual, sin abrir capa 4), y el <strong>TTL</strong> pasó a llamarse <strong>hop limit</strong>. Un nombre más honesto, porque siempre contó saltos y no tiempo.</p>
<h4>La transición</h4>
<p><strong>No hay "flag day"</strong>: es imposible apagar Internet un martes y encenderla en IPv6. La convivencia se resuelve con:</p>
<ul>
<li><strong>Dual-stack</strong>: equipos que hablan <strong>los dos protocolos</strong> y eligen según con quién hablen.</li>
<li><strong>Tunneling</strong>: el mecanismo principal: cuando dos islas IPv6 están separadas por una zona que solo entiende IPv4, el datagrama <strong>IPv6 completo viaja como PAYLOAD de un datagrama IPv4</strong> entre los routers dual-stack de los bordes. Los routers IPv4 del medio ven un paquete IPv4 normal y ni se enteran de lo que llevan adentro.</li>
</ul>
<span class="tip"><strong>La moraleja de diseño</strong>, que es la mejor conclusión del capítulo: cambiar la <strong>capa de red</strong> exige actualizar <strong>todos los routers del mundo</strong> → tarda <strong>décadas</strong> (IPv6 lleva ~25 años y todavía no terminó). Cambiar la <strong>capa de aplicación</strong> es actualizar un programa → tarda <strong>meses</strong>. Compará los 25 años de IPv6 con lo rápido que se desplegó <strong>QUIC</strong>, y entendés por qué QUIC eligió construirse sobre UDP en vez de pedir un protocolo nuevo. <strong>Cuanto más abajo en el stack, más difícil de cambiar.</strong></span>`,
      },
      {
        title: 'Generalized forwarding: match + action',
        refs: REFS['red-data'].generalized,
        html: `
<p>El forwarding tradicional mira solo la IP destino. La generalización (<strong>OpenFlow</strong>): flow tables con <strong>match</strong> sobre cualquier campo de L2/L3/L4 (con wildcards) + <strong>contadores</strong> + <strong>acciones</strong>: forward, drop, modify-field, o enviar al controlador.</p>
<p>Lo potente: con la misma tabla implementás dispositivos distintos:</p>
<ul>
<li><strong>Router</strong>: match prefijo IP destino → forward.</li>
<li><strong>Switch</strong>: match MAC destino → forward.</li>
<li><strong>Firewall</strong>: match cuádrupla → forward o <strong>drop</strong>.</li>
<li><strong>NAT</strong>: match + <strong>modify-field</strong> + forward.</li>
</ul>
<p>Dejan de ser cajas distintas: son <strong>la misma caja con distintas reglas</strong>, instaladas por el controlador SDN. La imagen del capítulo: Internet es un <strong>reloj de arena</strong> cuyo cuello angosto es IP. Mil apps arriba, mil tecnologías abajo, todos pasan por el medio; los <strong>middleboxes</strong> (NAT, firewalls, caches, balanceadores) viven en tensión con ese cuello.</p>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'red-control',
    title: 'Capa de Red: Control Plane',
    short: 'Red · Control',
    icon: '🧭',
    color: '#818cf8',
    layerTag: 'Bloque 4 · Cap. 5',
    tagline: 'Dijkstra, Bellman-Ford, OSPF, BGP, ICMP y SDN.',
    topics: [
      {
        title: 'Link-State (Dijkstra) vs Distance-Vector (Bellman-Ford)',
        refs: REFS['red-control'].algorithms,
        widget: 'dijkstra-detail',
        html: `
<p>Las <strong>dos familias</strong> de algoritmos de ruteo. La diferencia de fondo es <strong>cuánta información tiene cada router</strong>: en link-state, <em>todos saben todo</em>; en distance-vector, <em>cada uno sabe solo lo que le cuentan sus vecinos</em>.</p>
<h4>Link-State (Dijkstra)</h4>
<p>Cada router <strong>difunde el estado de SUS enlaces a TODA la red</strong> (por flooding). Con eso, <strong>todos terminan conociendo la topología completa</strong> (el mismo mapa) y cada uno corre <strong>Dijkstra localmente</strong> para calcular sus caminos mínimos. Es un algoritmo <strong>global pero de cómputo local</strong>: la información se comparte, el cálculo no.</p>
<p><strong>Cómo funciona Dijkstra</strong>, en dos pasos que se repiten: se toma el nodo <strong>de menor costo tentativo</strong> que todavía no fue procesado y se lo da por definitivo; después se <strong>relajan sus vecinos</strong> (si llegar a través suyo es más barato, se actualiza el costo tentativo). Complejidad <strong>O(n²)</strong> con la implementación directa (O(n log n) con cola de prioridad).</p>
<span class="warn"><strong>La patología del link-state: la oscilación de rutas.</strong> Si los costos de los enlaces dependen de la <strong>carga</strong>, aparece un bucle vicioso: todos ven que un enlace está descargado, todos se mudan ahí, ese enlace se satura, todos huyen al siguiente… y las rutas <strong>oscilan indefinidamente</strong>. Es un problema de <strong>realimentación</strong>: el algoritmo reacciona a una métrica que él mismo modifica. Mitigaciones: costos que <strong>no</strong> dependan de la carga, o desincronizar el momento en que cada router recalcula.</span>
<h4>Distance-Vector (Bellman-Ford)</h4>
<p>Cada router conoce <strong>SOLO a sus vecinos directos</strong> y el vector de distancias que ellos le informan. Con eso actualiza sus estimaciones:</p>
<p><span class="formula">d_x(y) = min_v ( c(x,v) + d_v(y) )</span></p>
<p>que se lee: "mi costo hasta <em>y</em> es el mínimo, probando cada vecino <em>v</em>, de <em>(lo que me cuesta llegar a v)</em> + <em>(lo que v dice que le cuesta llegar a y)</em>". Si el resultado <strong>cambia</strong>, para mejor o para peor, actualiza y <strong>le avisa a sus vecinos</strong>.</p>
<p>Las tres propiedades que lo definen: es <strong>iterativo</strong> (se repite hasta que nadie cambia nada), <strong>asincrónico</strong> (nadie espera a nadie, no hay reloj común) y <strong>distribuido</strong> (ningún nodo tiene la foto completa). <strong>Ningún router sabe la topología</strong>: solo conoce, para cada destino, cuánto le cuesta y por cuál vecino salir.</p>
<h4>"Las buenas noticias viajan rápido; las malas, lento"</h4>
<p>La frase resume el comportamiento asimétrico de DV. Si un enlace <strong>mejora</strong>, la novedad se propaga en pocos intercambios. Si un enlace <strong>se cae</strong>, puede arrancar el <strong>count-to-infinity</strong>: un bucle en el que dos routers se creen mutuamente el camino hacia un destino inalcanzable y los costos suben <strong>de a uno</strong>, muy lentamente, hasta considerarlo infinito.</p>
<p>La mitigación clásica es el <strong>poisoned reverse</strong>: "si yo ruteo hacia <em>x</em> pasando por vos, te digo que mi distancia a <em>x</em> es <strong>∞</strong>", así el vecino nunca intentará mandarme tráfico de vuelta. <strong>Resuelve los bucles de 2 nodos, pero NO los de 3 o más</strong> (está en el diagrama de count-to-infinity, en "Mala noticia").</p>
<h4>La comparación (esto es lo que se pregunta)</h4>
<ul>
<li><strong>Mensajes</strong>: LS manda <strong>más</strong> (un flooding a toda la red por cada cambio de enlace) · DV manda <strong>menos</strong> y <strong>solo a vecinos</strong>, pero puede necesitar muchas rondas.</li>
<li><strong>Velocidad de convergencia</strong>: LS converge <strong>rápido y de forma predecible</strong> · DV puede converger <strong>lentísimo</strong> (count-to-infinity).</li>
<li><strong>Robustez ante fallas</strong>: la diferencia más importante: en <strong>LS</strong>, si un router <strong>calcula mal</strong>, <strong>solo arruina su propia tabla</strong>, porque cada uno computa por su cuenta sobre el mapa compartido. Si <strong>anuncia un costo falso</strong> de uno de sus enlaces, eso sí les llega a todos, pero solo puede mentir sobre <strong>sus propios enlaces</strong>. En <strong>DV</strong> puede anunciar un camino falso a <strong>cualquier destino</strong>, y el error <strong>se PROPAGA</strong>: lo que un router informa mal lo usan sus vecinos para calcular, y esos se lo pasan a los suyos.</li>
<li><strong>Memoria</strong>: LS guarda <strong>toda la topología</strong> · DV solo su vector y el de sus vecinos.</li>
</ul>
<p>En la práctica: <strong>OSPF es link-state</strong> y <strong>RIP es distance-vector</strong>. <strong>BGP</strong> es una variante de DV (path-vector: en vez de una distancia, informa el <strong>camino completo</strong> de ASes, lo que le permite detectar bucles al instante en lugar de sufrir count-to-infinity).</p>`,
      },
      {
        title: 'Distance-Vector: convergencia desde cero (Bellman-Ford)',
        refs: REFS['red-control'].dv,
        widget: 'dvconv-detail',
        html: `
<p>Este es <strong>el ejemplo clásico del Kurose (Fig. 5.6)</strong>. Hay una red de 3 routers (<strong>x</strong>, <strong>y</strong>, <strong>z</strong>) unidos por enlaces, cada uno con un <strong>costo</strong>: c(x,y)=2, c(y,z)=1, c(x,z)=7. La meta de cada router es descubrir el <strong>camino más barato</strong> hacia todos los demás; pero al arrancar <strong>solo conoce a sus vecinos directos</strong> y estima el resto con esa poca información.</p>

<p><strong>¿Qué es un "vector de distancias"?</strong> Es la fila de costos que un router estima hacia cada destino. El de x se escribe <span class="formula">D<sub>x</sub> = [ D<sub>x</sub>(x), D<sub>x</sub>(y), D<sub>x</sub>(z) ]</span>, donde <strong>D<sub>x</sub>(z)</strong> se lee "el mejor costo que x cree hoy que le sale llegar hasta z". Cada router tiene su propio vector: es su fila en el gráfico.</p>

<p><strong>Cómo leer cada tabla del diagrama:</strong></p>
<ul>
<li>Hay <strong>una tabla por router</strong> (una para x, otra para y, otra para z): representa lo que <em>ese</em> router cree saber en este momento.</li>
<li>La fila <code>a →</code> son los <strong>destinos</strong> (x, y, z). La fila <code>costo</code> es el costo mínimo que hoy estima hacia cada destino.</li>
<li>El <strong>0</strong> es el costo a sí mismo; un <strong>∞</strong> significa "todavía no sé cómo llegar".</li>
<li>Una celda <strong class="hl">resaltada en azul</strong> es un valor que <strong>cambió (mejoró) en esa ronda</strong>. El punto azul que viaja por los enlaces es un router mandándole su vector a los vecinos.</li>
</ul>

<p><strong>Cómo avanza (Bellman-Ford):</strong> en cada ronda, cada router recibe los vectores de sus vecinos y recalcula cada destino con <span class="formula">D<sub>v</sub>(dest) = min<sub>w</sub> [ c(v,w) + D<sub>w</sub>(dest) ]</span>. Es decir, "el mínimo, probando cada vecino <em>w</em>, de <em>(lo que me cuesta llegar a w)</em> + <em>(lo que w dice que le cuesta llegar al destino)</em>". Si el resultado <strong>cambia</strong>, para mejor o para peor, lo actualiza y vuelve a avisarle a sus vecinos. Es <strong>iterativo, asincrónico y distribuido</strong>, y <strong>converge</strong> cuando una ronda entera no cambia ninguna celda. Es el motor de <strong>RIP</strong>.</p>

<p>Fijate en el caso estrella: x cree que llegar a z le cuesta <strong>7</strong> (su enlace directo). Pero cuando y le cuenta que <em>él</em> llega a z por solo <strong>1</strong>, x descubre el atajo x→y→z = 2+1 = <strong>3</strong>, que es &lt; 7 y por eso pisa el 7. Esa es, en una celda, toda la idea del distance-vector.</p>`,
      },
      {
        title: 'Distance-Vector: cuando cae un enlace (count-to-infinity)',
        refs: REFS['red-control'].dv,
        widget: 'dv-detail',
        html: `
<p><strong>"Las buenas noticias viajan rápido; las malas, lento."</strong> Si un enlace <strong>mejora</strong>, la novedad se propaga en pocos intercambios: alguien descubre un camino más barato, avisa, y en una o dos rondas se enteró todo el mundo. Pero si un enlace <strong>se cae</strong>, puede arrancar el <strong>count-to-infinity</strong>.</p>
<h4>Por qué pasa</h4>
<p>La raíz del problema es que en distance-vector <strong>un router sabe el COSTO pero no el CAMINO</strong>. Cuando <em>y</em> le dice a <em>x</em> "yo llego a <em>z</em> con costo 5", <em>x</em> <strong>no tiene forma de saber si ese camino pasa por él mismo</strong>.</p>
<p>Entonces, cuando se cae el enlace hacia <em>z</em>:</p>
<ol>
<li><em>x</em> pierde su ruta directa, pero ve que <strong>su vecino <em>y</em> dice tener una ruta a <em>z</em></strong>, sin saber que <strong>esa ruta pasaba por el propio <em>x</em></strong>.</li>
<li><em>x</em> la adopta y anuncia un costo un poco mayor.</li>
<li><em>y</em> ve el anuncio de <em>x</em>, actualiza <strong>su</strong> costo hacia arriba, y se lo informa a <em>x</em>.</li>
<li>Los dos se van pasando la pelota, <strong>subiendo de a uno</strong>, en una especie de bucle de ruteo que se resuelve <strong>lentísimo</strong>.</li>
</ol>
<p>Se lo llama "cuenta hasta el infinito" porque, sin un tope, seguiría incrementando indefinidamente. La solución práctica es <strong>definir un valor que signifique "infinito"</strong>: en <strong>RIP es 16</strong>, y por eso RIP no puede tener caminos de más de 15 saltos. El tope existe para que la cuenta <strong>termine rápido</strong>.</p>
<h4>Las mitigaciones</h4>
<ul>
<li><strong>Split horizon</strong>, no anunciarle una ruta al vecino <strong>por el cual</strong> vas hacia ese destino.</li>
<li><strong>Poisoned reverse</strong>: una versión más fuerte: si ruteo hacia <em>x</em> <strong>a través tuyo</strong>, te anuncio explícitamente que <strong>mi distancia a <em>x</em> es ∞</strong>. Así el vecino <strong>nunca</strong> va a intentar mandarme tráfico de vuelta hacia ese destino.</li>
</ul>
<span class="warn"><strong>El límite que se pregunta</strong>: el poisoned reverse <strong>resuelve los bucles de 2 nodos</strong>, pero <strong>NO los de 3 o más</strong>. Con tres routers, el "envenenamiento" no alcanza para cubrir todas las combinaciones: siempre queda un camino indirecto por el que la información falsa vuelve a circular. <strong>El count-to-infinity es un problema estructural de distance-vector</strong>, no un bug que se pueda parchear del todo.</span>
<p><strong>Cómo lo resuelven los demás</strong>: <strong>link-state</strong> (OSPF) directamente no lo tiene, porque cada router conoce la <strong>topología completa</strong> y ve por dónde pasa cada camino. Y <strong>BGP</strong> lo evita porque es <strong>path-vector</strong>: anuncia el <strong>AS-PATH completo</strong>, así que un AS que ve <strong>su propio ASN</strong> en el camino sabe al instante que sería un bucle y <strong>descarta la ruta</strong>. Es exactamente la información que a DV le falta.</p>`,
      },
      {
        title: 'Sistemas Autónomos: intra vs inter',
        refs: REFS['red-control'].as,
        html: `
<p>Todo lo visto hasta acá (Dijkstra, Bellman-Ford) asume una red <strong>plana</strong>: todos los routers corriendo el mismo algoritmo y conociéndose entre sí. En Internet eso <strong>es imposible</strong>, por <strong>dos razones distintas</strong> que conviene nombrar separadas:</p>
<ul>
<li><strong>Escala</strong>: hay <em>cientos de millones</em> de routers. Ningún link-state podría floodear semejante topología, ninguna tabla la guardaría y ningún Dijkstra la calcularía. Además el tráfico de ruteo solo <strong>ahogaría</strong> los enlaces.</li>
<li><strong>Autonomía administrativa</strong>: cada organización quiere <strong>controlar su propia red</strong>, decidir sus métricas, y sobre todo <strong>no publicar su topología interna</strong> ni dejar que un tercero decida cómo se rutea adentro suyo.</li>
</ul>
<p>La solución es <strong>jerarquía</strong>: Internet se organiza en <strong>Sistemas Autónomos (AS)</strong>. Conjuntos de routers bajo una <strong>misma administración técnica</strong>, identificados por un número global único (<strong>ASN</strong>) que asignan los registros regionales, igual que las IP. Un ISP, una universidad grande o Google son cada uno uno o varios AS.</p>
<p>Y con eso el problema de ruteo <strong>se parte en dos</strong>, con protocolos de naturaleza completamente distinta:</p>
<ul>
<li><strong>Intra-AS (IGP)</strong>: cómo se rutea <strong>dentro</strong> de un AS. El objetivo es <strong>puramente técnico</strong>: minimizar el costo, optimizar performance. Como hay un solo dueño, se puede confiar en todos y compartir la topología completa. Protocolos: <strong>OSPF</strong>, RIP, IS-IS.</li>
<li><strong>Inter-AS (EGP)</strong>: cómo se rutea <strong>entre</strong> ASes. Acá el objetivo <strong>no es el camino más corto</strong>: manda la <strong>política y el dinero</strong> (quién le paga tránsito a quién, con quién hay acuerdo de peering). Además hay que asumir que el otro AS <strong>no es de confianza</strong> y no te va a mostrar su interior. El protocolo, único y de facto: <strong>BGP</strong>.</li>
</ul>
<span class="tip">La frase que resume todo: <strong>adentro se optimiza performance, afuera se optimiza política</strong>. Por eso OSPF elige por costo y BGP elige por local-preference antes que por longitud del AS-PATH. Y por eso un AS <strong>anuncia rutas, no su topología</strong>: le dice al vecino "por acá se llega", no "así estoy armado adentro".</span>`,
      },
      {
        title: 'OSPF (link-state): LSAs y jerarquía de áreas',
        refs: REFS['red-control'].ospf,
        widget: 'ospf-detail',
        html: `
<p><strong>OSPF</strong> es el IGP <strong>link-state</strong>: cada router difunde sus enlaces en un <strong>LSA</strong> por <strong>flooding confiable</strong> a todo el área, y corre <strong>Dijkstra</strong> sobre el mapa completo. Costos configurables (1 en todos = mínimo de saltos; o inversos a la banda).</p>
<p><strong>La tabla de OSPF es la LSDB (Link-State Database)</strong>: el panel del diagrama. A diferencia de RIP (que se pasa <em>distancias ya calculadas</em>), OSPF se pasa <strong>el mapa crudo</strong>: cada <strong>LSA</strong> es una fila que dice "el router X está conectado a estos vecinos con estos costos". El flooding hace que <strong>los 6 routers terminen con la MISMA LSDB</strong>. Recién ahí cada uno corre <strong>Dijkstra</strong> localmente sobre ese mapa y arma <em>su</em> tabla de forwarding (destino → próximo salto). El pipeline completo es: <span class="formula">LSA → flooding → LSDB idéntica en todos → Dijkstra → tabla de forwarding</span>.</p>
<span class="tip">Por eso en OSPF un router que <strong>calcula mal</strong> solo arruina su propia tabla (cada uno calcula solo, con el mapa compartido), mientras que en RIP/DV ese error se <strong>propaga</strong> por los vectores. Ojo: si <strong>anuncia un costo falso</strong> de sus enlaces, el flooding lo lleva a todos y todos calculan con él. El precio de OSPF: manda más mensajes y guarda más estado (toda la LSDB).</span>
<p>Extras industriales: <strong>autenticación</strong> de LSAs (que un router pirata no inyecte rutas), <strong>ECMP</strong> (caminos de igual costo repartidos) y <strong>jerarquía en áreas</strong>: áreas que corren su propio link-state, interconectadas por un <strong>backbone (área 0)</strong> a través de <em>area border routers</em>, así el flooding y el cálculo quedan contenidos por área y OSPF escala a ASes enormes.</p>`,
      },
      {
        title: 'RIP (distance-vector): la tabla de ruteo',
        refs: REFS['red-control'].rip,
        widget: 'rip-detail',
        html: `
<p><strong>RIP</strong> es el IGP <strong>distance-vector</strong> histórico: uno de los primeros protocolos de ruteo de Internet, y hoy sobre todo un caso de estudio.</p>
<h4>La métrica: saltos</h4>
<p>RIP mide el costo en <strong>número de saltos (hops)</strong>: cada enlace vale <strong>1</strong>, sin importar su velocidad. Eso lo hace <strong>simplísimo</strong> pero también <strong>tosco</strong>: un camino de 2 saltos por enlaces de 1 Mbps le gana a uno de 3 saltos por fibra de 10 Gbps. No distingue calidad, solo cantidad.</p>
<p>El máximo es <strong>15 saltos</strong>, y <strong>16 significa infinito</strong> (destino inalcanzable). Ese tope cumple <strong>dos funciones a la vez</strong>: le pone un techo al <strong>count-to-infinity</strong> (la cuenta termina en 16 en vez de seguir para siempre) y, como efecto colateral, <strong>limita a RIP a redes chicas</strong>: si tu red tiene caminos de más de 15 saltos, RIP directamente no sirve.</p>
<h4>Cómo funciona</h4>
<ul>
<li>Los vecinos intercambian sus <strong>vectores de distancia</strong> cada <strong>~30 segundos</strong> (los <em>RIP advertisements</em>), y también ante cambios.</li>
<li>Cada anuncio lista hasta 25 subredes destino con su distancia.</li>
<li>Al recibir un vector, el router le <strong>suma 1</strong> (el salto hasta ese vecino) y se queda con la mejor opción para cada destino.</li>
<li>Si un vecino <strong>deja de anunciar durante ~180 s</strong>, se lo considera caído y sus rutas se marcan inalcanzables.</li>
</ul>
<p>Su <strong>tabla de ruteo</strong> tiene el formato que muestra el diagrama: <strong>(subred destino, próximo router, número de saltos)</strong>. Fijate que el router <strong>no guarda el camino completo</strong>: solo <em>a quién entregárselo</em> y <em>cuánto cuesta</em>: eso es exactamente la esencia de distance-vector, y la razón de todos sus problemas de bucles.</p>
<p>Detalle curioso: RIP se implementa como un <strong>proceso de nivel de aplicación</strong> (<em>routed</em>) que corre sobre <strong>UDP puerto 520</strong>. Un protocolo de ruteo viajando encima del transporte que él mismo hace posible.</p>
<span class="tip"><strong>RIP vs OSPF</strong>, la comparación que cierra: RIP es <strong>distance-vector</strong>, métrica de <strong>saltos</strong>, converge <strong>lento</strong>, tope de 15 y <strong>configuración trivial</strong>. OSPF es <strong>link-state</strong>, con <strong>costos configurables</strong>, converge <strong>rápido</strong>, escala con <strong>áreas</strong> y trae autenticación y ECMP. Por eso hoy RIP es más <strong>pieza de museo y herramienta didáctica</strong> que una elección de diseño real, pero es el ejemplo más limpio de distance-vector funcionando.</span>`,
      },
      {
        title: 'BGP: el pegamento de Internet',
        refs: REFS['red-control'].bgp,
        widget: 'bgp-detail',
        html: `
<p>El inter-AS de facto, sobre <strong>TCP/179</strong>. <strong>eBGP</strong> (entre ASes) aprende prefijos externos; <strong>iBGP</strong> (dentro del AS) los distribuye. Anuncia <strong>prefijos con atributos</strong>:</p>
<ul>
<li><strong>AS-PATH</strong>: lista de ASes atravesados. Detecta loops (¿mi ASN ya figura? descarto) y métrica gruesa.</li>
<li><strong>NEXT-HOP</strong>: la IP de entrada al primer AS del camino. El ancla con el ruteo intra-AS.</li>
</ul>
<p><strong>Selección de ruta (el orden se pregunta)</strong>: 1) <strong>local preference</strong> (política del administrador. Pisa todo), 2) <strong>AS-PATH más corto</strong>, 3) <strong>hot-potato</strong> (NEXT-HOP más cercano según MI IGP: "sacate el paquete de encima ya"), 4) desempate por identificadores.</p>
<p><strong>Cómo leer la tabla de rutas del diagrama</strong>: son las rutas candidatas que AS1 tiene hacia 138.16/16, una por fila:</p>
<ul>
<li><strong>vía</strong>: por cuál <em>AS vecino</em> se va la ruta (AS2 o AS3). Es el primer ASN del AS-PATH.</li>
<li><strong>AS-PATH</strong>: la secuencia de ASes hasta el destino. Acá las dos rutas miden 2 ASes → <strong>empatan</strong>, y por eso la decisión baja al hot-potato.</li>
<li><strong>egress</strong>: el <em>router de salida de MI propio AS</em> (1a o 1b). El punto por donde el paquete abandona AS1 rumbo a ese vecino. "Egress" = punto de egreso/salida.</li>
<li><strong>IGP</strong>: el <em>costo intradominio</em> (el que calcula mi propio <strong>IGP</strong>: OSPF/RIP) para llegar desde el host hasta ese router de egreso. Es exactamente lo que mira la papa caliente: <strong>gana el egress con IGP más bajo</strong> (1b, costo 4, contra 1a con 10).</li>
</ul>
<span class="tip"><strong>IGP</strong> = <em>Interior Gateway Protocol</em>, el protocolo de ruteo <em>dentro</em> del AS (OSPF, RIP). Como columna, "IGP" es abreviatura de "costo según el IGP". No confundir con BGP, que es el protocolo <em>entre</em> ASes (EGP).</span>
<p><strong>Políticas comerciales</strong>: relaciones cliente-proveedor (se paga tránsito) o peers (gratis entre sí). Regla: un AS anuncia a proveedores/peers <strong>solo las rutas de sus clientes</strong>. Nunca rutas de un proveedor hacia otro (sería tránsito gratis). Consecuencia: a veces el camino físico corto no se usa porque comercialmente no existe.</p>
<p><strong>IP anycast</strong>: la misma IP anunciada desde muchos puntos; BGP te lleva al "más cercano". Así funcionan los root servers de DNS y las CDNs.</p>`,
      },
      {
        title: 'BGP: propagación del prefijo y AS-PATH',
        refs: REFS['red-control'].bgpPath,
        widget: 'bgppropag-detail',
        html: `
<p>Cómo un prefijo <strong>se propaga</strong> por Internet. La mecánica es simple y todo gira alrededor de un atributo: el <strong>AS-PATH</strong>.</p>
<h4>El AS-PATH crece en cada frontera</h4>
<p>El AS <strong>dueño</strong> del prefijo lo anuncia a sus vecinos. En cada frontera (<strong>eBGP</strong>), el AS que <strong>reanuncia</strong> la ruta <strong>prepende su propio ASN</strong> al AS-PATH. Así el camino va creciendo: <code>[AS4]</code> → <code>[AS3 AS4]</code> → <code>[AS2 AS3 AS4]</code>. Leído de izquierda a derecha, el AS-PATH es <strong>la lista completa de ASes por los que pasó el anuncio</strong>, del más cercano al origen.</p>
<span class="warn">Distinguí bien las dos direcciones, que se confunden: los <strong>anuncios</strong> viajan <em>desde</em> el dueño del prefijo <em>hacia</em> el resto; el <strong>tráfico</strong> después viaja <strong>en sentido contrario</strong>, siguiendo el camino que los anuncios dejaron marcado. Anunciar un prefijo es decir "<strong>por acá se llega hasta mí</strong>".</span>
<h4>Para qué sirve el AS-PATH</h4>
<ul>
<li><strong>Detección de bucles</strong>: es su función principal. Si un AS recibe una ruta y <strong>ve su propio ASN</strong> en el path, sabe que aceptarla crearía un bucle y la <strong>descarta al instante</strong>. Esto es lo que hace a BGP un <strong>path-vector</strong> y no un simple distance-vector: como conoce <em>el camino completo</em> y no solo una distancia, <strong>no sufre count-to-infinity</strong>. El TTL de IP igual hace falta: mientras BGP converge puede haber bucles pasajeros.</li>
<li><strong>Métrica de desempate</strong>: menos ASes ≈ mejor, aunque es una medida <strong>gruesa</strong>: un AS puede ser una universidad chica o un operador continental, y en el AS-PATH ambos <strong>cuentan 1</strong>. Por eso el AS-PATH más corto <strong>no significa el camino físicamente más corto ni el más rápido</strong>.</li>
</ul>
<p>De hecho, un AS puede hacer <strong>AS-PATH prepending</strong>: repetir su propio ASN varias veces para que su ruta <strong>parezca más larga</strong> y así <strong>desalentar</strong> el tráfico entrante por ese enlace. Es ingeniería de tráfico hecha "mintiendo" sobre la métrica.</p>
<h4>El orden de selección de ruta</h4>
<p>Cuando a un AS le llegan <strong>varias rutas al mismo prefijo</strong>, decide en este orden (y se pregunta así):</p>
<ol>
<li><strong>Local-preference más alta</strong>: la <strong>política</strong> del administrador. <strong>Pisa todo lo demás</strong>: acá se codifica "prefiero mandar por mi cliente antes que por mi proveedor, porque me cobra".</li>
<li><strong>AS-PATH más corto</strong>: recién si empatan en política.</li>
<li><strong>Hot-potato</strong>: el <strong>NEXT-HOP más cercano según MI propio IGP</strong>: sacar el paquete de mi red lo antes posible.</li>
<li><strong>Desempate por identificadores</strong> (menor router-id).</li>
</ol>
<span class="tip">Que la <strong>local-preference esté PRIMERA</strong> es la idea central de BGP: <strong>la política manda sobre la eficiencia</strong>. BGP no busca el camino más corto: busca el camino que <strong>conviene comercialmente</strong>. Todo el resto del algoritmo solo se ejecuta cuando la política no alcanzó para decidir.</span>`,
      },
      {
        title: 'ICMP y traceroute',
        refs: REFS['red-control'].icmp,
        widget: 'traceroute-detail',
        html: `
<p><strong>ICMP</strong> es el protocolo de <strong>control y reporte de errores</strong> de la capa de red. IP es <em>best-effort</em> y descarta paquetes en silencio; ICMP es el mecanismo para que alguien pueda <strong>avisar que algo salió mal</strong>.</p>
<p><strong>Dónde vive</strong>: la pregunta capciosa: los mensajes ICMP viajan <strong>DENTRO de datagramas IP</strong> (campo <em>protocol</em> = <strong>1</strong>), o sea que <em>arquitectónicamente</em> van encima de IP como si fueran carga útil… pero <strong>funcionalmente son parte de la capa de red</strong>, no de aplicación. Se lo suele describir como que está "justo encima de IP pero pertenece a la capa 3".</p>
<p>Cada mensaje lleva un <strong>tipo</strong> y un <strong>código</strong>, y (clave) <strong>una copia del header IP y los primeros 8 bytes del datagrama que causó el error</strong>, para que el emisor pueda identificar <em>de qué</em> paquete le están hablando.</p>
<h4>Los mensajes que hay que saber</h4>
<ul>
<li><strong>Echo request / reply</strong> (tipos <strong>8 / 0</strong>): son <code>ping</code>. Es el par más conocido de los que <strong>no reportan un error</strong>: sirve para probar alcanzabilidad y medir RTT.</li>
<li><strong>Destination Unreachable</strong> (tipo <strong>3</strong>), con distintos <em>códigos</em>: red inalcanzable, host inalcanzable, protocolo inalcanzable y <strong>puerto inalcanzable</strong>. Este último lo genera <strong>el host destino</strong> cuando llega un <strong>UDP a un puerto sin proceso escuchando</strong>: es exactamente lo que aprovecha traceroute para saber que llegó al final.</li>
<li><strong>Time Exceeded</strong> (tipo <strong>11</strong>): lo manda un <strong>router</strong> cuando el <strong>TTL llega a 0</strong>. Es la base de traceroute.</li>
</ul>
<h4>Cómo funciona traceroute</h4>
<p>Es un truco elegante sobre el TTL: se manda una serie de paquetes con <strong>TTL creciente</strong>. El de <strong>TTL=1</strong> muere en el <strong>primer router</strong>, que devuelve un <strong>Time Exceeded</strong> revelando su IP. El de <strong>TTL=2</strong> muere en el segundo, y así. Cuando el paquete <strong>por fin llega al destino</strong>, ya no hay Time Exceeded: el destino responde <strong>Port Unreachable</strong> (porque el paquete iba a un puerto UDP alto y raro, elegido justamente para que no haya nadie escuchando), y ahí traceroute sabe que terminó.</p>
<span class="warn">Por qué a veces traceroute muestra <strong>asteriscos</strong>: muchos routers <strong>no responden ICMP</strong> (por política o por rate-limiting), y muchos firewalls lo bloquean. Un <code>* * *</code> <strong>no significa</strong> que el paquete no pasó por ahí: significa que ese salto no quiso contestar. Lo mismo con <code>ping</code>: que no responda no prueba que el host esté caído.</span>
<p><strong>ICMPv6</strong> es bastante más que un reemplazo: además de los mensajes de error, absorbe funciones que en IPv4 estaban afuera. <strong>Neighbor Discovery</strong>, que <strong>reemplaza a ARP</strong>, y <strong>Packet Too Big</strong>, necesario porque <strong>IPv6 no fragmenta en los routers</strong> y el origen tiene que descubrir el MTU del camino (<em>Path MTU Discovery</em>).</p>`,
      },
      {
        title: 'SDN: el control plane centralizado',
        refs: REFS['red-control'].sdn,
        widget: 'sdn-detail',
        html: `
<h4>La idea</h4>
<p>En el ruteo tradicional, cada router <strong>calcula solo</strong> y los routers <strong>negocian entre sí</strong> (OSPF, BGP): el control está <strong>distribuido y embebido</strong> en cada equipo. <strong>SDN</strong> invierte eso: la lógica de control <strong>sale de los routers</strong> y se concentra en un <strong>controlador con vista global</strong>. Los equipos quedan reducidos a <strong>"cajas tontas" que solo hacen forwarding</strong> según las reglas que les instalan.</p>
<p><strong>Ojo con "centralizado"</strong>: es <strong>lógicamente</strong> centralizado pero <strong>físicamente replicado</strong>. Si fuera una sola máquina sería un punto único de falla inaceptable.</p>
<p>Las <strong>tres motivaciones</strong>: gestión más simple (configurás <em>la red</em>, no equipo por equipo), poder <strong>programar</strong> el comportamiento con software, y romper con los equipos propietarios y cerrados de cada fabricante.</p>
<h4>Los tres pisos</h4>
<ul>
<li><strong>Southbound (OpenFlow)</strong>: la interfaz entre el controlador y los switches. <em>Del switch al controlador</em>: <strong>packet-in</strong> (llegó algo que <strong>no matcheó ninguna regla</strong> → "¿qué hago con esto?") y <strong>port-status</strong> (se cayó un enlace). <em>Del controlador al switch</em>: <strong>flow-mod</strong> ("instalá esta regla en tu tabla").</li>
<li><strong>Capa de estado</strong>: el controlador mantiene la <strong>foto completa</strong>: topología, estado de los enlaces, tablas instaladas, estadísticas de tráfico. Es la "base de datos" sobre la que razona todo lo demás.</li>
<li><strong>Northbound</strong>: la API que el controlador le ofrece a las <strong>aplicaciones de red</strong>. Y acá está lo conceptualmente fuerte: <strong>el ruteo pasa a ser una APP</strong>. Dijkstra deja de ser "lo que hace el router" y se convierte en <strong>un programa</strong> que corre sobre la API: igual que una app de firewall, de balanceo de carga o de ingeniería de tráfico.</li>
</ul>
<h4>Ejemplo punta a punta</h4>
<ol>
<li>Se <strong>cae un enlace</strong>.</li>
<li>El switch avisa con un <strong>port-status</strong>.</li>
<li>El controlador <strong>actualiza su topología</strong>.</li>
<li>La <strong>app de ruteo recalcula</strong> los caminos con la foto completa.</li>
<li>El controlador manda <strong>flow-mods</strong> a los switches afectados.</li>
</ol>
<p>Lo que en el modelo tradicional requiere que <strong>mil routers floodeen LSAs y negocien</strong> hasta converger, acá lo hace <strong>un programa que ya tiene toda la información</strong>.</p>
<span class="tip">La conexión con el resto del capítulo: SDN es la <strong>separación data plane / control plane llevada al extremo</strong>. El cálculo de rutas que hacía el procesador de ruteo <em>adentro</em> del router se muda <strong>afuera del equipo</strong>, al controlador. Y el <strong>generalized forwarding</strong> (match + action) es justamente el modelo de datos que hace posible que la misma caja sea router, switch, firewall o NAT según las reglas que le instalen.</span>
<p><strong>En la práctica (TP2)</strong>: <strong>mininet</strong> emula una red completa (hosts, switches OpenFlow y enlaces) dentro de una sola máquina, y <strong>POX</strong> es un controlador SDN escrito en Python. Con los dos se programa en una tarde lo que en una red real llevaría hardware: el controlador recibe los <em>packet-in</em> de los switches emulados e instala reglas con <em>flow-mod</em>, exactamente el ciclo del diagrama.</p>
<p><strong>Controladores</strong> reales: <strong>OpenDaylight</strong> y <strong>ONOS</strong>. <strong>Las tensiones</strong>, que conviene mencionar: el controlador es un <strong>punto crítico</strong> (hay que replicarlo, y ahí aparecen los problemas de consistencia entre réplicas), la <strong>latencia del lazo</strong> switch↔controlador importa (por eso lo que se puede se resuelve con reglas preinstaladas y no consultando cada vez), y a mayor escala hay que <strong>federar varios controladores</strong>. Con lo que reaparece, en otro nivel, el problema distribuido que se quería evitar.</p>`,
      },
      {
        title: 'Gestión de red: SNMP/MIB y NETCONF/YANG (§5.7)',
        refs: REFS['red-control'].management,
        html: `
<p>Una red de una organización tiene cientos o miles de equipos, enlaces y protocolos interactuando. La <strong>gestión de red</strong> es todo lo que permite <strong>monitorear, probar, consultar, configurar, analizar, evaluar y controlar</strong> esos recursos para cumplir los requisitos de rendimiento y calidad de servicio a un costo razonable.</p>
<h4>Los componentes (Fig. 5.20)</h4>
<ul>
<li><strong>Servidor de gestión</strong> (managing server): una aplicación, con humanos en el circuito, que corre en un centro de operaciones de red (<strong>NOC</strong>). Recolecta, procesa y analiza la información, y desde ahí se configura y controla todo. Guarda su propia copia de los datos de cada equipo y de la red completa (por ejemplo, la topología).</li>
<li><strong>Dispositivo gestionado</strong>: router, switch, host, middlebox, módem… cualquier equipo con componentes y parámetros configurables.</li>
<li><strong>Datos</strong> del dispositivo, de tres tipos:
<ul>
<li><strong>de configuración</strong>: lo que el administrador fija a mano (la IP de una interfaz, su velocidad);</li>
<li><strong>operacionales</strong>: lo que el equipo aprende mientras funciona (la lista de vecinos OSPF);</li>
<li><strong>estadísticas</strong>: contadores e indicadores (paquetes descartados en una interfaz, velocidad del ventilador).</li>
</ul></li>
<li><strong>Agente</strong>: un proceso en el dispositivo que se comunica con el servidor y ejecuta acciones locales bajo sus órdenes.</li>
<li><strong>Protocolo de gestión</strong>: el que corre entre el servidor y los agentes. Ojo con la sutileza que marca el libro: el protocolo <strong>no gestiona la red</strong> por sí mismo; da las herramientas para que el administrador la gestione.</li>
</ul>
<h4>Tres formas de gestionar</h4>
<ul>
<li><strong>CLI</strong>: comandos directos en el equipo, por consola, Telnet o SSH. Son específicos de cada fabricante, propensos a errores y difíciles de automatizar a gran escala. (La página web de configuración del router de tu casa es la versión amigable de esto, y tampoco escala.)</li>
<li><strong>SNMP/MIB</strong>: consultar o modificar los objetos de la <strong>MIB</strong> del equipo con <strong>SNMP</strong>. En la práctica se usa sobre todo para <strong>monitorear</strong>, y para configurar se termina usando CLI. Las dos gestionan los equipos <strong>de a uno</strong>.</li>
<li><strong>NETCONF/YANG</strong>: el enfoque moderno, con una visión <strong>de toda la red</strong> y foco en la <strong>configuración</strong>: restricciones de correctitud y operaciones <strong>atómicas</strong> sobre varios equipos a la vez.</li>
</ul>
<h4>SNMP y la MIB</h4>
<p><strong>SNMPv3</strong> es un protocolo de <strong>capa de aplicación</strong> que va casi siempre sobre <strong>UDP</strong>. Se usa de dos maneras: en modo <strong>pedido–respuesta</strong> (el servidor consulta o modifica objetos de la MIB) y con <strong>traps</strong>, mensajes que el agente manda <strong>por su cuenta</strong> ante un evento excepcional (un enlace que se cae, un reinicio, una falla de autenticación). Los tipos de PDU (Tabla 5.2):</p>
<ul>
<li><strong>GetRequest</strong>, <strong>GetNextRequest</strong> (recorrer una lista o tabla), <strong>GetBulkRequest</strong> (un bloque grande de una vez): del servidor al agente, para leer valores.</li>
<li><strong>SetRequest</strong>: del servidor al agente, para escribir valores.</li>
<li><strong>InformRequest</strong>: de un servidor de gestión a otro.</li>
<li><strong>Response</strong>: la respuesta a cualquiera de los pedidos.</li>
<li><strong>SNMPv2-Trap</strong>: del agente al servidor, sin que nadie lo pida, y no requiere respuesta.</li>
</ul>
<p>Como va sobre UDP, puede perderse el pedido o la respuesta. El campo <strong>Request ID</strong> permite detectarlo, pero el estándar <strong>no define</strong> cómo retransmitir: solo pide que el servidor actúe "de forma responsable". SNMPv3 es básicamente SNMPv2 con <strong>seguridad y administración</strong>; la falta de seguridad en las versiones anteriores es la razón por la que SNMP se usó casi solo para monitorear y casi nunca con SetRequest.</p>
<p>La <strong>MIB</strong> es la colección de <strong>objetos</strong> que describen el estado de un equipo: contadores (datagramas IP descartados por errores en el header), estado (si un equipo funciona bien), información de protocolos. Se definen con el lenguaje <strong>SMI</strong> y se agrupan en <strong>módulos MIB</strong>; hay más de 400 en RFCs más los privados de cada fabricante. Ejemplo del libro: <code>ipSystemStatsInDelivers</code>, un contador de 32 bits de solo lectura con la cantidad de datagramas IP entregados a la capa de arriba.</p>
<h4>NETCONF y YANG</h4>
<ul>
<li><strong>YANG</strong> es un <strong>lenguaje de modelado de datos</strong>: describe la configuración y los datos operacionales, incluyendo restricciones.</li>
<li><strong>NETCONF</strong> es el <strong>protocolo</strong> que transporta las acciones y datos compatibles con YANG. Usa <strong>RPC</strong> con mensajes en <strong>XML</strong>, sobre una sesión segura y orientada a conexión (<strong>TLS sobre TCP</strong>). Una sesión: el servidor abre la conexión, intercambian <code>&lt;hello&gt;</code> con sus capacidades, siguen pares <code>&lt;rpc&gt;</code>/<code>&lt;rpc-reply&gt;</code> para leer y modificar configuraciones, el equipo puede mandar <code>&lt;notification&gt;</code>, y se cierra con <code>&lt;close-session&gt;</code>.</li>
</ul>
<span class="tip">La comparación que se pregunta: <strong>SNMP</strong> va sobre <strong>UDP</strong>, es bueno para <strong>monitorear</strong> y trabaja <strong>equipo por equipo</strong>. <strong>NETCONF</strong> va sobre <strong>TLS/TCP</strong>, apunta a <strong>configurar</strong> y ofrece operaciones <strong>atómicas sobre varios equipos</strong>. Y la conexión con SDN: el controlador centralizado es, entre otras cosas, una forma moderna de hacer gestión de red (OpenDaylight habla NETCONF/YANG).</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'enlace',
    title: 'Capa de Enlace',
    short: 'Enlace',
    icon: '🔗',
    color: '#a78bfa',
    layerTag: 'Bloque 5 · Cap. 6',
    tagline: 'Errores, acceso múltiple, MAC/ARP, Ethernet, switches, VLANs, MPLS.',
    topics: [
      {
        title: 'Servicios y dónde vive la capa',
        refs: REFS.enlace.services,
        html: `
<p>La capa de enlace mueve un datagrama entre <strong>dos nodos físicamente adyacentes</strong> (unidos por un mismo enlace), encapsulándolo en una <strong>trama</strong>. Su unidad es la trama; su alcance, <strong>un solo salto</strong>.</p>
<p><strong>Los servicios que puede ofrecer</strong> (no todos los protocolos ofrecen todos):</p>
<ul>
<li><strong>Framing</strong>: delimitar dónde empieza y termina cada trama dentro del chorro de bits, y encapsular el datagrama con un header propio.</li>
<li><strong>Acceso al enlace (MAC)</strong>: coordinar quién transmite cuando el medio es <strong>compartido</strong>. En un enlace punto a punto es trivial; en uno broadcast es todo el problema del acceso múltiple.</li>
<li><strong>Entrega confiable</strong> (ACKs y retransmisiones <em>locales</em>): tiene sentido en enlaces con <strong>alta tasa de error</strong>. Típicamente los <strong>inalámbricos</strong>, donde conviene corregir ahí mismo en vez de esperar a que TCP se entere punta a punta. En fibra o cobre, donde los errores son rarísimos, <strong>casi no se usa</strong>: agregaría overhead para nada.</li>
<li><strong>Detección y corrección de errores</strong>: por interferencia y atenuación los bits se corrompen; el receptor lo detecta (CRC) y descarta, o directamente lo corrige (FEC).</li>
<li><strong>Control de flujo</strong> entre los dos extremos del enlace, y <strong>full-duplex / half-duplex</strong>.</li>
</ul>
<p><strong>Dónde se implementa</strong>: mayormente en la <strong>NIC</strong> (placa de red). Es una mezcla de <strong>hardware, firmware y software</strong>. La parte sensible al tiempo (framing, CRC, acceso al medio) va en silicio; la parte de gestión, en el driver del sistema operativo. Es la capa donde <strong>hardware y software se tocan</strong>.</p>
<span class="tip">La distinción que se pregunta: <strong>enlace es SALTO A SALTO; red es PUNTA A PUNTA</strong>. La analogía del libro: un viaje con tramos en auto, avión y tren. Cada <strong>tramo</strong> es un enlace con su propio protocolo y sus propias reglas, y el <strong>agente de viajes</strong> que armó el itinerario completo es la capa de red. Corolario: <strong>cada enlace del camino puede usar una tecnología distinta</strong> (Ethernet, WiFi, fibra) y el datagrama IP los atraviesa a todos sin cambiar.</span>`,
      },
      {
        title: 'Detección y corrección de errores',
        refs: REFS.enlace.errors,
        widget: 'crc-detail',
        html: `
<p>Los bits se corrompen por interferencia, atenuación y ruido. Hay <strong>tres técnicas</strong>, de menor a mayor potencia, y la clave es entender el <strong>compromiso</strong>: más bits de redundancia = más capacidad de detección, pero menos ancho de banda útil.</p>
<span class="warn">Ninguna es infalible: <strong>siempre puede haber errores no detectados</strong> (si el patrón de error transforma una palabra válida en otra válida). Se busca hacer esa probabilidad despreciable, no cero.</span>
<h4>1 · Paridad</h4>
<ul>
<li><strong>Un solo bit</strong>: se agrega un bit para que la cantidad total de unos sea par (o impar). Detecta cualquier cantidad <strong>impar</strong> de errores… pero <strong>se le escapan los pares</strong> (dos bits dados vuelta se cancelan). Muy débil, y las ráfagas suelen afectar varios bits juntos.</li>
<li><strong>Paridad bidimensional</strong>: los datos se acomodan en una matriz y se calcula paridad <strong>por fila y por columna</strong>. Lo interesante es que no solo <strong>detecta</strong> sino que <strong>CORRIGE un error simple</strong>: la fila con paridad mala y la columna con paridad mala <strong>se cruzan exactamente en el bit culpable</strong>, y basta con darlo vuelta. Es el germen de la idea de <strong>FEC</strong> (Forward Error Correction): corregir en el receptor <strong>sin pedir retransmisión</strong>. Valiosísimo cuando retransmitir es caro (enlaces satelitales, inalámbricos).</li>
</ul>
<h4>2 · Checksum</h4>
<p>Se suman las palabras de 16 bits en <strong>complemento a 1</strong> y se manda el complemento del resultado. Es <strong>barato de calcular en software</strong>, y por eso se usa en la <strong>capa de transporte</strong> (TCP/UDP), que corre en el host. Su debilidad: es <strong>flojo ante ráfagas</strong> de errores.</p>
<span class="tip">Por qué transporte usa checksum y enlace usa CRC: la capa de enlace vive en <strong>hardware dedicado</strong> (la NIC), donde un CRC sale prácticamente gratis; la de transporte vive en <strong>software</strong>, donde el CRC costaría CPU. Cada capa eligió <strong>lo que le convenía según dónde se implementa</strong>.</span>
<h4>3 · CRC (el estándar de la capa de enlace)</h4>
<p>Es <strong>mucho más potente</strong> y se implementa en hardware con unas pocas compuertas. La idea:</p>
<ul>
<li>Los bits de datos <strong>D</strong> se interpretan como los coeficientes de un <strong>polinomio</strong>.</li>
<li>Emisor y receptor acuerdan de antemano un <strong>generador G</strong> de <strong>r+1 bits</strong>.</li>
<li>El emisor calcula <strong>R</strong> (de r bits) tal que <span class="formula">D·2^r XOR R</span> sea <strong>exactamente divisible por G</strong>, y transmite eso: los datos con R pegado atrás.</li>
<li>Toda la aritmética es <strong>módulo 2</strong>: sumar y restar son lo mismo, y son simplemente <strong>XOR</strong> (sin acarreos). Por eso es tan barato en hardware.</li>
<li>El receptor divide lo recibido por G: si el <strong>resto es 0</strong>, está bien; si <strong>≠ 0</strong>, hubo error.</li>
</ul>
<p><strong>Su potencia</strong>: un CRC de r bits <strong>detecta TODA ráfaga de errores de longitud ≤ r</strong>, y las ráfagas son justamente el modo de falla típico de los enlaces reales. Ethernet usa <strong>CRC-32</strong> (r = 32), que detecta cualquier ráfaga de hasta 32 bits y falla en detectar el resto con probabilidad ínfima.</p>
<p><strong>Mini ejemplo</strong>: con <strong>D = 101110</strong> y <strong>G = 1001</strong> (r = 3) se obtiene <strong>R = 011</strong>, así que se transmite <code>101110<strong>011</strong></code>. El receptor divide por G, le da <strong>resto 0</strong> y acepta la trama.</p>`,
      },
      {
        title: 'Acceso múltiple: 3 familias',
        refs: REFS.enlace.access,
        widget: 'mac-detail',
        html: `
<p>En un canal <strong>broadcast/compartido</strong>, dos transmisiones simultáneas = <strong>colisión</strong>. El protocolo de acceso se coordina por el propio canal. Ideal: con M activos, R/M para cada uno, descentralizado.</p>
<ul>
<li><strong>Particionado</strong>: TDMA (slots) / FDMA (bandas). Justo a carga alta, <strong>desperdicia</strong> a carga baja.</li>
<li><strong>Aleatorio</strong>: <strong>slotted ALOHA</strong> (eficiencia máx <strong>1/e ≈ 37%</strong>; puro ≈ 18%) · <strong>CSMA</strong> (escuchar antes de hablar, pero el d_prop igual causa colisiones) · <strong>CSMA/CD</strong> (Ethernet clásica: escuchar MIENTRAS se habla, abortar al detectar colisión, <strong>backoff exponencial binario</strong>: K ∈ {0…2ⁿ−1}, con n hasta 10, × 512 tiempos de bit. Eficiencia <span class="formula">1/(1 + 5·d_prop/d_trans)</span>) · <strong>CSMA/CA</strong> (WiFi: evitar, no detectar).</li>
<li><strong>Por turnos</strong>: polling (maestro que invita, overhead y punto único de falla) / token passing (testigo que circula).</li>
</ul>
<p><strong>DOCSIS</strong> (cable) mezcla las tres: FDM bajada/subida + minislots asignados por el CMTS (reserva) + pedidos en ventanas de contención (aleatorio).</p>`,
      },
      {
        title: 'CSMA/CD: colisión y backoff en Ethernet',
        refs: REFS.enlace.csmacd,
        widget: 'csmacd-detail',
        html: `
<p><strong>CSMA/CD</strong> (Ethernet clásica de bus): <strong>escuchar antes de hablar</strong> (carrier sense) y <strong>escuchar MIENTRAS se habla</strong> (collision detection). Al detectar una colisión, <strong>abortar</strong> de inmediato (no desperdiciar el resto de la trama), mandar una señal de <strong>jam</strong> y reintentar.</p>
<p>¿Por qué igual hay colisiones si escuchan antes? Por el <strong>retardo de propagación</strong>: B puede empezar a transmitir antes de que le llegue la señal de que A ya estaba. Cuanto mayor el d_prop, peor.</p>
<p><strong>Backoff exponencial binario</strong>: tras la n-ésima colisión de esa trama, se elige K uniforme en <span class="formula">{0, 1, …, 2^min(n,10) − 1}</span> y se espera K·512 tiempos de bit. Más colisiones → esperas potencialmente más largas: el protocolo "siente" la carga. Tras 16 intentos, se abandona la trama.</p>
<p>Eficiencia asintótica: <span class="formula">1 / (1 + 5·d_prop/d_trans)</span>. Mejora con tramas grandes (d_trans grande) y redes cortas (d_prop chico). En wireless <strong>no se puede detectar</strong> mientras se transmite → WiFi usa CSMA/<strong>CA</strong> (avoidance).</p>`,
      },
      {
        title: 'MAC, ARP y el viaje fuera de la subred',
        refs: REFS.enlace.arp,
        widget: 'arp-detail',
        html: `
<p><strong>Dirección MAC</strong>: <strong>48 bits</strong>, <strong>plana</strong> (sin jerarquía), grabada en la <strong>NIC</strong> de fábrica, con unicidad global administrada por el <strong>IEEE</strong>. Sirve para entregar tramas <strong>dentro de un mismo enlace</strong>. La de broadcast es <code>FF:FF:FF:FF:FF:FF</code>.</p>
<span class="tip">La analogía que cierra el tema: <strong>IP = dirección postal</strong> (jerárquica, cambia si te mudás, es lo que permite <em>rutear</em>) · <strong>MAC = DNI</strong> (plana, fija, te identifica estés donde estés). Se necesitan <strong>las dos</strong>, y por eso hace falta algo que las traduzca: <strong>ARP</strong>.</span>

<h4>¿Por qué hacen falta las dos direcciones?</h4>
<p>Podría preguntarte por qué no alcanza con una sola. Con <strong>solo MAC</strong>: como son planas, un router debería tener una entrada por <em>cada</em> placa de red del mundo, no escala. Con <strong>solo IP</strong>: la NIC necesita un identificador que <strong>no dependa</strong> de en qué red está enchufada (si no, no podrías arrancar una máquina sin IP configurada, ni correr DHCP, ni tener protocolos de capa 2 que no sean IP). Las capas están <strong>desacopladas</strong> a propósito.</p>

<h4>ARP: traducir IP → MAC, solo en la subred local</h4>
<p><strong>ARP</strong> resuelve la MAC correspondiente a una IP <strong>de la misma subred</strong>. Funcionamiento:</p>
<ul>
<li>El host manda una <strong>ARP query en broadcast</strong> (destino <code>FF:FF:FF:FF:FF:FF</code>) preguntando "¿quién tiene la IP tal?". <strong>La reciben todos</strong> los de la subred.</li>
<li>Solo el dueño de esa IP contesta, con una <strong>ARP reply en unicast</strong> que lleva su MAC.</li>
<li>El resultado se guarda en la <strong>tabla ARP</strong> (caché) con un <strong>TTL</strong> de ~20 minutos, para no preguntar cada vez.</li>
</ul>
<p>Es <strong>plug-and-play</strong>: nadie configura nada, las tablas se arman solas y se vencen solas. Y vive justo en la <strong>costura entre capa 2 y capa 3</strong>: por eso a veces se lo llama "capa 2.5".</p>
<span class="warn"><strong>ARP NUNCA se usa para una IP fuera de tu subred.</strong> Si el destino está afuera, no preguntás por la MAC del destino final (nadie te contestaría: el broadcast no sale de la subred). Preguntás por la MAC de <strong>tu default gateway</strong>. Confundir esto es el error clásico.</span>

<h4>El viaje paso a paso: A → B en OTRA subred</h4>
<p>El recorrido completo, paso a paso. <strong>A</strong> (111.111.111.111) le manda a <strong>B</strong> (222.222.222.222), y en el medio está el router <strong>R</strong> con dos interfaces: <em>1</em> en la subred de A y <em>2</em> en la de B.</p>
<ol>
<li><strong>A decide si el destino es local</strong>: aplica su <strong>máscara de subred</strong> a la IP destino y la compara con su propia subred. No coinciden → <strong>el destino está afuera</strong> → hay que mandárselo al <strong>default gateway</strong>.</li>
<li><strong>A hace ARP por la IP del gateway</strong> (la interfaz 1 de R), <strong>no</strong> por la de B. Obtiene la MAC de R.</li>
<li><strong>A arma la trama</strong>, y acá está el punto fino: <strong>MAC destino = MAC del router</strong>, pero <strong>IP destino = la de B</strong> (la final). La trama va al router; el datagrama va a B.</li>
<li><strong>R recibe la trama</strong> porque lleva su MAC, la <strong>desencapsula</strong> y se queda con el datagrama IP.</li>
<li><strong>R consulta su tabla de reenvío</strong> con la IP de B → tiene que salir por la <strong>interfaz 2</strong>. Decrementa el <strong>TTL</strong> y recalcula el <strong>checksum del header</strong>.</li>
<li><strong>R hace ARP por la IP de B</strong> en la subred 2 (o ya la tiene cacheada) y obtiene la MAC de B.</li>
<li><strong>R arma una trama NUEVA</strong>: <strong>MAC origen = su interfaz 2</strong>, <strong>MAC destino = MAC de B</strong>. El datagrama IP de adentro <strong>es el mismo</strong>.</li>
<li><strong>B la recibe</strong>, desencapsula y entrega el datagrama a su capa de red.</li>
</ol>
<span class="tip"><strong>La conclusión que buscan escuchar</strong>: las direcciones <strong>MAC cambian en CADA salto</strong> (son de alcance local, identifican los extremos de <em>ese</em> enlace), mientras que las <strong>IP de origen y destino NO cambian nunca</strong> en todo el trayecto (salvo que haya NAT). Por eso se dice que <strong>enlace es salto a salto</strong> y <strong>red es punta a punta</strong>. Si te preguntan "¿cuántas tramas distintas hubo?": <strong>una por enlace</strong>. ¿Y datagramas? <strong>Uno solo</strong>, viajando adentro de cada una.</span>

<h4>Cuando el destino SÍ está en la subred</h4>
<p>Mucho más corto: A verifica con la máscara que B es local, hace <strong>ARP directamente por la IP de B</strong>, y arma <strong>una sola trama</strong> con la MAC de B. <strong>El router no participa</strong>.</p>

<h4>El lado oscuro de ARP</h4>
<p>ARP <strong>no tiene ninguna autenticación</strong>: cualquiera puede responder una query, o mandar respuestas <em>no solicitadas</em> (<strong>gratuitous ARP</strong>) que los demás guardan en su caché. De ahí sale el <strong>ARP spoofing / poisoning</strong>: el atacante envenena la tabla ARP de la víctima diciendo "la MAC del gateway soy yo", y todo el tráfico empieza a pasar por él → <strong>MITM</strong> en la LAN. En <strong>IPv6 no existe ARP</strong>: lo reemplaza <strong>Neighbor Discovery</strong>, que va sobre ICMPv6.</p>`,
      },
      {
        title: 'Ethernet',
        refs: REFS.enlace.ethernet,
        html: `
<p>La tecnología de LAN cableada que <strong>ganó</strong>: barata, simple y con un formato de trama que sobrevivió intacto 40 años mientras la velocidad se multiplicaba por 10.000.</p>
<h4>La trama, campo por campo</h4>
<ul>
<li><strong>Preámbulo</strong> (8 bytes): 7 bytes de <code>10101010</code> más uno de <code>10101011</code>. Sirve para <strong>sincronizar los relojes</strong> del emisor y el receptor: los relojes nunca son idénticos, y esa secuencia alternada le permite al receptor "engancharse" antes de que empiecen los datos de verdad. Los dos 1 finales avisan que arranca la trama.</li>
<li><strong>MAC destino</strong> (6) y <strong>MAC origen</strong> (6).</li>
<li><strong>Tipo</strong> (2): qué protocolo de capa superior viaja adentro: <code>0x0800</code> = IPv4, <code>0x0806</code> = ARP, <code>0x86DD</code> = IPv6. Es el equivalente en capa 2 del campo <em>protocol</em> de IP: <strong>el pegamento que permite desmultiplexar hacia arriba</strong>.</li>
<li><strong>Payload</strong> (46–1500): el máximo, <strong>1500 bytes, es el MTU de Ethernet</strong>, y de ahí sale toda la historia de la fragmentación IP. ¿Y el mínimo de 46? Si el datagrama es más chico, se <strong>rellena (padding)</strong>: el mínimo existe para que la trama dure lo suficiente como para que <strong>CSMA/CD pueda detectar una colisión</strong> antes de que el emisor termine de transmitir.</li>
<li><strong>CRC</strong> (4): CRC-32. Si no da, la trama <strong>se descarta</strong>.</li>
</ul>
<h4>El servicio que da</h4>
<p><strong>No confiable y sin conexión</strong>: no hay handshake previo y <strong>no hay ACKs</strong>. Si el CRC falla, la trama se descarta <strong>en silencio</strong>: el emisor ni se entera. Recuperar eso es problema de <strong>TCP</strong> más arriba (y si arriba hay UDP, el dato simplemente se perdió). Esa decisión es lo que la hace <strong>simple y barata</strong>.</p>
<h4>La evolución (y por qué desapareció CSMA/CD)</h4>
<ul>
<li><strong>Bus coaxil</strong>: todos colgados del mismo cable, un único <strong>dominio de colisión</strong> → hacía falta <strong>CSMA/CD</strong>.</li>
<li><strong>Hub</strong>: topología de estrella, pero el hub es un simple <strong>repetidor</strong> de capa 1. Retransmite los bits por todos los puertos. Sigue habiendo <strong>un solo dominio de colisión</strong>; solo cambió el cableado.</li>
<li><strong>Switch</strong>: cada puerto es un enlace <strong>dedicado y full-duplex</strong> con un solo host. Emisor y receptor pueden transmitir a la vez y <strong>ya no hay con quién colisionar</strong> → <strong>CSMA/CD dejó de ser necesario</strong>. Cada puerto es su propio dominio de colisión.</li>
</ul>
<span class="tip">Que las velocidades escalaran de <strong>10 Mbps a 100 Gbps manteniendo el mismo formato de trama</strong> es la razón de su longevidad: cambiás la capa física sin tocar nada de lo de arriba. Y ojo con la pregunta capciosa: <strong>en una LAN moderna con switches NO hay colisiones ni se usa CSMA/CD</strong>. Está en el estándar por compatibilidad histórica.</span>`,
      },
      {
        title: 'Switches de capa 2',
        refs: REFS.enlace.switches,
        widget: 'switch-detail',
        html: `
<p>Tres propiedades que lo definen: es <strong>transparente</strong> (los hosts no saben que existe, no tiene dirección propia ni nadie le manda tramas <em>a él</em>), <strong>plug-and-play</strong> (no se configura nada) y <strong>self-learning</strong> (arma sus tablas solo).</p>
<h4>Cómo aprende</h4>
<p>Mantiene una <strong>tabla de conmutación</strong> con entradas <strong>(MAC, interfaz, timestamp)</strong>. Cada vez que llega una trama, mira la <strong>MAC ORIGEN</strong> y anota "esta MAC está del lado de esta interfaz". Es decir: <strong>aprende de lo que pasa, no de lo que le preguntan</strong>. Las entradas tienen <strong>aging</strong>: si esa MAC no se ve por un tiempo, la entrada se borra (por si el equipo se movió de puerto o se desconectó).</p>
<h4>Cómo reenvía: los 3 casos</h4>
<ul>
<li>La <strong>MAC destino está en la tabla</strong>, asociada a <strong>otra</strong> interfaz → reenvía <strong>solo por esa</strong> (<em>forwarding</em>). Este es el caso bueno: el tráfico no molesta al resto.</li>
<li>La MAC destino está en la tabla asociada a la <strong>MISMA interfaz por la que llegó</strong> → <strong>descarta</strong> (<em>filtering</em>). El destino está del mismo lado que el origen, así que ya se escucharon directamente; reenviarla sería duplicarla.</li>
<li><strong>No está en la tabla</strong> (o es broadcast) → <strong>flooding</strong>: la manda por <strong>todas</strong> las interfaces menos la de entrada. Es la única opción razonable: no sabe dónde está, así que prueba en todos lados. Y de la respuesta, <strong>aprende</strong>.</li>
</ul>
<p>Como cada puerto es un enlace dedicado y full-duplex, los switches además hacen <strong>buffering</strong> (si dos puertos quieren mandar al mismo, se encola) y permiten que <strong>puertos distintos transmitan en paralelo</strong>.</p>
<h4>Switch vs router: la comparación clásica</h4>
<ul>
<li><strong>Capa</strong>: switch = <strong>2</strong> (mira MACs) · router = <strong>3</strong> (mira IPs).</li>
<li><strong>Direccionamiento</strong>: switch = <strong>plano</strong> · router = <strong>jerárquico</strong> (prefijos, agregación).</li>
<li><strong>Configuración</strong>: switch = <strong>plug-and-play</strong>, se autoconfigura · router = requiere configuración y protocolos de ruteo.</li>
<li><strong>Broadcast</strong>: el switch <strong>NO aísla dominios de broadcast</strong>. Un ARP inunda <em>toda</em> la LAN, y en redes grandes puede haber <strong>tormentas de broadcast</strong>. El router <strong>SÍ los aísla</strong>: no reenvía broadcasts.</li>
<li><strong>Topología</strong>: el switch necesita un árbol sin ciclos (por eso existe <strong>Spanning Tree</strong>: un ciclo haría que las tramas flooded circulen para siempre, porque <strong>en capa 2 no hay TTL</strong>). El router banca ciclos sin problema.</li>
<li><strong>Velocidad</strong>: el switch es más rápido y barato por puerto (procesamiento más simple).</li>
</ul>
<span class="tip">Por qué se usan <strong>los dos</strong>: switches para armar LANs baratas y rápidas, routers para <strong>partir la red en dominios de broadcast</strong> y conectar tecnologías distintas. La regla práctica: <strong>una subred IP = un dominio de broadcast</strong>, y quien pone el límite es el router (o una VLAN).</span>`,
      },
      {
        title: 'VLANs',
        refs: REFS.enlace.vlans,
        html: `
<h4>Los tres problemas que resuelven</h4>
<ul>
<li><strong>Un único dominio de broadcast</strong>: sin VLANs, toda la organización comparte los broadcasts. Cada ARP de cualquiera <strong>molesta a todos</strong>, y una tormenta afecta a la empresa entera.</li>
<li><strong>Sin aislamiento</strong>: cualquiera puede escuchar tráfico broadcast de cualquier área. Que Ingeniería y Contaduría estén en el mismo segmento es un problema de <strong>seguridad</strong>.</li>
<li><strong>Rigidez física</strong>: si alguien cambia de sector, hay que <strong>recablear</strong>. La topología lógica está atada a dónde está enchufado el cable.</li>
</ul>
<h4>Qué es una VLAN</h4>
<p>Una <strong>VLAN</strong> parte un switch físico en varias <strong>LANs lógicas</strong>: se define por configuración qué puertos pertenecen a cada una, y <strong>cada VLAN es su propio dominio de broadcast</strong>. Un broadcast en la VLAN de Ingeniería <strong>no sale</strong> hacia los puertos de Contaduría, aunque estén en el mismo aparato. Y mover a alguien de sector es <strong>reconfigurar un puerto</strong>, no tirar cable nuevo.</p>
<p>Como cada VLAN es una red distinta, <strong>para que dos VLANs se hablen hay que RUTEAR</strong>: con un router, o con un switch de capa 3. Es exactamente la misma regla de antes: <strong>cruzar un dominio de broadcast requiere capa 3</strong>.</p>
<h4>Trunking 802.1Q</h4>
<p>¿Y si las VLANs abarcan <strong>varios switches</strong>? No se tira un cable por VLAN: se usa un <strong>enlace trunk</strong> que transporta el tráfico de <strong>todas</strong> las VLANs, etiquetando cada trama para saber a cuál pertenece.</p>
<p>El estándar <strong>802.1Q</strong> inserta un <strong>tag de 4 bytes</strong> en la trama Ethernet, entre la MAC origen y el campo tipo. Adentro lleva el <strong>VLAN ID de 12 bits</strong> → <span class="formula">2¹² − 2 = 4094</span> VLANs posibles (el 0 y el 4095 están reservados), más 3 bits de <strong>prioridad</strong>. El tag lo <strong>agrega el switch al entrar</strong> al trunk y lo <strong>quita al salir</strong>: los hosts nunca ven tramas etiquetadas, para ellos es transparente.</p>
<span class="tip">Como la trama etiquetada mide <strong>4 bytes más</strong>, el máximo pasa de 1518 a <strong>1522 bytes</strong> (por eso los equipos hablan de "baby giant frames"). Y para el examen: <strong>VLAN y subred IP suelen ir 1 a 1</strong>. Una VLAN = un dominio de broadcast = una subred.</span>`,
      },
      {
        title: 'MPLS',
        refs: REFS.enlace.mpls,
        html: `
<p><strong>MPLS</strong> (Multi-Protocol Label Switching) reenvía por una <strong>etiqueta de longitud fija de 20 bits</strong>, en vez de por la IP destino. La etiqueta va en un header propio insertado <strong>entre el de enlace y el de red</strong>: por eso se la llama <strong>"capa 2.5"</strong>.</p>
<h4>Cómo funciona</h4>
<ul>
<li>Al <strong>entrar</strong> al dominio MPLS, el router de borde clasifica el paquete y le <strong>pone una etiqueta</strong>.</li>
<li>Los routers internos (<strong>LSR</strong>, Label Switched Routers) reenvían mirando <strong>solo la etiqueta</strong>: buscan en una tabla chica, mandan por la interfaz que dice y <strong>la intercambian</strong> por la que corresponde al siguiente salto (<em>label swapping</em>). <strong>Nunca miran la IP.</strong></li>
<li>El camino completo se llama <strong>LSP</strong> (Label Switched Path) y está <strong>preestablecido</strong>.</li>
<li>Al <strong>salir</strong>, el router de borde quita la etiqueta y el paquete sigue como IP normal.</li>
</ul>
<p>Se puede apilar <strong>varias etiquetas</strong> (label stack), y ahí es donde se arman las VPNs de operador: la de afuera lleva el paquete por el backbone, la de adentro identifica al cliente.</p>
<h4>Por qué nació y por qué sobrevive</h4>
<p>Nació para <strong>acelerar el forwarding</strong>: buscar una etiqueta exacta de 20 bits es mucho más barato que hacer <strong>LPM</strong> sobre una tabla de cientos de miles de prefijos. Ese argumento <strong>hoy ya no vale</strong>: con TCAM el LPM se hace a line speed igual.</p>
<p>Lo que lo mantiene vivo es el <strong>control explícito del camino</strong>, algo que IP no da:</p>
<ul>
<li><strong>Traffic engineering</strong>: mandar el tráfico por una ruta <strong>distinta del camino mínimo</strong> que elegiría el IGP, para balancear carga o esquivar enlaces saturados. Con IP puro no podés: el ruteo siempre te lleva por el costo mínimo.</li>
<li><strong>VPNs de operador</strong>: separar el tráfico de muchos clientes sobre la misma infraestructura, con pilas de etiquetas.</li>
<li><strong>Fast reroute</strong>: tener el camino de backup <strong>precalculado</strong> y saltar a él en <strong>milisegundos</strong> ante una caída. Mucho más rápido que esperar a que OSPF/BGP converjan (segundos).</li>
</ul>
<span class="tip">La idea de fondo: MPLS le devuelve a IP algo de <strong>orientado a conexión</strong> (caminos establecidos de antemano, como los circuitos virtuales) sin perder la flexibilidad de IP. Es el mismo espíritu que después retoma <strong>SDN</strong>: querer decidir el camino, no solo el destino.</span>`,
      },
      {
        title: 'Redes de datacenter (§6.6)',
        refs: REFS.enlace.datacenter,
        widget: 'dc-detail',
        html: `
<p>Google, Microsoft, Amazon o Alibaba tienen datacenters con <strong>decenas o cientos de miles de hosts</strong>, conectados entre sí por una red interna propia. Sirven para tres cosas: <strong>entregar contenido</strong> (web, búsquedas, mail, video), <strong>computar en paralelo</strong> (por ejemplo, indexar la web) y vender <strong>cloud computing</strong> a otras empresas.</p>
<h4>Los componentes</h4>
<ul>
<li><strong>Hosts (blades)</strong>: servidores comunes, apilados en <strong>racks</strong> de 20 a 40.</li>
<li><strong>Switch ToR</strong> (Top of Rack): arriba de cada rack, conecta sus hosts entre sí y con el resto. Hoy los hosts se conectan al ToR a 40 o 100 Gbps.</li>
<li><strong>Border routers</strong>: conectan el datacenter a Internet. La red interna lleva dos tipos de tráfico: de clientes externos hacia los hosts, y <strong>entre hosts internos</strong>.</li>
<li><strong>Load balancer</strong>: cada aplicación tiene una IP pública, y el balanceador reparte los pedidos entre los hosts según su carga. Se lo llama <strong>"switch de capa 4"</strong> porque decide mirando también el <strong>puerto</strong> destino. Además hace algo parecido a <strong>NAT</strong>: traduce la IP pública a la interna del host elegido, y así los clientes nunca hablan directo con los hosts ni ven la estructura interna.</li>
</ul>
<p>En cuanto a costos (cifras de 2009 del libro, para un datacenter de 100.000 hosts): ~45% hosts, ~25% infraestructura eléctrica y de refrigeración, ~15% electricidad y ~15% red. La red no es lo más caro, pero es <strong>la clave para bajar el costo total</strong> y subir el rendimiento.</p>
<h4>Arquitectura jerárquica (Fig. 6.30) y su problema</h4>
<p>Para llegar a cientos de miles de hosts se arma una <strong>jerarquía</strong>: border router → access routers → switches tier-1 → tier-2 → ToR → racks. Con equipos y enlaces redundantes por disponibilidad, y cada subred partida en <strong>VLANs</strong> de unos cientos de hosts para que el broadcast de ARP no inunde todo.</p>
<p><strong>El problema: poca capacidad entre hosts de racks distintos.</strong> Dos hosts del mismo rack hablan a 10 Gbps. Pero si 10 hosts de cada uno de los racks 1–4 le mandan a los racks 5–8, los <strong>40 flujos comparten el enlace A→B de 100 Gbps</strong>: <span class="formula">100 Gbps / 40 = 2,5 Gbps</span> por flujo, muy por debajo de los 10 de la placa. Y empeora cuanto más arriba en la jerarquía tenga que subir el tráfico.</p>
<p>Tres formas de atacarlo:</p>
<ul>
<li>Poner switches y routers más rápidos: funciona, pero es <strong>carísimo</strong>.</li>
<li>Ubicar servicios y datos relacionados <strong>cerca</strong> (mismo rack): ayuda, pero los datacenters necesitan <strong>flexibilidad</strong> para ubicar las máquinas virtuales donde haya capacidad.</li>
<li><strong>Más conectividad entre niveles</strong> (Fig. 6.31): cada ToR conectado a varios tier-2, y cada tier-2 a varios tier-1. Aparecen <strong>muchos caminos disjuntos</strong>: más capacidad agregada y más confiabilidad.</li>
</ul>
<h4>Multicamino, Clos y tendencias</h4>
<p>Con tantos caminos, el ruteo multicamino pasa a ser lo normal. El esquema más simple es <strong>ECMP</strong> (Equal Cost Multi Path): elegir al azar el próximo salto entre los caminos de igual costo. Estas redes de muchos switches chicos en etapas se llaman <strong>redes de Clos</strong> (Charles Clos las estudió para telefonía en 1953): cumplen la función de <strong>un crossbar gigante</strong> que conecta a cualquiera con cualquiera, pero con varios caminos posibles.</p>
<ul>
<li><strong>Control centralizado tipo SDN</strong>: como hay un solo dueño, tiene sentido un plano de control lógicamente centralizado y switches simples en el plano de datos, con configuración automatizada.</li>
<li><strong>Virtualización</strong>: las máquinas virtuales migran entre servidores de racks distintos sin cortar sus conexiones. Para eso se trata el datacenter como <strong>una única red plana de capa 2</strong>, y ARP se reemplaza por una consulta a un <strong>directorio</strong> (estilo DNS) en vez de un broadcast.</li>
<li><strong>Restricciones físicas</strong>: enlaces de 40–100 Gbps con demoras de <strong>microsegundos</strong> y buffers chicos. TCP clásico no anda bien ahí: perder y esperar un timeout es carísimo. Aparecen variantes de TCP propias de datacenter y RDMA sobre Ethernet.</li>
<li><strong>Modularidad</strong>: datacenters armados en <strong>contenedores</strong> de 12 m con miles de hosts, que se reemplazan enteros cuando se degradan; y las <strong>availability zones</strong> de Amazon, datacenters replicados en edificios cercanos.</li>
</ul>
<span class="tip">La conexión con el resto de la materia: la red de un datacenter es un <strong>crossbar gigante hecho de switches chicos</strong> (igual que el fabric de un router, pero a escala de edificio), se controla con <strong>SDN</strong>, balancea con algo parecido a <strong>NAT</strong>, y obliga a repensar el <strong>control de congestión</strong> porque las demoras son 1000 veces más chicas que en Internet.</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'wireless',
    title: 'Inalámbrica y Movilidad',
    short: 'Inalámbrica',
    icon: '📶',
    color: '#ec4899',
    layerTag: 'Bloque 6 · Cap. 7',
    tagline: '802.11 a fondo: asociación, CSMA/CA, tramas, movilidad y celulares.',
    topics: [
      {
        title: 'El medio inalámbrico es hostil',
        refs: REFS.wireless.medium,
        widget: 'medium-detail',
        html: `
<p>El cable es un medio dócil; el aire, no. Los enemigos:</p>
<ul>
<li><strong>Atenuación</strong>: la señal se debilita con la <strong>distancia</strong> y los obstáculos (paredes). El <strong>fading</strong> es esa pérdida variable.</li>
<li><strong>Interferencia</strong> de otras fuentes en la misma banda (otros WiFi, Bluetooth, microondas).</li>
<li><strong>Multipath</strong>: la señal <strong>rebota</strong> y llega por varios caminos con <strong>distinto retardo</strong> → las copias se superponen desfasadas y se estorban.</li>
<li>La <strong>SNR</strong> (relación señal/ruido) determina la <strong>BER</strong> (probabilidad de error por bit). Es un trade-off: <strong>tasa ↔ potencia/distancia ↔ errores</strong>.</li>
</ul>
<p><strong>Modulación adaptativa</strong> (lo que muestra el diagrama): con SNR alta el emisor mete <strong>muchos bits por símbolo</strong> (64-QAM, tasa alta); al bajar la SNR cae a modulaciones más <strong>robustas y lentas</strong> (16-QAM, BPSK) para no dispararse la BER. Más lejos ⇒ menos velocidad.</p>
<span class="warn">Consecuencia central: en wireless <strong>no se puede hacer CSMA/CD</strong>. Tu propia señal (fortísima) tapa la del otro, y por el <strong>terminal oculto</strong> podés ni enterarte de la colisión. Por eso WiFi EVITA (CA) + ACK en vez de DETECTAR (CD): eso se ve en el diagrama de más abajo.</span>`,
      },
      {
        title: 'CDMA: compartir el canal por códigos',
        refs: REFS.wireless.cdma,
        widget: 'cdma-detail',
        html: `
<p><strong>CDMA</strong> (Code Division Multiple Access) es un protocolo de <strong>particionado del canal</strong>, como TDMA y FDMA. Pero en vez de repartir el <em>tiempo</em> o la <em>frecuencia</em>, reparte el <strong>espacio de códigos</strong>: todos transmiten <strong>a la vez y en la misma banda</strong>, y cada emisor usa un código distinto. Se usó mucho en redes celulares (3G) y en LANs inalámbricas.</p>
<h4>Codificar (ec. 7.1)</h4>
<p>Cada bit de datos <strong>d<sub>i</sub></strong> (representando el 0 como <strong>−1</strong>) se multiplica por un <strong>código de M valores ±1</strong>, los <em>chips</em>. El código cambia mucho más rápido que los datos: es la <strong>tasa de chipping</strong>. En el ejemplo del libro M = 8 y el código es (1, 1, 1, −1, 1, −1, −1, −1):</p>
<p><span class="formula">Z<sub>i,m</sub> = d<sub>i</sub> · c<sub>m</sub></span>: el chip m del bit i.</p>
<h4>Decodificar (ec. 7.2)</h4>
<p>El receptor multiplica lo que recibe por <strong>el mismo código</strong>, suma los M productos y divide por M: <span class="formula">d<sub>i</sub> = (1/M) · Σ<sub>m</sub> Z<sub>i,m</sub> · c<sub>m</sub></span>. Como c<sub>m</sub> · c<sub>m</sub> = 1 en cada chip, la suma da exactamente <strong>±M</strong> y se recupera el bit.</p>
<h4>Varios emisores a la vez (ec. 7.3)</h4>
<p>CDMA supone que las señales que interfieren <strong>se suman</strong> en el canal: si tres mandan 1 y uno manda −1 en el mismo chip, llega un 2. El receptor aplica la misma fórmula sobre la <strong>suma</strong> <span class="formula">Z*<sub>i,m</sub> = Σ<sub>s</sub> Z<sup>s</sup><sub>i,m</sub></span>, usando el código del emisor que le interesa, y <strong>recupera solo sus datos</strong>. El truco es que los códigos se eligen <strong>ortogonales</strong>: el producto de dos códigos distintos suma 0, así que la contribución de los demás emisores se cancela en la suma. Es como una fiesta donde cada pareja habla en otro idioma: entendés solo la conversación en el tuyo.</p>
<span class="warn">Los dos problemas prácticos que el libro menciona: <strong>(1)</strong> los códigos hay que elegirlos con cuidado para que sean ortogonales; <strong>(2)</strong> el modelo supone que las señales de todos los emisores llegan con la <strong>misma potencia</strong>, y en la realidad un emisor cercano puede tapar a uno lejano.</span>`,
      },
      {
        title: '802.11: arquitectura, canales y asociación al AP',
        refs: REFS.wireless.architecture,
        widget: 'assoc-detail',
        html: `
<p><strong>Modo infraestructura</strong> (el normal): los hosts se asocian a un <strong>AP</strong>, y el conjunto <em>AP + hosts asociados</em> se llama <strong>BSS</strong> (Basic Service Set). El <strong>SSID</strong> es el nombre de la red; varios APs pueden compartir SSID para cubrir un edificio. En <strong>modo ad hoc</strong> no hay AP: los hosts se hablan directo entre sí.</p>
<p><strong>Canales</strong>: la banda de <strong>2.4 GHz</strong> se divide en 11 canales que <strong>se solapan</strong> entre sí; por eso solo <strong>1, 6 y 11</strong> son mutuamente <strong>no solapados</strong>. Es la terna que se usa para que APs vecinos no se interfieran. Si dos APs cercanos usan el mismo canal, sus BSS compiten por el mismo medio.</p>
<p><strong>Asociarse tiene dos formas de descubrir APs</strong> (el toggle del diagrama):</p>
<ul>
<li><strong>Scanning pasivo</strong>: el host <strong>solo escucha</strong> los <strong>beacons</strong> que cada AP emite periódicamente (con su SSID y MAC). No transmite nada → ahorra batería, pero es <strong>más lento</strong> (hay que esperar el beacon en cada canal).</li>
<li><strong>Scanning activo</strong>: el host <strong>transmite un Probe Request</strong> en broadcast y los APs contestan con <strong>Probe Response</strong>. Descubre <strong>mucho más rápido</strong>, a costa de batería y de ocupar el canal.</li>
</ul>
<p>Después elige el AP (típicamente el de <strong>mayor potencia de señal</strong>, el criterio lo define el SO, no el estándar), manda <strong>Association Request</strong> y recibe <strong>Association Response</strong>. Recién ahí, ya asociado en capa 2, corre <strong>DHCP</strong> para conseguir IP, máscara, gateway y DNS.</p>
<span class="tip">Secuencia completa: <strong>scanning → (autenticación WPA2/WPA3) → asociación → DHCP</strong>. Asociarse es capa 2; tener IP es capa 3. Son dos cosas distintas y se preguntan por separado.</span>`,
      },
      {
        title: 'Terminal oculto: la colisión invisible y RTS/CTS',
        refs: REFS.wireless.hidden,
        widget: 'wifi-detail',
        html: `
<h4>Por qué en el aire no se puede hacer CSMA/CD</h4>
<p>Son <strong>dos razones independientes</strong>, y conviene decirlas separadas porque se preguntan así:</p>
<ol>
<li><strong>No podés escuchar mientras transmitís.</strong> La señal que emite tu propia antena es <strong>órdenes de magnitud más fuerte</strong> que la que te llega de otro (la potencia cae con el cuadrado de la distancia). Tu propia transmisión <strong>tapa</strong> cualquier otra cosa: aunque quisieras detectar la colisión, no la oirías. Un transceptor capaz de eso sería carísimo.</li>
<li><strong>El terminal oculto.</strong> Aunque pudieras escuchar, <strong>la colisión no ocurre donde estás vos</strong>: ocurre <strong>en el receptor</strong>. Y como el alcance de radio es limitado, dos emisores pueden no oírse entre sí y aun así estropearse mutuamente la señal en el AP.</li>
</ol>
<h4>El terminal oculto, en concreto</h4>
<p><strong>A y C alcanzan al AP, pero NO se alcanzan entre sí</strong> (ninguno está dentro de la cobertura del otro). Los dos escuchan el canal, los dos lo encuentran libre (y tienen razón, <em>desde donde están</em>), los dos transmiten, y las señales <strong>se superponen en el AP</strong>. Las dos tramas se pierden y <strong>ninguno de los dos se entera</strong>. El <em>carrier sense</em> falla porque cada uno mide el canal <strong>en su propia ubicación</strong>, no en la del receptor.</p>
<span class="warn">Existe también el problema <strong>inverso</strong>, el <strong>terminal expuesto</strong>: una estación escucha una transmisión ajena y <strong>se calla de más</strong>, aunque su propio destino estuviera fuera del alcance de esa interferencia y podría haber transmitido sin molestar. Uno causa <strong>colisiones que no se detectan</strong>; el otro, <strong>capacidad desperdiciada</strong>.</span>
<h4>Las dos respuestas de 802.11</h4>
<ul>
<li><strong>ACK explícito de capa 2 en cada trama.</strong> Como no hay detección de colisión, la <strong>ausencia del ACK</strong> es <em>la única</em> señal de que algo salió mal. Por eso WiFi confirma trama por trama, algo que Ethernet no necesita hacer.</li>
<li><strong>RTS/CTS</strong> (opcional), que resuelve el terminal oculto con una idea elegante: <strong>que la reserva la anuncie el AP</strong>, porque el AP <strong>sí llega a todos</strong>.
<ul>
<li>A manda un <strong>RTS</strong> (Request To Send) chiquito pidiendo el canal por X tiempo.</li>
<li>El AP responde <strong>CTS</strong> (Clear To Send), y <strong>C también lo escucha</strong>, aunque nunca haya oído a A.</li>
<li>C activa su <strong>NAV</strong> (Network Allocation Vector): un contador que dice "el canal está reservado hasta tal momento". Mientras el NAV corre, C <strong>se calla</strong> aunque su portadora indique que el canal está libre.</li>
</ul>
</li>
</ul>
<p>El NAV se alimenta del campo <strong>Duration</strong> de la trama 802.11 (el que aparece en el tema del formato de trama): ahí viaja cuánto va a durar la transmisión. Se lo llama <strong>virtual carrier sensing</strong>, porque es un "canal ocupado" <strong>deducido de la información</strong>, no medido de la señal.</p>
<span class="tip">RTS/CTS agrega <strong>overhead</strong> (dos tramas de control extra por cada envío), por eso es <strong>opcional</strong> y solo conviene para <strong>tramas grandes</strong>: si colisiona un RTS se pierden unos pocos bytes, mientras que si colisionara una trama de datos entera se perdería muchísimo más tiempo de canal. Con tramas chicas el remedio sale más caro que la enfermedad.</span>`,
      },
      {
        title: 'CSMA/CA en el tiempo: DIFS, backoff congelado y SIFS',
        refs: REFS.wireless.csmaca,
        widget: 'csmaca-detail',
        html: `
<p>El protocolo completo, con los tiempos que se preguntan:</p>
<ol>
<li><strong>Carrier sense</strong>: si el canal está <strong>libre</strong>, esperar un <strong>DIFS</strong> y transmitir directo (paso 4). Si está <strong>ocupado</strong>, esperar (no interrumpir).</li>
<li>Cuando se libera, esperar un <strong>DIFS</strong> con el canal libre.</li>
<li>Elegir un <strong>backoff aleatorio</strong> y decrementarlo de a un slot. <strong>Aunque el canal ya esté libre, igual se espera</strong>: ese random hace <em>poco probable</em> que dos estaciones que venían esperando arranquen juntas.</li>
<li>Al llegar a <strong>0</strong>, transmitir la trama <strong>entera</strong> (no puede abortar: no detecta colisiones). Si el ACK no llega, vuelve al backoff con una ventana más grande.</li>
<li>El receptor espera un <strong>SIFS</strong> y manda el <strong>ACK</strong>.</li>
</ol>
<span class="warn">👉 <strong>Los dos detalles que más se preguntan.</strong><br>
<strong>(1) El backoff se CONGELA, no se reinicia.</strong> Si mientras contás alguien ocupa el canal, el contador <strong>se guarda</strong> en el valor que iba y retoma después del siguiente DIFS. En Ethernet (CSMA/CD) la espera <strong>sigue corriendo</strong> aunque el canal se ocupe, y solo se sortea otro K tras <strong>otra colisión</strong>. Congelarlo da <strong>equidad</strong>: el que ya esperó mucho no vuelve al fondo de la cola.<br>
<strong>(2) SIFS &lt; DIFS, y eso es a propósito.</strong> Como el ACK espera solo un SIFS y cualquier otro tiene que esperar un DIFS (más largo), <strong>el ACK siempre sale primero</strong>: nadie se lo puede pisar. Es prioridad implementada con tiempos.</span>
<p>Si el <strong>ACK no llega</strong>, se asume colisión: se <strong>duplica la ventana de contención</strong> (backoff exponencial, igual que Ethernet) y se reintenta.</p>`,
      },
      {
        title: 'La trama 802.11: por qué tiene 3 direcciones (y no 2)',
        refs: REFS.wireless.frame,
        widget: 'frame80211-detail',
        html: `
<p>Pregunta clásica. Ethernet usa <strong>2 direcciones</strong> (destino y origen); 802.11 usa <strong>3</strong> en modo infraestructura. ¿Por qué la de más?</p>
<p>Porque el <strong>AP es un puente</strong> entre dos medios distintos, y hay que responder <em>dos</em> preguntas a la vez: <strong>quién agarra la trama ahora por el aire</strong> y <strong>a quién va del otro lado del AP</strong>:</p>
<ul>
<li><strong>Address 1</strong>: MAC del <strong>receptor inmediato</strong> por radio (el AP, si sube; el host, si baja).</li>
<li><strong>Address 2</strong>: MAC del <strong>transmisor</strong> por radio. Sirve para saber <strong>a quién mandarle el ACK</strong>.</li>
<li><strong>Address 3</strong>: MAC de la <strong>otra punta</strong> (el router de la LAN, o el origen real). <strong>Es la que hace de pegamento</strong>: sin ella el AP no sabría a quién reenviar en el cable, y en la bajada el host creería que todo viene del AP.</li>
<li><strong>Address 4</strong>: solo en <strong>ad hoc</strong> / entre APs de un sistema de distribución. En infraestructura no se usa.</li>
</ul>
<p>Otros campos: <strong>Duration</strong> (cuánto va a durar la transmisión, es lo que alimenta el <strong>NAV</strong> de los demás), <strong>Seq control</strong> (número de secuencia, para detectar duplicados cuando se retransmite por ACK perdido) y <strong>CRC</strong>.</p>
<span class="tip">Dato para no confundirse: se suele decir "la trama 802.11 tiene 4 direcciones" porque el <em>formato</em> las prevé, pero en el <strong>modo infraestructura que usás todos los días van 3</strong>.</span>`,
      },
      {
        title: '802.11 avanzado: movilidad en la subred, rate adaptation y ahorro de energía',
        refs: REFS.wireless.advanced,
        html: `
<h4>Movilidad dentro de la misma subred (§7.3.4)</h4>
<p>Para cubrir un edificio se ponen <strong>varios BSS en la misma subred IP</strong>, unidos por un <strong>switch</strong> (no por un router). Cuando H1 se aleja de AP1, ve que la señal se debilita, escanea, recibe los beacons de AP2 (muchas veces con el <strong>mismo SSID</strong>), se <strong>desasocia</strong> de AP1 y se <strong>asocia</strong> a AP2.</p>
<p>Como sigue en la misma subred, <strong>conserva su IP y sus conexiones TCP</strong>. Si entre los dos BSS hubiera un <strong>router</strong>, H1 tendría que conseguir una IP nueva, y eso <strong>cortaría</strong> sus conexiones: ese caso necesita movilidad de capa de red (Mobile IP).</p>
<p><strong>El problema que queda es el switch</strong>: su tabla aprendida todavía dice que la MAC de H1 está del lado de AP1, y le seguiría mandando las tramas ahí. Los switches son self-learning, pero no fueron pensados para usuarios que se mueven todo el tiempo. La solución (que el libro llama "un poco un hack") es que AP2, apenas se asocia H1, mande una <strong>trama Ethernet de broadcast con la MAC de H1 como origen</strong>: el switch la ve y actualiza su tabla. Lo mismo funciona dentro de una <strong>VLAN</strong> que abarque varios edificios.</p>
<h4>Rate adaptation (§7.3.5)</h4>
<p>Cuando te alejás del AP baja la SNR. Si la modulación no cambia, la <strong>BER</strong> se vuelve inaceptable y ya no llega ninguna trama. Por eso las implementaciones de 802.11 eligen la modulación dinámicamente:</p>
<ul>
<li>Si se mandan <strong>2 tramas seguidas sin ACK</strong> (señal implícita de errores de bit), se <strong>baja</strong> a la tasa inmediatamente inferior.</li>
<li>Si se reciben <strong>10 ACKs seguidos</strong>, o vence un timer desde la última bajada, se <strong>sube</strong> a la siguiente tasa.</li>
</ul>
<p>Es la <strong>misma filosofía de sondeo que el control de congestión de TCP</strong>: subir mientras todo va bien, bajar cuando falla algo. El estándar no fija el algoritmo: da los mecanismos y cada fabricante implementa su variante.</p>
<h4>Ahorro de energía (power management)</h4>
<ul>
<li>El nodo avisa que se va a dormir poniendo en <strong>1 el bit de power management</strong> del header de una trama.</li>
<li>El AP entonces <strong>no le manda nada</strong>: le <strong>guarda en un buffer</strong> las tramas que le lleguen.</li>
<li>El nodo programa un timer para <strong>despertarse justo antes del próximo beacon</strong> (el AP manda uno cada ~100 ms). Despertarse le lleva apenas ~250 μs.</li>
<li>El beacon trae la <strong>lista de nodos con tramas guardadas</strong>. Si el nodo no está en la lista, vuelve a dormir; si está, le pide las tramas al AP con un mensaje de <em>polling</em>.</li>
</ul>
<p>Resultado: un nodo que no tiene nada para mandar ni recibir puede estar <strong>dormido el 99% del tiempo</strong>.</p>`,
      },
      {
        title: 'Bluetooth: redes de área personal (piconets)',
        refs: REFS.wireless.bluetooth,
        html: `
<p><strong>Bluetooth</strong> es el "reemplazo de cables": teclado, mouse, auriculares, el auto. Alcance corto (decenas de metros o menos), poca potencia y bajo costo. Por eso se las llama <strong>WPAN</strong> (wireless personal area networks) o <strong>piconets</strong>. Son chicas, pero usan casi todas las técnicas de enlace de la materia: TDM, división por frecuencia, backoff aleatorio, polling, detección de errores y ACK/NAK.</p>
<h4>El canal: TDM + saltos de frecuencia</h4>
<ul>
<li>Opera en la banda <strong>ISM de 2,4 GHz</strong>, sin licencia, la misma que los microondas, los teléfonos inalámbricos y WiFi. Está diseñado pensando en la <strong>interferencia</strong>.</li>
<li>El tiempo se divide en <strong>slots de 625 μs</strong> (TDM). En cada slot se transmite en uno de <strong>79 canales</strong>, y el canal <strong>salta</strong> de slot a slot siguiendo una secuencia pseudoaleatoria conocida: <strong>FHSS</strong> (frequency-hopping spread spectrum). Así, otro equipo que interfiera en una frecuencia solo afecta a algunos slots.</li>
<li>Hasta <strong>3 Mbps</strong>.</li>
</ul>
<h4>La piconet: maestro y clientes</h4>
<p>Es una red <strong>ad hoc</strong>, sin AP. Hasta <strong>8 dispositivos activos</strong>: uno es el <strong>maestro</strong> y el resto, <strong>clientes</strong>. El maestro manda en todo: su reloj define los slots, elige la secuencia de saltos, decide quién entra, controla la potencia de los clientes y les da permiso para transmitir por <strong>polling</strong>. Además puede haber hasta <strong>255 dispositivos "parked"</strong>, dormidos para ahorrar energía, que no pueden comunicarse hasta que el maestro los activa.</p>
<h4>Cómo se arma la red</h4>
<ol>
<li><strong>Descubrimiento de vecinos</strong>: el maestro manda <strong>32 mensajes de inquiry</strong>, cada uno en otra frecuencia, y repite la secuencia hasta 128 veces. El cliente escucha en una frecuencia; cuando oye un inquiry espera un tiempo aleatorio entre 0 y 0,3 s (para no chocar con otros, como el backoff de Ethernet) y contesta con su ID.</li>
<li><strong>Paging</strong>: el maestro invita a los que quiere sumar, con mensajes dirigidos a cada cliente (otra vez en varias frecuencias, porque el cliente todavía no conoce el patrón de saltos). Cuando el cliente responde, le pasa el <strong>patrón de saltos</strong>, la <strong>sincronización de reloj</strong> y una dirección de miembro activo. Es el equivalente a asociarse a un AP en 802.11.</li>
</ol>`,
      },
      {
        title: 'Gestión de la movilidad',
        refs: REFS.wireless.mobility,
        widget: 'mobility-detail',
        html: `
<p>El problema: un dispositivo se <strong>va de su red</strong> pero quiere seguir recibiendo paquetes dirigidos a su dirección de siempre. Los actores:</p>
<ul>
<li><strong>Home network / home address</strong>: la red y la <strong>IP permanente</strong> del móvil. La que el mundo conoce y nunca cambia.</li>
<li><strong>Foreign network</strong>: la red que está visitando ahora.</li>
<li><strong>COA (care-of address)</strong>: la <strong>IP temporal</strong> que obtiene en la red visitada. Dice "dónde está" en este momento.</li>
<li><strong>Home Agent</strong>: entidad en la red hogar que <strong>intercepta</strong> lo que llega a la home address y lo reenvía. <strong>Foreign Agent</strong>: entidad en la red visitada que recibe y <strong>entrega</strong> al móvil.</li>
</ul>
<p>Dos estrategias para hacer llegar los datos (mirá las dos en el diagrama con el toggle):</p>
<ul>
<li><strong>Indirect routing</strong>: el corresponsal escribe a la home address; el <strong>Home Agent lo intercepta y lo tunelea</strong> (encapsula IP-en-IP) hasta la COA. Transparente para el corresponsal, pero la respuesta vuelve directa → ruta asimétrica: el <strong>problema del triángulo</strong> (ineficiente).</li>
<li><strong>Direct routing</strong>: el corresponsal <strong>pregunta la COA una vez</strong> y manda directo a la red visitada. Óptimo, pero más complejo y hay que resolver el <strong>handoff</strong> si el móvil se muda a otra red foránea.</li>
</ul>
<span class="tip"><strong>Mobile IP</strong> estandariza los agentes, el <strong>registro de la COA</strong> y el <strong>tunneling</strong>. Analogía del libro: te mudás y dejás en el correo viejo una orden de <em>reenvío</em> a tu dirección nueva (indirect); o directamente le pasás tu dirección nueva a quien te escribe (direct).</span>
<h4>Mobile IP en concreto (§7.6.2)</h4>
<p>Está estandarizado hace más de 20 años (<strong>RFC 5944</strong> para IPv4; Mobile IPv6 aplica los mismos principios) pero <strong>casi no se desplegó</strong>: la movilidad real la resolvieron las redes celulares, y en casa o la oficina alcanza con WiFi. Igual se estudia porque implementa los mismos principios. Tiene tres piezas:</p>
<ul>
<li><strong>Agent discovery</strong>: el foreign agent <strong>anuncia sus servicios</strong> al móvil que llega a su red. Darle una care-of-address, registrarlo ante su home agent y reenviarle datagramas.</li>
<li><strong>Registro con el home agent</strong>: el móvil (o el foreign agent) <strong>registra y da de baja la COA</strong> ante el home agent. Así el home agent sabe siempre dónde está.</li>
<li><strong>Ruteo indirecto de datagramas</strong>: cómo el home agent reenvía los datagramas al móvil, con <strong>tunneling</strong>, y cómo se manejan los errores.</li>
</ul>
<h4>Mobile IP vs 4G/5G (Tabla 7.3)</h4>
<p>La arquitectura es casi la misma, con otros nombres:</p>
<ul>
<li><strong>Red hogar / red visitada</strong> ↔ home network / <strong>foreign</strong> network.</li>
<li>El identificador permanente: el <strong>IMSI</strong> en 4G ↔ la <strong>IP permanente</strong> (home address) en Mobile IP.</li>
<li>Quién sabe dónde está el móvil: la <strong>HSS</strong> ↔ el <strong>home agent</strong>.</li>
<li>Quién lo atiende en la red visitada: la <strong>MME</strong> ↔ el <strong>foreign agent</strong>.</li>
<li>Plano de datos: <strong>ruteo indirecto</strong> a través de la red hogar, con túneles, en los dos casos.</li>
</ul>`,
      },
      {
        title: 'Redes celulares 4G/5G',
        refs: REFS.wireless.cellular,
        widget: 'cellular-detail',
        html: `
<h4>Por qué "celular": la idea de las celdas</h4>
<p>El espectro de radio es un recurso <strong>escaso y caro</strong>: no alcanza para darle una frecuencia propia a cada usuario del país. La solución es <strong>geográfica</strong>: se divide el territorio en <strong>celdas</strong>, cada una cubierta por una <strong>estación base</strong> de alcance limitado, y <strong>las mismas frecuencias se REUTILIZAN</strong> en celdas suficientemente alejadas como para no interferirse (<em>frequency reuse</em>).</p>
<p>De ahí sale una consecuencia contraintuitiva pero central: <strong>celdas más chicas = más capacidad total</strong>, porque se reutiliza el espectro más veces. Por eso en zonas densas las antenas están cada pocas cuadras, y por eso <strong>5G</strong> usa muchísimas celdas pequeñas.</p>
<p>Dentro de cada celda hay que repartir el canal entre los usuarios, con las mismas familias de acceso múltiple del capítulo de enlace: <strong>FDMA/TDMA combinados</strong>, y en 3G <strong>CDMA</strong> (cada usuario transmite con un código distinto sobre la misma banda).</p>
<h4>Arquitectura 4G/LTE: el núcleo EPC</h4>
<p><strong>LTE es all-IP</strong>: desde la estación base hacia adentro <strong>todo es IP</strong>, incluso la voz (VoLTE). Y su núcleo (<strong>EPC</strong>) separa explícitamente <strong>control</strong> de <strong>datos</strong>: la misma idea que SDN:</p>
<ul>
<li><strong>UE</strong> (User Equipment): tu celular.</li>
<li><strong>eNodeB</strong>: la estación base LTE. Es <strong>el único tramo inalámbrico</strong> de toda la cadena; de ahí en adelante es red IP cableada. Hace la radio, el scheduling de usuarios y coordina los handovers.</li>
<li><strong>MME</strong> (Mobility Management Entity): el <strong>plano de control</strong>. Autentica al usuario consultando la <strong>HSS</strong>, gestiona la movilidad y arma los túneles (<em>bearers</em>) de la sesión. <strong>No toca los datos del usuario</strong>: es puro señalamiento.</li>
<li><strong>HSS</strong> (Home Subscriber Server): la base de datos de suscriptores: quién sos, qué plan tenés, tus claves de autenticación.</li>
<li><strong>S-GW</strong> (Serving Gateway): el <strong>ancla</strong> del plano de datos. Es el punto fijo que <strong>sobrevive a los handovers</strong>: cambia la estación base, pero el S-GW sigue siendo el mismo, y por eso la sesión no se corta.</li>
<li><strong>PDN-GW</strong> (Packet Data Network Gateway): el borde hacia Internet. Asigna la IP al dispositivo, hace de gateway y aplica políticas/facturación.</li>
</ul>
<h4>Movilidad en 4G/5G: los 4 pasos (§7.6.1, Fig. 7.28)</h4>
<p>El escenario del libro: un pasajero con el celular entra a una red <strong>visitada</strong>, empieza a ver un video y se mueve de una celda a otra.</p>
<ol>
<li><strong>Asociación con la estación base</strong>: el móvil escucha las señales de las estaciones cercanas, elige una y establece un canal de señalización. Le pasa su <strong>IMSI</strong>, que identifica al abonado y a su red hogar.</li>
<li><strong>Configuración del plano de control</strong>: la estación base contacta a la <strong>MME</strong> de la red visitada. La MME obtiene los datos de autenticación y cifrado (de su caché, de otra MME o de la <strong>HSS</strong> de la red hogar), se hace la <strong>autenticación mutua</strong>, y la MME le avisa a la HSS que el móvil ahora está en la red visitada.</li>
<li><strong>Configuración del plano de datos</strong>: la MME arma <strong>dos túneles</strong>: estación base ↔ <strong>S-GW</strong> de la red visitada, y S-GW ↔ <strong>P-GW de la red HOGAR</strong>. Todo el tráfico pasa por la red hogar: es <strong>ruteo indirecto simétrico</strong>. Los túneles usan <strong>GTP</strong>, cuyo header lleva un <strong>TEID</strong> que identifica a qué túnel pertenece cada datagrama. (Existe la alternativa <em>local breakout</em>, ir al P-GW de la red visitada, pero casi no se usa.)</li>
<li><strong>Handover</strong> entre estaciones base, cuando se mueve.</li>
</ol>
<h4>Handover en 7 pasos (Fig. 7.30)</h4>
<p>El móvil mide una o dos veces por segundo la señal de su estación y de las vecinas, y se lo reporta a su estación actual. Con eso (y con la carga de cada celda) la estación de origen decide. El estándar no fija el algoritmo.</p>
<ol>
<li>La estación de <strong>origen</strong> elige la de <strong>destino</strong> y le manda un <strong>Handover Request</strong>.</li>
<li>La de destino verifica que tenga recursos y los <strong>pre-reserva</strong> (por ejemplo, slots de tiempo). Así el móvil se ahorra el proceso lento de asociación. Contesta con un <strong>Handover Request Acknowledge</strong> con todo lo que el móvil necesita.</li>
<li>La de origen le pasa al móvil la identidad y los datos de acceso de la nueva estación. <strong>Para el móvil, el handover terminó.</strong></li>
<li>La de origen deja de mandarle datos al móvil y <strong>reenvía a la de destino</strong> los datagramas que le siguen llegando por el túnel.</li>
<li>La de destino le avisa a la <strong>MME</strong>, y la MME le indica al <strong>S-GW</strong> que el túnel ahora termina en la estación de destino.</li>
<li>La de destino confirma a la de origen, que libera los recursos.</li>
<li>La de destino entrega al móvil tanto los datagramas reenviados como los que ya llegan por el túnel nuevo.</li>
</ol>
<p>Todo es <strong>local</strong>: el P-GW de la red hogar ni se entera de que el móvil se movió.</p>
<span class="tip">El contraste con WiFi: dentro de la <strong>misma subred</strong>, pasar de un AP a otro conserva la IP y las conexiones (§7.3.4), pero si el cambio implica <strong>otra subred</strong>, hay que pedir IP nueva y las conexiones TCP se cortan. La red celular está <strong>diseñada alrededor de la movilidad</strong>: el S-GW hace de ancla y la estación de destino se prepara antes, así que podés ver un video en el subte pasando de antena en antena sin cortes.</span>
<h4>De 4G a 5G</h4>
<ul>
<li><strong>Más capacidad</strong>: bandas nuevas, incluyendo <strong>ondas milimétricas</strong> (mucho ancho de banda pero <strong>alcance corto</strong> y poca penetración en paredes → hacen falta muchísimas <em>small cells</em>).</li>
<li><strong>Menor latencia</strong>, apuntando a aplicaciones que no toleran demora (industria, vehículos).</li>
<li><strong>Núcleo por microservicios</strong>: el EPC monolítico se reemplaza por funciones de red virtualizadas. Se profundiza la separación control/datos.</li>
<li><strong>Network slicing</strong>: partir la red física en varias <strong>redes virtuales</strong> con garantías distintas (una "rebanada" de baja latencia para autos, otra de mucho ancho de banda para video), sobre la misma infraestructura.</li>
</ul>`,
      },
      {
        title: 'Impacto de lo inalámbrico y la movilidad en TCP (§7.7)',
        refs: REFS.wireless.tcp,
        html: `
<p>A primera vista, lo inalámbrico no debería afectar a las capas de arriba: la capa de red sigue dando el mismo servicio best-effort, y TCP y UDP funcionan igual sobre enlaces inalámbricos. Y es cierto que <strong>funcionan</strong>. El problema está en la <strong>performance</strong> de TCP.</p>
<h4>El problema: TCP cree que toda pérdida es congestión</h4>
<p>En una red con móviles, un segmento puede perderse por tres motivos distintos:</p>
<ul>
<li><strong>Congestión</strong>: un buffer de router lleno.</li>
<li><strong>Errores de bit</strong> en el enlace inalámbrico, que son mucho más frecuentes que en el cable.</li>
<li><strong>Handover</strong>: demoras al reenrutar hacia el nuevo punto de conexión.</li>
</ul>
<p>Pero el ACK de TCP solo indica que <strong>algo no llegó bien</strong>, no por qué. TCP responde siempre igual: retransmite y <strong>achica la ventana de congestión</strong>. O sea, <strong>asume implícitamente que toda pérdida es congestión</strong>. Si fue un error de bit o un handover, bajar la tasa no tiene sentido: los buffers pueden estar vacíos y el camino libre. TCP frena sin motivo.</p>
<h4>Las tres soluciones</h4>
<ul>
<li><strong>Recuperación local</strong>: corregir los errores <strong>donde ocurren</strong>, en el enlace inalámbrico, antes de que TCP los vea. Es lo que hace el <strong>ARQ de 802.11</strong> (cada trama con su ACK y retransmisión), y en 4G/5G se combina ARQ con FEC.</li>
<li><strong>Que el emisor TCP sepa del enlace inalámbrico</strong>: distinguir las pérdidas por congestión en la parte cableada de las pérdidas por errores en la parte inalámbrica, y aplicar control de congestión <strong>solo</strong> a las primeras.</li>
<li><strong>Conexión partida (split connection)</strong>: cortar la conexión en <strong>dos</strong>: una del móvil al punto de acceso y otra del punto de acceso al otro extremo. El tramo inalámbrico puede usar TCP común o un protocolo especial sobre UDP. Las mediciones muestran que se usa mucho en redes celulares y que mejora bastante el rendimiento.</li>
</ul>
<h4>¿Y en la capa de aplicación?</h4>
<p>El espectro es compartido y escaso, así que las aplicaciones tienen que tratar el ancho de banda como un recurso caro: un servidor web no le manda a un celular el mismo contenido pesado que a una PC con cable. A cambio, la movilidad habilita aplicaciones que dependen de la <strong>ubicación</strong> y del <strong>contexto</strong>.</p>
<span class="tip">La idea que conecta con el capítulo 3: TCP fue diseñado para redes cableadas, donde <strong>perder un paquete ≈ congestión</strong>. En el aire esa equivalencia se rompe, y por eso aparecieron la recuperación local en el enlace y las conexiones partidas. Es un buen ejemplo de una suposición de una capa (transporte) que deja de valer cuando cambia otra (enlace).</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'seguridad',
    title: 'Seguridad en Redes',
    short: 'Seguridad',
    icon: '🔐',
    color: '#ef4444',
    layerTag: 'Bloque 7 · Cap. 8',
    tagline: 'Cripto, autenticación, TLS, IPsec, WPA, firewalls.',
    topics: [
      {
        title: 'Las propiedades deseadas',
        refs: REFS.seguridad.properties,
        widget: 'secprops-detail',
        html: `
<p>"Seguridad" no es una sola cosa: son <strong>cinco propiedades distintas e independientes</strong>, y <strong>cada una se consigue con un mecanismo diferente</strong>.</p>
<ul>
<li><strong>Confidencialidad</strong>, que nadie más lo <em>lea</em>. La ataca el <strong>sniffing</strong>; se consigue con <strong>cifrado</strong>.</li>
<li><strong>Integridad</strong>, que nadie lo <em>modifique</em> sin que se note. La ataca la <strong>alteración en tránsito</strong>; se consigue con <strong>hash + MAC/HMAC</strong>.</li>
<li><strong>Autenticación</strong>: saber <em>con quién</em> estás hablando (de entidad y de origen del mensaje). La atacan la <strong>suplantación, el MITM y el replay</strong>; se consigue con <strong>nonces + firma/MAC + certificados</strong>.</li>
<li><strong>No repudio</strong>, que el emisor no pueda <em>negar</em> después haber enviado. Se consigue <strong>únicamente con firma digital</strong>.</li>
<li><strong>Disponibilidad</strong>, que el servicio siga en pie. La atacan los <strong>DoS/DDoS</strong>; se defiende con <strong>redundancia, filtrado y rate limiting</strong>.</li>
</ul>
<span class="warn"><strong>Las tres confusiones que se preguntan:</strong> <strong>(1)</strong> integridad ≠ confidencialidad: un mensaje puede llegar íntegro pero leído por todos, o cifrado pero alterado; <strong>(2)</strong> <strong>cifrar no autentica</strong>: que el mensaje esté cifrado no prueba quién lo mandó; <strong>(3)</strong> <strong>el HMAC no da no repudio</strong>, porque los dos extremos comparten el secreto y cualquiera de los dos pudo generarlo.</span>`,
      },
      {
        title: 'Amenazas',
        refs: REFS.seguridad.threats,
        widget: 'mitm-detail',
        html: `
<p><strong>Pasivas</strong> (observan, difíciles de detectar): <strong>sniffing</strong>. <strong>Activas</strong>: <strong>spoofing</strong> (IP origen falsa), <strong>MITM</strong> (se interpone y se hace pasar por cada parte, la amenaza que justifica los certificados), <strong>hijacking</strong> (secuestrar una sesión adivinando secuencias), <strong>replay</strong> (reenviar un mensaje válido grabado, defensa: nonces), <strong>DoS/DDoS</strong> (SYN flood → SYN cookies), <strong>DNS poisoning / pharming</strong>, malware.</p>`,
      },
      {
        title: 'Simétrica, asimétrica e híbrida: el panorama completo',
        refs: REFS.seguridad.crypto,
        widget: 'crypto-detail',
        html: `
<p>Hay <strong>dos familias</strong> de criptografía, con virtudes opuestas, y la respuesta a "¿cuál se usa?" es <strong>las dos, combinadas</strong>.</p>
<p><strong>1 · Simétrica</strong> (AES, 3DES): <strong>una misma clave</strong> cifra y descifra. Es <strong>rapidísima</strong>, ideal para el volumen de datos. Sus dos problemas: <strong>cómo distribuir la clave</strong> a alguien que nunca viste sin que la intercepten, y que <strong>no escala</strong>. Para N usuarios que quieran hablar entre sí hacen falta <strong>N(N−1)/2</strong> claves distintas.</p>
<p><strong>2 · Asimétrica</strong> (RSA, Diffie-Hellman, ECC): cada uno tiene un <strong>par de claves</strong>. La <strong>pública</strong> se difunde libremente, la <strong>privada</strong> nunca sale de su dueño. Lo cifrado con una <strong>solo</strong> se abre con la otra. Para <strong>confidencialidad</strong> se cifra con la <strong>pública del receptor</strong> (solo él puede abrirlo). Resuelve la distribución de claves y baja a <strong>2N</strong> claves… pero es <strong>~1000× más lenta</strong>: cifrar un video entero con RSA sería inviable.</p>
<p><strong>3 · Híbrida</strong> ⭐: lo que se usa de verdad: se aprovecha <strong>cada una para lo que es buena</strong>. La asimétrica <strong>una sola vez</strong>, para ponerse de acuerdo en una <strong>clave de sesión simétrica</strong>; y de ahí en más <strong>AES para todo el tráfico</strong>. Como la clave de sesión es corta, el costo de la asimétrica se paga una vez y no duele.</p>
<span class="tip"><strong>Esto es exactamente TLS/HTTPS</strong> (y SSH, y las VPNs). Además, como la clave de sesión es <strong>distinta por conexión</strong>, romper una no compromete las demás. La autenticidad de la clave pública la garantiza el <strong>certificado</strong>: sin eso, todo el esquema cae por MITM.</span>
<p><strong>RSA</strong> se apoya en que <strong>factorizar el producto de dos primos grandes es inviable</strong> (<span class="formula">c = m^e mod n · m = c^d mod n</span>). <strong>Diffie-Hellman</strong> resuelve otra cosa: permite <strong>acordar una clave compartida sobre un canal inseguro sin transmitirla nunca</strong> (se apoya en la dureza del logaritmo discreto). También es vulnerable a MITM si no se combina con autenticación.</p>`,
      },
      {
        title: 'Modos de cifrado por bloques: ECB vs CBC',
        refs: REFS.seguridad.modes,
        widget: 'cbc-detail',
        html: `
<p>Un cifrador simétrico como AES trabaja sobre <strong>bloques de tamaño fijo</strong>. Elegir <em>cómo</em> encadenar esos bloques (el <strong>modo de operación</strong>) es tan importante como el algoritmo.</p>
<p><strong>ECB</strong> (Electronic Code Book) es lo obvio: cifrar <strong>cada bloque por separado</strong>, sin relación entre ellos. Tiene una falla grave: <strong>bloques de texto plano iguales producen bloques cifrados iguales</strong> → se <strong>filtra la estructura</strong> del mensaje. El ejemplo canónico es la imagen del pingüino: cifrada con ECB <strong>se sigue reconociendo el dibujo</strong>. El atacante no descifra nada, pero ve qué se repite y dónde.</p>
<p><strong>CBC</strong> (Cipher Block Chaining) lo arregla <strong>encadenando</strong>: cada bloque se mezcla (XOR) con el <strong>cifrado del bloque anterior</strong> antes de cifrarse (<span class="formula">c_i = K(m_i ⊕ c_(i−1))</span>) y el primero se mezcla con un <strong>IV (vector de inicialización) aleatorio</strong> que viaja en claro. Resultado: bloques repetidos dan cifrados distintos, y <strong>el mismo mensaje cifrado dos veces se ve diferente</strong> (porque el IV cambia).</p>
<span class="warn"><strong>NUNCA reusar un IV con la misma clave.</strong> Si el IV se repite vuelven a aparecer los patrones y el cifrado se vuelve atacable: es exactamente <strong>lo que rompió a WEP</strong> (IV de solo 24 bits, que se repetía a las pocas horas de tráfico).</span>`,
      },
      {
        title: 'Autenticación: la escalera ap1.0 → ap5.0',
        refs: REFS.seguridad.auth,
        widget: 'authproto-detail',
        html: `
<p>El relato más pedido del capítulo: cómo cada intento "obvio" de autenticar se rompe.</p>
<ul>
<li><strong>ap1.0</strong>: "soy Alice": <strong>cualquiera puede decirlo</strong>.</li>
<li><strong>ap2.0</strong>: + su dirección IP: cae con <strong>IP spoofing</strong> (nada impide poner una IP origen falsa).</li>
<li><strong>ap3.0</strong>: + contraseña: cae con <strong>sniffing</strong> (viaja en claro; se escucha una vez y listo).</li>
<li><strong>ap3.1</strong>: contraseña <em>cifrada</em>: <strong>cae igual, por replay</strong>. Y este es el punto fino: Trudy <strong>no necesita descifrar nada</strong>. Graba los bytes cifrados tal cual y los <strong>reenvía</strong>. Bob los descifra, dan bien, y la deja pasar.</li>
<li><strong>ap4.0</strong> ✔: Bob manda un <strong>nonce R</strong> (número aleatorio de un solo uso) y Alice responde <span class="formula">K(R)</span>. Como R <strong>cambia en cada intento</strong>, lo grabado antes ya no sirve.</li>
<li><strong>ap5.0</strong>: la misma idea con <strong>clave pública</strong>: Alice <strong>firma el nonce con su privada</strong> y Bob verifica con la pública. Ventaja: no hace falta un secreto compartido previo. Pero <strong>cae por MITM</strong> si Trudy logra hacerle creer a Bob que <em>su</em> clave pública es la de Alice.</li>
</ul>
<span class="tip">Las dos moralejas: el <strong>nonce</strong> prueba que Alice está <strong>viva y respondiendo AHORA</strong> (mata el replay), y la criptografía de clave pública <strong>siempre necesita certificados</strong> para no caer en MITM. Y la general: <strong>cifrar no es autenticar</strong>.</span>`,
      },
      {
        title: 'Integridad: hash, HMAC, firma digital y PKI',
        refs: REFS.seguridad.integrity,
        widget: 'sign-detail',
        html: `
<p>Cuatro escalones, cada uno tapando el agujero del anterior.</p>
<p><strong>1 · Hash criptográfico</strong> (SHA-256; MD5 y SHA-1 ya inseguros): huella de <strong>tamaño fijo</strong>, de <strong>una sola vía</strong> y resistente a colisiones. Detecta alteraciones… <strong>pero no frente a un atacante</strong>: como el hash es público, Trudy puede cambiar el mensaje <strong>y recalcular la huella</strong>.</p>
<p><strong>2 · MAC / HMAC</strong>: se mezcla el mensaje con un <strong>secreto compartido</strong> antes de hashear. Ahora Trudy no puede fabricar una huella válida → <strong>integridad + autenticación de origen</strong>. <em>Ojo con la sigla: Message Authentication Code ≠ la dirección MAC de capa 2.</em> Su límite: como <strong>los dos extremos comparten el secreto, los dos pueden generarlo</strong> → <strong>no hay no repudio</strong>.</p>
<p><strong>3 · Firma digital</strong>: se calcula el hash del mensaje y se <strong>cifra con la clave PRIVADA del emisor</strong> (al revés que para confidencialidad, que era la pública del receptor). Cualquiera verifica con la pública. Da integridad + autenticación + <strong>NO REPUDIO</strong>, porque <strong>solo el dueño de la privada pudo generarla</strong>. Se firma el <strong>hash</strong> y no el mensaje entero por eficiencia.</p>
<p><strong>4 · Certificados y PKI</strong>: todo lo anterior asume que tenés la <strong>clave pública correcta</strong>. Si Trudy sustituye la clave pública, firma con la suya y le hace creer a Bob que es Alice → <strong>MITM</strong>. Solución: una <strong>CA</strong> verifica la identidad y <strong>firma un certificado X.509</strong> (identidad + clave pública + validez + firma de la CA). El navegador lo valida con la pública de la CA que ya tiene en su <strong>trust store</strong>, siguiendo la <strong>cadena de confianza</strong> hasta una <strong>CA raíz</strong>.</p>
<span class="warn">Dos confusiones que se preguntan: <strong>(1)</strong> ni el HMAC ni la firma <strong>ocultan</strong> el mensaje. Dan integridad/autenticación, <strong>no confidencialidad</strong>; para eso hay que cifrar aparte. <strong>(2)</strong> integridad y confidencialidad son <strong>independientes</strong>: una no implica la otra.</span>`,
      },
      {
        title: 'E-mail seguro y PGP (§8.5)',
        refs: REFS.seguridad.email,
        html: `
<p>Se puede agregar seguridad en <strong>cualquiera de las cuatro capas de arriba</strong>, y el capítulo las recorre de arriba hacia abajo: e-mail (aplicación), TLS (transporte), IPsec (red) y 802.11 (enlace). ¿Por qué en varias capas y no solo en la de red? Por dos razones: la seguridad de capa de red da una "cobertura general", pero <strong>no puede autenticar a un usuario</strong> (un sitio de compras no puede identificar a su cliente con IPsec), y además es <strong>mucho más fácil desplegar algo en las capas altas</strong>: alcanza con el código del cliente y del servidor.</p>
<h4>Diseñar un e-mail seguro, paso a paso</h4>
<p>Alice le quiere mandar un mail a Bob, y Trudy quiere meterse. Lo que quieren: <strong>confidencialidad</strong>, <strong>autenticación del emisor</strong>, <strong>integridad</strong> y <strong>autenticación del receptor</strong> (que Alice le esté escribiendo de verdad a Bob y no a un impostor).</p>
<ol>
<li><strong>Solo confidencialidad (Fig. 8.19)</strong>: cifrar todo con la clave pública de Bob sería lento para mensajes largos. Entonces Alice elige una <strong>clave de sesión simétrica K<sub>S</sub></strong> al azar, cifra el mensaje con K<sub>S</sub>, cifra K<sub>S</sub> con la <strong>pública de Bob</strong>, y manda las dos cosas juntas. Bob recupera K<sub>S</sub> con su privada y con ella descifra el mensaje. Es el <strong>esquema híbrido</strong>.</li>
<li><strong>Solo autenticación e integridad (Fig. 8.20)</strong>: Alice calcula el <strong>hash</strong> del mensaje, lo <strong>firma con su privada</strong> y manda el mensaje en claro junto con la firma. Bob verifica la firma con la <strong>pública de Alice</strong> y la compara con su propio hash del mensaje.</li>
<li><strong>Las tres cosas juntas (Fig. 8.21)</strong>: Alice primero arma el paquete del paso 2 (mensaje + hash firmado) y después lo trata como si fuera un mensaje y le aplica el paso 1 (cifrado con K<sub>S</sub>, y K<sub>S</sub> cifrada con la pública de Bob).</li>
</ol>
<p>Fijate el detalle que se pregunta: <strong>cada uno usa criptografía de clave pública DOS veces</strong>. Alice usa <strong>su privada</strong> (para firmar) y la <strong>pública de Bob</strong> (para cifrar K<sub>S</sub>). Bob usa <strong>su privada</strong> (para recuperar K<sub>S</sub>) y la <strong>pública de Alice</strong> (para verificar la firma).</p>
<span class="warn">El problema que queda: Alice necesita la clave pública de Bob y viceversa. Si Trudy logra hacerle creer a Alice que <em>su</em> clave pública es la de Bob, recibe los mensajes dirigidos a Bob. La solución habitual son los <strong>certificados de una CA</strong>.</span>
<h4>PGP (Pretty Good Privacy)</h4>
<p>Lo escribió <strong>Phil Zimmermann en 1991</strong> y su diseño es, en esencia, el de la Fig. 8.21. Según la versión usa MD5 o SHA para el hash; CAST, triple-DES o IDEA como cifrado simétrico; y RSA como cifrado de clave pública.</p>
<ul>
<li>Al instalarlo genera el par de claves del usuario. La pública se publica en su sitio web o en un servidor de claves; la privada queda protegida con una <strong>contraseña</strong>.</li>
<li>Permite <strong>firmar</strong>, <strong>cifrar</strong>, o <strong>las dos cosas</strong>. Un mensaje firmado se ve como el texto en claro seguido de un bloque <code>BEGIN PGP SIGNATURE</code>, que es el hash firmado; uno cifrado es todo un bloque ilegible <code>BEGIN PGP MESSAGE</code>.</li>
<li><strong>Certificación sin CA: la web of trust.</strong> Alice puede certificar cualquier par clave/usuario que crea legítimo, y puede declarar que confía en otro usuario para que avale más claves. Hasta se hacen <strong>key-signing parties</strong>: la gente se junta en persona, intercambia claves públicas y las firma con su privada.</li>
</ul>
<span class="tip">Por qué está en el capítulo: es el ejemplo de que <strong>con las piezas ya vistas</strong> (cifrado simétrico, de clave pública, hash, firma) se arma un sistema completo. Y la diferencia con TLS: PGP usa <strong>confianza distribuida</strong> (web of trust) en vez de <strong>autoridades centrales</strong> (CAs).</span>`,
      },
      {
        title: 'TLS (transporte) → HTTPS',
        refs: REFS.seguridad.tls,
        widget: 'tls-detail',
        html: `
<p><strong>TLS</strong> es el esquema <strong>híbrido</strong> de la sección anterior, hecho protocolo. Se ubica <strong>entre la aplicación y TCP</strong>: la app le entrega bytes a TLS, TLS los cifra y se los pasa a TCP. Por eso <strong>HTTPS = HTTP sobre TLS</strong>, sin cambiar HTTP en nada, y por eso también lo usan SMTP, IMAP y cualquier otra app.</p>
<h4>Las tres fases</h4>
<ol>
<li><strong>Handshake</strong>: el cliente y el servidor se ponen de acuerdo. El servidor manda su <strong>certificado</strong> (con su clave pública firmada por una CA); el cliente lo <strong>valida contra su trust store</strong>. Recién ahí sabe que está hablando con quien cree.</li>
<li><strong>Derivación de claves</strong>: se acuerda un secreto compartido (<strong>PMS</strong>, <em>Pre-Master Secret</em>) y de él sale el <strong>Master Secret</strong> (MS).</li>
<li><strong>Transferencia</strong>: todo el tráfico va cifrado con criptografía <strong>simétrica</strong> (rápida), en <em>records</em> con su MAC.</li>
</ol>
<h4>Por qué salen 4 claves y no 1</h4>
<p>Del Master Secret se derivan <strong>cuatro</strong> claves distintas: <strong>una de cifrado y una de MAC, para CADA sentido</strong> de la comunicación. La razón: usar claves separadas para cifrar y para autenticar, y separadas por dirección, <strong>aísla los riesgos</strong>. Si una se ve comprometida no cae todo, y se evitan ataques que mezclan mensajes de un sentido con el otro (reflexión).</p>
<p>Es el TLS simplificado del libro, parecido a TLS 1.2. En <strong>TLS 1.3</strong> el cifrado ya incluye la integridad (AEAD), así que no hay claves de MAC aparte.</p>
<h4>Las tres defensas que se preguntan</h4>
<ul>
<li><strong>Nonces</strong>: cliente y servidor aportan cada uno un número aleatorio al handshake, así que <strong>el Master Secret es distinto en cada sesión</strong>. Eso impide el <strong>replay de una sesión entera</strong>: grabar el handshake de ayer no sirve hoy.</li>
<li><strong>Números de secuencia</strong>: van incluidos en el cálculo del MAC de cada record. Impiden el <strong>replay o el reordenamiento DENTRO</strong> de una misma sesión. Y como van en el MAC y no en claro, no se pueden falsear.</li>
<li><strong>close-notify</strong>: un mensaje explícito de cierre, autenticado. Sin él, un atacante podría <strong>cortar la conexión TCP a mitad</strong> y hacerle creer al receptor que el mensaje terminó ahí (<strong>truncation attack</strong>): peligroso si lo que se corta es, por ejemplo, la parte final de una transacción.</li>
</ul>
<h4>TLS 1.3</h4>
<ul>
<li><strong>Handshake en 1-RTT</strong> (contra 2 de TLS 1.2), y <strong>0-RTT</strong> al reconectarse con un servidor ya conocido: se manda dato útil en el primer mensaje. Esto importa muchísimo para la latencia de la web.</li>
<li><strong>Se eliminaron los cifradores viejos y rotos</strong> (RC4, MD5, SHA-1, RSA para intercambio de claves): en vez de "negociar y ojalá elijan bien", directamente <strong>no están disponibles</strong>.</li>
<li><strong>Forward secrecy por defecto</strong>: el intercambio de claves es siempre <strong>Diffie-Hellman efímero</strong>. Consecuencia clave: si mañana alguien roba la clave privada del servidor, <strong>no puede descifrar el tráfico que grabó ayer</strong>, porque las claves de sesión eran temporales y ya no existen.</li>
</ul>
<span class="tip">Conecta con el resto del capítulo: TLS es <strong>híbrido</strong> (asimétrica para acordar, simétrica para el volumen), usa <strong>certificados</strong> para frenar el MITM, <strong>MACs</strong> para integridad y <strong>nonces</strong> contra replay. Es el ejemplo integrador de todo lo anterior.</span>`,
      },
      {
        title: 'IPsec (red) → VPNs',
        refs: REFS.seguridad.ipsec,
        widget: 'ipsec-detail',
        html: `
<p>Si TLS protege <strong>una conexión</strong> desde la capa de transporte, <strong>IPsec protege los datagramas en la capa de RED</strong>. La diferencia de altura tiene una consecuencia grande: es <strong>transparente para las aplicaciones</strong>. Protege <em>todo</em> el tráfico IP (incluido UDP, ICMP y lo que sea) <strong>sin que las apps tengan que enterarse ni modificarse</strong>.</p>
<h4>Security Associations (SA)</h4>
<p>Antes de mandar nada, los extremos establecen una <strong>SA</strong>: un "contrato" que fija <strong>qué claves y qué algoritmos</strong> se usan. Dos detalles que se preguntan:</p>
<ul>
<li>Las SAs son <strong>UNIDIRECCIONALES</strong>: para una comunicación en ambos sentidos hacen falta <strong>dos</strong>.</li>
<li>Cada una se identifica con un <strong>SPI</strong> (Security Parameter Index), que viaja en el paquete para que el receptor sepa <strong>qué SA aplicar</strong> al descifrarlo.</li>
</ul>
<h4>Los dos modos</h4>
<ul>
<li><strong>Modo transporte</strong>: se protege <strong>solo el payload</strong>; el header IP original queda <strong>visible</strong>. Es el caso <strong>host-a-host</strong>, entre dos máquinas que hablan IPsec directamente.</li>
<li><strong>Modo túnel</strong>: se cifra el <strong>datagrama IP ENTERO</strong> (header incluido) y se lo <strong>encapsula como payload de un datagrama nuevo</strong>. Es el caso de las <strong>VPN gateway-a-gateway</strong>, y tiene una ventaja clave: como el header original va adentro y cifrado, <strong>se ocultan las IPs internas</strong> de ambas redes. Un observador solo ve tráfico entre los dos gateways, sin saber quién habla con quién adentro.</li>
</ul>
<h4>Los dos protocolos</h4>
<ul>
<li><strong>AH</strong> (Authentication Header): da <strong>integridad y autenticación de origen</strong>, pero <strong>NO confidencialidad</strong>: los datos viajan <strong>en claro</strong>, solo autenticados. Casi no se usa.</li>
<li><strong>ESP</strong> (Encapsulating Security Payload): agrega <strong>confidencialidad</strong> a lo anterior. Es <strong>el que se usa prácticamente siempre</strong>: si vas a montar todo el aparato criptográfico, no tiene mucho sentido dejar los datos legibles.</li>
</ul>
<h4>IKE</h4>
<p>Configurar SAs a mano en cientos de equipos sería inviable. <strong>IKE</strong> (Internet Key Exchange) es el <strong>"handshake" de IPsec</strong>: autentica a las partes (con certificados o secreto compartido) y <strong>negocia automáticamente</strong> las SAs, los algoritmos y las claves. Incluyendo su <strong>renovación periódica</strong>. Es el equivalente funcional del handshake de TLS.</p>
<span class="tip"><strong>TLS vs IPsec</strong>, la comparación que cierra el tema: <strong>TLS</strong> va en <strong>transporte</strong>, protege <strong>una aplicación a la vez</strong> (y la app tiene que usarlo explícitamente), pero se despliega sin tocar el sistema operativo. <strong>IPsec</strong> va en <strong>red</strong>, protege <strong>TODO el tráfico de forma transparente</strong>, y por eso es lo que se usa para <strong>VPNs</strong>: conectar dos sucursales o un empleado remoto como si estuvieran en la misma LAN privada.</span>`,
      },
      {
        title: 'WiFi seguro: WEP → WPA2 → WPA3',
        refs: REFS.seguridad.wifi,
        widget: 'wpa-detail',
        html: `
<p>El caso de estudio perfecto del capítulo: una historia de <strong>tres intentos</strong>, donde cada uno cae por un error de diseño distinto y concreto.</p>
<h4>WEP: cómo NO hacerlo</h4>
<p>WEP usaba el cifrador de flujo <strong>RC4</strong> con una clave compartida más un <strong>IV</strong> que viajaba <strong>en claro</strong> en cada trama. Sus fallas:</p>
<ul>
<li><strong>IV de solo 24 bits.</strong> En una red con tráfico, los IVs <strong>se agotan y se repiten en pocas horas</strong>. Y con un cifrador de flujo, <strong>reusar el par (clave, IV) es fatal</strong>: si dos tramas se cifran con el mismo keystream, haciendo XOR entre los dos textos cifrados <strong>la clave se cancela</strong> y queda el XOR de los dos textos planos. Es exactamente la regla de oro que vimos en el tema de modos de cifrado: <strong>nunca reusar un IV con la misma clave</strong>.</li>
<li><strong>Claves cortas</strong> (40 bits en la versión original) y <strong>estáticas</strong>: la misma para todos los usuarios y sin rotación.</li>
<li><strong>Integridad con CRC-32</strong>, que es un checksum <strong>lineal, no criptográfico</strong>: un atacante puede modificar el mensaje y <strong>ajustar el CRC</strong> para que siga dando bien. No era un MAC.</li>
<li><strong>Sin autenticación mutua</strong>: el cliente no verificaba al AP → <strong>rogue AP</strong> trivial.</li>
</ul>
<p>Resultado: hoy se rompe una red WEP en <strong>minutos</strong> con herramientas públicas.</p>
<h4>802.11i / WPA2: las cuatro fases</h4>
<ol>
<li><strong>Descubrimiento</strong>: el AP anuncia su presencia y qué formas de autenticación y cifrado soporta; el cliente elige.</li>
<li><strong>Autenticación mutua y clave maestra (MSK)</strong>: acá se separan las dos variantes:
<ul>
<li><strong>Enterprise</strong>: se autentica con <strong>EAP</strong> contra un <strong>servidor de autenticación (AS)</strong> externo, típicamente RADIUS. Cada usuario tiene <strong>sus propias credenciales</strong>, y el AP solo hace de intermediario. Es <strong>autenticación mutua</strong>: el cliente también verifica al servidor, así que un rogue AP no cuela.</li>
<li><strong>Personal (PSK)</strong>: una <strong>clave precompartida</strong>. La contraseña del WiFi de tu casa.</li>
</ul>
</li>
<li><strong>Four-way handshake</strong>: cliente y AP intercambian <strong>nonces</strong> y de ahí derivan las claves de sesión. Sale una <strong>clave par-a-par (PTK)</strong>, distinta para cada cliente, más una <strong>clave de grupo (GTK)</strong> compartida para el tráfico <strong>broadcast/multicast</strong>. También sirve para <strong>confirmar que ambos conocen la clave maestra</strong> sin transmitirla.</li>
<li><strong>Tráfico cifrado</strong>: con <strong>AES-CCMP</strong> (AES en un modo que da confidencialidad <em>e</em> integridad con un MAC de verdad, no un CRC).</li>
</ol>
<span class="tip">Los dos puntos finos del four-way handshake: <strong>(1)</strong> las claves de sesión son <strong>por cliente y por sesión</strong>, así que saber la contraseña no alcanza para leer el tráfico de otro. Pero en WPA2-Personal, quien la sabe <strong>y además captura el handshake de ese cliente</strong> puede derivar su PTK y descifrarlo: la PTK sale de la contraseña más nonces y MACs que viajan en claro. Lo evitan <strong>WPA2-Enterprise</strong> (cada usuario tiene su clave maestra) y <strong>WPA3-SAE</strong>; <strong>(2)</strong> la clave maestra <strong>nunca viaja</strong> por el aire: lo que viajan son nonces, y las claves se <em>derivan</em> a los dos lados. Es la misma idea de los nonces de ap4.0.</span>
<h4>KRACK y WPA3</h4>
<p><strong>KRACK</strong> (2017) atacó justamente el <em>four-way handshake</em>: forzando la <strong>retransmisión</strong> de uno de los mensajes, lograba que el cliente <strong>reinstalara una clave ya usada</strong> y <strong>reiniciara su contador de nonces</strong> → volvía a aparecer el reuso de keystream, el mismo pecado de WEP. Lo grave es que era una falla del <strong>protocolo</strong>, no de una implementación.</p>
<p><strong>WPA3</strong> (2018) sigue usando el four-way handshake, pero <strong>no deja reinstalar una clave que ya está en uso</strong>. Además agrega:</p>
<ul>
<li><strong>SAE</strong> (<em>Simultaneous Authentication of Equals</em>) antes del four-way handshake: un intercambio tipo Diffie-Hellman del que sale la clave maestra, y que hace <strong>inviables los ataques de diccionario offline</strong>. Con WPA2, capturando el handshake se podía probar contraseñas sin límite en una máquina propia; con SAE cada intento requiere <strong>interactuar con la red</strong>.</li>
<li><strong>Forward secrecy</strong>: si alguien descubre la contraseña del WiFi mañana, <strong>no puede descifrar el tráfico que grabó ayer</strong>.</li>
<li><strong>Claves más largas</strong> y cifrado (aunque sin autenticar) en <strong>redes abiertas</strong>, para que en un WiFi público el de al lado no lea tu tráfico en claro.</li>
</ul>
<span class="warn">Ojo con el alcance, que se pregunta: WPA/WPA2/WPA3 protegen <strong>solamente el enlace inalámbrico</strong>, entre tu dispositivo y el AP. <strong>De ahí en adelante el tráfico va como siempre</strong>. Por eso <strong>WPA no reemplaza a TLS</strong>: para protección punta a punta hace falta HTTPS igual, y por eso conectarte a un WiFi público es riesgoso aunque tenga contraseña.</span>`,
      },
      {
        title: 'Seguridad en 4G/5G: autenticación y acuerdo de claves (AKA, §8.8.2)',
        refs: REFS.seguridad.cellular,
        html: `
<p>Los objetivos son los mismos que en 802.11: que el móvil y la estación base <strong>deriven una clave simétrica</strong> para cifrar lo que viaja por el aire, que la red <strong>autentique al dispositivo</strong> y que el dispositivo <strong>autentique a la red</strong>. Esto último no es un detalle: hay casos documentados de <strong>estaciones base truchas</strong> que atraen a los celulares para atacarlos. La diferencia con WiFi es que el móvil puede estar en su red hogar o en una <strong>red visitada</strong>, y entonces las dos redes tienen que colaborar.</p>
<p>Los actores (Fig. 8.33): el móvil (M), la estación base (BS), la <strong>MME</strong> de la red a la que se conecta y la <strong>HSS</strong> de su red hogar. La MME y la HSS juntas cumplen el papel del servidor de autenticación de 802.11. La clave del protocolo: el móvil y la HSS comparten <strong>de antemano</strong> un secreto, <strong>K<sub>HSS-M</sub></strong>, guardado en la <strong>tarjeta SIM</strong> y en la base de datos de la HSS.</p>
<h4>El protocolo AKA de 4G, paso a paso</h4>
<ol>
<li><strong>(a) Pedido a la HSS</strong>: el móvil manda un mensaje de <em>attach</em> con su <strong>IMSI</strong>. La MME se lo reenvía a la HSS de la red hogar junto con información de la red visitada.</li>
<li><strong>(b) Respuesta de la HSS</strong>: con K<sub>HSS-M</sub>, la HSS calcula un <strong>auth_token</strong> (algo que solo puede generar quien conozca el secreto, por ejemplo el IMSI cifrado con K<sub>HSS-M</sub>) y una <strong>respuesta esperada xres<sub>HSS</sub></strong>. La MME se guarda xres<sub>HSS</sub> y le pasa el token al móvil. La MME solo hace de intermediaria: <strong>nunca conoce el secreto</strong>.</li>
<li><strong>(c) El móvil autentica a la red</strong>: descifra el auth_token con su secreto; si obtiene su IMSI, sabe que del otro lado está su HSS legítima. Después calcula <strong>res<sub>M</sub></strong>, haciendo la misma cuenta que hizo la HSS, y se la manda a la MME.</li>
<li><strong>(d) La red autentica al móvil</strong>: la MME compara res<sub>M</sub> con xres<sub>HSS</sub>. Si coinciden, el móvil demostró que conoce el secreto. La MME avisa que la <strong>autenticación mutua</strong> terminó y le pasa claves a la estación base.</li>
<li><strong>(e) Derivación de claves</strong>: el móvil y la estación base derivan las claves para cifrar sus tramas, <strong>separadas para el plano de datos y el de control</strong>, con <strong>AES</strong> como en 802.11.</li>
</ol>
<h4>Qué cambia en 5G</h4>
<ul>
<li>En 4G la decisión la toma la MME de la red <strong>visitada</strong>; en 5G la toma la red <strong>hogar</strong>, y la visitada queda como intermediaria.</li>
<li>Además de AKA, 5G suma <strong>AKA'</strong> (parecido, pero sobre <strong>EAP</strong>, como 802.11) y un protocolo para <strong>IoT</strong> que no necesita un secreto compartido previo.</li>
<li>El <strong>IMSI se cifra con clave pública</strong>, así que la identidad permanente del dispositivo <strong>nunca viaja en claro</strong>.</li>
</ul>
<span class="tip">Es el mismo patrón que la escalera de autenticación: probar que conocés un secreto <strong>sin mandarlo</strong>, y en las dos direcciones. Comparado con WPA2: la SIM cumple el papel de la contraseña, y la HSS el del servidor de autenticación.</span>`,
      },
      {
        title: 'Firewalls e IDS/IPS',
        refs: REFS.seguridad.firewalls,
        widget: 'firewall-detail',
        html: `
<p>Un <strong>firewall</strong> tiene <strong>tres objetivos</strong> que se preguntan juntos: <strong>(1)</strong> TODO el tráfico entre adentro y afuera pasa por él, <strong>(2)</strong> solo pasa lo autorizado por la política, <strong>(3)</strong> él mismo es <strong>resistente</strong> a ataques (si lo comprometen, no sirvió de nada).</p>
<p><strong>Filtro stateless (de paquetes)</strong>: decide con <strong>reglas fijas sobre los campos del header</strong>. IPs, puertos, protocolo, flags. Evalúa cada paquete <strong>aislado, sin memoria</strong>. Es <strong>rapidísimo</strong>, pero <strong>ciego al contexto</strong>: como para dejar entrar las respuestas web hay que permitir tráfico entrante desde el puerto 80 hacia puertos altos, un atacante puede <strong>forjar un paquete con puerto origen 80 y el flag ACK</strong> y <strong>colarse</strong> aunque nunca haya existido esa conexión (está animado en el diagrama).</p>
<p><strong>Firewall stateful</strong>: mantiene una <strong>tabla de conexiones</strong> y solo deja entrar tráfico que <strong>machea una conexión que la red interna inició</strong>. El mismo paquete forjado de antes <strong>se descarta</strong>, porque no hay entrada que le corresponda. Al cerrarse la conexión (FIN) o vencer por timeout, la entrada se borra. Costo: hay que <strong>mantener estado</strong> (memoria y CPU por conexión).</p>
<p><strong>Application gateway / proxy</strong>: no mira headers sino que <strong>termina la conexión</strong> e inspecciona el <strong>contenido de capa de aplicación</strong>, abriendo él mismo la conexión al destino. Permite políticas <strong>por usuario</strong> y filtrado por contenido; a cambio es más lento y hace falta uno por aplicación.</p>
<p><strong>Arquitectura DMZ</strong>: los servidores públicos (web, mail, DNS) van en una <strong>zona intermedia entre dos firewalls</strong>, no en la red interna. ¿Por qué? Porque son los <strong>más expuestos</strong>: tienen que aceptar conexiones de cualquiera. Si comprometen el servidor web, el atacante queda <strong>atrapado en la DMZ</strong>, con el firewall interno todavía adelante.</p>
<p><strong>IDS vs IPS</strong>: ambos hacen <strong>deep packet inspection</strong> (miran el contenido, no solo headers) y detectan por <strong>firma</strong> (base de ataques conocidos, <em>Snort</em>) o por <strong>anomalía</strong> (desvíos estadísticos del tráfico normal: pescan ataques nuevos, pero con más <strong>falsos positivos</strong>). La diferencia: el <strong>IDS es pasivo</strong>. Está al costado y <strong>avisa</strong>; el <strong>IPS está en línea</strong> en el camino del tráfico y <strong>bloquea</strong>. El IPS es más potente pero más riesgoso: un falso positivo <strong>corta tráfico legítimo</strong>.</p>
<span class="tip"><strong>Conclusión del capítulo</strong>: <strong>defense in depth</strong>. Ninguna capa alcanza sola. La seguridad es un <strong>proceso continuo</strong>, no un producto; el sistema es tan seguro como su <strong>eslabón más débil</strong>; y siempre hay <strong>trade-off</strong> seguridad / performance / usabilidad.</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'integrador',
    title: 'Un día en la vida de una petición web',
    short: 'Integrador',
    icon: '🚀',
    color: '#fbbf24',
    layerTag: 'Bloque 8 · Cap. 6.7',
    tagline: 'El relato que lo une todo: todas las capas en un solo flujo.',
    topics: [
      {
        title: 'El relato que junta todo',
        refs: REFS.integrador.day,
        widget: 'day-detail',
        html: `
<p>Escenario: enchufás una notebook a una red y escribís <code>www.google.com</code>. En 30 segundos de navegación pasa <strong>el programa entero de la materia</strong>. Dale play y seguí cada paso nombrando la capa y el protocolo.</p>`,
      },
      {
        title: 'El checklist del relato (para repasar sin la animación)',
        html: `
<ul>
<li><strong>1. DHCP</strong> (app/UDP): DORA en broadcast → IP + máscara + gateway + DNS.</li>
<li><strong>2. ARP</strong> (enlace): la MAC del gateway (¡no la del destino final!). El switch floodea y aprende.</li>
<li><strong>3. DNS</strong> (app/UDP 53): query al Local; sin caché → root → TLD → authoritative. La CDN elige el server por vos.</li>
<li><strong>4. NAT</strong> (red): reescritura IP:puerto al salir y al volver.</li>
<li><strong>5. TCP</strong> (transporte): three-way handshake, luego confiabilidad + congestión.</li>
<li><strong>6. TLS</strong> (si es HTTPS): certificado → CA raíz, PMS → claves de sesión.</li>
<li><strong>7. HTTP</strong>: GET → 200 OK, y el browser renderiza.</li>
<li><strong>En cada router</strong>: LPM, TTL−1 (ICMP si muere), MACs reescritas. La IP no cambia, salvo en el NAT de tu casa. Rutas pre-armadas por OSPF (intra) y BGP (inter).</li>
</ul>
<span class="tip">Si contás esto de corrido y con seguridad, demostrás que entendés cómo encaja TODO.</span>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'machete',
    title: 'Machete de puntos de examen',
    short: 'Machete',
    icon: '📌',
    color: '#10b981',
    layerTag: 'Apéndice',
    tagline: 'Los puntos que caen seguro, listos para repasar antes de entrar.',
    topics: [
      {
        title: 'Fundamentos y retardos',
        html: `
<ul>
<li><span class="formula">d_trans = L/R</span> (empujar bits) vs <span class="formula">d_prop = d/s</span> (viaje físico). Ancho de banda vs distancia. No confundir. Satélite = d_trans chico, d_prop enorme.</li>
<li>Throughput end-to-end = <strong>bottleneck</strong> = min(Ri).</li>
<li>Retardo de <strong>cola</strong> = el único variable → <strong>jitter</strong>. La/R → 1 = colas explotan.</li>
<li>Paquetes = multiplexación estadística, eficiente, sin garantías; circuitos = reserva fija, garantizado pero desperdiciado. Cálculo: 1 Mbps, usuarios 100 kbps al 10% → circuitos <strong>10</strong>, paquetes <strong>~35</strong>.</li>
<li><strong>store-and-forward</strong>: el router recibe el paquete ENTERO antes de reenviar → N enlaces cuestan N·L/R.</li>
<li>Capas: hosts las <strong>4</strong>; routers hasta <strong>red</strong>; switches hasta <strong>enlace</strong>. Unidades: mensaje / segmento / datagrama / trama.</li>
</ul>`,
      },
      {
        title: 'Aplicación',
        html: `
<ul>
<li>HTTP <strong>stateless</strong>; estado = cookies. Conditional GET → <strong>304</strong>. HTTP/2 multiplexación; HTTP/3 sobre QUIC.</li>
<li>SMTP = <strong>push</strong> (25, envío); IMAP/POP = <strong>pull</strong> (lectura).</li>
<li>DNS: UDP/53, root → TLD → authoritative, caching con TTL. Recursiva (host→local) vs iterativa (local→resto). A/AAAA/NS/CNAME/MX.</li>
<li>P2P <strong>autoescala</strong>: en C-S el término es N·F/u_s (lineal con N); en P2P es N·F/(u_s + Σu_i). El denominador <strong>crece con N</strong>. BitTorrent: rarest first + tit-for-tat + optimistic unchoke.</li>
<li>CDN: enter-deep vs bring-home, redirección por <strong>DNS</strong> (CNAME → DNS de la CDN), anycast. <strong>DASH</strong>: la inteligencia está en el CLIENTE, sobre HTTP común.</li>
<li>HTTP/2 arregla el HOL <em>de HTTP</em> pero NO el <strong>HOL de TCP</strong> (una pérdida frena todos los streams) → eso lo arregla HTTP/3 sobre QUIC.</li>
</ul>`,
      },
      {
        title: 'Transporte',
        html: `
<ul>
<li>TCP demultiplexa por <strong>cuádrupla</strong>; UDP por (IP, puerto) destino.</li>
<li>GBN (ACK acumulativo, 1 timer, retransmite ventana) vs SR (individual, timer por paquete; ventana ≤ mitad del espacio).</li>
<li><span class="formula">Timeout = EstimatedRTT + 4·DevRTT</span>. Karn: no medir retransmitidos; timeout → RTO ×2.</li>
<li>Fast retransmit = <strong>3 ACKs duplicados</strong>.</li>
<li><strong>Tahoe</strong>: toda pérdida → cwnd = 1. <strong>Reno</strong>: 3 dup ACK → mitad (fast recovery); solo timeout → 1.</li>
<li>CUBIC: función cúbica del tiempo (alto BDP). BBR: señal = delay, no pérdida (YouTube/B4).</li>
<li>Flujo (rwnd, receptor) ≠ congestión (cwnd, red). Se manda min(cwnd, rwnd).</li>
<li>Handshake <strong>3 vías</strong> (son 3 porque es full-duplex: hay que sincronizar 2 ISN); cierre 4 vías + TIME_WAIT (2·MSL). QUIC: UDP + TLS integrado + streams sin HOL + migración de conexión.</li>
<li>TCP es <strong>byte-stream</strong>: numera BYTES y <strong>NO preserva los límites de los mensajes</strong> (UDP sí: 1 datagrama = 1 mensaje).</li>
<li><strong>SYN cookies</strong>: el server no guarda estado; el ISN del SYN-ACK es un hash de la cuádrupla, y si vuelve el ACK recién ahí crea la conexión.</li>
<li>rdt: 1.0 perfecto → 2.0 checksum+ACK/NAK → 2.1/2.2 <strong>nº de secuencia</strong> (ACK duplicado en vez de NAK) → 3.0 <strong>timer</strong>. Stop-and-wait: <span class="formula">U = (L/R)/(RTT + L/R)</span> → 0,027% en 1 Gbps.</li>
</ul>`,
      },
      {
        title: 'Red: data plane',
        html: `
<ul>
<li><strong>LPM</strong>: gana el prefijo más largo. CIDR → agregación. Lookup con TCAM.</li>
<li>/x → <span class="formula">2^(32−x)</span> direcciones, −2 útiles.</li>
<li>Reensamblado: <strong>solo en destino</strong>. IPv6 no fragmenta en routers, sin checksum, header fijo 40 B.</li>
<li>NAT desambigua con el <strong>puerto</strong>; rompe end-to-end, viola capas.</li>
<li>DHCP = <strong>DORA</strong> (UDP 67/68): IP + máscara + gateway + DNS.</li>
<li>Buffers: B = RTT·C (o /√N). Bufferbloat → AQM (RED, CoDel).</li>
<li>Scheduling: FIFO, prioridad, RR, <strong>WFQ</strong>.</li>
<li>Match+action (OpenFlow): la misma caja hace de router/switch/firewall/NAT.</li>
<li>Router = 4 componentes: puertos de entrada · <strong>switching fabric</strong> · puertos de salida · procesador de ruteo (el único en el <em>control plane</em>).</li>
<li>Lookup <strong>descentralizado</strong>: cada puerto tiene su <em>shadow copy</em> de la tabla → decide en paralelo, a line speed. Tabla de <strong>ruteo</strong> (grande, control) ≠ tabla de <strong>reenvío</strong> (compacta, data).</li>
<li>Fabric: <strong>memoria</strong> (2 pasadas por el bus → B/2) · <strong>bus</strong> (1 paquete a la vez) · <strong>crossbar</strong> (2N buses, paralelo, <em>no bloqueante</em> salvo misma salida).</li>
<li><strong>HOL blocking</strong>: colas de ENTRADA. El del frente traba a los de atrás aunque su salida esté libre.</li>
</ul>`,
      },
      {
        title: 'Red: control plane',
        html: `
<ul>
<li><strong>LS</strong> (Dijkstra, mapa completo, converge rápido) vs <strong>DV</strong> (Bellman-Ford, vecinos, count-to-infinity → poisoned reverse parcial).</li>
<li>Raíz del count-to-infinity: en DV se sabe el <strong>costo pero no el camino</strong>. Poisoned reverse resuelve bucles de <strong>2 nodos, NO de 3+</strong>. En LS un router que <strong>calcula mal</strong> solo arruina su tabla, y solo puede mentir sobre sus propios enlaces; en DV el error se <strong>propaga</strong>.</li>
<li>OSPF floodea <strong>LSAs</strong> → todos con la misma <strong>LSDB</strong> (el mapa crudo) → cada uno corre Dijkstra. Pipeline: LSA → flooding → LSDB → Dijkstra → tabla. Escala con <strong>áreas</strong> (backbone = área 0, ABRs).</li>
<li>IGP: OSPF (LS) / RIP (DV, métrica = <strong>saltos</strong>, máx 15 = ∞ a los 16, vectores cada 30 s, tabla <em>subred/próximo router/saltos</em>). EGP: <strong>BGP</strong> (TCP/179, políticas).</li>
<li>BGP es <strong>path-vector</strong>: anuncia el AS-PATH completo → detecta bucles al instante (ve su propio ASN → descarta) y por eso <strong>no sufre count-to-infinity</strong>.</li>
<li>Orden BGP: <strong>1) local pref · 2) AS-PATH corto · 3) hot-potato · 4) IDs</strong>.</li>
<li>traceroute = TTL + ICMP Time Exceeded; ping = Echo; UDP a puerto cerrado → Port Unreachable. ICMPv6 → Neighbor Discovery (reemplaza ARP).</li>
<li>SDN: packet-in (switch pregunta) / flow-mod (controlador instala). Southbound = OpenFlow; apps por northbound.</li>
</ul>`,
      },
      {
        title: 'Enlace',
        html: `
<ul>
<li>Errores: paridad 1D/2D, CRC (división polinómica). FEC corrige.</li>
<li>Slotted ALOHA ≈ <strong>37%</strong> (1/e); puro ≈ 18%. CSMA/CD: <span class="formula">1/(1 + 5·d_prop/d_trans)</span>; backoff K ∈ {0…2ⁿ−1}·512 bits (n hasta 10).</li>
<li>DOCSIS mezcla FDM + reserva + contención.</li>
<li>MAC 48 bits, plana. <strong>IP = postal / MAC = DNI</strong>.</li>
<li>ARP: IP→MAC en la MISMA subred; para salir → MAC del <strong>gateway</strong>.</li>
<li><strong>La IP no cambia (salvo NAT); la MAC se reescribe en cada enlace.</strong></li>
<li>Switch: self-learning (aprende de la MAC <strong>origen</strong>), 3 casos: reenvía / <strong>descarta</strong> (misma interfaz) / <strong>floodea</strong> (no está). NO aísla broadcast (router sí). En capa 2 <strong>no hay TTL</strong> → por eso hace falta Spanning Tree.</li>
<li>Ethernet: payload <strong>46–1500</strong> (el mínimo existe para que CSMA/CD llegue a detectar la colisión; el máximo es el MTU). Servicio <strong>no confiable y sin conexión</strong>. Con switches full-duplex <strong>ya no hay colisiones ni CSMA/CD</strong>.</li>
<li>VLAN: 802.1Q, ID 12 bits (4094), tag de 4 B → trama máx 1522. Cruzar VLANs <strong>requiere rutear</strong>. MPLS: label 20 bits, "capa 2.5", TE + VPN + fast reroute.</li>
</ul>`,
      },
      {
        title: 'Inalámbrica y movilidad',
        html: `
<ul>
<li>No hay CSMA/CD por <strong>2 razones</strong>: tu señal tapa la ajena, y la colisión pasa <strong>en el receptor</strong> (terminal oculto). Por eso: CSMA/<strong>CA</strong> + <strong>ACK explícito</strong> (su ausencia = única señal de falla) + RTS/CTS opcional.</li>
<li>Ciclo CSMA/CA: escuchar → <strong>DIFS</strong> → (si estaba ocupado) <strong>backoff aleatorio que se CONGELA</strong> si el canal se ocupa (≠ Ethernet, donde la espera sigue corriendo) → transmitir → <strong>SIFS</strong> → ACK. <strong>SIFS &lt; DIFS</strong> a propósito: el ACK tiene prioridad.</li>
<li><strong>NAV</strong> = <em>virtual carrier sensing</em>, se alimenta del campo Duration. Terminal <strong>oculto</strong> (colisiona sin saber) vs <strong>expuesto</strong> (se calla de más).</li>
<li>Trama 802.11: el formato prevé 4 direcciones pero en <strong>infraestructura van 3</strong>. addr1 receptor por radio, addr2 transmisor (para el ACK), addr3 <strong>la otra punta</strong> (el puente aire↔cable). Addr4 solo ad hoc.</li>
<li>Asociación: scanning <strong>pasivo</strong> (escuchar beacons) vs <strong>activo</strong> (probe request). Secuencia: scanning → (auth) → asociación → <strong>DHCP</strong>. Canales no solapados en 2.4 GHz: <strong>1, 6, 11</strong>.</li>
<li>Home address (permanente) vs <strong>COA</strong> (temporal). <strong>Indirect</strong> = todo por el home agent que tunelea (problema del <strong>triángulo</strong>) vs <strong>direct</strong> = pide la COA y manda directo. Mobile IP.</li>
<li>LTE all-IP: eNodeB (única parte inalámbrica), <strong>MME</strong> (+HSS) = control, <strong>S-GW</strong> (ancla, sobrevive handovers) / PDN-GW = datos. Handover sin corte: se prepara la celda destino <strong>antes</strong> de soltar la origen. Celdas más chicas = <strong>más capacidad</strong> (reúso de frecuencias).</li>
</ul>`,
      },
      {
        title: 'Seguridad',
        html: `
<ul>
<li>Propiedades: confidencialidad · integridad · autenticación · no repudio · disponibilidad.</li>
<li><strong>Simétrica</strong>: rápida, problema = distribuir la clave, <strong>N(N−1)/2</strong> claves. <strong>Asimétrica</strong>: resuelve la distribución, <strong>2N</strong> claves, pero ~1000× más lenta. <strong>Híbrida</strong> = asimétrica una vez para acordar la clave de sesión + AES para el volumen (= TLS).</li>
<li><strong>ECB</strong>: bloques iguales → cifrados iguales (el <em>pingüino</em> se sigue viendo). <strong>CBC</strong>: <span class="formula">c_i = K(m_i ⊕ c_(i−1))</span> con IV aleatorio. <strong>Nunca reusar IV con la misma clave</strong> (rompió WEP).</li>
<li>RSA (factorizar) / DH (log discreto, MITM sin autenticación).</li>
<li>Confidencialidad: cifrar con la <strong>pública del receptor</strong>. Firma: hash con la <strong>privada del emisor</strong> (no repudio). Todo híbrido en la práctica.</li>
<li>Escalera: ap1.0 (cualquiera lo dice) → ap2.0 (IP spoofing) → ap3.0 (sniffing) → <strong>ap3.1 (replay: se reenvía el cifrado SIN descifrarlo)</strong> → <strong>ap4.0 el nonce</strong> → ap5.0 (clave pública, cae por MITM sin certificados). <strong>Cifrar no es autenticar.</strong></li>
<li>HMAC = hash + secreto <strong>compartido</strong> → integridad + origen, pero <strong>SIN no repudio</strong> (los dos pueden generarlo). Solo la <strong>firma</strong> lo da. Ninguno de los dos <strong>cifra</strong>. "MAC" ambiguo: dirección vs Message Authentication Code.</li>
<li>CA/X.509/cadena de confianza frenan el MITM. PGP = firmar y cifrar (web of trust).</li>
<li>Capas: PGP (app) · TLS (transporte) · IPsec (red) · WPA2/3 (enlace).</li>
<li>TLS: PMS → MS → 4 claves; nonces (entre sesiones) + secuencia (dentro); close-notify. 1.3 = 1-RTT + forward secrecy.</li>
<li>IPsec: SA unidireccional (SPI); transporte vs túnel (VPN); AH vs ESP; IKE.</li>
<li>WEP roto por <strong>IV de 24 bits</strong> (se repite) + CRC-32 como "integridad" (lineal, ajustable). WPA2/802.11i: 4 fases, <strong>four-way handshake</strong> (nonces → clave par-a-par + de grupo), AES-CCMP. <strong>WPA3</strong> corrige <strong>KRACK</strong> (no deja reinstalar una clave) y suma <strong>SAE</strong> (mata el diccionario offline) + forward secrecy. Ojo: WPA protege <strong>solo hasta el AP</strong>, no reemplaza TLS.</li>
<li>Firewall: 3 objetivos; <strong>stateless</strong> (sin memoria → un paquete forjado con puerto origen 80 + ACK <strong>pasa</strong>) vs <strong>stateful</strong> (tabla de conexiones → lo <strong>descarta</strong>) vs proxy. <strong>DMZ</strong> entre dos firewalls: si cae el web server queda <em>atrapado</em> ahí. IDS avisa (pasivo) / IPS bloquea (en línea): Snort; firma vs anomalía.</li>
</ul>`,
      },
    ],
  },

  /* ================================================================ */
  {
    slug: 'quiz',
    title: 'Modo Quiz',
    short: 'Quiz',
    icon: '🎯',
    color: '#ec4899',
    layerTag: 'Autoevaluación',
    tagline: 'Preguntas tipo oral por sección, con las trampas del machete explicadas.',
    topics: [
      {
        title: 'Autoevaluación antes del final',
        widget: 'quiz-detail',
        html: `
<p>Rendí un mini-oral: elegí una <strong>sección</strong> (o "Todas") y respondé. Cada pregunta te dice si acertaste y explica <strong>la trampa</strong> que suele caer. Repetí hasta que las tres patas de cada tema te salgan de memoria.</p>
<span class="tip">Si fallás una, no pases de largo: leé la explicación, y volvé a esa sección del resumen para reforzar el concepto.</span>`,
      },
    ],
  },
];

export function getSection(slug: string): Section | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}
