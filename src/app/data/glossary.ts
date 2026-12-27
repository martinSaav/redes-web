/**
 * Glossary of networking jargon (RTT, best-effort, count-to-infinity, nonce…) that shows up
 * in the text of the topics. Terms are marked on their own (the first occurrence in each
 * topic) and hovering one opens a small popover with the definition, a link to the topic that
 * explains it and the section of Kurose & Ross (8th edition) that covers it.
 *
 * `match` lists the forms the term takes in the text of that language; a plural in -s/-es is
 * already covered. A form with an uppercase letter (RTT, DoS, CSMA/CD) only matches with that
 * exact case, so "dos" or "as" are never taken for DoS or AS. A term is not marked in the topic
 * that explains it (`topic`), and if it has `sections`, only in those sections.
 */

type Lang = 'es' | 'en';

interface TermText {
  term: string;
  match: string[];
  /** short definition (simple HTML) */
  def: string;
}

export interface Term {
  es: TermText;
  en: TermText;
  /** the topic that explains it: the section slug and the start of its Spanish title */
  topic?: { slug: string; title: string };
  /** section of Kurose & Ross, Computer Networking: A Top-Down Approach, 8th edition */
  kr?: string;
  /** external reference (an RFC or similar) */
  url?: string;
  sections?: string[];
  /** mark it in its own topic too, when that topic only mentions it in passing */
  markHome?: boolean;
}

const RFC = 'https://www.rfc-editor.org/rfc/rfc';

export const GLOSSARY = {
  /* ---------------- fundamentals ---------------- */
  'store-and-forward': {
    es: {
      term: 'Store-and-forward',
      match: ['store-and-forward'],
      def: 'El router recibe el paquete <strong>completo</strong> antes de empezar a reenviarlo por el enlace de salida. Por eso cada salto suma un retardo de transmisión L/R: con N enlaces iguales, el paquete tarda N·L/R en llegar.',
    },
    en: {
      term: 'Store-and-forward',
      match: ['store-and-forward'],
      def: 'The router receives the <strong>whole</strong> packet before it starts forwarding it on the outgoing link. That is why each hop adds a transmission delay L/R: over N equal links, the packet takes N·L/R to arrive.',
    },
    topic: { slug: 'fundamentos', title: 'Conmutación' },
    kr: '1.3.1',
  },
  throughput: {
    es: {
      term: 'Throughput',
      match: ['throughput'],
      def: 'Cuántos bits por segundo llegan de verdad al destino. De punta a punta lo fija el enlace más lento del camino, el <strong>cuello de botella</strong>: min(R<sub>1</sub>, …, R<sub>N</sub>). No es lo mismo que la latencia: se puede tener mucho throughput y mucha demora a la vez.',
    },
    en: {
      term: 'Throughput',
      match: ['throughput'],
      def: 'How many bits per second actually reach the destination. End to end it is set by the slowest link on the path, the <strong>bottleneck</strong>: min(R<sub>1</sub>, …, R<sub>N</sub>). It is not the same as latency: you can have high throughput and long delay at once.',
    },
    topic: { slug: 'fundamentos', title: 'Métricas y herramientas' },
    kr: '1.4.4',
  },
  jitter: {
    es: {
      term: 'Jitter',
      match: ['jitter'],
      def: 'La variación de la demora entre paquetes del mismo flujo. La causa casi siempre es el <strong>retardo de cola</strong>, el único de los cuatro retardos que cambia de un paquete a otro. Las apps de audio y video lo absorben con un buffer de reproducción (playout).',
    },
    en: {
      term: 'Jitter',
      match: ['jitter'],
      def: 'The variation of the delay between packets of the same flow. The cause is almost always the <strong>queuing delay</strong>, the only one of the four delays that changes from one packet to the next. Audio and video apps absorb it with a playout buffer.',
    },
    topic: { slug: 'fundamentos', title: 'Métricas y herramientas' },
    kr: '1.4.2',
  },
  'end-to-end': {
    es: {
      term: 'Principio end-to-end',
      match: ['principio end-to-end', 'principio de extremo a extremo'],
      def: 'Las funciones que solo los extremos pueden hacer bien (confiabilidad, chequeo final de errores, cifrado) se implementan en los hosts y no en la red. La red queda simple y best-effort; por eso TCP retransmite y UDP trae checksum aunque cada enlace ya tenga CRC.',
    },
    en: {
      term: 'End-to-end principle',
      match: ['end-to-end principle'],
      def: 'Functions that only the ends can do right (reliability, the final error check, encryption) are implemented in the hosts and not in the network. The network stays simple and best-effort; that is why TCP retransmits and UDP carries a checksum even though every link already has a CRC.',
    },
    topic: { slug: 'transporte', title: 'Rol: de host-a-host' },
  },
  middlebox: {
    es: {
      term: 'Middlebox',
      match: ['middlebox'],
      def: 'Un equipo en medio del camino que hace algo más que reenviar datagramas: NAT, firewalls, IDS, balanceadores de carga, caches. Miran (y a veces cambian) headers de capas superiores, así que rompen la separación en capas y frenan los cambios a TCP.',
    },
    en: {
      term: 'Middlebox',
      match: ['middlebox'],
      def: 'A box in the middle of the path that does more than forward datagrams: NAT, firewalls, IDS, load balancers, caches. They look at (and sometimes change) higher-layer headers, so they break layering and slow down any change to TCP.',
    },
    topic: { slug: 'red-data', title: 'NAT' },
    kr: '4.5',
  },
  'best-effort': {
    es: {
      term: 'Best-effort',
      match: ['best-effort'],
      def: 'El servicio de IP: hace lo posible por entregar cada datagrama, pero <strong>no garantiza</strong> que llegue, ni el orden, ni la demora, ni el ancho de banda. Todo lo demás (confiabilidad, orden) lo agregan los extremos.',
    },
    en: {
      term: 'Best-effort',
      match: ['best-effort'],
      def: 'The service of IP: it does its best to deliver each datagram, but it <strong>guarantees nothing</strong>: not delivery, order, delay or bandwidth. Everything else (reliability, order) is added by the ends.',
    },
    topic: { slug: 'red-data', title: 'Los dos planos' },
    kr: '4.1.2',
  },
  'hol-blocking': {
    es: {
      term: 'Head-of-line (HOL) blocking',
      match: ['head-of-line blocking', 'HOL blocking', 'head-of-line', 'HOL'],
      def: 'El primero de una cola está trabado y frena a todos los que vienen detrás, aunque ellos sí podrían avanzar. Pasa en HTTP/1.1 (un objeto grande demora a los chicos), en TCP (un segmento perdido frena lo que llegó después) y en los puertos de entrada de un router.',
    },
    en: {
      term: 'Head-of-line (HOL) blocking',
      match: ['head-of-line blocking', 'HOL blocking', 'head-of-line', 'HOL'],
      def: 'The first item in a queue is stuck and holds back everything behind it, even items that could move on. It happens in HTTP/1.1 (a big object delays the small ones), in TCP (a lost segment holds back what arrived after it) and at a router’s input ports.',
    },
    topic: { slug: 'aplicacion', title: 'HTTP/2 y HTTP/3' },
    kr: '2.2.6',
  },

  /* ---------------- application ---------------- */
  socket: {
    es: {
      term: 'Socket',
      match: ['socket'],
      def: 'La puerta entre un proceso y la capa de transporte: la app escribe y lee del socket, y el sistema operativo hace el resto. Un socket UDP se identifica por (IP, puerto) de destino; uno TCP conectado, por la cuádrupla (IP y puerto de origen y de destino).',
    },
    en: {
      term: 'Socket',
      match: ['socket'],
      def: 'The door between a process and the transport layer: the app writes to and reads from the socket, and the operating system does the rest. A UDP socket is identified by the destination (IP, port); a connected TCP socket, by the 4-tuple (source and destination IP and port).',
    },
    topic: { slug: 'aplicacion', title: 'Procesos, sockets' },
    kr: '2.1.2',
  },
  tld: {
    es: {
      term: 'TLD (top-level domain)',
      match: ['TLD'],
      def: 'El último tramo de un nombre: .com, .org, .ar. Los servidores TLD son el segundo nivel de la jerarquía DNS: no saben la IP final, pero sí qué servidor autoritativo tiene cada dominio.',
    },
    en: {
      term: 'TLD (top-level domain)',
      match: ['TLD'],
      def: 'The last part of a name: .com, .org, .ar. TLD servers are the second level of the DNS hierarchy: they don’t know the final IP, but they do know which authoritative server holds each domain.',
    },
    topic: { slug: 'aplicacion', title: 'DNS' },
    kr: '2.4.2',
  },
  cdn: {
    es: {
      term: 'CDN (Content Distribution Network)',
      match: ['CDN'],
      def: 'Una red de servidores repartidos por el mundo con copias del contenido. El DNS (o anycast) te manda al más cercano, así el video o la página viajan pocos saltos y no cruzan enlaces congestionados. Dos estrategias: <em>enter deep</em> (adentro de los ISP de acceso) y <em>bring home</em> (pocos clusters grandes en los IXP).',
    },
    en: {
      term: 'CDN (Content Distribution Network)',
      match: ['CDN'],
      def: 'A network of servers spread around the world holding copies of the content. DNS (or anycast) sends you to the nearest one, so the video or page travels few hops and avoids congested links. Two strategies: <em>enter deep</em> (inside the access ISPs) and <em>bring home</em> (a few large clusters at IXPs).',
    },
    topic: { slug: 'aplicacion', title: 'CDN y streaming' },
    kr: '2.6.3',
  },
  anycast: {
    es: {
      term: 'Anycast',
      match: ['anycast'],
      def: 'La misma dirección IP anunciada por BGP desde muchos lugares a la vez. Cada router elige la ruta más corta, así que tus paquetes llegan a la réplica "más cercana". Lo usan los root servers del DNS y las CDN.',
    },
    en: {
      term: 'Anycast',
      match: ['anycast'],
      def: 'The same IP address advertised through BGP from many places at once. Every router picks the shortest route, so your packets reach the "nearest" replica. DNS root servers and CDNs use it.',
    },
    topic: { slug: 'red-control', title: 'BGP: el pegamento' },
    kr: '5.4.4',
  },

  /* ---------------- transport ---------------- */
  rtt: {
    es: {
      term: 'RTT (round-trip time)',
      match: ['RTT'],
      def: 'Lo que tarda un paquete chico en ir hasta el otro extremo y volver su respuesta. Incluye propagación, colas y procesamiento. TCP lo mide todo el tiempo (EstimatedRTT, DevRTT) para fijar su timeout.',
    },
    en: {
      term: 'RTT (round-trip time)',
      match: ['RTT'],
      def: 'The time a small packet takes to reach the other end and for its reply to come back. It includes propagation, queuing and processing. TCP measures it all the time (EstimatedRTT, DevRTT) to set its timeout.',
    },
    topic: { slug: 'transporte', title: 'RTT, timeout' },
    kr: '3.5.3',
  },
  checksum: {
    es: {
      term: 'Checksum',
      match: ['checksum'],
      def: 'Suma de control: se suman las palabras de 16 bits en complemento a 1 y se manda el complemento. El receptor suma todo (checksum incluido) y espera todos unos. Detecta errores de bits, pero es débil: dos errores que se compensan pasan.',
    },
    en: {
      term: 'Checksum',
      match: ['checksum'],
      def: 'The 16-bit words are added up in one’s complement and the complement of the sum is sent. The receiver adds everything (checksum included) and expects all ones. It detects bit errors, but it is weak: two errors that cancel out go unnoticed.',
    },
    topic: { slug: 'transporte', title: 'UDP' },
    kr: '3.3.2',
    url: RFC + '1071',
    sections: ['fundamentos', 'transporte', 'red-data', 'enlace', 'machete'],
  },
  pipelining: {
    es: {
      term: 'Pipelining',
      match: ['pipelining'],
      def: 'Mandar varios paquetes seguidos sin esperar el ACK de cada uno. Con stop-and-wait el emisor pasa casi todo el RTT sin hacer nada; con una ventana de N paquetes en vuelo la utilización sube hasta N veces. Las dos formas de recuperar pérdidas son Go-Back-N y Selective Repeat.',
    },
    en: {
      term: 'Pipelining',
      match: ['pipelining'],
      def: 'Sending several packets in a row without waiting for each one’s ACK. With stop-and-wait the sender is idle for almost the whole RTT; with a window of N packets in flight, utilization grows up to N times. The two ways to recover from losses are Go-Back-N and Selective Repeat.',
    },
    topic: { slug: 'transporte', title: 'Pipelining' },
    kr: '3.4.2',
    sections: ['transporte'],
  },
  'cumulative-ack': {
    es: {
      term: 'ACK acumulativo',
      match: ['ACK acumulativo', 'ACKs acumulativos'],
      def: 'Un ACK que confirma <strong>todo</strong> lo recibido en orden hasta ahí, no un solo paquete. En TCP, ACK = n quiere decir "tengo todos los bytes hasta n−1, mandame el n". Si se pierde un ACK, el siguiente lo cubre.',
    },
    en: {
      term: 'Cumulative ACK',
      match: ['cumulative ACK'],
      def: 'An ACK that acknowledges <strong>everything</strong> received in order so far, not a single packet. In TCP, ACK = n means "I have every byte up to n−1, send me byte n". If one ACK is lost, the next one covers it.',
    },
    topic: { slug: 'transporte', title: 'Pipelining' },
    kr: '3.4.3',
  },
  mss: {
    es: {
      term: 'MSS (Maximum Segment Size)',
      match: ['MSS'],
      def: 'La mayor cantidad de datos de aplicación que entra en un segmento TCP, sin contar los headers. Se acuerda en el handshake y sale del MTU del enlace: 1500 − 20 (IP) − 20 (TCP) = 1460 bytes en Ethernet. cwnd se suele medir en MSS.',
    },
    en: {
      term: 'MSS (Maximum Segment Size)',
      match: ['MSS'],
      def: 'The largest amount of application data that fits in one TCP segment, headers not included. It is agreed in the handshake and comes from the link MTU: 1500 − 20 (IP) − 20 (TCP) = 1460 bytes on Ethernet. cwnd is usually measured in MSS.',
    },
    topic: { slug: 'transporte', title: 'TCP: conexión, header' },
    kr: '3.5.1',
  },
  'three-way-handshake': {
    es: {
      term: 'Three-way handshake',
      match: ['three-way handshake', 'handshake de 3 vías', 'handshake de tres vías'],
      def: 'La apertura de una conexión TCP: SYN (con el ISN del cliente), SYN-ACK (con el ISN del servidor) y ACK. Cuesta un RTT antes del primer byte de datos y sirve para que cada lado sepa que el otro recibió su número de secuencia inicial.',
    },
    en: {
      term: 'Three-way handshake',
      match: ['three-way handshake', '3-way handshake'],
      def: 'The opening of a TCP connection: SYN (with the client’s ISN), SYN-ACK (with the server’s ISN) and ACK. It costs one RTT before the first data byte and lets each side know the other received its initial sequence number.',
    },
    topic: { slug: 'transporte', title: 'TCP: conexión, header' },
    kr: '3.5.6',
  },
  'fast-retransmit': {
    es: {
      term: 'Fast retransmit',
      match: ['fast retransmit'],
      def: 'Si llegan <strong>3 ACKs duplicados</strong> del mismo número, TCP da por perdido ese segmento y lo reenvía sin esperar el timeout. Los duplicados prueban que los segmentos siguientes sí llegaron, así que la red no está tan mal.',
    },
    en: {
      term: 'Fast retransmit',
      match: ['fast retransmit'],
      def: 'When <strong>3 duplicate ACKs</strong> for the same number arrive, TCP assumes that segment was lost and resends it without waiting for the timeout. The duplicates prove the later segments did arrive, so the network is not that bad.',
    },
    topic: { slug: 'transporte', title: 'TCP: los escenarios' },
    kr: '3.5.4',
    url: RFC + '5681',
  },
  rwnd: {
    es: {
      term: 'rwnd (receive window)',
      match: ['rwnd'],
      def: 'El espacio libre en el buffer del receptor, anunciado en cada segmento. El emisor nunca tiene más de rwnd bytes sin confirmar en vuelo, así no desborda al <strong>receptor</strong>. Es control de flujo, no de congestión.',
    },
    en: {
      term: 'rwnd (receive window)',
      match: ['rwnd'],
      def: 'The free space in the receiver’s buffer, advertised in every segment. The sender never has more than rwnd unacknowledged bytes in flight, so it never overflows the <strong>receiver</strong>. It is flow control, not congestion control.',
    },
    topic: { slug: 'transporte', title: 'Control de flujo' },
    kr: '3.5.5',
  },
  cwnd: {
    es: {
      term: 'cwnd (congestion window)',
      match: ['cwnd'],
      def: 'Cuántos bytes sin confirmar se anima a tener en vuelo el emisor según lo que cree que aguanta la <strong>red</strong>. La ventana real es min(cwnd, rwnd), y la tasa es más o menos cwnd/RTT. Crece con slow start y AIMD y se achica ante pérdidas.',
    },
    en: {
      term: 'cwnd (congestion window)',
      match: ['cwnd'],
      def: 'How many unacknowledged bytes the sender dares to keep in flight given what it thinks the <strong>network</strong> can take. The real window is min(cwnd, rwnd), and the rate is roughly cwnd/RTT. It grows with slow start and AIMD and shrinks on losses.',
    },
    topic: { slug: 'transporte', title: 'Control de congestión' },
    kr: '3.7.1',
    url: RFC + '5681',
  },
  'slow-start': {
    es: {
      term: 'Slow start',
      match: ['slow start'],
      def: 'El arranque de TCP: cwnd empieza en 1 MSS y suma 1 MSS por cada ACK, o sea que se <strong>duplica cada RTT</strong> (crecimiento exponencial). Sigue así hasta llegar a ssthresh o hasta la primera pérdida.',
    },
    en: {
      term: 'Slow start',
      match: ['slow start'],
      def: 'How TCP starts: cwnd begins at 1 MSS and adds 1 MSS per ACK, so it <strong>doubles every RTT</strong> (exponential growth). It keeps going until it reaches ssthresh or the first loss.',
    },
    topic: { slug: 'transporte', title: 'Control de congestión' },
    kr: '3.7.1',
  },
  aimd: {
    es: {
      term: 'AIMD',
      match: ['AIMD'],
      def: '<em>Additive Increase, Multiplicative Decrease</em>: en congestion avoidance cwnd suma 1 MSS por RTT, y ante una pérdida se corta a la mitad. Deja el "diente de sierra" en el gráfico de cwnd y hace que flujos que comparten un enlace converjan a repartirlo parejo.',
    },
    en: {
      term: 'AIMD',
      match: ['AIMD'],
      def: '<em>Additive Increase, Multiplicative Decrease</em>: in congestion avoidance cwnd adds 1 MSS per RTT, and on a loss it is cut in half. It leaves the "sawtooth" in the cwnd chart and makes flows that share a link converge to a fair split.',
    },
    topic: { slug: 'transporte', title: 'Control de congestión' },
    kr: '3.7.1',
  },
  ecn: {
    es: {
      term: 'ECN (Explicit Congestion Notification)',
      match: ['ECN'],
      def: 'En vez de tirar el paquete, el router congestionado lo <strong>marca</strong> en 2 bits del header IP. El receptor le avisa al emisor (bit ECE del header TCP) y el emisor baja cwnd como si hubiera perdido, pero sin perder nada.',
    },
    en: {
      term: 'ECN (Explicit Congestion Notification)',
      match: ['ECN'],
      def: 'Instead of dropping the packet, the congested router <strong>marks</strong> it in 2 bits of the IP header. The receiver tells the sender (the ECE bit of the TCP header) and the sender lowers cwnd as if there had been a loss, without losing anything.',
    },
    topic: { slug: 'transporte', title: 'Control de congestión' },
    kr: '3.7.2',
    url: RFC + '3168',
  },
  quic: {
    es: {
      term: 'QUIC',
      match: ['QUIC'],
      def: 'Un transporte confiable sobre UDP, en espacio de usuario: trae TLS 1.3 integrado (conexión segura en 1 RTT, o 0), varios <strong>streams</strong> independientes sin HOL blocking entre ellos y migración de conexión. Es la base de HTTP/3.',
    },
    en: {
      term: 'QUIC',
      match: ['QUIC'],
      def: 'A reliable transport over UDP, in user space: it has TLS 1.3 built in (a secure connection in 1 RTT, or 0), several independent <strong>streams</strong> with no HOL blocking between them, and connection migration. It is the basis of HTTP/3.',
    },
    topic: { slug: 'transporte', title: 'QUIC' },
    kr: '3.8',
    url: RFC + '9000',
  },

  /* ---------------- network layer: data plane ---------------- */
  'data-plane': {
    es: {
      term: 'Data plane',
      match: ['data plane', 'plano de datos'],
      def: 'La parte <strong>local</strong> de cada router: mirar el header del paquete que llega y mandarlo al puerto de salida que dice la tabla. Pasa en nanosegundos y en hardware. Llenar esa tabla es tarea del control plane.',
    },
    en: {
      term: 'Data plane',
      match: ['data plane'],
      def: 'The <strong>local</strong> part of each router: look at the header of an arriving packet and send it to the output port the table says. It takes nanoseconds and runs in hardware. Filling that table is the control plane’s job.',
    },
    topic: { slug: 'red-data', title: 'Los dos planos' },
    kr: '4.1.1',
    sections: ['fundamentos', 'red-data', 'red-control', 'enlace', 'machete'],
  },
  'control-plane': {
    es: {
      term: 'Control plane',
      match: ['control plane', 'plano de control'],
      def: 'La lógica <strong>de toda la red</strong> que decide los caminos y llena las tablas de forwarding: protocolos distribuidos en cada router (OSPF, BGP) o un controlador central (SDN). Trabaja en segundos, no en nanosegundos.',
    },
    en: {
      term: 'Control plane',
      match: ['control plane'],
      def: 'The <strong>network-wide</strong> logic that decides the paths and fills the forwarding tables: distributed protocols in every router (OSPF, BGP) or a central controller (SDN). It works in seconds, not nanoseconds.',
    },
    topic: { slug: 'red-data', title: 'Los dos planos' },
    kr: '4.1.1',
    sections: ['fundamentos', 'red-data', 'red-control', 'enlace', 'machete'],
  },
  'forwarding-table': {
    es: {
      term: 'Tabla de forwarding',
      match: ['tabla de forwarding', 'tablas de forwarding', 'tabla de reenvío', 'tablas de reenvío'],
      def: 'La tabla que consulta el router por cada paquete: prefijo de destino → puerto de salida (próximo salto). La llena el control plane; el data plane solo la lee, con longest prefix match.',
    },
    en: {
      term: 'Forwarding table',
      match: ['forwarding table'],
      def: 'The table a router looks up for every packet: destination prefix → output port (next hop). The control plane fills it; the data plane only reads it, with longest prefix match.',
    },
    topic: { slug: 'red-data', title: 'Adentro de un router' },
    kr: '4.2.1',
  },
  'switching-fabric': {
    es: {
      term: 'Switching fabric',
      match: ['switching fabric'],
      def: 'Lo que conecta los puertos de entrada con los de salida adentro del router. Hay tres diseños: por memoria (como una PC), por bus (un paquete a la vez) y crossbar (varios en paralelo mientras vayan a salidas distintas).',
    },
    en: {
      term: 'Switching fabric',
      match: ['switching fabric'],
      def: 'What connects the input ports to the output ports inside a router. There are three designs: via memory (like a PC), via a bus (one packet at a time) and crossbar (several in parallel as long as they go to different outputs).',
    },
    topic: { slug: 'red-data', title: 'El switching fabric' },
    kr: '4.2.2',
  },
  ttl: {
    es: {
      term: 'TTL (time to live)',
      match: ['TTL'],
      def: 'Campo del header IP que cada router decrementa en 1. Si llega a 0, el router descarta el datagrama y avisa con ICMP Time Exceeded: así un bucle no dura para siempre, y así funciona traceroute. En DNS y en la tabla ARP, en cambio, el TTL es cuánto tiempo vale lo que se guardó en caché.',
    },
    en: {
      term: 'TTL (time to live)',
      match: ['TTL'],
      def: 'An IP header field that every router decrements by 1. When it reaches 0, the router drops the datagram and reports ICMP Time Exceeded: that is how a loop doesn’t last forever, and how traceroute works. In DNS and in the ARP table, instead, the TTL is how long a cached entry is valid.',
    },
    topic: { slug: 'red-data', title: 'El datagrama IPv4' },
    kr: '4.3.1',
  },
  mtu: {
    es: {
      term: 'MTU (Maximum Transmission Unit)',
      match: ['MTU'],
      def: 'El datagrama más grande que puede llevar una trama de un enlace: 1500 bytes en Ethernet. Si un datagrama IPv4 no entra, se fragmenta (y se rearma solo en el destino); IPv6 no fragmenta en el camino y usa Path MTU Discovery.',
    },
    en: {
      term: 'MTU (Maximum Transmission Unit)',
      match: ['MTU'],
      def: 'The largest datagram a link’s frame can carry: 1500 bytes on Ethernet. If an IPv4 datagram doesn’t fit, it is fragmented (and reassembled only at the destination); IPv6 doesn’t fragment along the way and uses Path MTU Discovery.',
    },
    topic: { slug: 'red-data', title: 'El datagrama IPv4' },
    kr: '4.3.1',
  },
  cidr: {
    es: {
      term: 'CIDR',
      match: ['CIDR'],
      def: '<em>Classless InterDomain Routing</em>: una dirección se escribe a.b.c.d/x, donde los x primeros bits son el prefijo de la red. Permite bloques de cualquier tamaño (no solo clases A, B y C) y agregar muchas redes en un solo anuncio de ruta.',
    },
    en: {
      term: 'CIDR',
      match: ['CIDR'],
      def: '<em>Classless InterDomain Routing</em>: an address is written a.b.c.d/x, where the first x bits are the network prefix. It allows blocks of any size (not only classes A, B and C) and aggregating many networks into a single route advertisement.',
    },
    topic: { slug: 'red-data', title: 'Direccionamiento' },
    kr: '4.3.2',
    url: RFC + '4632',
  },
  lpm: {
    es: {
      term: 'Longest prefix match',
      match: ['longest prefix match', 'LPM'],
      def: 'Si la dirección de destino coincide con varias entradas de la tabla de forwarding, gana la de <strong>prefijo más largo</strong> (la más específica). Así un /24 puntual le gana a un /16 que lo contiene, y la ruta por defecto (/0) queda para todo lo demás.',
    },
    en: {
      term: 'Longest prefix match',
      match: ['longest prefix match', 'LPM'],
      def: 'When the destination address matches several entries of the forwarding table, the one with the <strong>longest prefix</strong> (the most specific) wins. So a specific /24 beats a /16 that contains it, and the default route (/0) is left for everything else.',
    },
    topic: { slug: 'red-data', title: 'Direccionamiento' },
    kr: '4.2.1',
  },
  nat: {
    es: {
      term: 'NAT',
      match: ['NAT'],
      def: '<em>Network Address Translation</em>: el router de casa reescribe la IP y el puerto de origen de cada paquete que sale (IP privada → su única IP pública) y guarda la traducción en una tabla para deshacerla en la respuesta. Ahorra direcciones IPv4, pero rompe el modelo end-to-end.',
    },
    en: {
      term: 'NAT',
      match: ['NAT'],
      def: '<em>Network Address Translation</em>: the home router rewrites the source IP and port of every outgoing packet (private IP → its single public IP) and keeps the mapping in a table to undo it on the reply. It saves IPv4 addresses, but breaks the end-to-end model.',
    },
    topic: { slug: 'red-data', title: 'NAT' },
    kr: '4.3.3',
    url: RFC + '3022',
  },
  dhcp: {
    es: {
      term: 'DHCP',
      match: ['DHCP'],
      def: '<em>Dynamic Host Configuration Protocol</em>: le da a un host que recién llega su IP, la máscara, el gateway y el DNS. Son 4 mensajes sobre UDP con broadcast (Discover, Offer, Request, ACK), porque el host todavía no tiene dirección.',
    },
    en: {
      term: 'DHCP',
      match: ['DHCP'],
      def: '<em>Dynamic Host Configuration Protocol</em>: it gives a newly arrived host its IP, the mask, the gateway and the DNS server. It takes 4 broadcast messages over UDP (Discover, Offer, Request, ACK), because the host has no address yet.',
    },
    topic: { slug: 'red-data', title: 'DHCP' },
    kr: '4.3.2',
    url: RFC + '2131',
  },
  openflow: {
    es: {
      term: 'OpenFlow',
      match: ['OpenFlow'],
      def: 'El protocolo con el que un controlador SDN le carga reglas <strong>match + action</strong> a los switches: si el paquete coincide con estos campos (de capa 2, 3 o 4), reenviarlo, descartarlo o reescribirlo. Un mismo equipo hace de router, switch, firewall o NAT según las reglas.',
    },
    en: {
      term: 'OpenFlow',
      match: ['OpenFlow'],
      def: 'The protocol an SDN controller uses to install <strong>match + action</strong> rules in the switches: if the packet matches these fields (layer 2, 3 or 4), forward it, drop it or rewrite it. The same box acts as a router, switch, firewall or NAT depending on the rules.',
    },
    topic: { slug: 'red-data', title: 'Generalized forwarding' },
    kr: '4.4',
  },

  /* ---------------- network layer: control plane ---------------- */
  'link-state': {
    es: {
      term: 'Link-state',
      match: ['link-state'],
      def: 'Familia de algoritmos de ruteo en la que cada router conoce el <strong>mapa completo</strong> (cada router anuncia sus enlaces por flooding) y calcula solo los caminos mínimos con Dijkstra. Es la base de OSPF.',
    },
    en: {
      term: 'Link-state',
      match: ['link-state'],
      def: 'A family of routing algorithms in which every router knows the <strong>complete map</strong> (each router floods its links to all) and computes the shortest paths on its own with Dijkstra. It is the basis of OSPF.',
    },
    topic: { slug: 'red-control', title: 'Link-State' },
    kr: '5.2.1',
  },
  'distance-vector': {
    es: {
      term: 'Distance-vector',
      match: ['distance-vector'],
      def: 'Familia de algoritmos de ruteo en la que cada router solo conoce a sus vecinos y les pasa su vector de distancias; con Bellman-Ford, d<sub>x</sub>(y) = min<sub>v</sub> {c(x,v) + d<sub>v</sub>(y)}. Es distribuido e iterativo. Las buenas noticias viajan rápido, las malas no (count-to-infinity). Es la base de RIP.',
    },
    en: {
      term: 'Distance-vector',
      match: ['distance-vector'],
      def: 'A family of routing algorithms in which each router only knows its neighbors and sends them its distance vector; with Bellman-Ford, d<sub>x</sub>(y) = min<sub>v</sub> {c(x,v) + d<sub>v</sub>(y)}. It is distributed and iterative. Good news travels fast, bad news doesn’t (count-to-infinity). It is the basis of RIP.',
    },
    topic: { slug: 'red-control', title: 'Link-State' },
    kr: '5.2.2',
  },
  'count-to-infinity': {
    es: {
      term: 'Count-to-infinity',
      match: ['count-to-infinity'],
      def: 'Cuando un enlace sube de costo o se cae, en distance-vector dos routers pueden creer que el otro tiene un camino y se pasan costos cada vez más altos durante muchas rondas. Lo atenúan poisoned reverse y un "infinito" chico (16 en RIP).',
    },
    en: {
      term: 'Count-to-infinity',
      match: ['count-to-infinity'],
      def: 'When a link’s cost goes up or the link fails, in distance-vector two routers may each believe the other has a path and pass each other ever higher costs for many rounds. Poisoned reverse and a small "infinity" (16 in RIP) mitigate it.',
    },
    topic: { slug: 'red-control', title: 'Distance-Vector: cuando cae' },
    kr: '5.2.2',
  },
  'poisoned-reverse': {
    es: {
      term: 'Poisoned reverse',
      match: ['poisoned reverse'],
      def: 'Si z llega a x a través de y, z le anuncia a y que su distancia a x es <strong>infinita</strong>, así y nunca intenta volver a x pasando por z. Corta los bucles de dos nodos, pero no los de tres o más.',
    },
    en: {
      term: 'Poisoned reverse',
      match: ['poisoned reverse'],
      def: 'If z reaches x through y, z tells y that its distance to x is <strong>infinite</strong>, so y never tries to reach x through z. It breaks two-node loops, but not loops of three or more.',
    },
    topic: { slug: 'red-control', title: 'Distance-Vector: cuando cae' },
    kr: '5.2.2',
  },
  as: {
    es: {
      term: 'Sistema autónomo (AS)',
      match: ['sistema autónomo', 'sistemas autónomos', 'AS'],
      def: 'Un grupo de routers bajo una misma administración (un ISP, una universidad, una empresa grande), identificado por su ASN. Adentro elige su propio protocolo de ruteo (OSPF, por ejemplo); entre AS se habla BGP.',
    },
    en: {
      term: 'Autonomous system (AS)',
      match: ['autonomous system', 'AS'],
      def: 'A group of routers under the same administration (an ISP, a university, a large company), identified by its ASN. Inside it picks its own routing protocol (OSPF, for example); between ASes, BGP is spoken.',
    },
    topic: { slug: 'red-control', title: 'Sistemas Autónomos' },
    kr: '5.3',
    sections: ['red-control', 'machete', 'integrador'],
  },
  ospf: {
    es: {
      term: 'OSPF',
      match: ['OSPF'],
      def: '<em>Open Shortest Path First</em>: el protocolo link-state más usado adentro de un AS. Cada router inunda LSAs con el estado de sus enlaces, arma el mapa y corre Dijkstra. Trae autenticación, ECMP y jerarquía en áreas.',
    },
    en: {
      term: 'OSPF',
      match: ['OSPF'],
      def: '<em>Open Shortest Path First</em>: the most widely used link-state protocol inside an AS. Every router floods LSAs with the state of its links, builds the map and runs Dijkstra. It has authentication, ECMP and a hierarchy of areas.',
    },
    topic: { slug: 'red-control', title: 'OSPF' },
    kr: '5.3',
    url: RFC + '2328',
  },
  lsa: {
    es: {
      term: 'LSA (link-state advertisement)',
      match: ['LSA'],
      def: 'El anuncio que cada router OSPF inunda a todo su área: "estos son mis enlaces y sus costos". Con los LSAs de todos, cada router tiene el mismo mapa y puede correr Dijkstra.',
    },
    en: {
      term: 'LSA (link-state advertisement)',
      match: ['LSA'],
      def: 'The advertisement every OSPF router floods to its whole area: "these are my links and their costs". With everyone’s LSAs, every router has the same map and can run Dijkstra.',
    },
    topic: { slug: 'red-control', title: 'OSPF' },
    kr: '5.3',
  },
  bgp: {
    es: {
      term: 'BGP',
      match: ['BGP'],
      def: '<em>Border Gateway Protocol</em>: el protocolo de ruteo entre AS, el "pegamento" de Internet. Es path-vector: anuncia prefijos con el AS-PATH completo, y cada AS elige la ruta según su política (local preference) antes que por distancia.',
    },
    en: {
      term: 'BGP',
      match: ['BGP'],
      def: '<em>Border Gateway Protocol</em>: the routing protocol between ASes, the "glue" of the Internet. It is path-vector: it advertises prefixes with the full AS-PATH, and each AS picks routes by its policy (local preference) before distance.',
    },
    topic: { slug: 'red-control', title: 'BGP: el pegamento' },
    kr: '5.4',
    url: RFC + '4271',
  },
  'as-path': {
    es: {
      term: 'AS-PATH',
      match: ['AS-PATH'],
      def: 'Atributo de una ruta BGP: la lista de AS por los que pasó el anuncio. Sirve para detectar bucles (si un AS ve su propio número, descarta la ruta) y como desempate: menos AS, mejor.',
    },
    en: {
      term: 'AS-PATH',
      match: ['AS-PATH'],
      def: 'An attribute of a BGP route: the list of ASes the advertisement went through. It detects loops (an AS that sees its own number drops the route) and breaks ties: fewer ASes is better.',
    },
    topic: { slug: 'red-control', title: 'BGP: propagación' },
    kr: '5.4.2',
  },
  icmp: {
    es: {
      term: 'ICMP',
      match: ['ICMP'],
      def: '<em>Internet Control Message Protocol</em>: los mensajes de error y control de IP, que viajan adentro de datagramas IP. Los más conocidos: Echo (ping), Time Exceeded (TTL en 0, la base de traceroute) y Destination Unreachable.',
    },
    en: {
      term: 'ICMP',
      match: ['ICMP'],
      def: '<em>Internet Control Message Protocol</em>: IP’s error and control messages, carried inside IP datagrams. The best known: Echo (ping), Time Exceeded (TTL down to 0, the basis of traceroute) and Destination Unreachable.',
    },
    topic: { slug: 'red-control', title: 'ICMP y traceroute' },
    kr: '5.6',
    url: RFC + '792',
  },
  sdn: {
    es: {
      term: 'SDN (Software-Defined Networking)',
      match: ['SDN'],
      def: 'El control plane sale de los routers y pasa a un <strong>controlador central</strong> con la vista global de la red. Las apps de ruteo corren arriba del controlador, y este les carga las tablas a los switches (con OpenFlow, por ejemplo).',
    },
    en: {
      term: 'SDN (Software-Defined Networking)',
      match: ['SDN'],
      def: 'The control plane moves out of the routers into a <strong>central controller</strong> with a global view of the network. Routing apps run on top of the controller, which installs the tables in the switches (with OpenFlow, for example).',
    },
    topic: { slug: 'red-control', title: 'SDN' },
    kr: '5.5',
  },

  /* ---------------- link layer ---------------- */
  crc: {
    es: {
      term: 'CRC (Cyclic Redundancy Check)',
      match: ['CRC'],
      def: 'Detección de errores por división polinomial: el emisor agrega r bits para que los datos sean divisibles por un generador G acordado, y el receptor verifica el resto. Detecta cualquier ráfaga de errores de hasta r bits. Lo usan Ethernet y 802.11.',
    },
    en: {
      term: 'CRC (Cyclic Redundancy Check)',
      match: ['CRC'],
      def: 'Error detection by polynomial division: the sender appends r bits so the data is divisible by an agreed generator G, and the receiver checks the remainder. It detects any burst of errors of up to r bits. Ethernet and 802.11 use it.',
    },
    topic: { slug: 'enlace', title: 'Detección y corrección' },
    kr: '6.2.3',
  },
  'csma-cd': {
    es: {
      term: 'CSMA/CD',
      match: ['CSMA/CD'],
      def: 'Acceso aleatorio de la Ethernet compartida: escuchar antes de transmitir (carrier sense), y si mientras transmitís detectás una colisión, abortar, mandar una señal de jam y esperar un backoff exponencial binario antes de reintentar.',
    },
    en: {
      term: 'CSMA/CD',
      match: ['CSMA/CD'],
      def: 'Random access of shared Ethernet: listen before transmitting (carrier sense), and if you detect a collision while transmitting, abort, send a jam signal and wait a binary exponential backoff before retrying.',
    },
    topic: { slug: 'enlace', title: 'CSMA/CD' },
    kr: '6.3.2',
  },
  'csma-ca': {
    es: {
      term: 'CSMA/CA',
      match: ['CSMA/CA'],
      def: 'Acceso aleatorio de 802.11: como en el aire no se pueden detectar colisiones, se las <strong>evita</strong>. Con el canal libre se transmite tras un DIFS; si estaba ocupado, se suma un backoff aleatorio que se congela mientras alguien transmite; cada trama se confirma con un ACK tras SIFS.',
    },
    en: {
      term: 'CSMA/CA',
      match: ['CSMA/CA'],
      def: 'Random access of 802.11: since collisions can’t be detected over the air, they are <strong>avoided</strong>. With the channel idle the station transmits after a DIFS; if it was busy, it adds a random backoff that freezes while someone transmits; each frame is confirmed by an ACK after SIFS.',
    },
    topic: { slug: 'wireless', title: 'CSMA/CA en el tiempo' },
    kr: '7.3.2',
  },
  backoff: {
    es: {
      term: 'Backoff exponencial binario',
      match: ['backoff exponencial binario', 'backoff exponencial', 'backoff'],
      def: 'Después de la n-ésima colisión, esperar un tiempo aleatorio elegido entre 0 y 2<sup>n</sup>−1 unidades (en Ethernet, con n hasta 10). Con pocas colisiones se reintenta rápido; con mucha carga la espera promedio crece y las estaciones se desparraman. TCP aplica la misma idea cuando duplica el timeout en cada retransmisión.',
    },
    en: {
      term: 'Binary exponential backoff',
      match: ['binary exponential backoff', 'exponential backoff', 'backoff'],
      def: 'After the n-th collision, wait a random time chosen between 0 and 2<sup>n</sup>−1 units (in Ethernet, with n up to 10). With few collisions stations retry quickly; under heavy load the average wait grows and the stations spread out. TCP applies the same idea when it doubles the timeout on every retransmission.',
    },
    topic: { slug: 'enlace', title: 'CSMA/CD' },
    kr: '6.3.2',
  },
  arp: {
    es: {
      term: 'ARP',
      match: ['ARP'],
      def: '<em>Address Resolution Protocol</em>: averigua la dirección MAC que corresponde a una IP de la <strong>misma subred</strong>. Pregunta por broadcast ("¿quién tiene 10.0.0.5?"), responde el dueño por unicast, y la respuesta queda en la tabla ARP unos minutos.',
    },
    en: {
      term: 'ARP',
      match: ['ARP'],
      def: '<em>Address Resolution Protocol</em>: finds the MAC address that belongs to an IP on the <strong>same subnet</strong>. It asks by broadcast ("who has 10.0.0.5?"), the owner replies by unicast, and the answer stays in the ARP table for a few minutes.',
    },
    topic: { slug: 'enlace', title: 'MAC, ARP' },
    kr: '6.4.1',
    url: RFC + '826',
  },
  'self-learning': {
    es: {
      term: 'Self-learning',
      match: ['self-learning'],
      def: 'Un switch arma su tabla solo: por cada trama que llega anota "la MAC de origen está detrás de este puerto". Si conoce el destino, reenvía solo por ese puerto; si no, inunda (flooding) por todos los demás.',
    },
    en: {
      term: 'Self-learning',
      match: ['self-learning'],
      def: 'A switch builds its table on its own: for every frame that arrives it notes "this source MAC is behind this port". If it knows the destination, it forwards only on that port; if not, it floods on all the others.',
    },
    topic: { slug: 'enlace', title: 'Switches de capa 2' },
    kr: '6.4.3',
  },
  'broadcast-domain': {
    es: {
      term: 'Dominio de broadcast',
      match: ['dominio de broadcast', 'dominios de broadcast'],
      def: 'El conjunto de hosts a los que llega una trama de broadcast (como un ARP request). Los switches la reenvían por todos lados; recién un router (o una VLAN) le pone límite. Una subred IP = un dominio de broadcast.',
    },
    en: {
      term: 'Broadcast domain',
      match: ['broadcast domain'],
      def: 'The set of hosts a broadcast frame (like an ARP request) reaches. Switches forward it everywhere; only a router (or a VLAN) puts a limit on it. One IP subnet = one broadcast domain.',
    },
    topic: { slug: 'enlace', title: 'Switches de capa 2' },
    kr: '6.4.4',
  },
  vlan: {
    es: {
      term: 'VLAN',
      match: ['VLAN'],
      def: 'Una LAN virtual: un mismo switch se parte en varios dominios de broadcast según el puerto. Entre switches, las tramas viajan por un enlace troncal con una etiqueta 802.1Q que dice a qué VLAN pertenecen.',
    },
    en: {
      term: 'VLAN',
      match: ['VLAN'],
      def: 'A virtual LAN: a single switch is split into several broadcast domains by port. Between switches, frames travel over a trunk link with an 802.1Q tag that says which VLAN they belong to.',
    },
    topic: { slug: 'enlace', title: 'VLANs' },
    kr: '6.4.4',
  },
  mpls: {
    es: {
      term: 'MPLS',
      match: ['MPLS'],
      def: '<em>Multiprotocol Label Switching</em>: se reenvía mirando una etiqueta corta de largo fijo entre el header de enlace y el de IP, no la dirección IP. Permite elegir caminos que el ruteo IP no elegiría (ingeniería de tráfico) y armar VPNs.',
    },
    en: {
      term: 'MPLS',
      match: ['MPLS'],
      def: '<em>Multiprotocol Label Switching</em>: forwarding looks at a short fixed-length label between the link-layer and IP headers, not at the IP address. It allows paths IP routing would not pick (traffic engineering) and builds VPNs.',
    },
    topic: { slug: 'enlace', title: 'MPLS' },
    kr: '6.5',
  },
  ecmp: {
    es: {
      term: 'ECMP (Equal Cost Multi-Path)',
      match: ['ECMP'],
      def: 'Si hay varios caminos de igual costo hacia un destino, repartir los flujos entre ellos (por hash de la cuádrupla, así un mismo flujo no se desordena). Lo usan OSPF y las redes de datacenter.',
    },
    en: {
      term: 'ECMP (Equal Cost Multi-Path)',
      match: ['ECMP'],
      def: 'When there are several equal-cost paths to a destination, spread the flows across them (by hashing the 4-tuple, so a single flow is not reordered). OSPF and data center networks use it.',
    },
    topic: { slug: 'enlace', title: 'Redes de datacenter' },
    kr: '6.6',
  },

  /* ---------------- wireless ---------------- */
  snr: {
    es: {
      term: 'SNR (signal-to-noise ratio)',
      match: ['SNR'],
      def: 'Cuánto más fuerte llega la señal que el ruido, en dB. A más SNR, menos errores de bit (BER). Para la misma SNR, una modulación más rápida tiene más errores: por eso 802.11 baja la tasa cuando la señal se debilita.',
    },
    en: {
      term: 'SNR (signal-to-noise ratio)',
      match: ['SNR'],
      def: 'How much stronger the signal arrives than the noise, in dB. The higher the SNR, the fewer bit errors (BER). At the same SNR, a faster modulation has more errors: that is why 802.11 lowers the rate when the signal weakens.',
    },
    topic: { slug: 'wireless', title: 'El medio inalámbrico' },
    kr: '7.2',
  },
  'hidden-terminal': {
    es: {
      term: 'Terminal oculto',
      match: ['terminal oculto', 'terminales ocultos'],
      def: 'A y C escuchan al AP pero no se escuchan entre sí (por distancia o por un obstáculo). Los dos ven el canal libre, transmiten a la vez y chocan en el AP sin enterarse. RTS/CTS lo resuelve.',
    },
    en: {
      term: 'Hidden terminal',
      match: ['hidden terminal'],
      def: 'A and C hear the AP but not each other (because of distance or an obstacle). Both see the channel idle, transmit at once and collide at the AP without knowing it. RTS/CTS solves it.',
    },
    topic: { slug: 'wireless', title: 'Terminal oculto' },
    kr: '7.3.2',
  },
  'rts-cts': {
    es: {
      term: 'RTS/CTS',
      match: ['RTS/CTS'],
      def: 'Reserva del canal en 802.11: la estación pide permiso con un RTS chico y el AP contesta con un CTS que escuchan <strong>todos</strong>, también los terminales ocultos, que se callan durante el tiempo anunciado. Cuesta dos tramas extra, así que se usa para tramas grandes.',
    },
    en: {
      term: 'RTS/CTS',
      match: ['RTS/CTS'],
      def: 'Channel reservation in 802.11: the station asks with a short RTS and the AP answers with a CTS that <strong>everyone</strong> hears, hidden terminals included, who stay quiet for the announced time. It costs two extra frames, so it is used for large frames.',
    },
    topic: { slug: 'wireless', title: 'Terminal oculto' },
    kr: '7.3.2',
  },
  beacon: {
    es: {
      term: 'Beacon',
      match: ['beacon'],
      def: 'Trama que cada AP manda periódicamente con su SSID y su MAC. En el scanning pasivo el host solo escucha beacons para enterarse de qué APs tiene cerca.',
    },
    en: {
      term: 'Beacon',
      match: ['beacon'],
      def: 'A frame every AP sends periodically with its SSID and MAC address. In passive scanning the host only listens to beacons to learn which APs are nearby.',
    },
    topic: { slug: 'wireless', title: '802.11: arquitectura' },
    kr: '7.3.1',
  },
  handover: {
    es: {
      term: 'Handover',
      match: ['handover', 'handoff'],
      def: 'Pasar una conexión activa de una estación base (o AP) a otra mientras el dispositivo se mueve, sin cortarla. En 4G/5G la decide la red con las mediciones de señal que reporta el teléfono.',
    },
    en: {
      term: 'Handover',
      match: ['handover', 'handoff'],
      def: 'Moving an active connection from one base station (or AP) to another while the device moves, without dropping it. In 4G/5G the network decides it from the signal measurements the phone reports.',
    },
    topic: { slug: 'wireless', title: 'Redes celulares' },
    kr: '7.6.1',
  },

  /* ---------------- security ---------------- */
  dos: {
    es: {
      term: 'DoS / DDoS',
      match: ['DoS', 'DDoS'],
      def: '<em>Denial of Service</em>: dejar un servicio inutilizable agotando sus recursos (ancho de banda, conexiones, CPU). En el DDoS el tráfico viene de miles de máquinas a la vez (una botnet), así que filtrar por origen no alcanza.',
    },
    en: {
      term: 'DoS / DDoS',
      match: ['DoS', 'DDoS'],
      def: '<em>Denial of Service</em>: making a service unusable by exhausting its resources (bandwidth, connections, CPU). In DDoS the traffic comes from thousands of machines at once (a botnet), so filtering by source is not enough.',
    },
    topic: { slug: 'fundamentos', title: 'Panorama de amenazas' },
    kr: '1.6',
  },
  sniffing: {
    es: {
      term: 'Sniffing',
      match: ['sniffing', 'packet sniffing'],
      def: 'Leer el tráfico ajeno con una interfaz en modo promiscuo. Es un ataque pasivo y muy fácil en medios compartidos como WiFi. La defensa es cifrar.',
    },
    en: {
      term: 'Sniffing',
      match: ['sniffing', 'packet sniffing'],
      def: 'Reading other people’s traffic with an interface in promiscuous mode. It is a passive attack and very easy on shared media like WiFi. The defense is encryption.',
    },
    topic: { slug: 'fundamentos', title: 'Panorama de amenazas' },
    kr: '1.6',
  },
  spoofing: {
    es: {
      term: 'IP spoofing',
      match: ['IP spoofing', 'spoofing'],
      def: 'Mandar paquetes con una dirección de origen falsa. Nada en IP lo impide; lo frena el filtrado en el borde de la red (ingress filtering). La misma idea en capa 2 es el ARP spoofing.',
    },
    en: {
      term: 'IP spoofing',
      match: ['IP spoofing', 'spoofing'],
      def: 'Sending packets with a fake source address. Nothing in IP prevents it; filtering at the network edge (ingress filtering) stops it. The same idea at layer 2 is ARP spoofing.',
    },
    topic: { slug: 'fundamentos', title: 'Panorama de amenazas' },
    kr: '1.6',
  },
  mitm: {
    es: {
      term: 'Man-in-the-middle (MITM)',
      match: ['man-in-the-middle', 'MITM'],
      def: 'El atacante se mete entre las dos partes y se hace pasar por cada una ante la otra: lee y modifica todo sin que se den cuenta. Por eso no alcanza con cifrar: hace falta autenticar la clave pública del otro, con certificados.',
    },
    en: {
      term: 'Man-in-the-middle (MITM)',
      match: ['man-in-the-middle', 'MITM'],
      def: 'The attacker sits between the two parties and impersonates each one to the other: it reads and changes everything without them noticing. That is why encryption alone isn’t enough: the other side’s public key must be authenticated, with certificates.',
    },
    topic: { slug: 'seguridad', title: 'Amenazas' },
    kr: '8.4',
  },
  nonce: {
    es: {
      term: 'Nonce',
      match: ['nonce'],
      def: 'Un número que se usa <strong>una sola vez</strong>. Si Bob desafía a Alice con un nonce nuevo y ella lo devuelve cifrado con la clave compartida, prueba que está viva ahora: una respuesta grabada de antes no sirve (frena el replay).',
    },
    en: {
      term: 'Nonce',
      match: ['nonce'],
      def: 'A number used <strong>only once</strong>. If Bob challenges Alice with a fresh nonce and she returns it encrypted with the shared key, she proves she is live right now: a reply recorded earlier is useless (it stops replay).',
    },
    topic: { slug: 'seguridad', title: 'Autenticación' },
    kr: '8.4',
  },
  replay: {
    es: {
      term: 'Ataque de replay',
      match: ['ataque de replay', 'replay'],
      def: 'Grabar un mensaje válido (por ejemplo, una contraseña cifrada) y reenviarlo más tarde tal cual, sin necesidad de descifrarlo. Se defiende con nonces, números de secuencia o timestamps.',
    },
    en: {
      term: 'Replay attack',
      match: ['replay attack', 'replay'],
      def: 'Recording a valid message (an encrypted password, for example) and sending it again later as is, with no need to decrypt it. Nonces, sequence numbers or timestamps defend against it.',
    },
    topic: { slug: 'seguridad', title: 'Autenticación' },
    kr: '8.4',
  },
  'session-key': {
    es: {
      term: 'Clave de sesión',
      match: ['clave de sesión', 'claves de sesión'],
      def: 'Una clave simétrica nueva para cada conversación, que se acuerda con criptografía de clave pública (RSA o Diffie-Hellman) y después cifra los datos con AES, mucho más rápido. Es el esquema híbrido de TLS, PGP e IPsec.',
    },
    en: {
      term: 'Session key',
      match: ['session key'],
      def: 'A fresh symmetric key for each conversation, agreed on with public-key cryptography (RSA or Diffie-Hellman) and then used to encrypt the data with AES, which is much faster. It is the hybrid scheme of TLS, PGP and IPsec.',
    },
    topic: { slug: 'seguridad', title: 'Simétrica, asimétrica' },
    kr: '8.2.2',
  },
  hmac: {
    es: {
      term: 'HMAC',
      match: ['HMAC'],
      def: 'Un código de autenticación de mensajes hecho con un hash y una clave compartida: H(clave ‖ mensaje), con un armado que evita ataques de extensión. Sin la clave no se puede recalcular, así que prueba integridad y origen.',
    },
    en: {
      term: 'HMAC',
      match: ['HMAC'],
      def: 'A message authentication code built from a hash and a shared key: H(key ‖ message), arranged so as to prevent extension attacks. Without the key it can’t be recomputed, so it proves integrity and origin.',
    },
    topic: { slug: 'seguridad', title: 'Integridad' },
    kr: '8.3.2',
    url: RFC + '2104',
  },
  'digital-signature': {
    es: {
      term: 'Firma digital',
      match: ['firma digital', 'firmas digitales'],
      def: 'El emisor cifra el hash del mensaje con su clave <strong>privada</strong>; cualquiera lo verifica con la pública. Prueba integridad y autoría, y a diferencia del HMAC da no repudio: solo el dueño de la privada pudo firmar.',
    },
    en: {
      term: 'Digital signature',
      match: ['digital signature'],
      def: 'The sender encrypts the message’s hash with its <strong>private</strong> key; anyone verifies it with the public key. It proves integrity and authorship and, unlike an HMAC, gives non-repudiation: only the owner of the private key could have signed.',
    },
    topic: { slug: 'seguridad', title: 'Integridad' },
    kr: '8.3.3',
  },
  certificate: {
    es: {
      term: 'Certificado',
      match: ['certificado'],
      def: 'Un documento firmado por una autoridad certificante (CA) que dice "esta clave pública es de tal nombre". El navegador trae las claves de las CA raíz y con ellas verifica la cadena: así sabe que la clave pública del servidor no es la de un MITM.',
    },
    en: {
      term: 'Certificate',
      match: ['certificate'],
      def: 'A document signed by a certificate authority (CA) stating "this public key belongs to this name". The browser ships with the root CAs’ keys and uses them to verify the chain: that is how it knows the server’s public key is not a MITM’s.',
    },
    topic: { slug: 'seguridad', title: 'Integridad' },
    kr: '8.3.3',
    url: RFC + '5280',
  },
  tls: {
    es: {
      term: 'TLS',
      match: ['TLS'],
      def: '<em>Transport Layer Security</em>: cifrado, integridad y autenticación del servidor sobre TCP (la S de HTTPS). En el handshake se verifica el certificado y se acuerdan claves de sesión; después cada registro va cifrado y con su MAC.',
    },
    en: {
      term: 'TLS',
      match: ['TLS'],
      def: '<em>Transport Layer Security</em>: encryption, integrity and server authentication on top of TCP (the S in HTTPS). The handshake verifies the certificate and agrees on session keys; after that every record is encrypted and carries its MAC.',
    },
    topic: { slug: 'seguridad', title: 'TLS' },
    kr: '8.6',
    url: RFC + '8446',
  },
  vpn: {
    es: {
      term: 'VPN',
      match: ['VPN'],
      def: 'Una red privada armada sobre la Internet pública: el tráfico entre sedes (o desde una notebook) viaja por un túnel cifrado, normalmente IPsec en modo túnel, y para el resto de Internet es tráfico ilegible entre dos gateways. Las VPN de operador, sobre MPLS, no cifran: separan a los clientes con etiquetas.',
    },
    en: {
      term: 'VPN',
      match: ['VPN'],
      def: 'A private network built over the public Internet: traffic between sites (or from a laptop) travels through an encrypted tunnel, usually IPsec in tunnel mode, and to the rest of the Internet it is unreadable traffic between two gateways. Carrier VPNs, over MPLS, don’t encrypt: they keep the customers apart with labels.',
    },
    topic: { slug: 'seguridad', title: 'IPsec' },
    kr: '8.7',
  },
  firewall: {
    es: {
      term: 'Firewall',
      match: ['firewall'],
      def: 'Filtra el tráfico entre la red interna y el exterior según reglas: por campos de headers (filtro de paquetes sin estado), siguiendo el estado de cada conexión TCP (con estado) o mirando la aplicación (gateway de aplicación).',
    },
    en: {
      term: 'Firewall',
      match: ['firewall'],
      def: 'It filters traffic between the internal network and the outside according to rules: by header fields (stateless packet filter), by following the state of every TCP connection (stateful) or by looking at the application (application gateway).',
    },
    topic: { slug: 'seguridad', title: 'Firewalls' },
    kr: '8.9',
  },
} satisfies Record<string, Term>;

export type TermId = keyof typeof GLOSSARY;
/** the same glossary, seen as `Term` (with the optional fields) */
export const TERMS: Record<TermId, Term> = GLOSSARY;

export interface TermMatcher {
  /** finds any of the terms (global: use with exec and lastIndex) */
  re: RegExp;
  /** the term that what `re` found belongs to (group 1, without the plural) */
  idOf(found: string): TermId | undefined;
}

const cache: Partial<Record<Lang, TermMatcher>> = {};

/** a form with an uppercase letter is an acronym or a name: it only counts with that exact case */
const exact = (form: string) => form !== form.toLowerCase();

/** a single regex with every form of the language, longest first ("HOL blocking" before "HOL") */
export function termMatcher(lang: Lang): TermMatcher {
  const hit = cache[lang];
  if (hit) return hit;
  const byForm = new Map<string, { id: TermId; form: string }>();
  for (const [id, t] of Object.entries(TERMS) as [TermId, Term][]) {
    for (const m of t[lang].match) byForm.set(m.toLowerCase(), { id, form: m });
  }
  const alts = [...byForm.keys()]
    .sort((a, b) => b.length - a.length)
    .map((f) => f.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+'));
  const re = new RegExp(`(?<![\\p{L}\\p{N}_-])(${alts.join('|')})(?:e?s)?(?![\\p{L}\\p{N}_/-])`, 'giu');
  const matcher: TermMatcher = {
    re,
    idOf: (found) => {
      const text = found.replace(/\s+/g, ' ');
      const f = byForm.get(text.toLowerCase());
      if (!f) return undefined;
      return exact(f.form) && f.form !== text ? undefined : f.id;
    },
  };
  cache[lang] = matcher;
  return matcher;
}
