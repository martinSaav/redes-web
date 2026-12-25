import type { Question } from './quiz-detail';

/**
 * English question bank. Same order and same `sec` keys as the Spanish one in
 * quiz-detail.ts: the widget pairs them by index, so a language switch keeps
 * the current question and the shuffled option order.
 */
export const QUESTIONS_EN: Question[] = [
  /* ---------- Fundamentals ---------- */
  {
    sec: 'Fundamentos',
    q: 'What is the difference between forwarding and routing?',
    options: [
      'Forwarding is LOCAL (look up the table and send out the interface); routing is GLOBAL (building that table).',
      'They are synonyms.',
      'Forwarding is global and routing is local.',
      'Forwarding happens on the host and routing on the switch.',
    ],
    correct: 0,
    explain: 'Forwarding = a local action in nanoseconds (data plane). Routing = a global process that builds the table (control plane). Routing builds what forwarding looks up.',
  },
  {
    sec: 'Fundamentos',
    q: 'Of the 4 nodal delays, which is the ONLY variable one and the cause of jitter?',
    options: [
      'd_queue (queuing).',
      'd_trans (transmission, L/R).',
      'd_prop (propagation).',
      'd_proc (processing).',
    ],
    correct: 0,
    explain: 'd_queue depends on the traffic intensity La/R: as it approaches 1, the queue blows up non-linearly. Pitfall: d_trans = L/R depends on the bandwidth (not the distance) and d_prop on the distance.',
  },
  {
    sec: 'Fundamentos',
    q: 'In packet switching, "store-and-forward" means the router…',
    options: [
      'Receives the WHOLE packet before it starts forwarding it.',
      'Reserves an end-to-end circuit.',
      'Keeps a permanent copy of every packet.',
      'Drops packets as soon as there is congestion.',
    ],
    correct: 0,
    explain: 'Each hop adds an L/R delay for waiting for the whole packet. It is the opposite of circuits, which reserve resources with FDM/TDM.',
  },
  /* ---------- Application ---------- */
  {
    sec: 'Aplicación',
    q: 'Which transport protocol does DNS usually use, and why?',
    options: [
      'UDP, for speed and low overhead (short queries).',
      'TCP, for connection reliability.',
      'ICMP, because it is a control protocol.',
      'None, it runs straight over IP.',
    ],
    correct: 0,
    explain: 'DNS uses UDP/53 (it switches to TCP for large responses or zone transfers). It is the classic trick question of the oral exam.',
  },
  {
    sec: 'Aplicación',
    q: 'HTTP is a protocol that is…',
    options: [
      'Stateless; state is emulated with cookies.',
      'Stateful, with the state always kept on the server.',
      'Stateful thanks to TCP.',
      'Stateful only in HTTP/2.',
    ],
    correct: 0,
    explain: 'HTTP is stateless: the server does not remember previous requests by itself. Cookies provide the state on the application side.',
  },
  {
    sec: 'Aplicación',
    q: 'In DNS, the difference between a recursive and an iterative query is…',
    options: [
      'Recursive: you delegate the whole resolution; iterative: you get referrals back and carry on yourself.',
      'Recursive uses TCP and iterative uses UDP.',
      'They are exactly the same.',
      'The iterative one is always resolved by the root.',
    ],
    correct: 0,
    explain: 'The host usually asks its local DNS recursively; that local server makes iterative queries to root → TLD → authoritative.',
  },
  /* ---------- Transport ---------- */
  {
    sec: 'Transporte',
    q: 'What is the port number for?',
    options: [
      'Multiplexing/demultiplexing: identifying the destination process (socket).',
      'Identifying the host within the network.',
      'Encrypting the connection.',
      'Detecting bit errors.',
    ],
    correct: 0,
    explain: 'The IP identifies the host; the port, the process. UDP demultiplexes by destination (IP, port); TCP by the full 4-tuple.',
  },
  {
    sec: 'Transporte',
    q: 'In TCP, the ACK number indicates…',
    options: [
      'The NEXT byte the receiver expects (cumulative ACK).',
      'The last byte it received.',
      'The number of lost bytes.',
      'The size of the congestion window.',
    ],
    correct: 0,
    explain: 'Cumulative ACK = next expected byte. A frequent pitfall: it is NOT "the last byte received".',
  },
  {
    sec: 'Transporte',
    q: 'What does rwnd control, and what does cwnd control?',
    options: [
      'rwnd = FLOW control (don’t overwhelm the receiver); cwnd = CONGESTION control (don’t overwhelm the network).',
      'Both control network congestion.',
      'rwnd looks at the network and cwnd at the receiver.',
      'Neither affects the sending rate.',
    ],
    correct: 0,
    explain: 'The rate is limited by min(rwnd, cwnd). Don’t confuse flow (the receiver’s problem) with congestion (the network’s problem).',
  },
  {
    sec: 'Transporte',
    q: 'During slow start, cwnd grows…',
    options: [
      'Exponentially (it doubles every RTT) up to ssthresh.',
      'Linearly, +1 MSS per RTT.',
      'It stays constant.',
      'It is halved every RTT.',
    ],
    correct: 0,
    explain: 'Slow start = exponential growth; past ssthresh it switches to congestion avoidance (linear, AIMD).',
  },
  /* ---------- Network · data ---------- */
  {
    sec: 'Red · data',
    q: 'Who reassembles a fragmented IP datagram?',
    options: [
      'Only the final destination host.',
      'Every intermediate router along the path.',
      'The first router, the one that fragmented it.',
      'The layer-2 switch.',
    ],
    correct: 0,
    explain: 'ONLY the destination reassembles (complexity at the edges). If a fragment is missing, the whole datagram is dropped. IPv6 doesn’t even fragment at routers.',
  },
  {
    sec: 'Red · data',
    q: 'If both 200.23.16.0/20 and 200.23.16.0/23 match in the table, which one does the router use?',
    options: [
      'The most specific one: /23 (Longest Prefix Match).',
      'The least specific one: /20.',
      'The first one that appears in the table.',
      'Neither: it’s a tie.',
    ],
    correct: 0,
    explain: 'Longest Prefix Match: the longest prefix wins (the most specific route).',
  },
  {
    sec: 'Red · data',
    q: 'In NAT, what does the edge router rewrite?',
    options: [
      'The source IP and port, keeping a translation table.',
      'Only the destination MAC.',
      'Only the TTL.',
      'Nothing: NAT is transparent to IP.',
    ],
    correct: 0,
    explain: 'NAT maps (private IP, port) ↔ (public IP, port). Pitfall: it breaks the end-to-end principle and complicates incoming connections.',
  },
  /* ---------- Network · control ---------- */
  {
    sec: 'Red · control',
    q: 'In Dijkstra, when a node enters N′, its cost D…',
    options: [
      'Is final: it is the least-cost path cost.',
      'Can still go down in later steps.',
      'Is reset to infinity.',
      'Doubles.',
    ],
    correct: 0,
    explain: 'The node with the smallest D outside N′ is always added, and that value is already optimal; afterwards only the ones still outside get relaxed.',
  },
  {
    sec: 'Red · control',
    q: 'BGP selects routes mainly according to…',
    options: [
      'Business policies (local-pref) and then AS-PATH; NOT the physical cost.',
      'The shortest path in kilometers.',
      'The fewest IP hops, always.',
      'A random draw.',
    ],
    correct: 0,
    explain: 'Order: local-pref → shortest AS-PATH → hot-potato → tie-break. That’s why the physically short path sometimes "doesn’t exist" commercially.',
  },
  {
    sec: 'Red · control',
    q: '"Hot-potato routing" means…',
    options: [
      'Getting the packet out of MY AS through the egress with the lowest IGP cost.',
      'Always choosing the globally shortest path.',
      'Holding the packet until congestion goes down.',
      'Dropping the oldest packet in the queue.',
    ],
    correct: 0,
    explain: 'Hot potato: minimize my internal cost, even if the overall path ends up longer.',
  },
  {
    sec: 'Red · control',
    q: '"Count-to-infinity" is a problem specific to…',
    options: [
      'Distance-Vector (Bellman-Ford) when a link goes down.',
      'Link-State (Dijkstra).',
      'BGP only.',
      'CSMA/CD.',
    ],
    correct: 0,
    explain: '"Bad news travels slowly". Poisoned reverse mitigates it for 2-node loops, but not for 3 or more.',
  },
  /* ---------- Link ---------- */
  {
    sec: 'Enlace',
    q: 'What is ARP for?',
    options: [
      'Translating an IP to its MAC within the SAME subnet.',
      'Translating names to IPs.',
      'Routing between different subnets.',
      'Assigning IP addresses dynamically.',
    ],
    correct: 0,
    explain: 'ARP resolves IP→MAC on the local link. Pitfall: the destination MAC changes hop by hop; the final destination IP does NOT.',
  },
  {
    sec: 'Enlace',
    q: 'A layer-2 switch builds its table by learning…',
    options: [
      'The SOURCE MACs of the frames it sees (self-learning).',
      'The destination IPs.',
      'The routes BGP hands it.',
      'The open TCP ports.',
    ],
    correct: 0,
    explain: 'It learns by source MAC and the port the frame arrived on; if it doesn’t know the destination MAC, it floods out of every port except the incoming one.',
  },
  {
    sec: 'Enlace',
    q: 'In CSMA/CD, after the n-th collision, K is drawn from…',
    options: [
      '{0, 1, …, 2^min(n,10) − 1}.',
      '{1, 2, …, n}.',
      'Always {0, 1}.',
      '{0, 1, …, n²}.',
    ],
    correct: 0,
    explain: 'Binary exponential backoff: it waits K×512 bit times. After 16 attempts the frame is abandoned.',
  },
  /* ---------- Wireless ---------- */
  {
    sec: 'Inalámbrica',
    q: 'WiFi uses CSMA/CA (avoidance) instead of CD because…',
    options: [
      'It can’t detect collisions while transmitting (and there is the hidden terminal).',
      'Detecting is faster than avoiding.',
      'Coaxial cable doesn’t allow it.',
      'Detection is forbidden by the standard.',
    ],
    correct: 0,
    explain: 'Over radio a station can’t hear itself and there are hidden terminals → it is better to AVOID (ACKs and optional RTS/CTS) than to detect.',
  },
  {
    sec: 'Inalámbrica',
    q: 'The "hidden terminal" problem happens when…',
    options: [
      'Two stations can’t hear each other, but both reach the AP and collide there.',
      'A station turns its antenna off.',
      'The AP hides its SSID.',
      'An attacker eavesdrops on the network.',
    ],
    correct: 0,
    explain: 'A and C are out of each other’s range and collide AT the AP. RTS/CTS with the NAV vector reserves the medium and mitigates it.',
  },
  /* ---------- Security ---------- */
  {
    sec: 'Seguridad',
    q: 'In the hybrid scheme (e.g. TLS), what is asymmetric cryptography used for?',
    options: [
      'To exchange/authenticate the session key; the data goes with symmetric crypto.',
      'To encrypt ALL the data, because it is faster.',
      'Asymmetric crypto isn’t used in TLS.',
      'To compute the packet checksum.',
    ],
    correct: 0,
    explain: 'Asymmetric (slow) for the handshake and the key; symmetric (fast) for the bulk of the data. The best of both worlds.',
  },
  {
    sec: 'Seguridad',
    q: 'A digital certificate binds…',
    options: [
      'An identity to its public key, signed by a CA.',
      'An IP to a MAC.',
      'A user to their password.',
      'A port to a process.',
    ],
    correct: 0,
    explain: 'The CA signs the certificate; the client validates the chain up to a trusted root. It is what stops man-in-the-middle.',
  },
  {
    sec: 'Seguridad',
    q: 'Which properties does HMAC provide?',
    options: [
      'Integrity + origin authentication (with a shared key).',
      'Confidentiality (it encrypts the data).',
      'Non-repudiation.',
      'Availability.',
    ],
    correct: 0,
    explain: 'HMAC = a keyed hash: it detects modifications and authenticates the sender. Pitfall: it does NOT encrypt (no confidentiality) nor give non-repudiation (that comes from a signature with a private key).',
  },

  /* ================= EXTENDED ================= */

  /* ---------- Fundamentals ---------- */
  {
    sec: 'Fundamentos',
    q: 'A satellite link has A LOT of bandwidth but the RTT is ~500 ms. Which delay dominates?',
    options: [
      'd_prop: it depends on the distance (36,000 km), not on the bandwidth.',
      'd_trans: with such a distance, pushing the bits out takes longer.',
      'd_proc: the satellite processes slowly.',
      'd_queue: satellites are always congested.',
    ],
    correct: 0,
    explain: 'The classic confusion. d_trans = L/R is "how long it takes to push the packet into the pipe" (depends on R). d_prop = d/s is "how long the pipe takes to carry it" (depends on the distance). A wide highway is not the same as a short highway.',
  },
  {
    sec: 'Fundamentos',
    q: 'Up to which layer does a ROUTER process, and up to which a SWITCH?',
    options: [
      'Router up to NETWORK (layer 3); switch up to LINK (layer 2).',
      'Both up to transport (layer 4).',
      'Router up to transport; switch up to network.',
      'Both implement all 4 layers, like hosts.',
    ],
    correct: 0,
    explain: 'Hosts implement all 4 layers. The router needs the IP to route, so it goes up to layer 3. The switch only looks at MACs: layer 2. Corollary: no intermediate device opens the transport layer (except middleboxes, which is why they "violate" layering).',
  },
  {
    sec: 'Fundamentos',
    q: 'A 1 Mbps link, users at 100 kbps active 10% of the time. How many fit with circuits, and how many with packets?',
    options: [
      '10 with circuits; ~35 with packets (P of more than 10 active at once is tiny).',
      '10 with both: the link is the same.',
      '35 with circuits; 10 with packets.',
      'Infinitely many with packets: there is no limit.',
    ],
    correct: 0,
    explain: 'With circuits you must reserve 100 kbps for each one all the time: 10 fit. With packets you exploit the fact that they almost never all coincide: ~35 users, with a ~0.0004 probability of going over. It is THE argument for packet switching.',
  },

  /* ---------- Application ---------- */
  {
    sec: 'Aplicación',
    q: 'Why is HTTP stateless?',
    options: [
      'So that any server can handle any request: that is what lets it scale to a thousand machines behind a load balancer.',
      'Because TCP already keeps the state for it.',
      'Because the designers forgot to add it.',
      'So that cookies are mandatory.',
    ],
    correct: 0,
    explain: 'Keeping per-client state would be expensive and fragile (millions of users, what if the server goes down?). Without state, any server serves any request. The cost: if the app needs to remember something, it has to be added on top (cookies).',
  },
  {
    sec: 'Aplicación',
    q: 'A web cache sends a GET with If-Modified-Since and the object has NOT changed. What does the server answer?',
    options: [
      '304 Not Modified, with NO body: that is where all the savings are.',
      '200 OK with the full object, just in case.',
      '404 Not Found.',
      '301 Moved Permanently.',
    ],
    correct: 0,
    explain: 'It is the conditional GET. A few bytes are transferred instead of the whole object. Had it changed, the answer would be 200 OK with the new content.',
  },
  {
    sec: 'Aplicación',
    q: 'Why is P2P said to be "self-scaling"?',
    options: [
      'Each new peer adds demand BUT also adds upload capacity: the denominator grows with N.',
      'Because peers have more bandwidth than servers.',
      'Because the tracker spreads the load across servers.',
      'Because it doesn’t use TCP.',
    ],
    correct: 0,
    explain: 'In client-server, D_cs grows LINEARLY with N (the server uploads N copies). In P2P the term is N·F/(u_s + Σu_i): N is on top, but the denominator also grows with N, so the time levels off.',
  },
  {
    sec: 'Aplicación',
    q: 'HTTP/2 solved HTTP/1.1’s head-of-line blocking. Which problem did it LEAVE unsolved?',
    options: [
      'TCP’s HOL: a single loss stalls ALL the streams, because they share one TCP connection that delivers in order.',
      'None: HTTP/2 removed every kind of blocking.',
      'Header compression.',
      'Traffic encryption.',
    ],
    correct: 0,
    explain: 'HTTP/2 interleaves frames from several streams over ONE TCP connection. But TCP delivers in order: if a segment is lost, it holds back everything after it. Ironically, with losses it can do worse than 1.1 with parallel connections. HTTP/3 over QUIC fixes that.',
  },

  /* ---------- Transport ---------- */
  {
    sec: 'Transporte',
    q: 'A web server serves thousands of clients on port 80. How does it tell them apart?',
    options: [
      'By the 4-TUPLE (src IP, src port, dst IP, dst port): each client forms a different one.',
      'By the destination port, which is different for each client.',
      'By each client’s MAC address.',
      'It opens a new port per client and tells it.',
    ],
    correct: 0,
    explain: 'TCP demultiplexes by the full 4-tuple; UDP only by (destination IP, destination port). That’s why in UDP two different clients to the same port land on the SAME socket, and in TCP on different sockets (one per accept()).',
  },
  {
    sec: 'Transporte',
    q: 'In Selective Repeat, why must the window be AT MOST half the sequence number space?',
    options: [
      'Because numbers get reused: with a larger window, the receiver couldn’t tell a new packet from the retransmission of an old one.',
      'To save memory at the sender.',
      'Because the TCP standard requires it.',
      'So that the ACKs fit in the header.',
    ],
    correct: 0,
    explain: 'Sender and receiver would have incompatible views of where the window is, and a duplicate would be accepted as new data. With a window ≤ half the space, that ambiguity is impossible.',
  },
  {
    sec: 'Transporte',
    q: 'Why does TCP wait for THREE duplicate ACKs before a fast retransmit, rather than just one?',
    options: [
      'Because the network can REORDER packets: a lone duplicate ACK may be reordering, not a loss.',
      'Because three is the minimum that fits in the header.',
      'Because with only one the sender wouldn’t know which segment to retransmit.',
      'For compatibility with Go-Back-N.',
    ],
    correct: 0,
    explain: 'It is the compromise between reacting fast and not retransmitting for nothing. Three duplicates give enough confidence that there was a loss and not just reordering.',
  },
  {
    sec: 'Transporte',
    q: 'Why does TCP connection setup need THREE messages and not two?',
    options: [
      'Because it is full-duplex: TWO sequence numbers must be synchronized (one per direction) and each end must know the other received its own.',
      'Because the first message is always lost.',
      'Because one is for the IP and another for the port.',
      'Because the third one must carry data.',
    ],
    correct: 0,
    explain: 'With two messages the server would never know whether its ISN arrived. Also, the third step prevents an old, delayed SYN from opening a ghost connection.',
  },
  {
    sec: 'Transporte',
    q: 'The app does two send() calls of 100 bytes over TCP. What does the receiver get?',
    options: [
      'It may get 200 bytes in a single recv(): TCP is a byte stream and does NOT preserve message boundaries.',
      'Exactly two recv() calls of 100 bytes each.',
      'Two messages, because TCP numbers segments.',
      'An error, because you must send one message at a time.',
    ],
    correct: 0,
    explain: 'TCP sees a continuous stream of bytes. If the app needs messages, it must delimit them itself (by length or separator). That doesn’t happen with UDP: there a datagram is a message.',
  },

  /* ---------- Network · data ---------- */
  {
    sec: 'Red · data',
    q: 'An IP matches both 138.16.0.0/16 and 138.16.5.0/24 in the table. Which one wins, and why does that rule exist?',
    options: [
      'The /24 wins (LONGEST prefix). It lets aggregation coexist with exceptions, like a customer who changed ISP and kept its block.',
      'The /16 wins, being the most general and safe.',
      'Whichever comes first in the table wins.',
      'The packet is dropped as ambiguous.',
    ],
    correct: 0,
    explain: 'Longest Prefix Match: the most specific wins. The old ISP keeps announcing the aggregated /16, the new one announces the customer’s /24, and since it is longer the traffic goes to the right place.',
  },
  {
    sec: 'Red · data',
    q: 'In IPv4, where are the fragments of a datagram reassembled?',
    options: [
      'ONLY at the destination host, never at intermediate routers.',
      'At the first router that receives them after fragmentation.',
      'At every router along the path, to check the content.',
      'At the edge router of the destination network.',
    ],
    correct: 0,
    explain: 'The principle of keeping complexity at the edges: if every router reassembled, it would have to wait for and store all the fragments (which may take different paths). Careful: if ONE fragment is missing, the destination drops the ENTIRE datagram.',
  },
  {
    sec: 'Red · data',
    q: 'A crossbar switching fabric is said to be "non-blocking". What exactly does that mean?',
    options: [
      'A packet is never blocked by another AS LONG AS they go to DIFFERENT output ports. If two go to the same output, one still waits.',
      'That there are never conflicts of any kind.',
      'That it needs no buffers anywhere.',
      'That it can forward without looking up the table.',
    ],
    correct: 0,
    explain: 'The nuance exams ask about. The matrix of 2N buses allows parallel transfers, but each output’s vertical bus is a single one. When that conflict builds queues at the input, HOL blocking appears.',
  },
  {
    sec: 'Red · data',
    q: 'What is HOL blocking in a router?',
    options: [
      'The packet at the FRONT of an input queue waits for a busy output and holds up those behind it, even if their output is free.',
      'When the output buffer fills up and packets are dropped.',
      'When the TTL reaches zero.',
      'When two routers announce the same route.',
    ],
    correct: 0,
    explain: 'Head-of-the-line: it is blocking "for being stuck behind the wrong one". It appears with INPUT queues, that is, when the fabric is slower than the sum of the input ports.',
  },
  {
    sec: 'Red · data',
    q: 'Why does each input port of a router have its OWN copy of the forwarding table?',
    options: [
      'So each port decides on its own and in parallel: if all of them queried a central table, the processor would be the bottleneck.',
      'In case the main table gets corrupted.',
      'Because each port routes towards a different network.',
      'To be able to apply different policies per port.',
    ],
    correct: 0,
    explain: 'It is the shadow copy the routing processor pushes down and keeps up to date. It allows forwarding at line speed. And mind the distinction: the ROUTING table (large, built by the control plane) is not the same as the FORWARDING table (compact, used by the ports).',
  },

  /* ---------- Network · control ---------- */
  {
    sec: 'Red · control',
    q: 'What is the ROOT of the count-to-infinity problem in distance-vector?',
    options: [
      'A router knows the COST but not the PATH: when its neighbor says "I can reach z", it can’t tell that path went through itself.',
      'That links have very large costs.',
      'That routers aren’t synchronized to a common clock.',
      'That 1-bit sequence numbers are used.',
    ],
    correct: 0,
    explain: 'That’s why BGP doesn’t suffer from it: it is PATH-vector, it announces the full AS-PATH, so an AS that sees its own ASN instantly knows it would be a loop. Neither does link-state, because each router knows the whole topology.',
  },
  {
    sec: 'Red · control',
    q: 'Poisoned reverse solves 2-node loops. What about 3 or more?',
    options: [
      'It does NOT solve them: there is always an indirect path through which the false information circulates again.',
      'It solves them too, with more rounds of exchange.',
      'It solves them only when combined with split horizon.',
      'It solves them because RIP is limited to 15 hops.',
    ],
    correct: 0,
    explain: 'Count-to-infinity is a STRUCTURAL problem of distance-vector, not a patchable bug. RIP’s 15-hop cap doesn’t prevent it: it only makes the count end quickly.',
  },
  {
    sec: 'Red · control',
    q: 'In BGP route selection, which criterion goes FIRST, and what does it imply?',
    options: [
      'Local-preference (policy): it implies that BGP chooses by business convenience, not by the shortest path.',
      'The shortest AS-PATH: BGP always looks for the most efficient path.',
      'Hot-potato, to get the packet out quickly.',
      'The lowest router-id, to break ties quickly.',
    ],
    correct: 0,
    explain: 'Order: local-preference → shortest AS-PATH → hot-potato (minimum IGP) → router-id. Policy coming first is the core idea: the rest only runs if policy wasn’t enough to decide.',
  },
  {
    sec: 'Red · control',
    q: 'In OSPF, what exactly is flooded across the area?',
    options: [
      'Each router’s LSA (its links with their costs): the raw MAP. Everyone ends up with the same LSDB, and only then does each one run Dijkstra.',
      'Each router’s already computed forwarding table.',
      'The least-cost distances to each destination.',
      'Only changes to the default routes.',
    ],
    correct: 0,
    explain: 'The difference from RIP: OSPF passes around the raw map, RIP passes around already computed distances. That’s why in OSPF a router that computes wrongly only ruins its own table, while in DV the error PROPAGATES through the vectors. Careful: a false cost advertised in an LSA does reach everyone.',
  },

  /* ---------- Link ---------- */
  {
    sec: 'Enlace',
    q: 'A wants to send to B, which is in ANOTHER subnet. Which MAC does it ARP for?',
    options: [
      'The DEFAULT GATEWAY’s, not B’s: the ARP broadcast doesn’t leave the subnet.',
      'B’s, since it is the packet’s final destination.',
      'The DNS server’s.',
      'It doesn’t ARP: it uses B’s IP directly.',
    ],
    correct: 0,
    explain: 'A classic mistake. ARP only resolves IPs in the SAME subnet. The frame carries destination MAC = router, but the datagram inside carries destination IP = B.',
  },
  {
    sec: 'Enlace',
    q: 'On the trip from A to B through routers, which addresses change?',
    options: [
      'The MACs change at EVERY hop; the source and destination IPs NEVER change (except with NAT).',
      'The IPs change at every hop and the MACs stay fixed.',
      'Both change at every hop.',
      'Neither changes: that’s why routing works.',
    ],
    correct: 0,
    explain: 'That’s why the link layer is HOP BY HOP and the network layer is END TO END. If asked how many different frames there were: one per link. And datagrams? Just one, traveling inside each of them.',
  },
  {
    sec: 'Enlace',
    q: 'A frame arrives at a switch with a destination MAC that is NOT in its table. What does it do?',
    options: [
      'Flooding: it sends it out every interface except the incoming one, and learns from the reply.',
      'It drops it, because it doesn’t know where to send it.',
      'It asks the router.',
      'It does ARP to find out where it is.',
    ],
    correct: 0,
    explain: 'The 3 cases: in the table on ANOTHER interface → forward only there; in the table on the SAME interface → drop (filtering); not there → flooding. And it always learns from the SOURCE MAC of what arrives.',
  },
  {
    sec: 'Enlace',
    q: 'Why does the Ethernet frame have a MINIMUM payload of 46 bytes?',
    options: [
      'So the frame lasts long enough for CSMA/CD to detect a collision before it finishes transmitting.',
      'Because the IP header is 46 bytes long.',
      'So that CRC-32 has enough data.',
      'It is an arbitrary value in the standard.',
    ],
    correct: 0,
    explain: 'If the datagram is smaller it is padded. The maximum, 1500, is Ethernet’s MTU, and that is where the whole IP fragmentation story comes from.',
  },
  {
    sec: 'Enlace',
    q: 'On an 802.1Q trunk link between switches, who sees the tagged frames?',
    options: [
      'Only the switches: the tag is added when entering the trunk and removed when leaving, it is transparent to the hosts.',
      'Everyone: hosts also receive the tag and interpret it.',
      'Only the router doing inter-VLAN routing.',
      'Nobody: the tag is virtual and doesn’t travel in the frame.',
    ],
    correct: 0,
    explain: 'The 4-byte tag carries the 12-bit VLAN ID (4094 possible VLANs). Since it adds 4 bytes, the maximum frame goes from 1518 to 1522.',
  },

  /* ---------- Wireless ---------- */
  {
    sec: 'Inalámbrica',
    q: 'What are the TWO reasons CSMA/CD can’t be done over the air?',
    options: [
      'Your own signal drowns out the other one while you transmit, AND the collision happens at the RECEIVER (hidden terminal), not where you are.',
      'That the air is noisier and antennas are expensive.',
      'That WiFi uses very high frequencies and frames are short.',
      'That there is no cable and hosts move around.',
    ],
    correct: 0,
    explain: 'They are two INDEPENDENT reasons and it is worth stating them separately. That’s why 802.11 avoids (CA) instead of detecting (CD), and confirms every frame with an explicit ACK: a missing ACK is the only sign that something failed.',
  },
  {
    sec: 'Inalámbrica',
    q: 'In CSMA/CA, if the channel becomes busy while the backoff is counting down, what happens to the counter?',
    options: [
      'It FREEZES at its current value and resumes after the next DIFS. It is NOT reset.',
      'It is discarded and a new random value is drawn.',
      'It drops to zero and transmits as soon as the channel is free.',
      'It doubles, through exponential backoff.',
    ],
    correct: 0,
    explain: 'It is THE difference from Ethernet, where the wait keeps running even if the channel gets busy and a new value is drawn only after another collision. Freezing it gives FAIRNESS: whoever has already waited a long time doesn’t go back to the end of the line.',
  },
  {
    sec: 'Inalámbrica',
    q: 'Why is SIFS shorter than DIFS?',
    options: [
      'So the ACK goes out BEFORE anyone else can start: it is priority implemented with timing.',
      'To save channel time in general.',
      'Because the ACK is a shorter frame.',
      'It is the other way round: SIFS is longer.',
    ],
    correct: 0,
    explain: 'The receiver waits only a SIFS to send the ACK, while anyone else who wants to transmit must wait a DIFS (longer). That way nobody steps on the ACK.',
  },
  {
    sec: 'Inalámbrica',
    q: 'In infrastructure mode, what is the THIRD address of the 802.11 frame for?',
    options: [
      'For the final destination on the other side of the AP: without it the AP wouldn’t know whom to forward to on the wired LAN.',
      'For the broadcast MAC.',
      'To identify the VLAN.',
      'For the frame checksum.',
    ],
    correct: 0,
    explain: 'Addr1 = immediate radio receiver, addr2 = transmitter (for the ACK), addr3 = the other end. Ethernet uses 2 because there is no bridge; the AP is one. Addr4 is only used in ad hoc mode.',
  },
  {
    sec: 'Inalámbrica',
    q: 'The difference between PASSIVE and ACTIVE scanning when associating with an AP:',
    options: [
      'Passive: the host only listens for beacons. Active: the host TRANSMITS probe requests and the APs answer.',
      'Passive uses 2.4 GHz and active uses 5 GHz.',
      'Passive is done by the AP and active by the host.',
      'Passive has no password and active has one.',
    ],
    correct: 0,
    explain: 'Active discovers faster but uses battery and occupies the channel. The association and DHCP that follow are identical in both. Full sequence: scanning → (authentication) → association → DHCP.',
  },
  {
    sec: 'Inalámbrica',
    q: 'Why doesn’t handover drop the connection in the cellular network, while in WiFi it does?',
    options: [
      'Because the target cell is prepared BEFORE letting go of the source one, and the S-GW (anchor) re-hooks the data path.',
      'Because cellular antennas have a longer range.',
      'Because the phone always uses two radios at once.',
      'Because in cellular you don’t have to authenticate again.',
    ],
    correct: 0,
    explain: 'The cellular network is designed around mobility from the start. In WiFi, changing APs means re-associating (and often asking for an IP again), which drops the connections.',
  },
  {
    sec: 'Inalámbrica',
    q: 'You move away from the AP and the speed drops from 54 to 6 Mbps. What happened?',
    options: [
      'Adaptive modulation: as the SNR drops, it switches to a more robust and slower modulation so the BER doesn’t shoot up.',
      'The AP limited your bandwidth on purpose.',
      'The AP’s buffer filled up.',
      'You switched channels automatically.',
    ],
    correct: 0,
    explain: 'With a high SNR many bits per symbol fit (64-QAM); as it falls it steps down to 16-QAM and then BPSK. It is the rate / distance / errors trade-off.',
  },

  /* ---------- Security ---------- */
  {
    sec: 'Seguridad',
    q: 'Why is HYBRID cryptography used in practice, and not just asymmetric?',
    options: [
      'Because asymmetric crypto is ~1000× slower: it is used once to agree on a session key and then everything goes with AES.',
      'Because asymmetric crypto isn’t secure for long messages.',
      'Because symmetric crypto doesn’t need keys.',
      'Because certificates only work with AES.',
    ],
    correct: 0,
    explain: 'Each one for what it is good at: asymmetric solves key distribution, symmetric gives speed. It is exactly what TLS does. If asked which one is used, the answer is: both, this way.',
  },
  {
    sec: 'Seguridad',
    q: 'With ECB mode, the encrypted penguin image is still recognizable. Why?',
    options: [
      'Because it encrypts each block separately: IDENTICAL plaintext blocks produce IDENTICAL ciphertext blocks, and the structure leaks.',
      'Because the key is too short.',
      'Because the IV is predictable.',
      'Because it uses RC4 instead of AES.',
    ],
    correct: 0,
    explain: 'CBC fixes it by chaining: each block is mixed (XOR) with the previous ciphertext, and the first one with a random IV. So repeated blocks give different ciphertexts, and the same message encrypted twice looks different.',
  },
  {
    sec: 'Seguridad',
    q: 'ap3.1 sends the password ENCRYPTED. Why does it still break?',
    options: [
      'Through REPLAY: Trudy records the encrypted bytes and resends them as they are, without needing to decrypt them.',
      'Because the encryption is weak and can be brute-forced.',
      'Because the password still travels in the clear.',
      'Because the server doesn’t check the password.',
    ],
    correct: 0,
    explain: 'The fine point of the topic: encrypting isn’t enough if the message is ALWAYS THE SAME. ap4.0 fixes it with a nonce: Bob sends a different R each time, so the recording is useless. Moral: encrypting is not authenticating.',
  },
  {
    sec: 'Seguridad',
    q: 'What is the key difference between HMAC and a digital signature?',
    options: [
      'HMAC uses a SHARED secret (both can generate it → no non-repudiation); the signature uses the sender’s PRIVATE key (only they could → non-repudiation).',
      'HMAC encrypts the message and the signature doesn’t.',
      'The signature is faster than HMAC.',
      'They are the same thing under different names.',
    ],
    correct: 0,
    explain: 'Both give integrity and origin authentication. Only the signature gives NON-REPUDIATION. And careful: neither gives confidentiality, they don’t hide the message.',
  },
  {
    sec: 'Seguridad',
    q: 'What problem do certificates solve that asymmetric cryptography alone can’t?',
    options: [
      'They guarantee that a public key belongs to whoever claims it: without that, Trudy swaps the key and does MITM.',
      'They speed up asymmetric encryption.',
      'They allow encrypting longer messages.',
      'They prevent losing the private key.',
    ],
    correct: 0,
    explain: 'A CA verifies the identity and signs an X.509 certificate (identity + public key + validity + signature). The browser validates it by following the chain of trust up to a root CA in its trust store.',
  },
  {
    sec: 'Seguridad',
    q: 'An attacker forges a packet with source port 80 and the ACK flag, with no connection existing. Which firewall stops it?',
    options: [
      'The STATEFUL one: it looks for the connection in its table, doesn’t find it and drops it. The stateless one lets it through.',
      'The stateless one, because its rules are stricter.',
      'Both equally.',
      'Neither: you need an IPS.',
    ],
    correct: 0,
    explain: 'The stateless one evaluates each packet in ISOLATION, with no memory: to it the packet is identical to a legitimate web response. The stateful one keeps a connection table and only lets in what answers something the internal network started.',
  },
  {
    sec: 'Seguridad',
    q: 'Why do public servers go in a DMZ and not on the internal network?',
    options: [
      'Because they are the most exposed: if the web server is compromised, the attacker is trapped in the DMZ with the inner firewall still in the way.',
      'Because they need more bandwidth.',
      'Because they can’t have a private IP.',
      'So the IDS can see them.',
    ],
    correct: 0,
    explain: 'The DMZ sits between two firewalls. It is defense in depth: you assume what is exposed will eventually fall, and you limit the damage.',
  },
  {
    sec: 'Seguridad',
    q: 'What broke WEP, and what general lesson does it leave?',
    options: [
      'The 24-bit IV repeated within hours: reusing (key, IV) in a stream cipher lets the key be cancelled out with an XOR.',
      'That it used AES with short keys.',
      'That it had no password.',
      'That the four-way handshake was vulnerable.',
    ],
    correct: 0,
    explain: 'The golden rule: NEVER reuse an IV with the same key. WEP also used CRC-32 (linear, not cryptographic) for integrity, so the message could be modified and the CRC adjusted. And careful: WPA only protects the stretch up to the AP, it doesn’t replace TLS.',
  },
];
