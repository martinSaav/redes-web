/**
 * References at the foot of each topic: the sections of the course book (Kurose & Ross,
 * Computer Networking: A Top-Down Approach, 8th edition) and the RFCs that define the
 * protocols. They live only here and in the Spanish content; the English content takes them
 * from the topic in the same position (section numbers and RFC titles are not translated).
 *
 * RFC titles go as published. The book's section titles are kept in English, as in the edition
 * cited, with a Spanish rendering for the Spanish pages.
 */
export type RefKind = 'book' | 'rfc';

export interface Ref {
  kind: RefKind;
  /** for the book: the section numbers; for an RFC: its number and title */
  title: string;
  /** for the book: the title of the section those numbers belong to */
  by?: string;
  /** the same title in Spanish */
  byEs?: string;
  /** only RFCs link out: the book has no free online version to point to */
  url?: string;
}

/** the section titles in Spanish, keyed by the English title (the edition the course cites) */
const KR_ES: Record<string, string> = {
  'WiFi: 802.11 Wireless LANs': 'WiFi: redes LAN inalámbricas 802.11',
  'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More': 'El protocolo IP: IPv4, direccionamiento, IPv6 y más',
  'Switched Local Area Networks': 'Redes de área local conmutadas',
  'Connection-Oriented Transport: TCP': 'Transporte orientado a la conexión: TCP',
  'The Web and HTTP': 'La Web y HTTP',
  'Routing Algorithms': 'Algoritmos de enrutamiento',
  'Delay, Loss, and Throughput in Packet-Switched Networks': 'Retardo, pérdida y throughput en redes de conmutación de paquetes',
  'Wireless Links and Network Characteristics': 'Enlaces inalámbricos y características de la red',
  'What’s Inside a Router?': '¿Qué hay dentro de un router?',
  'What Is Network Security?': '¿Qué es la seguridad en redes?',
  'The Network Core': 'El núcleo de la red',
  'TCP Congestion Control': 'Control de congestión en TCP',
  'Securing Wireless LANs and 4G/5G Cellular Networks': 'Seguridad en redes LAN inalámbricas y celulares 4G/5G',
  'Routing Among the ISPs: BGP': 'Enrutamiento entre ISPs: BGP',
  'Principles of Reliable Data Transfer': 'Principios de la transferencia de datos confiable',
  'Principles of Network Applications': 'Principios de las aplicaciones en red',
  'Principles of Cryptography': 'Principios de la criptografía',
  'Overview of Network Layer': 'Visión general de la capa de red',
  'Networks Under Attack': 'Redes bajo ataque',
  'Multiple Access Links and Protocols': 'Enlaces y protocolos de acceso múltiple',
  'Intra-AS Routing in the Internet: OSPF': 'Enrutamiento intra-AS en Internet: OSPF',
  'Wireless and Mobility: Impact on Higher-Layer Protocols': 'Redes inalámbricas y movilidad: impacto en los protocolos de capas superiores',
  'What Is the Internet?': '¿Qué es Internet?',
  'Video Streaming and Content Distribution Networks': 'Streaming de video y redes de distribución de contenido',
  'The SDN Control Plane': 'El plano de control SDN',
  'The Network Edge': 'La frontera de la red',
  'Socket Programming: Creating Network Applications': 'Programación de sockets: creación de aplicaciones en red',
  'Securing TCP Connections: TLS': 'Seguridad en conexiones TCP: TLS',
  'Securing E-Mail': 'Seguridad en el correo electrónico',
  'Retrospective: A Day in the Life of a Web Page Request': 'Retrospectiva: un día en la vida de una solicitud de página web',
  'Protocol Layers and Their Service Models': 'Capas de protocolos y sus modelos de servicio',
  'Principles of Congestion Control': 'Principios del control de congestión',
  'Peer-to-Peer File Distribution': 'Distribución de archivos peer-to-peer',
  'Operational Security: Firewalls and Intrusion Detection Systems': 'Seguridad operativa: firewalls y sistemas de detección de intrusiones',
  'Network-Layer Security: IPsec and Virtual Private Networks': 'Seguridad en la capa de red: IPsec y redes privadas virtuales',
  'Network Management and SNMP, NETCONF/YANG': 'Gestión de redes y SNMP, NETCONF/YANG',
  'Multiplexing and Demultiplexing': 'Multiplexación y demultiplexación',
  'Mobility Management: Principles': 'Gestión de la movilidad: principios',
  'Mobility Management in Practice': 'Gestión de la movilidad en la práctica',
  'Middleboxes': 'Middleboxes',
  'Message Integrity and Digital Signatures': 'Integridad de mensajes y firmas digitales',
  'Link Virtualization: A Network as a Link Layer': 'Virtualización de enlaces: una red como capa de enlace',
  'Introduction to the Link Layer': 'Introducción a la capa de enlace',
  'Introduction and Transport-Layer Services': 'Introducción y servicios de la capa de transporte',
  'ICMP: The Internet Control Message Protocol': 'ICMP: el protocolo de mensajes de control de Internet',
  'Generalized Forwarding and SDN': 'Reenvío generalizado y SDN',
  'Evolution of Transport-Layer Functionality': 'Evolución de la funcionalidad de la capa de transporte',
  'Error-Detection and -Correction Techniques': 'Técnicas de detección y corrección de errores',
  'End-Point Authentication': 'Autenticación de extremos',
  'Electronic Mail in the Internet': 'El correo electrónico en Internet',
  'Data Center Networking': 'Redes de centros de datos',
  'DNS, the Internet’s Directory Service': 'DNS, el servicio de directorio de Internet',
  'Connectionless Transport: UDP': 'Transporte sin conexión: UDP',
  'Cellular Networks: 4G and 5G': 'Redes celulares: 4G y 5G',
};

/** sections of Kurose & Ross: the numbers, then the title of the section they belong to */
const kr = (sections: string[], section: string): Ref => ({
  kind: 'book',
  title: sections.map((s) => '§' + s).join(', '),
  by: section,
  byEs: KR_ES[section],
});
const rfc = (n: number, title: string): Ref => ({
  kind: 'rfc',
  title: `RFC ${n}: ${title}`,
  url: `https://www.rfc-editor.org/rfc/rfc${n}`,
});

export const REFS = {
  fundamentos: {
    internet: [kr(['1.1'], 'What Is the Internet?')],
    access: [kr(['1.2'], 'The Network Edge')],
    core: [kr(['1.3'], 'The Network Core'), kr(['4.1.1'], 'Overview of Network Layer')],
    switching: [kr(['1.3.1', '1.3.2'], 'The Network Core')],
    delays: [kr(['1.4.1', '1.4.2', '1.4.3'], 'Delay, Loss, and Throughput in Packet-Switched Networks')],
    metrics: [kr(['1.4.3', '1.4.4'], 'Delay, Loss, and Throughput in Packet-Switched Networks')],
    layers: [kr(['1.5'], 'Protocol Layers and Their Service Models')],
    threats: [kr(['1.6'], 'Networks Under Attack')],
  },
  aplicacion: {
    architectures: [kr(['2.1.1'], 'Principles of Network Applications')],
    sockets: [kr(['2.1.2', '2.1.3', '2.1.4'], 'Principles of Network Applications'), kr(['2.7'], 'Socket Programming: Creating Network Applications')],
    http: [kr(['2.2.1', '2.2.2', '2.2.3'], 'The Web and HTTP'), rfc(9110, 'HTTP Semantics')],
    cookies: [kr(['2.2.4', '2.2.5'], 'The Web and HTTP'), rfc(6265, 'HTTP State Management Mechanism'), rfc(9111, 'HTTP Caching')],
    http2: [kr(['2.2.6'], 'The Web and HTTP'), rfc(9113, 'HTTP/2'), rfc(9114, 'HTTP/3')],
    mail: [kr(['2.3'], 'Electronic Mail in the Internet'), rfc(5321, 'Simple Mail Transfer Protocol')],
    dns: [kr(['2.4'], 'DNS, the Internet’s Directory Service'), rfc(1034, 'Domain Names: Concepts and Facilities'), rfc(1035, 'Domain Names: Implementation and Specification')],
    p2p: [kr(['2.5'], 'Peer-to-Peer File Distribution')],
    cdn: [kr(['2.6'], 'Video Streaming and Content Distribution Networks')],
  },
  transporte: {
    role: [kr(['3.1'], 'Introduction and Transport-Layer Services'), kr(['3.2'], 'Multiplexing and Demultiplexing')],
    udp: [kr(['3.3'], 'Connectionless Transport: UDP'), rfc(768, 'User Datagram Protocol'), rfc(1071, 'Computing the Internet Checksum')],
    rdt: [kr(['3.4.1'], 'Principles of Reliable Data Transfer')],
    pipelining: [kr(['3.4.2', '3.4.3', '3.4.4'], 'Principles of Reliable Data Transfer')],
    tcp: [kr(['3.5.1', '3.5.2', '3.5.6'], 'Connection-Oriented Transport: TCP'), rfc(9293, 'Transmission Control Protocol (TCP)')],
    rtt: [kr(['3.5.3', '3.5.4'], 'Connection-Oriented Transport: TCP'), rfc(6298, 'Computing TCP’s Retransmission Timer')],
    scenarios: [kr(['3.5.4'], 'Connection-Oriented Transport: TCP'), rfc(5681, 'TCP Congestion Control')],
    flow: [kr(['3.5.5'], 'Connection-Oriented Transport: TCP')],
    congestionCauses: [kr(['3.6'], 'Principles of Congestion Control')],
    congestion: [kr(['3.7.1', '3.7.2', '3.7.3'], 'TCP Congestion Control'), rfc(5681, 'TCP Congestion Control'), rfc(3168, 'The Addition of Explicit Congestion Notification (ECN) to IP')],
    cubic: [kr(['3.7.1', '3.7.2'], 'TCP Congestion Control'), rfc(9438, 'CUBIC for Fast and Long-Distance Networks')],
    quic: [kr(['3.8'], 'Evolution of Transport-Layer Functionality'), rfc(9000, 'QUIC: A UDP-Based Multiplexed and Secure Transport')],
  },
  'red-data': {
    planes: [kr(['4.1'], 'Overview of Network Layer')],
    router: [kr(['4.2.1', '4.2.3', '4.2.4', '4.2.5'], 'What’s Inside a Router?')],
    fabric: [kr(['4.2.2'], 'What’s Inside a Router?')],
    ipv4: [kr(['4.3.1'], 'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More'), rfc(791, 'Internet Protocol')],
    addressing: [kr(['4.3.2'], 'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More'), rfc(4632, 'Classless Inter-domain Routing (CIDR): The Internet Address Assignment and Aggregation Plan')],
    nat: [kr(['4.3.3'], 'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More'), kr(['4.5'], 'Middleboxes'), rfc(3022, 'Traditional IP Network Address Translator (Traditional NAT)'), rfc(1918, 'Address Allocation for Private Internets')],
    dhcp: [kr(['4.3.2'], 'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More'), rfc(2131, 'Dynamic Host Configuration Protocol')],
    ipv6: [kr(['4.3.4'], 'The Internet Protocol (IP): IPv4, Addressing, IPv6, and More'), rfc(8200, 'Internet Protocol, Version 6 (IPv6) Specification')],
    generalized: [kr(['4.4'], 'Generalized Forwarding and SDN')],
  },
  'red-control': {
    algorithms: [kr(['5.2'], 'Routing Algorithms')],
    dv: [kr(['5.2.2'], 'Routing Algorithms')],
    as: [kr(['5.3'], 'Intra-AS Routing in the Internet: OSPF')],
    ospf: [kr(['5.3'], 'Intra-AS Routing in the Internet: OSPF'), rfc(2328, 'OSPF Version 2')],
    rip: [kr(['5.2.2'], 'Routing Algorithms'), rfc(2453, 'RIP Version 2')],
    bgp: [kr(['5.4'], 'Routing Among the ISPs: BGP'), rfc(4271, 'A Border Gateway Protocol 4 (BGP-4)')],
    bgpPath: [kr(['5.4.2', '5.4.3'], 'Routing Among the ISPs: BGP')],
    icmp: [kr(['5.6'], 'ICMP: The Internet Control Message Protocol'), kr(['1.4.3'], 'Delay, Loss, and Throughput in Packet-Switched Networks'), rfc(792, 'Internet Control Message Protocol')],
    sdn: [kr(['5.5'], 'The SDN Control Plane')],
    management: [kr(['5.7'], 'Network Management and SNMP, NETCONF/YANG'), rfc(6241, 'Network Configuration Protocol (NETCONF)'), rfc(7950, 'The YANG 1.1 Data Modeling Language')],
  },
  enlace: {
    services: [kr(['6.1'], 'Introduction to the Link Layer')],
    errors: [kr(['6.2'], 'Error-Detection and -Correction Techniques')],
    access: [kr(['6.3'], 'Multiple Access Links and Protocols')],
    csmacd: [kr(['6.3.2'], 'Multiple Access Links and Protocols')],
    arp: [kr(['6.4.1'], 'Switched Local Area Networks'), rfc(826, 'An Ethernet Address Resolution Protocol: Or Converting Network Protocol Addresses to 48.bit Ethernet Address for Transmission on Ethernet Hardware')],
    ethernet: [kr(['6.4.2'], 'Switched Local Area Networks')],
    switches: [kr(['6.4.3'], 'Switched Local Area Networks')],
    vlans: [kr(['6.4.4'], 'Switched Local Area Networks')],
    mpls: [kr(['6.5'], 'Link Virtualization: A Network as a Link Layer'), rfc(3031, 'Multiprotocol Label Switching Architecture')],
    datacenter: [kr(['6.6'], 'Data Center Networking')],
  },
  wireless: {
    medium: [kr(['7.2'], 'Wireless Links and Network Characteristics')],
    cdma: [kr(['7.2.1'], 'Wireless Links and Network Characteristics')],
    architecture: [kr(['7.3.1'], 'WiFi: 802.11 Wireless LANs')],
    hidden: [kr(['7.3.2'], 'WiFi: 802.11 Wireless LANs')],
    csmaca: [kr(['7.3.2'], 'WiFi: 802.11 Wireless LANs')],
    frame: [kr(['7.3.3'], 'WiFi: 802.11 Wireless LANs')],
    advanced: [kr(['7.3.4', '7.3.5'], 'WiFi: 802.11 Wireless LANs')],
    bluetooth: [kr(['7.3.6'], 'WiFi: 802.11 Wireless LANs')],
    mobility: [kr(['7.5'], 'Mobility Management: Principles'), kr(['7.6'], 'Mobility Management in Practice')],
    cellular: [kr(['7.4'], 'Cellular Networks: 4G and 5G'), kr(['7.6.1'], 'Mobility Management in Practice')],
    tcp: [kr(['7.7'], 'Wireless and Mobility: Impact on Higher-Layer Protocols')],
  },
  seguridad: {
    properties: [kr(['8.1'], 'What Is Network Security?')],
    threats: [kr(['1.6'], 'Networks Under Attack'), kr(['8.1'], 'What Is Network Security?')],
    crypto: [kr(['8.2'], 'Principles of Cryptography')],
    modes: [kr(['8.2.1'], 'Principles of Cryptography')],
    auth: [kr(['8.4'], 'End-Point Authentication')],
    integrity: [kr(['8.3'], 'Message Integrity and Digital Signatures'), rfc(2104, 'HMAC: Keyed-Hashing for Message Authentication'), rfc(5280, 'Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile')],
    email: [kr(['8.5'], 'Securing E-Mail')],
    tls: [kr(['8.6'], 'Securing TCP Connections: TLS'), rfc(8446, 'The Transport Layer Security (TLS) Protocol Version 1.3')],
    ipsec: [kr(['8.7'], 'Network-Layer Security: IPsec and Virtual Private Networks'), rfc(4301, 'Security Architecture for the Internet Protocol')],
    wifi: [kr(['8.8.1'], 'Securing Wireless LANs and 4G/5G Cellular Networks')],
    cellular: [kr(['8.8.2'], 'Securing Wireless LANs and 4G/5G Cellular Networks')],
    firewalls: [kr(['8.9'], 'Operational Security: Firewalls and Intrusion Detection Systems')],
  },
  integrador: {
    day: [kr(['6.7'], 'Retrospective: A Day in the Life of a Web Page Request')],
  },
} satisfies Record<string, Record<string, Ref[]>>;
