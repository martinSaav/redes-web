import { Section } from '../content';

export const ENLACE: Section = {
  slug: 'enlace',
  title: 'Link Layer',
  short: 'Link',
  icon: '🔗',
  color: '#a78bfa',
  layerTag: 'Block 5 · Ch. 6',
  tagline: 'Errors, multiple access, MAC/ARP, Ethernet, switches, VLANs, MPLS.',
  topics: [
    {
      title: 'Services and where the layer lives',
      html: `
<p>The link layer moves a datagram between <strong>two physically adjacent nodes</strong> (joined by the same link), encapsulating it in a <strong>frame</strong>. Its unit is the frame; its reach, <strong>a single hop</strong>.</p>
<p><strong>The services it can offer</strong> (not every protocol offers all of them):</p>
<ul>
<li><strong>Framing</strong>: marking where each frame begins and ends within the stream of bits, and encapsulating the datagram with its own header.</li>
<li><strong>Link access (MAC)</strong>: coordinating who transmits when the medium is <strong>shared</strong>. On a point-to-point link it's trivial; on a broadcast one it's the whole multiple-access problem.</li>
<li><strong>Reliable delivery</strong> (<em>local</em> ACKs and retransmissions): it makes sense on links with a <strong>high error rate</strong> — typically <strong>wireless</strong> ones, where it pays to fix things right there instead of waiting for TCP to notice end to end. On fiber or copper, where errors are very rare, <strong>it's hardly used</strong>: it would add overhead for nothing.</li>
<li><strong>Error detection and correction</strong>: interference and attenuation corrupt bits; the receiver detects it (CRC) and discards, or corrects it outright (FEC).</li>
<li><strong>Flow control</strong> between the two ends of the link, and <strong>full-duplex / half-duplex</strong>.</li>
</ul>
<p><strong>Where it's implemented</strong>: mostly in the <strong>NIC</strong> (network interface card) — it's a mix of <strong>hardware, firmware and software</strong>. The time-sensitive part (framing, CRC, medium access) is in silicon; the management part, in the operating system's driver. It's the layer where <strong>hardware and software meet</strong>.</p>
<span class="tip">The distinction that is asked: <strong>link is HOP BY HOP; network is END TO END</strong>. The book's analogy: a trip with legs by car, plane and train — each <strong>leg</strong> is a link with its own protocol and its own rules, and the <strong>travel agent</strong> who planned the whole itinerary is the network layer. Corollary: <strong>each link along the path may use a different technology</strong> (Ethernet, WiFi, fiber) and the IP datagram crosses them all unchanged.</span>`,
    },
    {
      title: 'Error detection and correction',
      widget: 'crc-detail',
      html: `
<p>Bits get corrupted by interference, attenuation and noise. There are <strong>three techniques</strong>, from weakest to strongest, and the key is understanding the <strong>trade-off</strong>: more redundancy bits = more detection power, but less useful bandwidth.</p>
<span class="warn">None is foolproof: <strong>there can always be undetected errors</strong> (if the error pattern turns one valid word into another valid one). The goal is to make that probability negligible, not zero.</span>
<h4>1 · Parity</h4>
<ul>
<li><strong>A single bit</strong>: a bit is added so the total number of ones is even (or odd). It detects any <strong>odd</strong> number of errors… but <strong>misses the even ones</strong> (two flipped bits cancel out). Very weak, and bursts tend to hit several bits together.</li>
<li><strong>Two-dimensional parity</strong>: the data is arranged in a matrix and parity is computed <strong>per row and per column</strong>. The interesting part is that it not only <strong>detects</strong> but <strong>CORRECTS a single error</strong>: the row with bad parity and the column with bad parity <strong>cross exactly at the guilty bit</strong>, and flipping it is enough. It's the seed of the idea of <strong>FEC</strong> (Forward Error Correction): correcting at the receiver <strong>without asking for retransmission</strong> — invaluable when retransmitting is expensive (satellite, wireless links).</li>
</ul>
<h4>2 · Checksum</h4>
<p>The 16-bit words are added in <strong>one's complement</strong> and the complement of the result is sent. It's <strong>cheap to compute in software</strong>, and that's why it's used at the <strong>transport layer</strong> (TCP/UDP), which runs on the host. Its weakness: it's <strong>poor against bursts</strong> of errors.</p>
<span class="tip">Why transport uses a checksum and link uses a CRC: the link layer lives in <strong>dedicated hardware</strong> (the NIC), where a CRC is practically free; transport lives in <strong>software</strong>, where a CRC would cost CPU. Each layer chose <strong>what suited it given where it's implemented</strong>.</span>
<h4>3 · CRC (the link-layer standard)</h4>
<p>It's <strong>much more powerful</strong> and is implemented in hardware with a handful of gates. The idea:</p>
<ul>
<li>The data bits <strong>D</strong> are interpreted as the coefficients of a <strong>polynomial</strong>.</li>
<li>Sender and receiver agree in advance on a <strong>generator G</strong> of <strong>r+1 bits</strong>.</li>
<li>The sender computes <strong>R</strong> (r bits) such that <span class="formula">D·2^r XOR R</span> is <strong>exactly divisible by G</strong>, and transmits that: the data with R appended.</li>
<li>All arithmetic is <strong>modulo 2</strong>: addition and subtraction are the same thing, and are simply <strong>XOR</strong> (no carries). That's why it's so cheap in hardware.</li>
<li>The receiver divides what it got by G: if the <strong>remainder is 0</strong>, it's fine; if <strong>≠ 0</strong>, there was an error.</li>
</ul>
<p><strong>Its power</strong>: an r-bit CRC <strong>detects EVERY error burst of length ≤ r</strong> — and bursts are precisely the typical failure mode of real links. Ethernet uses <strong>CRC-32</strong> (r = 32), which detects any burst of up to 32 bits and fails to detect the rest with tiny probability.</p>
<p><strong>A mini example</strong>: with <strong>D = 101110</strong> and <strong>G = 1001</strong> (r = 3) you get <strong>R = 011</strong>, so <code>101110<strong>011</strong></code> is transmitted. The receiver divides by G, gets a <strong>remainder of 0</strong> and accepts the frame.</p>`,
    },
    {
      title: 'Multiple access: 3 families',
      widget: 'mac-detail',
      html: `
<p>On a <strong>broadcast/shared</strong> channel, two simultaneous transmissions = a <strong>collision</strong>. The access protocol is coordinated over the channel itself. Ideal: with M active, R/M each, decentralized.</p>
<ul>
<li><strong>Channel partitioning</strong>: TDMA (slots) / FDMA (bands). Fair at high load, <strong>wasteful</strong> at low load.</li>
<li><strong>Random access</strong>: <strong>slotted ALOHA</strong> (max efficiency <strong>1/e ≈ 37%</strong>; pure ≈ 18%) · <strong>CSMA</strong> (listen before talking — but d_prop still causes collisions) · <strong>CSMA/CD</strong> (classic Ethernet: listen WHILE talking, abort on detecting a collision, <strong>binary exponential backoff</strong>: K ∈ {0…2ⁿ−1} × 512 bit times. Efficiency <span class="formula">1/(1 + 5·d_prop/d_trans)</span>) · <strong>CSMA/CA</strong> (WiFi: avoid, don't detect).</li>
<li><strong>Taking turns</strong>: polling (a master that invites — overhead and single point of failure) / token passing (a token that circulates).</li>
</ul>
<p><strong>DOCSIS</strong> (cable) mixes all three: FDM downstream/upstream + minislots assigned by the CMTS (reservation) + requests in contention windows (random).</p>`,
    },
    {
      title: 'CSMA/CD: collision and backoff in Ethernet',
      widget: 'csmacd-detail',
      html: `
<p><strong>CSMA/CD</strong> (classic bus Ethernet): <strong>listen before talking</strong> (carrier sense) and <strong>listen WHILE talking</strong> (collision detection). On detecting a collision, <strong>abort</strong> immediately (don't waste the rest of the frame), send a <strong>jam</strong> signal and retry.</p>
<p>Why are there collisions anyway if they listen first? Because of <strong>propagation delay</strong>: B may start transmitting before A's signal reaches it. The larger d_prop, the worse.</p>
<p><strong>Binary exponential backoff</strong>: after the n-th collision of that frame, K is chosen uniformly from <span class="formula">{0, 1, …, 2^min(n,10) − 1}</span> and the node waits K·512 bit times. More collisions → potentially longer waits: the protocol "senses" the load. After 16 attempts, the frame is abandoned.</p>
<p>Asymptotic efficiency: <span class="formula">1 / (1 + 5·d_prop/d_trans)</span> — it improves with large frames (large d_trans) and short networks (small d_prop). In wireless you <strong>can't detect</strong> while transmitting → WiFi uses CSMA/<strong>CA</strong> (avoidance).</p>`,
    },
    {
      title: 'MAC, ARP and the trip outside the subnet',
      widget: 'arp-detail',
      html: `
<p><strong>MAC address</strong>: <strong>48 bits</strong>, <strong>flat</strong> (no hierarchy), burned into the <strong>NIC</strong> at the factory, with global uniqueness managed by the <strong>IEEE</strong>. It's used to deliver frames <strong>within the same link</strong>. The broadcast one is <code>FF:FF:FF:FF:FF:FF</code>.</p>
<span class="tip">The analogy that wraps up the topic: <strong>IP = postal address</strong> (hierarchical, changes if you move, it's what allows <em>routing</em>) · <strong>MAC = national ID</strong> (flat, fixed, identifies you wherever you are). You need <strong>both</strong>, and that's why something has to translate between them: <strong>ARP</strong>.</span>

<h4>Why are both addresses needed?</h4>
<p>You might be asked why one isn't enough. With <strong>MAC only</strong>: since they're flat, a router would need one entry per <em>every</em> network card in the world — it doesn't scale. With <strong>IP only</strong>: the NIC needs an identifier that <strong>doesn't depend</strong> on which network it's plugged into (otherwise you couldn't boot a machine without a configured IP, or run DHCP, or have layer-2 protocols other than IP). The layers are <strong>decoupled</strong> on purpose.</p>

<h4>ARP: translating IP → MAC, only on the local subnet</h4>
<p><strong>ARP</strong> resolves the MAC for an IP <strong>on the same subnet</strong>. How it works:</p>
<ul>
<li>The host sends an <strong>ARP query as broadcast</strong> (destination <code>FF:FF:FF:FF:FF:FF</code>) asking "who has such-and-such IP?". <strong>Everyone</strong> on the subnet receives it.</li>
<li>Only the owner of that IP answers, with a <strong>unicast ARP reply</strong> carrying its MAC.</li>
<li>The result is stored in the <strong>ARP table</strong> (cache) with a <strong>TTL</strong> of ~20 minutes, so it doesn't have to ask every time.</li>
</ul>
<p>It's <strong>plug-and-play</strong>: nobody configures anything, the tables build and expire on their own. And it lives right at the <strong>seam between layer 2 and layer 3</strong> — that's why it's sometimes called "layer 2.5".</p>
<span class="warn"><strong>ARP is NEVER used for an IP outside your subnet.</strong> If the destination is outside, you don't ask for the final destination's MAC (nobody would answer: the broadcast doesn't leave the subnet). You ask for the MAC of <strong>your default gateway</strong>. Confusing this is the classic mistake.</span>

<h4>The trip step by step: A → B on ANOTHER subnet</h4>
<p>The full walkthrough asked in the oral exam. <strong>A</strong> (111.111.111.111) sends to <strong>B</strong> (222.222.222.222), and in between there's router <strong>R</strong> with two interfaces: <em>1</em> on A's subnet and <em>2</em> on B's.</p>
<ol>
<li><strong>A decides whether the destination is local</strong>: it applies its <strong>subnet mask</strong> to the destination IP and compares it with its own subnet. They don't match → <strong>the destination is outside</strong> → it must be sent to the <strong>default gateway</strong>.</li>
<li><strong>A does ARP for the gateway's IP</strong> (R's interface 1), <strong>not</strong> for B's. It gets R's MAC.</li>
<li><strong>A builds the frame</strong> — and here's the fine point: <strong>destination MAC = the router's MAC</strong>, but <strong>destination IP = B's</strong> (the final one). The frame goes to the router; the datagram goes to B.</li>
<li><strong>R receives the frame</strong> because it carries its MAC, <strong>decapsulates</strong> it and keeps the IP datagram.</li>
<li><strong>R looks up its forwarding table</strong> with B's IP → it has to go out through <strong>interface 2</strong>. It decrements the <strong>TTL</strong> and recomputes the <strong>header checksum</strong>.</li>
<li><strong>R does ARP for B's IP</strong> on subnet 2 (or already has it cached) and gets B's MAC.</li>
<li><strong>R builds a NEW frame</strong>: <strong>source MAC = its interface 2</strong>, <strong>destination MAC = B's MAC</strong>. The IP datagram inside <strong>is the same</strong>.</li>
<li><strong>B receives it</strong>, decapsulates it and hands the datagram to its network layer.</li>
</ol>
<span class="tip"><strong>The conclusion they want to hear</strong>: <strong>MAC addresses change at EVERY hop</strong> (they have local scope, they identify the ends of <em>that</em> link), while the <strong>source and destination IPs NEVER change</strong> along the whole way (unless there's NAT). That's why <strong>link is hop by hop</strong> and <strong>network is end to end</strong>. If you're asked "how many different frames were there?": <strong>one per link</strong>. And datagrams? <strong>Just one</strong>, traveling inside each of them.</span>

<h4>When the destination IS on the subnet</h4>
<p>Much shorter: A checks with the mask that B is local, does <strong>ARP directly for B's IP</strong>, and builds <strong>a single frame</strong> with B's MAC. <strong>The router doesn't take part</strong>.</p>

<h4>ARP's dark side</h4>
<p>ARP has <strong>no authentication at all</strong>: anyone can answer a query, or send <em>unsolicited</em> replies (<strong>gratuitous ARP</strong>) that others store in their cache. That's where <strong>ARP spoofing / poisoning</strong> comes from: the attacker poisons the victim's ARP table saying "the gateway's MAC is me", and all traffic starts going through it → <strong>MITM</strong> on the LAN. In <strong>IPv6 there is no ARP</strong>: it's replaced by <strong>Neighbor Discovery</strong>, which runs over ICMPv6.</p>`,
    },
    {
      title: 'Ethernet',
      html: `
<p>The wired LAN technology that <strong>won</strong>: cheap, simple and with a frame format that survived intact for 40 years while the speed was multiplied by 10,000.</p>
<h4>The frame, field by field</h4>
<ul>
<li><strong>Preamble</strong> (8 bytes) — 7 bytes of <code>10101010</code> plus one of <code>10101011</code>. It serves to <strong>synchronize the clocks</strong> of sender and receiver: clocks are never identical, and that alternating sequence lets the receiver "lock on" before the real data begins. The final two 1s signal that the frame is starting.</li>
<li><strong>Destination MAC</strong> (6) and <strong>source MAC</strong> (6).</li>
<li><strong>Type</strong> (2) — which upper-layer protocol travels inside: <code>0x0800</code> = IPv4, <code>0x0806</code> = ARP, <code>0x86DD</code> = IPv6. It's the layer-2 equivalent of IP's <em>protocol</em> field: <strong>the glue that allows demultiplexing upwards</strong>.</li>
<li><strong>Payload</strong> (46–1500) — the maximum, <strong>1500 bytes, is Ethernet's MTU</strong>, and that's where the whole story of IP fragmentation comes from. And the minimum of 46? If the datagram is smaller, it is <strong>padded</strong>: the minimum exists so the frame lasts long enough for <strong>CSMA/CD to detect a collision</strong> before the sender finishes transmitting.</li>
<li><strong>CRC</strong> (4) — CRC-32. If it doesn't check out, the frame <strong>is discarded</strong>.</li>
</ul>
<h4>The service it provides</h4>
<p><strong>Unreliable and connectionless</strong>: there's no prior handshake and <strong>no ACKs</strong>. If the CRC fails, the frame is discarded <strong>silently</strong> — the sender never finds out. Recovering from that is <strong>TCP's</strong> problem further up (and if UDP is on top, the data is simply lost). That decision is what makes it <strong>simple and cheap</strong>.</p>
<h4>The evolution (and why CSMA/CD disappeared)</h4>
<ul>
<li><strong>Coaxial bus</strong>: everyone hanging off the same cable, a single <strong>collision domain</strong> → <strong>CSMA/CD</strong> was needed.</li>
<li><strong>Hub</strong>: star topology, but the hub is a mere layer-1 <strong>repeater</strong> — it retransmits the bits out of every port. There's still <strong>a single collision domain</strong>; only the cabling changed.</li>
<li><strong>Switch</strong>: each port is a <strong>dedicated, full-duplex</strong> link with a single host. Sender and receiver can transmit at the same time and <strong>there's no longer anyone to collide with</strong> → <strong>CSMA/CD stopped being necessary</strong>. Each port is its own collision domain.</li>
</ul>
<span class="tip">The fact that speeds scaled from <strong>10 Mbps to 100 Gbps keeping the same frame format</strong> is the reason for its longevity: you change the physical layer without touching anything above. And watch out for the trick question: <strong>on a modern switched LAN there are NO collisions and CSMA/CD is not used</strong> — it's in the standard for historical compatibility.</span>`,
    },
    {
      title: 'Layer-2 switches',
      widget: 'switch-detail',
      html: `
<p>Three properties define it: it's <strong>transparent</strong> (hosts don't know it exists — it has no address of its own and nobody sends frames <em>to it</em>), <strong>plug-and-play</strong> (nothing to configure) and <strong>self-learning</strong> (it builds its tables on its own).</p>
<h4>How it learns</h4>
<p>It keeps a <strong>switch table</strong> with entries <strong>(MAC, interface, timestamp)</strong>. Every time a frame arrives, it looks at the <strong>SOURCE MAC</strong> and notes "this MAC is on the side of this interface". That is: <strong>it learns from what goes by, not from what it's asked</strong>. Entries have <strong>aging</strong>: if that MAC isn't seen for a while, the entry is deleted (in case the device moved ports or disconnected).</p>
<h4>How it forwards: the 3 cases</h4>
<ul>
<li>The <strong>destination MAC is in the table</strong>, associated with <strong>another</strong> interface → it forwards <strong>only through that one</strong> (<em>forwarding</em>). This is the good case: the traffic doesn't bother anyone else.</li>
<li>The destination MAC is in the table associated with the <strong>SAME interface it arrived on</strong> → <strong>discard</strong> (<em>filtering</em>). The destination is on the same side as the source, so they already heard each other directly; forwarding it would duplicate it.</li>
<li><strong>It's not in the table</strong> (or it's broadcast) → <strong>flooding</strong>: it sends it out of <strong>every</strong> interface except the incoming one. It's the only reasonable option: it doesn't know where it is, so it tries everywhere. And from the reply, it <strong>learns</strong>.</li>
</ul>
<p>Since each port is a dedicated full-duplex link, switches also do <strong>buffering</strong> (if two ports want to send to the same one, it gets queued) and allow <strong>different ports to transmit in parallel</strong>.</p>
<h4>Switch vs router — the classic comparison</h4>
<ul>
<li><strong>Layer</strong>: switch = <strong>2</strong> (looks at MACs) · router = <strong>3</strong> (looks at IPs).</li>
<li><strong>Addressing</strong>: switch = <strong>flat</strong> · router = <strong>hierarchical</strong> (prefixes, aggregation).</li>
<li><strong>Configuration</strong>: switch = <strong>plug-and-play</strong>, self-configuring · router = needs configuration and routing protocols.</li>
<li><strong>Broadcast</strong>: the switch does <strong>NOT isolate broadcast domains</strong> — an ARP floods the <em>whole</em> LAN, and in large networks there can be <strong>broadcast storms</strong>. The router <strong>DOES isolate them</strong>: it doesn't forward broadcasts.</li>
<li><strong>Topology</strong>: the switch needs a loop-free tree (that's why <strong>Spanning Tree</strong> exists: a loop would make flooded frames circulate forever, because <strong>there's no TTL at layer 2</strong>). The router copes with loops without trouble.</li>
<li><strong>Speed</strong>: the switch is faster and cheaper per port (simpler processing).</li>
</ul>
<span class="tip">Why <strong>both</strong> are used: switches to build cheap, fast LANs, routers to <strong>split the network into broadcast domains</strong> and connect different technologies. The practical rule: <strong>one IP subnet = one broadcast domain</strong>, and whoever sets the boundary is the router (or a VLAN).</span>`,
    },
    {
      title: 'VLANs',
      html: `
<h4>The three problems they solve</h4>
<ul>
<li><strong>A single broadcast domain</strong>: without VLANs, the whole organization shares broadcasts. Every ARP from anyone <strong>bothers everyone</strong>, and a storm affects the entire company.</li>
<li><strong>No isolation</strong>: anyone can hear broadcast traffic from any department. Having Engineering and Accounting on the same segment is a <strong>security</strong> problem.</li>
<li><strong>Physical rigidity</strong>: if someone changes department, you have to <strong>re-cable</strong> — the logical topology is tied to where the cable is plugged in.</li>
</ul>
<h4>What a VLAN is</h4>
<p>A <strong>VLAN</strong> splits a physical switch into several <strong>logical LANs</strong>: configuration defines which ports belong to each one, and <strong>each VLAN is its own broadcast domain</strong>. A broadcast in the Engineering VLAN <strong>doesn't leave</strong> toward Accounting's ports, even though they're in the same box. And moving someone to another department means <strong>reconfiguring a port</strong>, not pulling new cable.</p>
<p>Since each VLAN is a different network, <strong>for two VLANs to talk you have to ROUTE</strong> — with a router, or with a layer-3 switch. It's exactly the same rule as before: <strong>crossing a broadcast domain requires layer 3</strong>.</p>
<h4>802.1Q trunking</h4>
<p>What if the VLANs span <strong>several switches</strong>? You don't run one cable per VLAN: a <strong>trunk link</strong> is used that carries the traffic of <strong>all</strong> VLANs, tagging each frame to know which one it belongs to.</p>
<p>The <strong>802.1Q</strong> standard inserts a <strong>4-byte tag</strong> into the Ethernet frame, between the source MAC and the type field. Inside it carries the <strong>12-bit VLAN ID</strong> → <span class="formula">2¹² − 2 = 4094</span> possible VLANs (0 and 4095 are reserved), plus 3 <strong>priority</strong> bits. The tag is <strong>added by the switch on entering</strong> the trunk and <strong>removed on leaving</strong>: hosts never see tagged frames, it's transparent to them.</p>
<span class="tip">Since the tagged frame is <strong>4 bytes longer</strong>, the maximum goes from 1518 to <strong>1522 bytes</strong> (that's why devices talk about "baby giant frames"). And for the exam: <strong>VLAN and IP subnet usually map 1 to 1</strong> — one VLAN = one broadcast domain = one subnet.</span>`,
    },
    {
      title: 'MPLS',
      html: `
<p><strong>MPLS</strong> (Multi-Protocol Label Switching) forwards by a <strong>fixed-length 20-bit label</strong>, instead of by destination IP. The label goes in its own header inserted <strong>between the link header and the network header</strong> — that's why it's called <strong>"layer 2.5"</strong>.</p>
<h4>How it works</h4>
<ul>
<li>On <strong>entering</strong> the MPLS domain, the edge router classifies the packet and <strong>puts a label on it</strong>.</li>
<li>Internal routers (<strong>LSRs</strong>, Label Switched Routers) forward by looking <strong>only at the label</strong>: they look it up in a small table, send it out of the interface it says and <strong>swap it</strong> for the one corresponding to the next hop (<em>label swapping</em>). <strong>They never look at the IP.</strong></li>
<li>The complete path is called an <strong>LSP</strong> (Label Switched Path) and is <strong>pre-established</strong>.</li>
<li>On <strong>leaving</strong>, the edge router removes the label and the packet continues as normal IP.</li>
</ul>
<p><strong>Several labels</strong> can be stacked (label stack), and that's how carrier VPNs are built: the outer one carries the packet across the backbone, the inner one identifies the customer.</p>
<h4>Why it was born and why it survives</h4>
<p>It was born to <strong>speed up forwarding</strong>: looking up an exact 20-bit label is much cheaper than doing <strong>LPM</strong> over a table of hundreds of thousands of prefixes. That argument <strong>no longer holds today</strong> — with TCAM, LPM is done at line speed anyway.</p>
<p>What keeps it alive is <strong>explicit control of the path</strong>, something IP doesn't give:</p>
<ul>
<li><strong>Traffic engineering</strong>: sending traffic along a route <strong>different from the shortest path</strong> the IGP would choose, to balance load or avoid saturated links. With plain IP you can't: routing always takes you along the minimum cost.</li>
<li><strong>Carrier VPNs</strong>: separating the traffic of many customers over the same infrastructure, with label stacks.</li>
<li><strong>Fast reroute</strong>: having the backup path <strong>precomputed</strong> and jumping to it in <strong>milliseconds</strong> on a failure — much faster than waiting for OSPF/BGP to converge (seconds).</li>
</ul>
<span class="tip">The underlying idea: MPLS gives IP back something <strong>connection-oriented</strong> (paths set up in advance, like virtual circuits) without losing IP's flexibility. It's the same spirit <strong>SDN</strong> later picks up: wanting to decide the path, not just the destination.</span>`,
    },
    {
      title: 'Datacenter networks (§6.6)',
      widget: 'dc-detail',
      html: `
<p>Google, Microsoft, Amazon or Alibaba have datacenters with <strong>tens or hundreds of thousands of hosts</strong>, connected to each other by their own internal network. They serve three purposes: <strong>delivering content</strong> (web, search, mail, video), <strong>parallel computing</strong> (for example, indexing the web) and selling <strong>cloud computing</strong> to other companies.</p>
<h4>The components</h4>
<ul>
<li><strong>Hosts (blades)</strong>: ordinary servers, stacked in <strong>racks</strong> of 20 to 40.</li>
<li><strong>ToR switch</strong> (Top of Rack): on top of each rack, it connects its hosts to each other and to the rest. Today hosts connect to the ToR at 40 or 100 Gbps.</li>
<li><strong>Border routers</strong>: connect the datacenter to the Internet. The internal network carries two kinds of traffic: from external clients to the hosts, and <strong>between internal hosts</strong>.</li>
<li><strong>Load balancer</strong>: each application has a public IP, and the balancer spreads requests among the hosts according to their load. It's called a <strong>"layer-4 switch"</strong> because it decides by also looking at the destination <strong>port</strong>. It also does something similar to <strong>NAT</strong>: it translates the public IP to the internal one of the chosen host, so clients never talk directly to the hosts or see the internal structure.</li>
</ul>
<p>As for costs (the book's 2009 figures, for a 100,000-host datacenter): ~45% hosts, ~25% power and cooling infrastructure, ~15% electricity and ~15% network. The network isn't the most expensive part, but it's <strong>the key to lowering the total cost</strong> and raising performance.</p>
<h4>Hierarchical architecture (Fig. 6.30) and its problem</h4>
<p>To reach hundreds of thousands of hosts a <strong>hierarchy</strong> is built: border router → access routers → tier-1 switches → tier-2 → ToR → racks. With redundant devices and links for availability, and each subnet split into <strong>VLANs</strong> of a few hundred hosts so ARP broadcasts don't flood everything.</p>
<p><strong>The problem: little capacity between hosts in different racks.</strong> Two hosts in the same rack talk at 10 Gbps. But if 10 hosts in each of racks 1–4 send to racks 5–8, the <strong>40 flows share the 100 Gbps A→B link</strong>: <span class="formula">100 Gbps / 40 = 2.5 Gbps</span> per flow, far below the NIC's 10. And it gets worse the higher up the hierarchy the traffic has to climb.</p>
<p>Three ways to tackle it:</p>
<ul>
<li>Use faster switches and routers: it works, but it's <strong>very expensive</strong>.</li>
<li>Place related services and data <strong>close together</strong> (same rack): it helps, but datacenters need <strong>flexibility</strong> to place virtual machines wherever there's capacity.</li>
<li><strong>More connectivity between tiers</strong> (Fig. 6.31): each ToR connected to several tier-2s, and each tier-2 to several tier-1s. <strong>Many disjoint paths</strong> appear: more aggregate capacity and more reliability.</li>
</ul>
<h4>Multipath, Clos and trends</h4>
<p>With so many paths, multipath routing becomes the norm. The simplest scheme is <strong>ECMP</strong> (Equal Cost Multi Path): randomly choosing the next hop among equal-cost paths. These networks of many small switches in stages are called <strong>Clos networks</strong> (Charles Clos studied them for telephony in 1953): they act as <strong>one giant crossbar</strong> connecting anyone to anyone, but with several possible paths.</p>
<ul>
<li><strong>SDN-style centralized control</strong>: since there's a single owner, a logically centralized control plane with simple switches in the data plane makes sense, with automated configuration.</li>
<li><strong>Virtualization</strong>: virtual machines migrate between servers in different racks without dropping their connections. For that the datacenter is treated as <strong>a single flat layer-2 network</strong>, and ARP is replaced by a query to a <strong>directory</strong> (DNS-style) instead of a broadcast.</li>
<li><strong>Physical constraints</strong>: 40–100 Gbps links with <strong>microsecond</strong> delays and small buffers. Classic TCP doesn't work well there: losing and waiting for a timeout is very costly. Datacenter-specific TCP variants and RDMA over Ethernet appear.</li>
<li><strong>Modularity</strong>: datacenters built from 12 m <strong>containers</strong> with thousands of hosts, replaced whole when they degrade; and Amazon's <strong>availability zones</strong>, datacenters replicated in nearby buildings.</li>
</ul>
<span class="tip">The connection with the rest of the course: a datacenter network is a <strong>giant crossbar made of small switches</strong> (like a router's fabric, but building-sized), it's controlled with <strong>SDN</strong>, it balances with something similar to <strong>NAT</strong>, and it forces a rethink of <strong>congestion control</strong> because delays are 1000 times smaller than on the Internet.</span>`,
    },
  ],
};
