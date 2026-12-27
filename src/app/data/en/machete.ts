import { Section } from '../content';

export const MACHETE: Section = {
  slug: 'machete',
  title: 'Exam cheat sheet',
  short: 'Cheat sheet',
  icon: '📌',
  color: '#10b981',
  layerTag: 'Appendix',
  tagline: 'The points that always come up, ready to review before you walk in.',
  topics: [
    {
      title: 'Fundamentals and delays',
      html: `
<ul>
<li><span class="formula">d_trans = L/R</span> (pushing bits) vs <span class="formula">d_prop = d/s</span> (physical travel). Bandwidth vs distance. Don't mix them up. Satellite = small d_trans, huge d_prop.</li>
<li>End-to-end throughput = <strong>bottleneck</strong> = min(Ri).</li>
<li><strong>Queuing</strong> delay = the only variable one → <strong>jitter</strong>. La/R → 1 = queues explode.</li>
<li>Packets = statistical multiplexing, efficient, no guarantees; circuits = fixed reservation, guaranteed but wasteful. Calculation: 1 Mbps, users at 100 kbps active 10% → circuits <strong>10</strong>, packets <strong>~35</strong>.</li>
<li><strong>store-and-forward</strong>: the router receives the WHOLE packet before forwarding → N links cost N·L/R.</li>
<li>Layers: hosts all <strong>4</strong>; routers up to <strong>network</strong>; switches up to <strong>link</strong>. Units: message / segment / datagram / frame.</li>
</ul>`,
    },
    {
      title: 'Application',
      html: `
<ul>
<li>HTTP is <strong>stateless</strong>; state = cookies. Conditional GET → <strong>304</strong>. HTTP/2 multiplexing; HTTP/3 over QUIC.</li>
<li>SMTP = <strong>push</strong> (25, sending); IMAP/POP = <strong>pull</strong> (reading).</li>
<li>DNS: UDP/53, root → TLD → authoritative, caching with TTL. Recursive (host→local) vs iterative (local→the rest). A/AAAA/NS/CNAME/MX.</li>
<li>P2P <strong>self-scales</strong>: in C-S the term is N·F/u_s (linear in N); in P2P it's N·F/(u_s + Σu_i): the denominator <strong>grows with N</strong>. BitTorrent: rarest first + tit-for-tat + optimistic unchoke.</li>
<li>CDN: enter-deep vs bring-home, redirection via <strong>DNS</strong> (CNAME → the CDN's DNS), anycast. <strong>DASH</strong>: the intelligence is in the CLIENT, over plain HTTP.</li>
<li>HTTP/2 fixes HOL <em>in HTTP</em> but NOT <strong>TCP's HOL</strong> (one loss stalls every stream) → HTTP/3 over QUIC fixes that.</li>
</ul>`,
    },
    {
      title: 'Transport',
      html: `
<ul>
<li>TCP demultiplexes by the <strong>4-tuple</strong>; UDP by destination (IP, port).</li>
<li>GBN (cumulative ACK, 1 timer, retransmits the window) vs SR (individual, timer per packet; window ≤ half the space).</li>
<li><span class="formula">Timeout = EstimatedRTT + 4·DevRTT</span>. Karn: don't measure retransmitted ones; timeout → RTO ×2.</li>
<li>Fast retransmit = <strong>3 duplicate ACKs</strong>.</li>
<li><strong>Tahoe</strong>: every loss → cwnd = 1. <strong>Reno</strong>: 3 dup ACKs → half (fast recovery); only timeout → 1.</li>
<li>CUBIC: cubic function of time (high BDP). BBR: signal = delay, not loss (YouTube/B4).</li>
<li>Flow (rwnd, receiver) ≠ congestion (cwnd, network). You send min(cwnd, rwnd).</li>
<li><strong>3-way</strong> handshake (3 because it's full-duplex: 2 ISNs must be synchronized); 4-way close + TIME_WAIT (2·MSL). QUIC: UDP + built-in TLS + HOL-free streams + connection migration.</li>
<li>TCP is a <strong>byte stream</strong>: it numbers BYTES and <strong>does NOT preserve message boundaries</strong> (UDP does: 1 datagram = 1 message).</li>
<li><strong>SYN cookies</strong>: the server keeps no state; the SYN-ACK's ISN is a hash of the 4-tuple, and only when the ACK comes back is the connection created.</li>
<li>rdt: 1.0 perfect → 2.0 checksum+ACK/NAK → 2.1/2.2 <strong>sequence numbers</strong> (duplicate ACK instead of NAK) → 3.0 <strong>timer</strong>. Stop-and-wait: <span class="formula">U = (L/R)/(RTT + L/R)</span> → 0.027% at 1 Gbps.</li>
</ul>`,
    },
    {
      title: 'Network: data plane',
      html: `
<ul>
<li><strong>LPM</strong>: the longest prefix wins. CIDR → aggregation. Lookup with TCAM.</li>
<li>/x → <span class="formula">2^(32−x)</span> addresses, −2 usable.</li>
<li>Reassembly: <strong>only at the destination</strong>. IPv6 doesn't fragment at routers, no checksum, fixed 40 B header.</li>
<li>NAT disambiguates with the <strong>port</strong>; breaks end-to-end, violates layering.</li>
<li>DHCP = <strong>DORA</strong> (UDP 67/68): IP + mask + gateway + DNS.</li>
<li>Buffers: B = RTT·C (or /√N). Bufferbloat → AQM (RED, CoDel).</li>
<li>Scheduling: FIFO, priority, RR, <strong>WFQ</strong>.</li>
<li>Match+action (OpenFlow): the same box acts as router/switch/firewall/NAT.</li>
<li>Router = 4 components: input ports · <strong>switching fabric</strong> · output ports · routing processor (the only one in the <em>control plane</em>).</li>
<li><strong>Decentralized</strong> lookup: each port has its <em>shadow copy</em> of the table → decides in parallel, at line speed. <strong>Routing</strong> table (large, control) ≠ <strong>forwarding</strong> table (compact, data).</li>
<li>Fabric: <strong>memory</strong> (2 trips over the bus → B/2) · <strong>bus</strong> (1 packet at a time) · <strong>crossbar</strong> (2N buses, parallel, <em>non-blocking</em> except same output).</li>
<li><strong>HOL blocking</strong>: INPUT queues. The one at the front holds up those behind even when their output is free.</li>
</ul>`,
    },
    {
      title: 'Network: control plane',
      html: `
<ul>
<li><strong>LS</strong> (Dijkstra, full map, converges fast) vs <strong>DV</strong> (Bellman-Ford, neighbors, count-to-infinity → partial poisoned reverse).</li>
<li>Root of count-to-infinity: in DV you know the <strong>cost but not the path</strong>. Poisoned reverse solves <strong>2-node loops, NOT 3+</strong>. In LS a router that <strong>computes wrongly</strong> only ruins its own table, and it can only lie about its own links; in DV the error <strong>propagates</strong>.</li>
<li>OSPF floods <strong>LSAs</strong> → everyone with the same <strong>LSDB</strong> (the raw map) → each runs Dijkstra. Pipeline: LSA → flooding → LSDB → Dijkstra → table. Scales with <strong>areas</strong> (backbone = area 0, ABRs).</li>
<li>IGP: OSPF (LS) / RIP (DV, metric = <strong>hops</strong>, max 15 = ∞ at 16, vectors every 30 s, table <em>subnet/next router/hops</em>). EGP: <strong>BGP</strong> (TCP/179, policies).</li>
<li>BGP is <strong>path-vector</strong>: it announces the full AS-PATH → detects loops instantly (sees its own ASN → discards) and that's why it <strong>doesn't suffer count-to-infinity</strong>.</li>
<li>BGP order: <strong>1) local pref · 2) short AS-PATH · 3) hot-potato · 4) IDs</strong>.</li>
<li>traceroute = TTL + ICMP Time Exceeded; ping = Echo; UDP to a closed port → Port Unreachable. ICMPv6 → Neighbor Discovery (replaces ARP).</li>
<li>SDN: packet-in (switch asks) / flow-mod (controller installs). Southbound = OpenFlow; apps via northbound.</li>
</ul>`,
    },
    {
      title: 'Link',
      html: `
<ul>
<li>Errors: 1D/2D parity, CRC (polynomial division). FEC corrects.</li>
<li>Slotted ALOHA ≈ <strong>37%</strong> (1/e); pure ≈ 18%. CSMA/CD: <span class="formula">1/(1 + 5·d_prop/d_trans)</span>; backoff K ∈ {0…2ⁿ−1}·512 bits (n up to 10).</li>
<li>DOCSIS mixes FDM + reservation + contention.</li>
<li>MAC 48 bits, flat. <strong>IP = postal address / MAC = national ID</strong>.</li>
<li>ARP: IP→MAC on the SAME subnet; to go out → the <strong>gateway's</strong> MAC.</li>
<li><strong>The IP doesn't change (except with NAT); the MAC is rewritten on every link.</strong></li>
<li>Switch: self-learning (learns from the <strong>source</strong> MAC), 3 cases: forward / <strong>discard</strong> (same interface) / <strong>flood</strong> (unknown). Does NOT isolate broadcast (a router does). At layer 2 <strong>there's no TTL</strong> → that's why Spanning Tree is needed.</li>
<li>Ethernet: payload <strong>46–1500</strong> (the minimum exists so CSMA/CD can detect the collision; the maximum is the MTU). <strong>Unreliable, connectionless</strong> service. With full-duplex switches <strong>there are no more collisions or CSMA/CD</strong>.</li>
<li>VLAN: 802.1Q, 12-bit ID (4094), 4 B tag → max frame 1522. Crossing VLANs <strong>requires routing</strong>. MPLS: 20-bit label, "layer 2.5", TE + VPN + fast reroute.</li>
</ul>`,
    },
    {
      title: 'Wireless and mobility',
      html: `
<ul>
<li>No CSMA/CD for <strong>2 reasons</strong>: your signal drowns out others', and the collision happens <strong>at the receiver</strong> (hidden terminal). Hence: CSMA/<strong>CA</strong> + <strong>explicit ACK</strong> (its absence = the only failure signal) + optional RTS/CTS.</li>
<li>CSMA/CA cycle: listen → <strong>DIFS</strong> → (if it was busy) <strong>random backoff that FREEZES</strong> if the channel gets busy (≠ Ethernet, where the wait keeps running) → transmit → <strong>SIFS</strong> → ACK. <strong>SIFS &lt; DIFS</strong> on purpose: the ACK has priority.</li>
<li><strong>NAV</strong> = <em>virtual carrier sensing</em>, fed by the Duration field. <strong>Hidden</strong> terminal (collides without knowing) vs <strong>exposed</strong> (stays quiet unnecessarily).</li>
<li>802.11 frame: the format provides 4 addresses but in <strong>infrastructure mode 3 are used</strong>. addr1 radio receiver, addr2 transmitter (for the ACK), addr3 <strong>the other end</strong> (the air↔wire bridge). Addr4 only ad hoc.</li>
<li>Association: <strong>passive</strong> scanning (listen to beacons) vs <strong>active</strong> (probe request). Sequence: scanning → (auth) → association → <strong>DHCP</strong>. Non-overlapping channels at 2.4 GHz: <strong>1, 6, 11</strong>.</li>
<li>Home address (permanent) vs <strong>COA</strong> (temporary). <strong>Indirect</strong> = everything via the home agent, which tunnels (<strong>triangle</strong> problem) vs <strong>direct</strong> = ask for the COA and send directly. Mobile IP.</li>
<li>LTE all-IP: eNodeB (the only wireless part), <strong>MME</strong> (+HSS) = control, <strong>S-GW</strong> (anchor, survives handovers) / PDN-GW = data. Seamless handover: the target cell is prepared <strong>before</strong> letting go of the source. Smaller cells = <strong>more capacity</strong> (frequency reuse).</li>
</ul>`,
    },
    {
      title: 'Security',
      html: `
<ul>
<li>Properties: confidentiality · integrity · authentication · non-repudiation · availability.</li>
<li><strong>Symmetric</strong>: fast, problem = distributing the key, <strong>N(N−1)/2</strong> keys. <strong>Asymmetric</strong>: solves distribution, <strong>2N</strong> keys, but ~1000× slower. <strong>Hybrid</strong> = asymmetric once to agree on the session key + AES for the bulk (= TLS).</li>
<li><strong>ECB</strong>: equal blocks → equal ciphertexts (the <em>penguin</em> is still visible). <strong>CBC</strong>: <span class="formula">c_i = K(m_i ⊕ c_(i−1))</span> with a random IV. <strong>Never reuse an IV with the same key</strong> (it broke WEP).</li>
<li>RSA (factoring) / DH (discrete log, MITM without authentication).</li>
<li>Confidentiality: encrypt with the <strong>receiver's public key</strong>. Signature: hash with the <strong>sender's private key</strong> (non-repudiation). Everything hybrid in practice.</li>
<li>Ladder: ap1.0 (anyone can say it) → ap2.0 (IP spoofing) → ap3.0 (sniffing) → <strong>ap3.1 (replay: the ciphertext is resent WITHOUT decrypting it)</strong> → <strong>ap4.0 the nonce</strong> → ap5.0 (public key, falls to MITM without certificates). <strong>Encrypting is not authenticating.</strong></li>
<li>HMAC = hash + <strong>shared</strong> secret → integrity + origin, but <strong>NO non-repudiation</strong> (both can generate it). Only the <strong>signature</strong> gives it. Neither of them <strong>encrypts</strong>. "MAC" is ambiguous: address vs Message Authentication Code.</li>
<li>CA/X.509/chain of trust stop MITM. PGP = sign and encrypt (web of trust).</li>
<li>Layers: PGP (app) · TLS (transport) · IPsec (network) · WPA2/3 (link).</li>
<li>TLS: PMS → MS → 4 keys; nonces (between sessions) + sequence numbers (within); close-notify. 1.3 = 1-RTT + forward secrecy.</li>
<li>IPsec: unidirectional SA (SPI); transport vs tunnel (VPN); AH vs ESP; IKE.</li>
<li>WEP broken by its <strong>24-bit IV</strong> (repeats) + CRC-32 as "integrity" (linear, adjustable). WPA2/802.11i: 4 phases, <strong>four-way handshake</strong> (nonces → pairwise + group key), AES-CCMP. <strong>WPA3</strong> fixes <strong>KRACK</strong> (a key can't be reinstalled) and adds <strong>SAE</strong> (kills offline dictionary attacks) + forward secrecy. Careful: WPA protects <strong>only up to the AP</strong>, it doesn't replace TLS.</li>
<li>Firewall: 3 goals; <strong>stateless</strong> (no memory → a forged packet with source port 80 + ACK <strong>gets through</strong>) vs <strong>stateful</strong> (connection table → <strong>drops</strong> it) vs proxy. <strong>DMZ</strong> between two firewalls: if the web server falls it stays <em>trapped</em> there. IDS alerts (passive) / IPS blocks (inline): Snort; signature vs anomaly.</li>
</ul>`,
    },
  ],
};
