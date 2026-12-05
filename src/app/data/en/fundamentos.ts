import { Section } from '../content';

export const FUNDAMENTOS: Section = {
  slug: 'fundamentos',
  title: 'Internet Fundamentals',
  short: 'Fundamentals',
  icon: '🌐',
  color: '#64b5f6',
  layerTag: 'Block 0 · Ch. 1',
  tagline: 'What the Internet is, switching, delays, layers and encapsulation.',
  topics: [
    {
      title: 'What is the Internet? Two views',
      html: `
<p>The <strong>nuts-and-bolts view</strong>: a network of networks. At the edge sit the <strong>hosts</strong> (end systems), connected by <strong>links</strong> (fiber, copper, radio — characterized by their bandwidth in bits/s) and by <strong>packet switches</strong> (routers in the core, switches in the access network), all interconnected by hierarchical <strong>ISPs</strong> (access → regional → tier-1, which form the backbone).</p>
<p>The <strong>services view</strong>: an infrastructure that provides services to distributed applications, offering a <strong>socket API</strong> — the "contract" with the network, just as the postal service requires an envelope, an address and a stamp.</p>
<p>The concept that runs through the whole course: a <strong>protocol</strong> defines the <strong>format</strong> and the <strong>order</strong> of the messages exchanged, and the <strong>actions</strong> taken when sending or receiving them. All rigorously specified (RFCs, IETF).</p>
<span class="tip">If you're asked to "define the Internet", show BOTH sides: components and services.</span>`,
    },
    {
      title: 'Access networks and physical media',
      html: `
<ul>
<li><strong>DSL</strong>: copper telephone line, modem ↔ DSLAM. A <strong>dedicated</strong>, asymmetric link.</li>
<li><strong>Cable (HFC)</strong>: fiber to the neighborhood + coax to the homes, CMTS on the operator's side. A medium <strong>shared</strong> among neighbors → it needs a multiple access protocol (DOCSIS).</li>
<li><strong>FTTH</strong>: fiber to the home, the highest capacity (PON).</li>
<li><strong>Ethernet and WiFi</strong>: the typical access in companies and homes.</li>
<li><strong>4G/5G cellular</strong>: radio to the base station.</li>
</ul>
<p><strong>Guided</strong> media (twisted pair, coax, fiber — immune to interference, dominates backbones) vs <strong>unguided</strong> media (radio, satellite).</p>`,
    },
    {
      title: 'Core: forwarding vs routing',
      html: `
<p>Two words that sound almost the same and that you are <strong>always</strong> asked to tell apart. The difference is one of <strong>scope</strong> and <strong>timescale</strong>:</p>
<ul>
<li><strong>Forwarding</strong> — a <strong>LOCAL</strong> action of <strong>a single router</strong>: a packet arrives on an input interface, the table is looked up and the packet leaves through the right output interface. It happens in <strong>nanoseconds</strong>, in <strong>hardware</strong>, for <em>every</em> packet. It is the <strong>data plane</strong>.</li>
<li><strong>Routing</strong> — a <strong>GLOBAL</strong> process over <strong>the whole network</strong>: deciding which end-to-end path packets will follow. It happens in <strong>seconds</strong>, in <strong>software</strong>, and only when the topology changes. It is the <strong>control plane</strong>.</li>
</ul>
<p><strong>How they relate</strong>: routing <strong>builds the table</strong> that forwarding then <strong>looks up</strong>. One decides the plan; the other carries it out millions of times per second without thinking.</p>
<span class="tip">The book's analogy: <strong>routing</strong> is <em>planning the whole trip</em> on the map before leaving; <strong>forwarding</strong> is <em>going through one specific intersection and turning</em> according to the sign. Another way to put it: forwarding answers "which way does <strong>this</strong> packet leave?", routing answers "what is <strong>the path</strong> to that network?".</span>
<p>Why separating them matters: they are the <strong>two planes</strong> the whole network layer is organized around, and that is what makes <strong>SDN</strong> possible — if the control plane is decoupled, it can be <strong>taken out of the router</strong> and centralized in a controller, leaving the device with forwarding only.</p>`,
    },
    {
      title: 'Switching: packets vs circuits',
      widget: 'switching-detail',
      html: `
<p>The two ways of moving data through a shared network, and the design decision that defines the Internet.</p>
<h4>Circuit switching (classic telephony)</h4>
<p>Before sending anything, a <strong>circuit is set up</strong>: <strong>resources are reserved end to end</strong> (bandwidth on each link, buffers) <strong>for that conversation and nobody else</strong>. The reservation is done in two ways:</p>
<ul>
<li><strong>FDM</strong> (by frequency): each circuit gets <strong>one band</strong> of the link's spectrum, all the time.</li>
<li><strong>TDM</strong> (by time): time is divided into <strong>slots</strong> and each circuit <strong>always uses the same slot</strong> of every frame.</li>
</ul>
<p><strong>The advantage</strong>: <strong>guaranteed, constant</strong> performance — the rate is reserved, there are no queues and no surprises. <strong>The drawback</strong>: the resources stay <strong>reserved even when unused</strong>. A phone conversation has silences; a data session has long pauses while you read the screen. All that time the circuit is <strong>wasted</strong> and nobody else can use it. On top of that you pay the <strong>setup time</strong> before sending the first bit.</p>
<h4>Packet switching (the Internet)</h4>
<p>Nothing is reserved. Data is split into <strong>independent packets</strong> that compete for the links, and each router does <strong>store-and-forward</strong>: it <strong>receives the WHOLE packet before starting to forward it</strong> (it needs it complete to check the CRC and read the header). That's why crossing N links with a packet of L bits costs <span class="formula">N · L/R</span>, not L/R.</p>
<p>Resources are used <strong>on demand</strong>, with <strong>statistical multiplexing</strong>: whoever has data to send, sends. It is <strong>much more efficient for bursty traffic</strong> (which is how almost all real traffic behaves). The price: without reservations, if many coincide at once there is <strong>congestion, queuing and loss</strong>, and no guarantee of rate or delay.</p>
<h4>The quantitative argument (the classic calculation)</h4>
<p>A <strong>1 Mbps</strong> link, users that consume <strong>100 kbps</strong> when active, and that are active only <strong>10% of the time</strong>:</p>
<ul>
<li><strong>With circuits</strong>: each one must be reserved 100 kbps <em>all the time</em> → exactly <strong>10 users</strong> fit. Period.</li>
<li><strong>With packets</strong>: <strong>35 users</strong> can be admitted, because the probability that <strong>more than 10 are active at the same time</strong> is only <strong>≈ 0.0004</strong>. In other words: 99.96% of the time there is enough for everyone.</li>
</ul>
<p><strong>More than three times as many users on the same link</strong>, in exchange for congestion in 0.04% of the cases. That is <strong>the</strong> argument for packet switching, and it explains why the Internet was designed this way.</p>
<span class="tip">The objection that may come up: "what if the traffic is <em>not</em> bursty?". For constant, delay-sensitive flows, circuits are <strong>better</strong> — that's why telephony used them for a century. The Internet's bet was that <strong>most traffic IS bursty</strong> and that simplicity and efficiency make up for the lack of guarantees. It won that bet; and for what needed guarantees, patches were invented on top (QoS, WFQ, MPLS).</span>`,
    },
    {
      title: 'The 4 nodal delays',
      widget: 'delays-detail',
      html: `
<p>The total delay of a packet going through <strong>one node</strong> breaks down into four terms. It is one of the most asked topics, and what matters is knowing <strong>what each one depends on</strong>:</p>
<p><span class="formula">d_nodal = d_proc + d_queue + d_trans + d_prop</span></p>
<h4>1 · Processing delay (d_proc)</h4>
<p>Examining the header, checking for bit errors and <strong>deciding which interface the packet leaves through</strong>. In modern routers it is on the order of <strong>microseconds</strong> — usually negligible compared to the others.</p>
<h4>2 · Queuing delay (d_queue)</h4>
<p>The time the packet <strong>waits in the buffer</strong> for its turn to be transmitted, because the link is busy with packets that arrived earlier. <strong>It is the ONLY one that varies from packet to packet</strong> — it depends on the level of congestion <em>at that instant</em>. That's why it is <strong>the cause of jitter</strong>, and why it is the hardest to predict.</p>
<p>It is characterized by the <strong>traffic intensity</strong> <span class="formula">La/R</span>, where <em>L</em> is the packet size, <em>a</em> the average arrival rate and <em>R</em> the link rate:</p>
<ul>
<li><strong>La/R ≈ 0</strong> → there is almost no queue.</li>
<li><strong>La/R → 1</strong> → the queue grows <strong>NON-linearly</strong>: it tends to infinity. That curve shooting up near 1 is the one you must be able to draw.</li>
<li><strong>La/R &gt; 1</strong> → more arrives than can leave: the queue grows without bound and <strong>losses begin</strong>.</li>
</ul>
<h4>3 · Transmission delay (d_trans = L/R)</h4>
<p>The time to <strong>push all the packet's bits onto the link</strong>, that is, from when the first bit leaves until the last one does. It depends on the <strong>packet size (L)</strong> and on the <strong>link bandwidth (R)</strong>. <strong>It does not depend on distance.</strong></p>
<h4>4 · Propagation delay (d_prop = d/s)</h4>
<p>The time it takes <strong>one bit</strong> to physically travel through the medium, from the start of the link to the end. It depends on the <strong>distance (d)</strong> and on the <strong>medium's propagation speed (s ≈ 2×10⁸ m/s)</strong>. <strong>It does not depend on bandwidth</strong> nor on packet size.</p>
<span class="warn"><strong>d_trans vs d_prop is THE classic confusion</strong>, and you must be able to explain it in one sentence: <strong>d_trans</strong> is <em>how long it takes you to put the packet into the pipe</em>; <strong>d_prop</strong> is <em>how long the pipe takes to carry it to the other side</em>. The analogy: a <strong>wide highway</strong> (large R, small d_trans) is not the same as a <strong>short highway</strong> (little distance, small d_prop). The canonical example is the <strong>satellite link</strong>: it has <strong>a huge number of bits per second</strong> (tiny d_trans) but the satellite is 36,000 km away, so every bit takes ~<strong>250 ms</strong> to arrive (huge d_prop). You can send a giant file very fast, but a <em>ping</em> takes half a second.</span>
<h4>Packet loss</h4>
<p>Buffers are <strong>finite</strong>. If a packet arrives and the queue is full, it <strong>is dropped</strong> — lost. From the node's point of view there is nothing more to do: there is no "wait a little longer". Recovery, if any, is done by <strong>the end systems</strong> (TCP retransmits), true to the end-to-end principle. And for the user, a lost packet means a <em>much</em> larger delay: you have to wait for the sender to notice and send it again.</p>
<span class="tip">From <strong>nodal</strong> delay to <strong>end-to-end</strong>: add up the d_nodal of each of the N nodes on the path. If all links are equal and there are no queues: <span class="formula">d_end-to-end = N · (d_proc + d_trans + d_prop)</span>. And this is exactly what <code>traceroute</code> lets you measure hop by hop.</span>`,
    },
    {
      title: 'Metrics and tools',
      widget: 'playout-detail',
      html: `
<h4>The four metrics</h4>
<ul>
<li><strong>Latency / RTT</strong> — the RTT is the <strong>round-trip</strong> time. It is measured with <code>ping</code> (ICMP Echo request/reply). Careful: <strong>one-way delay is not necessarily half the RTT</strong>, because the forward and return paths can be <strong>asymmetric</strong>. It has an unavoidable <strong>physical</strong> floor: the speed of light. Buenos Aires–Madrid is ~10,000 km, so not even with perfect fiber do you go below ~100 ms of RTT — <strong>that's why CDNs bring content closer</strong>; no software optimization beats distance.</li>
<li><strong>Throughput</strong> — the <strong>effective</strong> transfer rate (different from the nominal bandwidth). On a path of several links it is set by the <strong>bottleneck</strong>: <span class="formula">min(R₁, R₂, …, Rₙ)</span>. Putting a faster link anywhere else <strong>changes nothing</strong>. Today the bottleneck is usually in the <strong>access</strong> (your home connection), not in the core.</li>
<li><strong>Jitter</strong> — the <strong>variation</strong> of latency between packets. It comes from the <strong>queuing delay</strong>, which changes with the instantaneous congestion. It is <strong>critical in real time</strong>: for a call, a constant 100 ms is better than a 50 ms average jumping between 10 and 200. It is compensated with a <strong>playout buffer</strong> (the one in the diagram): a few milliseconds are accumulated before playing, trading <em>a bit</em> of latency for smooth playback.</li>
<li><strong>Packet loss</strong> — the fraction of packets dropped, almost always because of <strong>full buffers</strong> in the routers. It is not a rare anomaly: it is the <strong>signal</strong> TCP uses to detect congestion.</li>
</ul>
<span class="tip">The classic confusion: <strong>latency ≠ bandwidth</strong>. Bandwidth is <em>how much data per second</em>; latency is <em>how long the first bit takes to arrive</em>. More bandwidth does not lower latency. The analogy: a truck full of disks crossing the country has <strong>huge throughput</strong> and <strong>terrible latency</strong>.</span>
<h4>The tools</h4>
<ul>
<li><code>ping</code> — RTT and loss, with <strong>ICMP Echo</strong>. If it doesn't answer, the host may be down… or a <strong>firewall may be blocking ICMP</strong>.</li>
<li><code>httpping</code> — like ping, but measuring the time of a <strong>full HTTP request</strong> (connection + request + response). Useful when ICMP is blocked and to see the latency a web application perceives, not just the network's.</li>
<li><code>traceroute</code> — the path hop by hop, sending packets with <strong>increasing TTL</strong> and collecting the <strong>ICMP Time Exceeded</strong> that each router sends back.</li>
<li><code>dig</code> / <code>nslookup</code> — DNS queries: what each server answers, which records exist, how much TTL they have left.</li>
<li><code>whois</code> — who owns a domain or an IP block (useful to see the RIR → ISP allocation).</li>
<li><strong>Wireshark</strong> — the packet analyzer: it captures real traffic and lets you open the encapsulation <strong>layer by layer</strong>. It is the tool that makes all the theory of the course visible.</li>
</ul>`,
    },
    {
      title: 'The layer model and encapsulation',
      widget: 'encap',
      html: `
<h4>Why layers</h4>
<p>A network is an <strong>enormously complex</strong> system. Splitting it into layers gives <strong>modularity</strong>: each layer offers a <strong>service</strong> to the one above using the service of the one below, and <strong>hides how it does it</strong>. That lets you <strong>change one layer's implementation without touching the others</strong> — you go from cable to WiFi and neither TCP nor HTTP notice.</p>
<p><strong>The cost</strong>, which is also asked: there is <strong>duplicated functionality</strong> (checksums at the link, network and transport layers) and sometimes a layer <strong>needs information from another</strong> (TCP congestion control would like to know whether a loss was due to congestion or to radio errors — and it can't). And in practice there are deliberate <strong>violations</strong>: <strong>NAT</strong> is layer 3 tampering with layer-4 ports.</p>
<h4>The models</h4>
<p>The <strong>TCP/IP</strong> model has <strong>4 layers</strong>: <strong>Application, Transport, Network and Link</strong>. The transmission of <strong>bits</strong> over the medium is part of the link layer.</p>
<p>The other two models worth placing:</p>
<ul>
<li><strong>The 5-layer model</strong> (the one Kurose uses): it separates the <strong>Physical layer</strong> from the link layer.</li>
<li><strong>OSI</strong> (7 layers): besides the physical one, it adds <strong>Presentation</strong> (encryption, compression, data format — today absorbed by the application itself, for example with TLS) and <strong>Session</strong> (synchronization and checkpointing of dialogs). It is studied as a conceptual reference, but <strong>what is actually implemented is TCP/IP</strong>.</li>
</ul>
<h4>Encapsulation (the names are asked)</h4>
<p>Going down the stack, each layer <strong>adds its own header</strong> to what it received from above, which becomes its <em>payload</em>. And the unit changes name at each level:</p>
<ul>
<li>Application → <strong>message</strong></li>
<li>Transport → <strong>segment</strong> (header with the <strong>ports</strong>)</li>
<li>Network → <strong>datagram</strong> (header with the <strong>IPs</strong>)</li>
<li>Link → <strong>frame</strong> (header with the <strong>MACs</strong> + trailer with the <strong>CRC</strong>) → leaves onto the medium as <strong>bits</strong></li>
</ul>
<p>At the receiver the reverse happens: each layer <strong>strips its header</strong> and hands the rest to the layer above. And to know whom to hand it to there are the "glue" fields: Ethernet's <strong>type</strong> (0x0800 = IP), IP's <strong>protocol</strong> (6 = TCP) and TCP's <strong>port</strong>.</p>
<span class="tip"><strong>The golden rule</strong>: <strong>hosts</strong> implement <strong>all 4 layers</strong>; <strong>routers</strong> go up to the <strong>NETWORK</strong> layer (they need to read the IP to route); <strong>switches</strong>, only up to <strong>LINK</strong> (they look at MACs and nothing else). Direct consequence: <strong>no intermediate device "opens" the transport layer</strong>, and that's why TCP can be an agreement purely between the two ends. (<strong>Middleboxes</strong> break this rule, and that's where all their problems come from.)</span>`,
    },
    {
      title: 'Threat landscape (preview)',
      html: `
<p>The Internet was not designed with security built in ("mutually trusting users"). Big-picture threats: <strong>malware</strong> (and botnets), <strong>DoS/DDoS</strong> (exhausting resources with traffic from thousands of bots), <strong>sniffing</strong> (interfaces in promiscuous mode — trivial on shared media like WiFi) and <strong>IP spoofing</strong> (a fake source address). The defenses are in the Security section.</p>`,
    },
  ],
};
