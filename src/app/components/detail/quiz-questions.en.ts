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
      'Forwarding: moving a packet from a router’s input to its output. Routing: computing the whole path.',
      'Forwarding: computing the whole path. Routing: moving a packet from a router’s input to its output.',
      'Forwarding: moving packets within a single AS. Routing: moving packets between two different ASes.',
      'Forwarding: what the host does to send a packet. Routing: what each switch along the path does.',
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
      'It waits to receive the whole packet before it starts forwarding it.',
      'It starts forwarding the first bits while it is still receiving the rest.',
      'It keeps a copy of every packet until the destination confirms it.',
      'It reserves room in its buffers before accepting a new packet.',
    ],
    correct: 0,
    explain: 'Each hop adds an L/R delay for waiting for the whole packet. It is the opposite of circuits, which reserve resources with FDM/TDM.',
  },
  /* ---------- Application ---------- */
  {
    sec: 'Aplicación',
    q: 'Which transport protocol does DNS usually use, and why?',
    options: [
      'UDP: queries are short and it avoids the handshake.',
      'TCP: a lost reply would leave the host without the IP.',
      'ICMP: DNS is a control protocol, just like ping.',
      'None: the queries travel straight over IP.',
    ],
    correct: 0,
    explain: 'DNS uses UDP/53 (it switches to TCP for large responses or zone transfers). It is the classic trick question of the oral exam.',
  },
  {
    sec: 'Aplicación',
    q: 'HTTP is a protocol that is…',
    options: [
      'Stateless: if the client has to be remembered, cookies are used.',
      'Stateful: the server remembers the requests of each client.',
      'Stateful: TCP keeps the state while the connection lasts.',
      'Stateless in HTTP/1.1, but stateful from HTTP/2 onwards.',
    ],
    correct: 0,
    explain: 'HTTP is stateless: the server does not remember previous requests by itself. Cookies provide the state on the application side.',
  },
  {
    sec: 'Aplicación',
    q: 'In DNS, the difference between a recursive and an iterative query is…',
    options: [
      'Recursive: the server you ask resolves it all. Iterative: it answers which server to ask next.',
      'Recursive: it answers which server to ask next. Iterative: the server you ask resolves it all.',
      'Recursive: it uses TCP and the root answers. Iterative: it uses UDP and the local server answers.',
      'Recursive: it asks for several names at once. Iterative: it asks for a single name per query.',
    ],
    correct: 0,
    explain: 'The host usually asks its local DNS recursively; that local server makes iterative queries to root → TLD → authoritative.',
  },
  /* ---------- Transport ---------- */
  {
    sec: 'Transporte',
    q: 'What is the port number for?',
    options: [
      'To identify which process on the host the data goes to.',
      'To identify which host on the network the data goes to.',
      'To choose which router interface the packet leaves through.',
      'To indicate the order in which segments are delivered.',
    ],
    correct: 0,
    explain: 'The IP identifies the host; the port, the process. UDP demultiplexes by destination (IP, port); TCP by the full 4-tuple.',
  },
  {
    sec: 'Transporte',
    q: 'In TCP, the ACK number indicates…',
    options: [
      'The next byte the receiver expects.',
      'The last byte the receiver got.',
      'The last segment that arrived in order.',
      'The free bytes in the receiver’s buffer.',
    ],
    correct: 0,
    explain: 'Cumulative ACK = next expected byte. A frequent pitfall: it is NOT "the last byte received".',
  },
  {
    sec: 'Transporte',
    q: 'What does rwnd control, and what does cwnd control?',
    options: [
      'rwnd avoids overwhelming the receiver; cwnd, the network.',
      'rwnd avoids overwhelming the network; cwnd, the receiver.',
      'Both avoid overwhelming the network, one in each direction.',
      'rwnd limits the sending rate; cwnd only counts the losses.',
    ],
    correct: 0,
    explain: 'The rate is limited by min(rwnd, cwnd). Don’t confuse flow (the receiver’s problem) with congestion (the network’s problem).',
  },
  {
    sec: 'Transporte',
    q: 'During slow start, cwnd grows…',
    options: [
      'Exponentially: it doubles every RTT.',
      'Linearly: it adds 1 MSS every RTT.',
      'In one jump: it goes straight to ssthresh.',
      'It doesn’t: it stays fixed until the first loss.',
    ],
    correct: 0,
    explain: 'Slow start = exponential growth; past ssthresh it switches to congestion avoidance (linear, AIMD).',
  },
  /* ---------- Network · data ---------- */
  {
    sec: 'Red · data',
    q: 'What does an IPv6 router do with a datagram that doesn’t fit the outgoing link?',
    options: [
      'It drops it and tells the source with an ICMPv6 message.',
      'It fragments it, and the destination host reassembles it.',
      'It fragments it, and the next router reassembles it.',
      'It drops it silently, and TCP retransmits it just as it was.',
    ],
    correct: 0,
    explain: 'It sends a "Packet Too Big" and the source resends the data in smaller datagrams. In IPv6 only the source can fragment: taking that work away from the routers speeds up forwarding. Pitfall: in IPv4 the router does fragment.',
  },
  {
    sec: 'Red · data',
    q: 'In which order do the four DHCP messages go?',
    options: [
      'Discover, offer, request, ACK.',
      'Discover, request, offer, ACK.',
      'Request, offer, discover, ACK.',
      'Offer, discover, request, ACK.',
    ],
    correct: 0,
    explain: 'The client looks for a server (discover), the servers offer an IP (offer), the client picks one offer (request) and that server confirms it (ACK). The discover and the request go out with source IP 0.0.0.0 and by broadcast, because the client doesn’t have an address yet.',
  },
  {
    sec: 'Red · data',
    q: 'In NAT, what does the edge router rewrite in a packet going out to the Internet?',
    options: [
      'The source IP and port.',
      'The destination IP and port.',
      'The source IP, but never the port.',
      'Only the TTL.',
    ],
    correct: 0,
    explain: 'It also saves the pair in its table, so it can undo the change when the reply arrives. NAT maps (private IP, port) ↔ (public IP, port). Pitfall: it breaks the end-to-end principle and complicates incoming connections.',
  },
  /* ---------- Network · control ---------- */
  {
    sec: 'Red · control',
    q: 'In Dijkstra, when a node enters N′, its cost D…',
    options: [
      'Is final: it is the cost of the least-cost path.',
      'Can still go down if a better path shows up.',
      'Goes to infinity until the next iteration.',
      'Is recomputed every time another node enters N′.',
    ],
    correct: 0,
    explain: 'The node with the smallest D outside N′ is always added, and that value is already optimal; afterwards only the ones still outside get relaxed.',
  },
  {
    sec: 'Red · control',
    q: 'In BGP, what is iBGP for if eBGP already exists?',
    options: [
      'To pass the routes learned from other ASes on to the internal routers.',
      'To compute the shortest paths between the internal routers of the AS.',
      'To exchange routes with a neighboring AS without going through an edge router.',
      'To choose the neighboring AS that charges the least for the traffic.',
    ],
    correct: 0,
    explain: 'eBGP connects edge routers of different ASes; iBGP connects routers of the same AS and spreads inside what was learned outside. Pitfall: iBGP doesn’t replace OSPF, which is the one that computes the internal paths.',
  },
  {
    sec: 'Red · control',
    q: '"Hot-potato routing" means…',
    options: [
      'Getting the packet out of your own AS through the exit with the lowest internal cost.',
      'Choosing the exit that gives the lowest total cost, adding up every AS on the way.',
      'Holding the packet inside your own AS until the congestion goes down.',
      'Splitting the packets evenly among all the exits of your own AS, to balance the load.',
    ],
    correct: 0,
    explain: 'Hot potato: minimize my internal cost, even if the overall path ends up longer.',
  },
  {
    sec: 'Red · control',
    q: 'In SDN, who computes the routers’ forwarding tables?',
    options: [
      'A remote controller, which installs them in each one.',
      'Each router, with the LSAs it gets from its neighbors.',
      'The administrator, who loads them by hand in each router.',
      'One router chosen among them all, which copies them to the rest.',
    ],
    correct: 0,
    explain: 'The control plane leaves the routers and moves to a controller that sees the whole network; the routers only forward with what it installs (for example, through OpenFlow). Careful: the controller is logically one, but it usually runs on several servers to tolerate failures.',
  },
  /* ---------- Link ---------- */
  {
    sec: 'Enlace',
    q: 'What is ARP for?',
    options: [
      'To find the MAC that matches an IP in the same subnet.',
      'To find the MAC that matches an IP in any network.',
      'To find the IP that matches a domain name.',
      'To get an IP when joining the network for the first time.',
    ],
    correct: 0,
    explain: 'ARP resolves IP→MAC on the local link. Pitfall: the destination MAC changes hop by hop; the final destination IP does NOT.',
  },
  {
    sec: 'Enlace',
    q: 'A layer-2 switch builds its table by learning…',
    options: [
      'The source MAC of every frame that arrives.',
      'The destination MAC of every frame that arrives.',
      'The source IP of every datagram it forwards.',
      'The tables its neighboring switches send it.',
    ],
    correct: 0,
    explain: 'It learns by source MAC and the port the frame arrived on; if it doesn’t know the destination MAC, it floods out of every port except the incoming one.',
  },
  {
    sec: 'Enlace',
    q: 'In CSMA/CD, after the n-th collision, K is drawn from…',
    options: [
      '{0, 1, …, 2^min(n,10) − 1}.',
      '{1, 2, …, 2^min(n,10) + 1}.',
      '{0, 1, …, 2·min(n,10) − 1}.',
      '{0, 1, …, min(n,10)² − 1}.',
    ],
    correct: 0,
    explain: 'Binary exponential backoff: it waits K×512 bit times. After 16 attempts the frame is abandoned.',
  },
  /* ---------- Wireless ---------- */
  {
    sec: 'Inalámbrica',
    q: 'WiFi uses CSMA/CA (avoidance) instead of CD because…',
    options: [
      'While it transmits, a station can hardly hear the others.',
      'Over the air, collisions are too rare to be worth detecting.',
      'The AP gives each station a turn, so there are no collisions.',
      'Detecting collisions would take one ACK for every frame.',
    ],
    correct: 0,
    explain: 'Its own signal drowns out the others, and there may also be hidden terminals → it is better to AVOID (ACKs and optional RTS/CTS) than to detect.',
  },
  {
    sec: 'Inalámbrica',
    q: 'The "hidden terminal" problem happens when…',
    options: [
      'Two stations that can’t hear each other transmit to the same AP at once.',
      'Two stations that can hear each other start transmitting at once.',
      'A station can’t find the network because the AP doesn’t announce its SSID.',
      'A station moves out of the AP’s range and loses its association.',
    ],
    correct: 0,
    explain: 'A and C are out of each other’s range and collide AT the AP. RTS/CTS with the NAV vector reserves the medium and mitigates it.',
  },
  /* ---------- Security ---------- */
  {
    sec: 'Seguridad',
    q: 'In the hybrid scheme (e.g. TLS), what is asymmetric cryptography used for?',
    options: [
      'To authenticate and agree on the session key.',
      'To encrypt all the data of the session.',
      'To compute the MAC of every data record.',
      'To compress the data before encrypting it.',
    ],
    correct: 0,
    explain: 'Asymmetric (slow) for the handshake and the key; symmetric (fast) for the bulk of the data. The best of both worlds.',
  },
  {
    sec: 'Seguridad',
    q: 'A digital certificate binds…',
    options: [
      'An identity to its public key.',
      'An identity to its private key.',
      'A public key to its private key.',
      'A domain name to its IP address.',
    ],
    correct: 0,
    explain: 'The CA signs the certificate; the client validates the chain up to a trusted root. It is what stops man-in-the-middle.',
  },
  {
    sec: 'Seguridad',
    q: 'Which properties does HMAC provide?',
    options: [
      'Integrity and origin authentication.',
      'Integrity and confidentiality.',
      'Integrity and non-repudiation by the sender.',
      'Confidentiality and origin authentication.',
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
      'Propagation: it depends on the distance.',
      'Transmission: the signal has to reach farther.',
      'Processing: the satellite regenerates the signal.',
      'Queuing: many users share the link.',
    ],
    correct: 0,
    explain: 'The classic confusion. d_trans = L/R is "how long it takes to push the packet into the pipe" (depends on R). d_prop = d/s is "how long the pipe takes to carry it" (depends on the distance). A wide highway is not the same as a short highway.',
  },
  {
    sec: 'Fundamentos',
    q: 'Up to which layer does a ROUTER process, and up to which a SWITCH?',
    options: [
      'Router: up to network. Switch: up to link.',
      'Router: up to transport. Switch: up to network.',
      'Router: up to network. Switch: physical layer only.',
      'Both up to network, because both forward.',
    ],
    correct: 0,
    explain: 'Hosts implement all 4 layers. The router needs the IP to route, so it goes up to layer 3. The switch only looks at MACs: layer 2. Corollary: no intermediate device opens the transport layer (except middleboxes, which is why they "violate" layering).',
  },
  {
    sec: 'Fundamentos',
    q: 'A 1 Mbps link, users at 100 kbps active 10% of the time. How many fit with circuits, and how many with packets?',
    options: [
      '10 with circuits and about 35 with packets.',
      '10 with circuits and 10 with packets.',
      '35 with circuits and about 10 with packets.',
      '10 with circuits and about 100 with packets.',
    ],
    correct: 0,
    explain: 'With circuits you must reserve 100 kbps for each one all the time: 10 fit. With packets you exploit the fact that they almost never all coincide: ~35 users, with a ~0.0004 probability of going over. With 100 users, 10 would already be active on average and the queue would blow up. It is THE argument for packet switching.',
  },

  /* ---------- Application ---------- */
  {
    sec: 'Aplicación',
    q: 'Why is HTTP stateless?',
    options: [
      'To simplify the server: it doesn’t have to remember each client.',
      'Because TCP already remembers each client’s previous requests.',
      'To protect privacy: the server has no way to identify the client.',
      'Because each TCP connection carries one request and then closes.',
    ],
    correct: 0,
    explain: 'Keeping per-client state would be expensive and fragile (millions of users, what if the server goes down?). Without state, any server serves any request. The cost: if the app needs to remember something, it has to be added on top (cookies).',
  },
  {
    sec: 'Aplicación',
    q: 'A web cache sends a GET with If-Modified-Since and the object has NOT changed. What does the server answer?',
    options: [
      '304 Not Modified, without the object.',
      '200 OK, with the full object.',
      '304 Not Modified, with the full object.',
      '204 No Content, and the cache deletes its copy.',
    ],
    correct: 0,
    explain: 'It is the conditional GET. A few bytes are transferred instead of the whole object. Had it changed, the answer would be 200 OK with the new content.',
  },
  {
    sec: 'Aplicación',
    q: 'Why is P2P said to be "self-scaling"?',
    options: [
      'Each peer that joins adds demand, but also upload capacity.',
      'Each peer downloads only part of the file, not the whole file.',
      'The tracker adds servers as more peers join.',
      'Peers usually have more bandwidth than a server.',
    ],
    correct: 0,
    explain: 'In client-server, D_cs grows LINEARLY with N (the server uploads N copies). In P2P the term is N·F/(u_s + Σu_i): N is on top, but the denominator also grows with N, so the time levels off.',
  },
  {
    sec: 'Aplicación',
    q: 'HTTP/2 solved HTTP/1.1’s head-of-line blocking. Which problem did it LEAVE unsolved?',
    options: [
      'A loss in TCP stalls all the streams.',
      'A large object stalls the small ones behind it.',
      'Every object needs its own TCP connection.',
      'Responses go out in the order of the requests.',
    ],
    correct: 0,
    explain: 'HTTP/2 interleaves frames from several streams over ONE TCP connection. But TCP delivers in order: if a segment is lost, it holds back everything after it. Ironically, with losses it can do worse than 1.1 with parallel connections. HTTP/3 over QUIC fixes that.',
  },

  /* ---------- Transport ---------- */
  {
    sec: 'Transporte',
    q: 'A web server serves thousands of clients on port 80. How does it tell them apart?',
    options: [
      'By the source and destination IPs and ports.',
      'By the destination port, different for each client.',
      'By the source IP, without looking at the ports.',
      'By the initial sequence number of each connection.',
    ],
    correct: 0,
    explain: 'TCP demultiplexes by the full 4-tuple; UDP only by (destination IP, destination port). That’s why in UDP two different clients to the same port land on the SAME socket, and in TCP on different sockets (one per accept()).',
  },
  {
    sec: 'Transporte',
    q: 'In Selective Repeat, why must the window be AT MOST half the sequence number space?',
    options: [
      'So a new packet isn’t mistaken for the retransmission of an old one.',
      'So the receiver has somewhere to store the out-of-order packets.',
      'So the sender doesn’t send faster than the network can take.',
      'So a single cumulative ACK is enough to confirm the entire window.',
    ],
    correct: 0,
    explain: 'Sequence numbers get reused. With a larger window, sender and receiver would have incompatible views of where the window is, and a duplicate would be accepted as new data. With a window ≤ half the space, that ambiguity is impossible.',
  },
  {
    sec: 'Transporte',
    q: 'Why does TCP wait for THREE duplicate ACKs before a fast retransmit, rather than just one?',
    options: [
      'Because a single one may only mean the packets arrived out of order.',
      'Because with a single one you can’t tell which segment must be retransmitted.',
      'Because the receiver sends one ACK for every three segments it gets.',
      'Because waiting for three ACKs takes as long as waiting for the timeout.',
    ],
    correct: 0,
    explain: 'It is the compromise between reacting fast and not retransmitting for nothing. Three duplicates give enough confidence that there was a loss and not just reordering.',
  },
  {
    sec: 'Transporte',
    q: 'Why does TCP connection setup need THREE messages and not two?',
    options: [
      'Because each side has to confirm the other’s initial number.',
      'Because the third one always carries the application’s first data.',
      'Because the IP, the port and the window are agreed on separately.',
      'Because the first one may be lost and has to be sent again.',
    ],
    correct: 0,
    explain: 'TCP is full-duplex: there is one sequence number per direction, and each end has to know the other received its own. With two messages the server would never know whether its ISN arrived. Also, the third step prevents an old, delayed SYN from opening a ghost connection.',
  },
  {
    sec: 'Transporte',
    q: 'The app does two send() calls of 100 bytes over TCP. What does the receiver get?',
    options: [
      '200 bytes, spread over one or more recv() calls.',
      'Two 100-byte messages, one for each recv() call.',
      'Two 100-byte blocks, in any order.',
      '100 bytes; the rest arrives once it confirms them.',
    ],
    correct: 0,
    explain: 'TCP sees a continuous stream of bytes and doesn’t keep the boundaries of each send(). If the app needs messages, it must delimit them itself (by length or separator). That doesn’t happen with UDP: there a datagram is a message.',
  },

  /* ---------- Network · data ---------- */
  {
    sec: 'Red · data',
    q: 'An IP matches both 138.16.0.0/16 and 138.16.5.0/24 in the table. Which one wins, and why does that rule exist?',
    options: [
      'The /24: that way an exception can coexist with the aggregated block.',
      'The /16: that way the routers’ tables stay smaller.',
      'The /24: that way the packet goes through fewer routers overall.',
      'Whichever was loaded first: that way the order of the table is respected.',
    ],
    correct: 0,
    explain: 'Longest Prefix Match: the most specific wins. The old ISP keeps announcing the aggregated /16, the new one announces the customer’s /24, and since it is longer the traffic goes to the right place.',
  },
  {
    sec: 'Red · data',
    q: 'In IPv4, where are the fragments of a datagram reassembled?',
    options: [
      'At the destination host.',
      'At every router along the path.',
      'At the router that fragmented it.',
      'At the last router.',
    ],
    correct: 0,
    explain: 'The principle of keeping complexity at the edges: if every router reassembled, it would have to wait for and store all the fragments (which may take different paths). Careful: if ONE fragment is missing, the destination drops the ENTIRE datagram.',
  },
  {
    sec: 'Red · data',
    q: 'A crossbar switching fabric is said to be "non-blocking". What exactly does that mean?',
    options: [
      'A packet only waits if another one goes to the same output.',
      'A packet never waits, whichever output it goes to.',
      'A packet only waits if another one came in on the same port.',
      'A packet is dropped if its output is busy.',
    ],
    correct: 0,
    explain: 'The nuance exams ask about. The matrix of 2N buses allows parallel transfers, but each output’s vertical bus is a single one. When that conflict builds queues at the input, HOL blocking appears.',
  },
  {
    sec: 'Red · data',
    q: 'What is HOL blocking in a router?',
    options: [
      'The first packet in an input queue waits for its output and holds up those behind.',
      'The output queue fills up and the router drops the packets that keep arriving.',
      'A high-priority packet jumps ahead and delays the others.',
      'A large packet takes longer to leave and delays the ones going to its same output.',
    ],
    correct: 0,
    explain: 'The ones behind wait even if their output is free. Head-of-the-line is blocking "for being stuck behind the wrong one". It appears with INPUT queues, that is, when the fabric is slower than the sum of the input ports.',
  },
  {
    sec: 'Red · data',
    q: 'Why does each input port of a router have its OWN copy of the forwarding table?',
    options: [
      'So it decides on its own, without asking the central processor.',
      'So each port can use different routes for the same destination.',
      'So it doesn’t need updating when a route changes.',
      'So each port computes the routes of its own packets by itself.',
    ],
    correct: 0,
    explain: 'If every port queried a central table, the processor would be the bottleneck. It is the shadow copy the routing processor pushes down and keeps up to date. It allows forwarding at line speed. And mind the distinction: the ROUTING table (large, built by the control plane) is not the same as the FORWARDING table (compact, used by the ports).',
  },

  /* ---------- Network · control ---------- */
  {
    sec: 'Red · control',
    q: 'What is the ROOT of the count-to-infinity problem in distance-vector?',
    options: [
      'A router knows its neighbor’s cost, but not where that path goes.',
      'A router knows the whole topology, but receives it late.',
      'A router announces when a cost goes down, but never when it goes up.',
      'A router knows the whole path, but not the cost of each link.',
    ],
    correct: 0,
    explain: 'When the neighbor says "I can reach z", the router can’t tell that the path goes through itself. That’s why BGP doesn’t suffer from it: it is PATH-vector, it announces the full AS-PATH, so an AS that sees its own ASN instantly knows it would be a loop. Neither does link-state, because each router knows the whole topology.',
  },
  {
    sec: 'Red · control',
    q: 'Poisoned reverse solves 2-node loops. Does it solve those of 3 or more?',
    options: [
      'No: the false information can come back along an indirect path.',
      'Yes: it just takes more rounds of exchange between neighbors.',
      'Yes: each router advertises infinity to all of its neighbors.',
      'No, but with 3 or more nodes there is no count-to-infinity either.',
    ],
    correct: 0,
    explain: 'Count-to-infinity is a STRUCTURAL problem of distance-vector, not a patchable bug. RIP’s 15-hop cap doesn’t prevent it: it only makes the count end quickly.',
  },
  {
    sec: 'Red · control',
    q: 'In BGP route selection, which criterion goes FIRST, and what does it imply?',
    options: [
      'Local-preference: each AS’s policy decides.',
      'The shortest AS-PATH: the path with the fewest ASes decides.',
      'Hot-potato: the lowest cost inside the AS decides.',
      'The lowest router-id: the router’s identity decides.',
    ],
    correct: 0,
    explain: 'Order: local-preference → shortest AS-PATH → hot-potato (minimum IGP) → router-id. Policy coming first is the core idea: the rest only runs if policy wasn’t enough to decide.',
  },
  {
    sec: 'Red · control',
    q: 'In OSPF, what exactly is flooded across the area?',
    options: [
      'Each router’s links, with their costs.',
      'Each router’s forwarding table.',
      'The least cost from each router to each destination.',
      'The shortest paths each router has computed.',
    ],
    correct: 0,
    explain: 'It is the LSA: the raw MAP. Everyone ends up with the same LSDB, and only then does each one run Dijkstra. The difference from RIP: OSPF passes around the raw map, RIP passes around already computed distances. That’s why in OSPF a router that computes wrongly only ruins its own table, while in DV the error PROPAGATES through the vectors. Careful: a false cost advertised in an LSA does reach everyone.',
  },

  /* ---------- Link ---------- */
  {
    sec: 'Enlace',
    q: 'A wants to send to B, which is in ANOTHER subnet. Which MAC does it ARP for?',
    options: [
      'The default gateway’s.',
      'B’s.',
      'The one of the switch in its LAN.',
      'None: it uses the broadcast one.',
    ],
    correct: 0,
    explain: 'A classic mistake. ARP only resolves IPs in the SAME subnet, because its broadcast doesn’t leave it. The frame carries destination MAC = router, but the datagram inside carries destination IP = B.',
  },
  {
    sec: 'Enlace',
    q: 'On the trip from A to B through routers (without NAT), which addresses change?',
    options: [
      'The MACs change at every hop; the IPs don’t.',
      'The IPs change at every hop; the MACs don’t.',
      'Both the MACs and the IPs change at every hop.',
      'The MACs change only at the last hop.',
    ],
    correct: 0,
    explain: 'That’s why the link layer is HOP BY HOP and the network layer is END TO END. If asked how many different frames there were: one per link. And datagrams? Just one, traveling inside each of them.',
  },
  {
    sec: 'Enlace',
    q: 'A frame arrives at a switch with a destination MAC that is NOT in its table. What does it do?',
    options: [
      'It sends it out every interface except the one it came in on.',
      'It sends it out every interface, including the one it came in on.',
      'It drops it, because it doesn’t know where to send it.',
      'It holds it and asks through ARP which port the destination is on.',
    ],
    correct: 0,
    explain: 'The 3 cases: in the table on ANOTHER interface → forward only there; in the table on the SAME interface → drop (filtering); not there → flooding. And it always learns from the SOURCE MAC of what arrives.',
  },
  {
    sec: 'Enlace',
    q: 'Why does the Ethernet frame have a MINIMUM payload of 46 bytes?',
    options: [
      'To be able to detect a collision before it finishes transmitting.',
      'To fit the complete header of any IP datagram.',
      'To give the CRC enough bits to be able to detect the errors.',
      'To give the switch time to read the MAC before forwarding the frame.',
    ],
    correct: 0,
    explain: 'If the datagram is smaller it is padded. The maximum, 1500, is Ethernet’s MTU, and that is where the whole IP fragmentation story comes from.',
  },
  {
    sec: 'Enlace',
    q: 'On an 802.1Q trunk link between switches, who sees the tagged frames?',
    options: [
      'The switches: the tag is added on entering the trunk and removed on leaving.',
      'The hosts: the tag tells them which VLAN each frame they receive belongs to.',
      'Every device: the tag stays with the frame all the way to the destination.',
      'Only the router: it uses the tag to route between VLANs.',
    ],
    correct: 0,
    explain: 'The 4-byte tag carries the 12-bit VLAN ID (4094 possible VLANs). Since it adds 4 bytes, the maximum frame goes from 1518 to 1522.',
  },

  /* ---------- Wireless ---------- */
  {
    sec: 'Inalámbrica',
    q: 'What are the TWO reasons CSMA/CD can’t be done over the air?',
    options: [
      'Your own signal drowns out the others, and there are hidden terminals.',
      'The air is noisier than a cable, and the frames are longer than in Ethernet.',
      'Stations move around, and the channel changes all the time.',
      'Antennas are expensive, and the AP already avoids collisions.',
    ],
    correct: 0,
    explain: 'While you transmit, your signal drowns out the other one. And even if you could hear it, the collision happens at the RECEIVER, not where you are. They are two INDEPENDENT reasons and it is worth stating them separately. That’s why 802.11 avoids (CA) instead of detecting (CD), and confirms every frame with an explicit ACK: a missing ACK is the only sign that something failed.',
  },
  {
    sec: 'Inalámbrica',
    q: 'In CSMA/CA, if the channel becomes busy while the backoff is counting down, what happens to the counter?',
    options: [
      'It freezes and continues from there when the channel is free.',
      'It is discarded and another one is drawn when the channel is free.',
      'It keeps counting, and the station transmits once the channel is free.',
      'It doubles and starts over when the channel is free.',
    ],
    correct: 0,
    explain: 'It resumes from the same value after a DIFS. It is THE difference from Ethernet, where the wait keeps running even if the channel gets busy and a new value is drawn only after another collision. Freezing it gives FAIRNESS: whoever has already waited a long time doesn’t go back to the end of the line.',
  },
  {
    sec: 'Inalámbrica',
    q: 'Why is SIFS shorter than DIFS?',
    options: [
      'So the ACK goes out before any other frame.',
      'So short frames take up less time on the channel.',
      'So the receiver has time to check the CRC.',
      'So the AP transmits before the stations do.',
    ],
    correct: 0,
    explain: 'The receiver waits only a SIFS to send the ACK, while anyone else who wants to transmit must wait a DIFS (longer). That way nobody steps on the ACK.',
  },
  {
    sec: 'Inalámbrica',
    q: 'In infrastructure mode, what is the THIRD address of the 802.11 frame for?',
    options: [
      'For the MAC on the other side of the AP, on the wired network.',
      'For the MAC of the AP that relays the frame.',
      'For the MAC of the next AP, in case the station moves to another one.',
      'For the destination IP, which the AP needs for routing.',
    ],
    correct: 0,
    explain: 'Without it, the AP wouldn’t know whom to forward the frame to on the LAN. Addr1 = immediate radio receiver, addr2 = transmitter (for the ACK), addr3 = the other end. Ethernet uses 2 because there is no bridge; the AP is one. Addr4 is only used in ad hoc mode.',
  },
  {
    sec: 'Inalámbrica',
    q: 'The difference between PASSIVE and ACTIVE scanning when associating with an AP:',
    options: [
      'Passive: the host listens for beacons. Active: the host sends probes.',
      'Passive: the host sends probes. Active: the host listens for beacons.',
      'Passive: the AP looks for the hosts. Active: the host looks for the APs.',
      'Passive: the host tries one channel. Active: the host tries them all.',
    ],
    correct: 0,
    explain: 'Active discovers faster but uses battery and occupies the channel. The association and DHCP that follow are identical in both. Full sequence: scanning → (authentication) → association → DHCP.',
  },
  {
    sec: 'Inalámbrica',
    q: 'In the cellular network, why doesn’t the handover drop the connection?',
    options: [
      'The new cell reserves resources before the phone leaves the old one.',
      'The phone stays connected to both cells until the call ends.',
      'The phone asks for a new IP before it leaves the old cell.',
      'The old cell stores the data until the phone connects again.',
    ],
    correct: 0,
    explain: 'The current base station asks the new one for the handover, and the new one reserves resources before the change. Then the S-GW redirects the data path, and the phone keeps its IP. In WiFi, moving to another AP in the same subnet also keeps the IP and the TCP connections: they drop if the new AP is in another subnet.',
  },
  {
    sec: 'Inalámbrica',
    q: 'You move away from the AP and the speed drops from 54 to 6 Mbps. What happened?',
    options: [
      'The SNR dropped and it switched to a slower modulation.',
      'The SNR dropped and every frame is sent several times.',
      'The AP split the channel among more stations.',
      'It switched to a channel with less bandwidth.',
    ],
    correct: 0,
    explain: 'It is adaptive modulation: a slower one tolerates more noise, so the BER doesn’t shoot up. With a high SNR many bits per symbol fit (64-QAM); as it falls it steps down to 16-QAM and then BPSK. It is the rate / distance / errors trade-off.',
  },

  /* ---------- Security ---------- */
  {
    sec: 'Seguridad',
    q: 'Why is HYBRID cryptography used in practice, and not just asymmetric?',
    options: [
      'Because asymmetric crypto is much slower.',
      'Because asymmetric crypto is less secure.',
      'Because symmetric crypto needs no shared key.',
      'Because asymmetric crypto can only be used to sign.',
    ],
    correct: 0,
    explain: 'Asymmetric is used once, to agree on a session key, and then everything goes with AES. Each one for what it is good at: asymmetric solves key distribution, symmetric gives speed. It is exactly what TLS does. If asked which one is used, the answer is: both, this way.',
  },
  {
    sec: 'Seguridad',
    q: 'With ECB mode, the encrypted penguin image is still recognizable. Why?',
    options: [
      'Because identical blocks give identical ciphertexts.',
      'Because the key is shorter than the image.',
      'Because the same IV is repeated in every block.',
      'Because it leaves every other block unencrypted.',
    ],
    correct: 0,
    explain: 'ECB encrypts each block separately, so the structure of the image leaks. CBC fixes it by chaining: each block is mixed (XOR) with the previous ciphertext, and the first one with a random IV. So repeated blocks give different ciphertexts, and the same message encrypted twice looks different.',
  },
  {
    sec: 'Seguridad',
    q: 'ap3.1 sends the password ENCRYPTED. Why does it still break?',
    options: [
      'Trudy records the encrypted password and resends it as it is.',
      'Trudy tries keys until she decrypts the password.',
      'Trudy spoofs the source IP and doesn’t need the password at all.',
      'Trudy intercepts the key and decrypts the password.',
    ],
    correct: 0,
    explain: 'It is a REPLAY attack: Trudy doesn’t need to decrypt anything. The fine point of the topic: encrypting isn’t enough if the message is ALWAYS THE SAME. ap4.0 fixes it with a nonce: Bob sends a different R each time, so the recording is useless. Moral: encrypting is not authenticating.',
  },
  {
    sec: 'Seguridad',
    q: 'What is the key difference between HMAC and a digital signature?',
    options: [
      'HMAC uses a shared key; the signature, the sender’s private key.',
      'HMAC uses the sender’s private key; the signature, a shared key.',
      'HMAC encrypts the whole message; the signature, only its hash.',
      'HMAC gives integrity and authentication; the signature, only integrity.',
    ],
    correct: 0,
    explain: 'With a shared key, either of the two could have generated the HMAC; with the private one, only its owner could have signed. Both give integrity and origin authentication. Only the signature gives NON-REPUDIATION. And careful: neither gives confidentiality, they don’t hide the message.',
  },
  {
    sec: 'Seguridad',
    q: 'What problem do certificates solve that asymmetric cryptography alone can’t?',
    options: [
      'Knowing that a public key belongs to who it claims.',
      'Sending a public key without anyone reading it.',
      'Recovering a private key that has been lost.',
      'Encrypting longer messages with the public key.',
    ],
    correct: 0,
    explain: 'Without that guarantee, Trudy puts her own key in place of the real one and does MITM. A CA verifies the identity and signs an X.509 certificate (identity + public key + validity + signature). The browser validates it by following the chain of trust up to a root CA in its trust store.',
  },
  {
    sec: 'Seguridad',
    q: 'An attacker forges a packet with source port 80 and the ACK flag, with no connection existing. Which firewall stops it?',
    options: [
      'The stateful one: that connection isn’t in its table.',
      'The stateless one: it rejects packets with the ACK flag.',
      'Both: neither accepts 80 as a source port.',
      'Neither: that takes inspecting the content.',
    ],
    correct: 0,
    explain: 'The stateless one evaluates each packet in ISOLATION, with no memory: to it the packet is identical to a legitimate web response. The stateful one keeps a connection table and only lets in what answers something the internal network started.',
  },
  {
    sec: 'Seguridad',
    q: 'Why do public servers go in a DMZ and not on the internal network?',
    options: [
      'So the internal network stays protected if they are compromised.',
      'So the firewall doesn’t have to check the traffic that reaches them.',
      'So internal users can’t connect to them.',
      'So they get a public IP, which isn’t possible on the internal network.',
    ],
    correct: 0,
    explain: 'The DMZ sits between two firewalls. It is defense in depth: you assume what is exposed will eventually fall, and you limit the damage.',
  },
  {
    sec: 'Seguridad',
    q: 'What broke WEP, and what general lesson does it leave?',
    options: [
      'The IV was short and repeated: never reuse an IV with the same key.',
      'The key traveled in the clear: never send a key without encrypting it first.',
      'It used AES without chaining: never encrypt identical blocks separately.',
      'It had no key: never leave a wireless network without a password.',
    ],
    correct: 0,
    explain: 'The 24-bit IV repeated within hours, and in a stream cipher that lets the key be cancelled out with an XOR. The golden rule: NEVER reuse an IV with the same key. WEP also used CRC-32 (linear, not cryptographic) for integrity, so the message could be modified and the CRC adjusted. And careful: WPA only protects the stretch up to the AP, it doesn’t replace TLS.',
  },
];
