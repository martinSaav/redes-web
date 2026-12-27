import { Section } from '../content';

export const RED_DATA: Section = {
  slug: 'red-data',
  title: 'Network Layer: Data Plane',
  short: 'Net · Data',
  icon: '📦',
  color: '#38bdf8',
  layerTag: 'Block 3 · Ch. 4',
  tagline: 'Inside a router, IP, subnetting, NAT, DHCP, IPv6, SDN (match+action).',
  topics: [
    {
      title: 'The two planes and best-effort service',
      html: `
<ul>
<li><strong>Data plane</strong> (per router, local): <strong>forwarding</strong>. Moving the packet from input to output according to the table. Nanoseconds, hardware.</li>
<li><strong>Control plane</strong> (network-wide): <strong>routing</strong>. Populating the tables. Seconds, software. Traditional (distributed) or SDN (central controller).</li>
</ul>
<p>IP's service is <strong>best-effort</strong>: no guaranteed delivery, order, delay or bandwidth. It sounds poor, but it's what made it simple, cheap and universal ("whoever wants more can build it on top", TCP).</p>`,
    },
    {
      title: 'Inside a router: the four components',
      widget: 'router-detail',
      html: `
<p>The book's architecture (<strong>Fig. 4.4</strong>) has <strong>four components</strong>, and a line that splits them into two worlds: <strong>input ports</strong>, the <strong>switching fabric</strong> and <strong>output ports</strong> live in the <strong>data plane</strong> (hardware, nanoseconds, at <em>line speed</em>); the <strong>routing processor</strong> lives in the <strong>control plane</strong> (software, milliseconds or seconds).</p>

<h4>1 · Input ports</h4>
<p>Each input port performs <strong>three functions in a chain</strong>:</p>
<ul>
<li><strong>Line termination</strong>: the <strong>physical layer</strong>: recovers the bits from the medium (optical, copper, radio). It's the point where the link physically "ends" at the router.</li>
<li><strong>Link layer processing</strong>: <strong>layer 2</strong>: checks the frame (CRC), <strong>decapsulates</strong> it and extracts the IP datagram inside.</li>
<li><strong>Lookup, forwarding and queuing</strong>: <strong>layer 3</strong>: the destination IP is looked up in the <strong>forwarding table</strong> to decide <strong>which output port</strong> it leaves through, and it is sent to the fabric.</li>
</ul>
<p><strong>The most-asked detail: the lookup is DECENTRALIZED.</strong> Each input port has its <strong>own local copy</strong> of the forwarding table (a <em>shadow copy</em> that the routing processor pushes down and keeps updated). Why? Because if every packet had to consult a central table in the processor, <strong>that processor would be the bottleneck</strong> of the whole router. With the local copy, <strong>each port decides on its own and in parallel</strong> with the others, and forwarding can happen at <em>line speed</em> (at the speed of the line, without slowing down the incoming flow).</p>
<p>The lookup uses <strong>LPM</strong> (longest prefix match): if the IP matches several prefixes, <strong>the most specific</strong> one wins. To do it in one clock cycle, <strong>TCAM</strong> memories are used (<em>ternary content-addressable memory</em>): instead of searching by address, the IP is presented and the memory <strong>returns the result in ~1 cycle</strong>, comparing against all entries at once (and supporting "wildcards" for prefixes).</p>
<p>Conceptually, what the port does is a <strong>"match + action"</strong>: it matches packet fields and executes an action. That's the idea later generalized in <strong>OpenFlow/SDN</strong> (the last topic of the section).</p>

<h4>2 · Switching fabric</h4>
<p>It is the router's <strong>heart</strong>: the part that actually <strong>moves</strong> the packet from the input port to the output port. It has three historical implementations (memory, bus and crossbar): they are covered in detail in the next topic's diagram.</p>

<h4>3 · Output ports</h4>
<p>They do the reverse path, plus a new and critical function:</p>
<ul>
<li><strong>Buffer / queue management</strong>: if packets arrive from the fabric <strong>faster</strong> than the link can transmit them, <strong>they are queued</strong>. This is where <strong>queuing delay</strong> lives and where packets <strong>get lost</strong>.</li>
<li><strong>Packet scheduler</strong>: decides <strong>which of the queued packets goes out next</strong>. It's where <strong>quality of service</strong> is implemented.</li>
<li><strong>Link layer processing</strong>: <strong>encapsulates</strong> the datagram in a new frame, with the next hop's MAC addresses.</li>
<li><strong>Line termination</strong>: puts the bits on the medium.</li>
</ul>

<h4>4 · Routing processor</h4>
<p>It's the router's "computer" and <strong>the only part on the control-plane side</strong>. Its tasks:</p>
<ul>
<li><strong>Runs the routing protocols</strong> (OSPF, BGP, RIP): maintains the routing tables and the state of neighboring links.</li>
<li><strong>Computes the forwarding table</strong> from that information, and <strong>pushes it down to each input port</strong>.</li>
<li><strong>Management functions</strong>: answering ICMP, SNMP, the admin console.</li>
</ul>
<span class="tip">Watch the distinction, which is asked: the <strong>ROUTING table</strong> (large, built by the control plane with the protocols) is not the same as the <strong>FORWARDING table</strong> (compact, optimized for fast lookup, the one the ports actually use). In an <strong>SDN</strong> router this processor is still there, but it <strong>no longer computes routes</strong>: a <strong>remote controller</strong> computes the tables, and the processor receives them and installs them in the ports.</span>

<h4>Where it queues and where it drops</h4>
<p><strong>Input queues</strong>: they appear if the <strong>fabric is slower</strong> than the sum of the input ports. Their pathology is <strong>HOL blocking</strong> (<em>head-of-the-line</em>): the packet <strong>at the front</strong> of the queue is waiting for a busy output, and <strong>holds up the ones behind</strong> even though their output is free. It's a blockage "for being behind the wrong one".</p>
<p><strong>Output queues</strong> (the normal case): the fabric delivers faster than the link transmits. If the buffer fills → <strong>drop-tail</strong> (the arriving one is dropped). <strong>AQMs</strong> (RED, CoDel) drop or <strong>mark</strong> <em>before</em> it fills: with <strong>ECN</strong> they mark instead of dropping, telling TCP to back off without losing the packet.</p>
<p><strong>How much buffer?</strong> The classic rule <span class="formula">B = RTT × C</span> (so the link doesn't sit idle while TCP recovers); refined for N desynchronized flows: <span class="formula">B = RTT × C / √N</span>. <strong>More buffer is NOT better</strong>: giant buffers produce <strong>bufferbloat</strong>. Persistently full queues, huge latency, and TCP taking forever to notice congestion.</p>
<p><strong>Output scheduling</strong>: <strong>FIFO</strong> (arrival order) · <strong>priority</strong> (the high class always goes first, risk: <strong>starvation</strong> of the low ones) · <strong>round robin</strong> (cyclic turns between classes) · <strong>WFQ</strong> (<em>weighted fair queueing</em>: guarantees class <em>i</em> at least <span class="formula">w_i / Σw_j</span> of the bandwidth, it's the basis of <strong>QoS</strong>).</p>`,
    },
    {
      title: 'The switching fabric: memory, bus and crossbar',
      widget: 'fabric-detail',
      html: `
<p>The fabric is <strong>the component that moves the packet</strong> from input to output, and its speed defines that of the whole router. It is measured by the <strong>switching rate</strong>: the speed at which it can transfer packets. Three generations:</p>
<ul>
<li><strong>Via memory</strong> (1st generation): the oldest routers were literally <strong>computers with a CPU</strong>. The <strong>processor</strong> copies the packet into <strong>system memory</strong> and then copies it again to the output port. <strong>Bottleneck</strong>: each packet <strong>crosses the system bus TWICE</strong>, so the total speed is limited by <strong>memory bandwidth</strong>, and <strong>two transfers cannot happen at once</strong>. (Many modern switches still use this, but with the lookup and copy done by the <em>port's</em> processor, not the central one.)</li>
<li><strong>Via a bus</strong> (2nd generation): the input port transfers the packet <strong>directly</strong> to the output port over a <strong>shared bus</strong>, <strong>without the processor's intervention</strong>. Faster, but since the bus is <strong>a single shared one</strong>, <strong>only one packet can cross at a time</strong>: the router's speed is limited by the <strong>bus speed</strong>.</li>
<li><strong>Via an interconnection network / crossbar</strong> (3rd generation): a <strong>matrix of 2N buses</strong> (N horizontal for the inputs, N vertical for the outputs) with <strong>crosspoints</strong> that open and close. It allows <strong>several transfers IN PARALLEL</strong>: it's a <strong>non-blocking</strong> fabric: a packet is never blocked by another <em>as long as they go to different output ports</em>.</li>
</ul>
<span class="warn">The nuance that is asked about the crossbar: <strong>"non-blocking" does NOT mean there are never conflicts.</strong> If <strong>two packets go to the SAME output</strong>, one has to wait anyway. The fabric only guarantees they don't get in each other's way when the destinations differ. When the conflict happens and queues build up at the input, <strong>HOL blocking</strong> appears.</span>
<p>To scale further, high-end routers <strong>split the packet into fixed-length cells</strong> and send them through the fabric (switching fixed cells is much faster), or simply put <strong>several fabrics in parallel</strong>.</p>`,
    },
    {
      title: 'The IPv4 datagram and fragmentation',
      widget: 'frag-detail',
      html: `
<h4>The header (20 bytes without options)</h4>
<ul>
<li><strong>Version</strong> (4) and <strong>header length</strong>, because options make it variable.</li>
<li><strong>TOS / DSCP</strong> + <strong>2 ECN bits</strong>: type of service and explicit congestion notification (the bits a router uses to <em>mark</em> instead of drop).</li>
<li>The datagram's <strong>total length</strong>.</li>
<li><strong>Fragmentation fields</strong>: <strong>identifier</strong>, <strong>flags</strong> and <strong>offset</strong>.</li>
<li><strong>TTL</strong>: <strong>decremented by 1 at each router</strong>. If it reaches <strong>0</strong>, the packet <strong>is dropped</strong> and an <strong>ICMP Time Exceeded</strong> is sent. It exists so that a packet caught in a <strong>routing loop doesn't circulate forever</strong>, and as a bonus it's the basis of <strong>traceroute</strong>.</li>
<li><strong>Protocol</strong>, which upper protocol to hand the payload to: <strong>6 = TCP, 17 = UDP, 1 = ICMP</strong>. It's <strong>the glue between the network and transport layers</strong>, the analogue of Ethernet's <em>type</em> field.</li>
<li><strong>Header checksum</strong>: covers <strong>only the header, not the data</strong>, and <strong>is recomputed at EVERY router</strong> (because the TTL changed). Not covering the data is deliberate: checking it is the ends' job (TCP/UDP).</li>
<li><strong>Source IP</strong> and <strong>destination IP</strong> (32 bits each).</li>
</ul>
<h4>Fragmentation</h4>
<p><strong>The problem</strong>: each link technology imposes a different <strong>MTU</strong> (Maximum Transmission Unit). Ethernet, 1500 bytes. A datagram coming from a link with a large MTU may <strong>not fit</strong> into the next one.</p>
<p><strong>The solution in IPv4</strong>: the router <strong>splits it into fragments</strong>, each with its own IP header:</p>
<ul>
<li>All fragments carry the <strong>SAME identifier</strong>, so the destination knows they belong to the same original datagram.</li>
<li>The <strong>offset</strong> indicates where each one goes, measured in <strong>8-byte units</strong> (that's why fragments, except the last, have sizes that are multiples of 8).</li>
<li>The <strong>more-fragments</strong> flag is 1 on all of them <strong>except the last</strong>: that's how the destination knows it's done.</li>
</ul>
<span class="tip"><strong>Reassembly happens ONLY at the destination host</strong>, never at intermediate routers. Why? Because of the principle of <strong>keeping complexity at the edges</strong>: if each router had to reassemble, it would have to <strong>wait for and store all the fragments</strong> (which may also reach it by different paths), which would be very slow and require state. This way the router does the minimum and moves on.</span>
<span class="warn">The ugly consequence: if <strong>a single fragment is missing</strong>, the destination <strong>discards the ENTIRE datagram</strong>. The other fragments that did arrive are thrown away. And IP doesn't retransmit individual fragments. That's why fragmentation is <strong>expensive and fragile</strong>, and is avoided where possible.</span>
<p><strong>IPv6 removed it from routers</strong>: if a datagram doesn't fit into the next link, the router <strong>drops</strong> it and sends an <strong>ICMPv6 "Packet Too Big"</strong>; it's <strong>the source</strong> that must shrink it (<strong>Path MTU Discovery</strong>). Again the same philosophy: take work away from the network core and give it to the edges.</p>`,
    },
    {
      title: 'Addressing, CIDR, subnetting and LPM',
      widget: 'subnet-detail',
      html: `
<h4>The address identifies an INTERFACE, not a host</h4>
<p>IPv4 uses <strong>32 bits</strong>, and the nuance matters: the address identifies <strong>an interface</strong>. A <strong>router has several IPs</strong> (one per interface) because it is on several networks at once; and a host with WiFi and cable has <strong>two</strong>. It is not "the machine's address".</p>
<p>A <strong>subnet</strong> is a set of interfaces that <strong>can reach each other without going through a router</strong>. A trick to identify them in a diagram: <strong>remove the routers</strong> and each isolated "island" left is a subnet.</p>
<h4>CIDR</h4>
<p>The notation <code>a.b.c.d/x</code> says that the <strong>first x bits are the network part</strong> (the prefix) and the rest identifies the host within it. So:</p>
<ul>
<li>Total addresses in a /x: <span class="formula">2^(32−x)</span></li>
<li>Usable hosts: <span class="formula">2^(32−x) − 2</span>. <strong>Two</strong> are subtracted: the <strong>network</strong> address (all host bits 0) and the <strong>broadcast</strong> address (all 1s), which are reserved.</li>
</ul>
<p><strong>CIDR replaced the class A/B/C scheme</strong>, which was rigid and wasteful: if you needed 300 addresses, a class C (254) wasn't enough and a class B gave you <strong>65,534</strong>: tens of thousands were wasted. CIDR lets you choose <strong>exactly the right size</strong>.</p>
<p>And it enables the most important thing: <strong>route aggregation</strong>. An ISP with a <strong>/20</strong> block splits it internally into <strong>/23s</strong> among its customers, but <strong>announces ONE single /20 to the outside</strong>. The rest of the Internet stores <strong>one entry</strong> instead of eight. Without aggregation, BGP tables would be unmanageable.</p>
<h4>Longest Prefix Match</h4>
<p>If a destination IP matches <strong>several</strong> prefixes in the table, <strong>the longest</strong> one (the most specific) wins. That's what lets <strong>aggregation and exceptions coexist</strong>: the typical case is a customer who <strong>switched ISPs keeping their block</strong>. The old ISP keeps announcing the aggregated /20, the new one announces the customer's specific /23, and since the /23 is longer, <strong>it wins</strong> and traffic goes to the right place.</p>
<h4>A worked subnetting example</h4>
<p>Split <strong>192.168.1.0/24</strong> into <strong>4 subnets</strong>: <strong>2 more</strong> network bits are needed (2² = 4), so you go from /24 to <strong>/26</strong>. Each one has <strong>2⁶ = 64 addresses</strong>:</p>
<ul>
<li><code>192.168.1.0/26</code> → .0 network, .1–.62 hosts, .63 broadcast</li>
<li><code>192.168.1.64/26</code> · <code>192.168.1.128/26</code> · <code>192.168.1.192/26</code></li>
</ul>
<p><strong>62 usable hosts</strong> per subnet (64 − 2). And for <strong>point-to-point links</strong> between routers a <strong>/30</strong> is used: 4 addresses, <strong>2 usable</strong>. Exactly the two ends, no waste. (Although /31 is also used for that case today.)</p>
<h4>How they are allocated</h4>
<p>The chain is hierarchical: <strong>ICANN → RIRs</strong> (regional: <strong>LACNIC</strong> for Latin America, RIPE for Europe, ARIN for North America) <strong>→ ISPs → customers</strong>. That hierarchy is what makes geographic prefix aggregation possible.</p>
<p><strong>IPv4 exhaustion</strong> (the RIRs no longer have free blocks to hand out) is what pushed <strong>NAT</strong> as a patch and <strong>IPv6</strong> as the real solution.</p>`,
    },
    {
      title: 'NAT',
      widget: 'nat-detail',
      html: `
<p><strong>NAT</strong> (Network Address Translation) lets <strong>a whole private network</strong> go out to the Internet behind <strong>a single public IP</strong>. Inside, the <strong>private ranges</strong> are used, which <strong>are not routable</strong> on the Internet: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> and <code>192.168.0.0/16</code>.</p>
<h4>How it works</h4>
<p>The NAT router keeps a <strong>translation table</strong> with pairs <strong>(private IP:port ↔ public IP:port)</strong>:</p>
<ul>
<li><strong>On the way out</strong>: it replaces the private source IP with the router's <strong>public IP</strong>, and the source port with <strong>a new port of its choosing</strong>. It records the mapping in the table.</li>
<li><strong>On the way back</strong>: it looks at the reply's <strong>destination port</strong>, looks it up in the table and <strong>undoes</strong> the translation to deliver it to the right internal host.</li>
</ul>
<p><strong>The port is the key to everything</strong>: it's what lets dozens of internal hosts sharing the same public IP be told apart. That's why the 16-bit port number allows ~65,000 simultaneous connections. (Technically this is <strong>NAPT</strong> or <em>PAT</em>, which is the NAT we all use.)</p>
<h4>Advantages</h4>
<ul>
<li><strong>Saves IPv4 addresses</strong>: a whole home or company uses <strong>a single</strong> public IP. It's what stretched IPv4's life by two decades.</li>
<li><strong>You change ISPs without renumbering</strong>: internal IPs don't depend on the provider.</li>
<li><strong>Hides the internal topology</strong>, and as a bonus acts as a rudimentary firewall (nothing is visible from outside).</li>
</ul>
<h4>Objections (this is what's asked)</h4>
<ul>
<li><strong>It breaks the end-to-end model</strong>: from outside <strong>nobody can initiate a connection inwards</strong>. There's no table entry yet, so the NAT doesn't know whom to deliver it to. It breaks P2P, video calls and home servers. Patches: <strong>port forwarding</strong> (a fixed entry set by hand), <strong>UPnP</strong> (the app configures the mapping itself) and <strong>STUN/TURN</strong> (<em>NAT traversal</em>, what WebRTC and games use).</li>
<li><strong>It violates layer separation</strong>: a <strong>layer-3</strong> device is reading and rewriting <strong>ports, which belong to layer 4</strong> (and recomputing checksums of both). It's exactly what layering promised not to do.</li>
<li><strong>Ports are not "the network's"</strong>: conceptually they identify processes on a host; they aren't a resource a router should manage.</li>
</ul>
<span class="tip">The moral: <strong>NAT was a patch that became permanent</strong>. It worked so well for the IPv4 exhaustion problem that it took the urgency away from the real solution, and that's one of the reasons <strong>IPv6 took decades</strong> to deploy. It's the canonical example of a <strong>middlebox</strong> living in tension with the Internet's original design.</span>`,
    },
    {
      title: 'DHCP',
      widget: 'dhcp-detail',
      html: `
<p><strong>DHCP</strong> (Dynamic Host Configuration Protocol) gives a host, as soon as it connects, <strong>everything it needs to work on the network</strong>, without anyone configuring anything. It's the network layer's "<strong>plug and play</strong>". It runs over <strong>UDP</strong>, ports <strong>67 (server) and 68 (client)</strong>.</p>
<p><strong>What it hands out</strong>, and it's four things, not just the IP:</p>
<ul>
<li>The <strong>IP address</strong>, on loan for a set time (<strong>lease</strong>).</li>
<li>The <strong>subnet mask</strong>, without it the host doesn't know what is local and what isn't.</li>
<li>The IP of the <strong>default gateway</strong> (the first hop out).</li>
<li>The IP of the <strong>local DNS server</strong>.</li>
</ul>
<h4>DORA: the four messages</h4>
<ol>
<li><strong>DISCOVER</strong>: the client, which <strong>has no IP yet</strong>, sends a <strong>broadcast</strong> (source <code>0.0.0.0</code>, destination <code>255.255.255.255</code>) asking whether there's any DHCP server. It has to be broadcast precisely because it knows neither its own IP nor the server's.</li>
<li><strong>OFFER</strong>: one or more servers reply <strong>offering</strong> an IP with its lease and other parameters. It also goes as broadcast, because the client still has no address.</li>
<li><strong>REQUEST</strong>: the client <strong>picks one</strong> of the offers and formally requests it. This step exists because <strong>there may be several servers</strong>: the broadcast request tells the chosen one yes, and the others to release the IP they had reserved.</li>
<li><strong>ACK</strong>: the server confirms. Only then can the client use the address.</li>
</ol>
<h4>Lease, renewal and relay</h4>
<p>The IP is a <strong>loan with an expiry</strong>: if the device leaves without notice, the lease expires and the address <strong>goes back to the pool</strong> (that's why it works on networks with devices coming and going). To renew, the client sends a <strong>direct REQUEST</strong> to the server it already knows: it doesn't repeat the whole DORA.</p>
<p>And since the messages are <strong>broadcast</strong>, they don't cross routers. In large networks you don't put a DHCP server on each subnet: a <strong>relay agent</strong> on the router is used, which <strong>receives the local broadcast and forwards it as unicast</strong> to the central server.</p>
<span class="tip">Two oral-exam observations: <strong>(1)</strong> DHCP is an application-layer protocol (it uses UDP) but it <strong>configures the network layer</strong>. Another seam between layers, like ARP. <strong>(2)</strong> It's the <strong>first protocol that runs</strong> when you plug in a machine: without DHCP there's no IP, without IP there's no DNS, and without DNS there's no web. That's why it's the start of the integrator's "day in the life".</span>`,
    },
    {
      title: 'IPv6 and the transition',
      widget: 'cast-detail',
      html: `
<p>The original motivation was <strong>IPv4 exhaustion</strong>, but the opportunity was also taken to <strong>simplify the header</strong> with 20 years of experience behind it.</p>
<h4>Addresses</h4>
<p><strong>128 bits</strong>: about <strong>3.4×10³⁸</strong> addresses, the famous "one IP for every grain of sand on Earth". Three types:</p>
<ul>
<li><strong>Unicast</strong>: one specific interface.</li>
<li><strong>Multicast</strong>: a group: all members receive.</li>
<li><strong>Anycast</strong>: the same address in <strong>several places</strong>; routing delivers to the <strong>closest</strong>. It's what DNS root servers and CDNs use.</li>
</ul>
<span class="warn"><strong>There is no broadcast in IPv6.</strong> It's a deliberate decision: broadcast <strong>bothers ALL</strong> devices on the segment, even those not interested (they have to pass the frame up just to discard it). It's replaced by <strong>multicast to specific groups</strong>, which is more efficient. That's why <strong>ARP doesn't exist</strong> in IPv6 (its query is a broadcast): it's replaced by <strong>Neighbor Discovery</strong> over ICMPv6, using multicast.</span>
<h4>The header: a fixed 40 bytes</h4>
<p>It's <strong>longer</strong> than IPv4's (because of the 128-bit addresses) but <strong>much simpler</strong>, and above all of <strong>FIXED size</strong>, which allows faster processing in hardware. What was removed and why:</p>
<ul>
<li><strong>No fragmentation at routers</strong>: the source does it, warned by <em>Packet Too Big</em>. It takes work and state away from the core.</li>
<li><strong>No checksum</strong>: for two reasons: it was <strong>redundant</strong> (the link already has a CRC and transport has its checksum) and it was <strong>expensive</strong>, because it had to be <strong>recomputed at EVERY router</strong> when the TTL changed. Removing it speeds up forwarding.</li>
<li><strong>No options field</strong> in the base header: what used to be <em>options</em> now goes into chained <strong>extension headers</strong>, which intermediate routers <strong>can ignore</strong>. The base header stays predictable.</li>
</ul>
<p>What was added or renamed: the <strong>flow label</strong> (tagging packets of the same flow to treat them alike, without opening layer 4), and the <strong>TTL</strong> was renamed <strong>hop limit</strong>. A more honest name, since it always counted hops, not time.</p>
<h4>The transition</h4>
<p><strong>There's no "flag day"</strong>: it's impossible to switch the Internet off on a Tuesday and back on in IPv6. Coexistence is handled with:</p>
<ul>
<li><strong>Dual-stack</strong>: devices that speak <strong>both protocols</strong> and choose depending on whom they talk to.</li>
<li><strong>Tunneling</strong>: the main mechanism: when two IPv6 islands are separated by a zone that only understands IPv4, the <strong>whole IPv6 datagram travels as the PAYLOAD of an IPv4 datagram</strong> between the dual-stack routers at the edges. The IPv4 routers in between see a normal IPv4 packet and are none the wiser about what it carries.</li>
</ul>
<span class="tip"><strong>The design moral</strong>, the best conclusion of the chapter: changing the <strong>network layer</strong> requires updating <strong>every router in the world</strong> → it takes <strong>decades</strong> (IPv6 has been at it ~25 years and isn't done). Changing the <strong>application layer</strong> means updating a program → it takes <strong>months</strong>. Compare IPv6's 25 years with how fast <strong>QUIC</strong> was deployed, and you understand why QUIC chose to build on UDP instead of asking for a new protocol. <strong>The lower in the stack, the harder to change.</strong></span>`,
    },
    {
      title: 'Generalized forwarding: match + action',
      html: `
<p>Traditional forwarding only looks at the destination IP. The generalization (<strong>OpenFlow</strong>): flow tables with a <strong>match</strong> on any L2/L3/L4 field (with wildcards) + <strong>counters</strong> + <strong>actions</strong>: forward, drop, modify-field, or send to the controller.</p>
<p>The powerful part: with the same table you implement different devices:</p>
<ul>
<li><strong>Router</strong>: match destination IP prefix → forward.</li>
<li><strong>Switch</strong>: match destination MAC → forward.</li>
<li><strong>Firewall</strong>: match 4-tuple → forward or <strong>drop</strong>.</li>
<li><strong>NAT</strong>: match + <strong>modify-field</strong> + forward.</li>
</ul>
<p>They stop being different boxes: they're <strong>the same box with different rules</strong>, installed by the SDN controller. The chapter's image: the Internet is an <strong>hourglass</strong> whose narrow waist is IP. A thousand apps above, a thousand technologies below, everyone goes through the middle; <strong>middleboxes</strong> (NAT, firewalls, caches, load balancers) live in tension with that waist.</p>`,
    },
  ],
};
