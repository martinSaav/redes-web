import { Section } from '../content';

export const RED_CONTROL: Section = {
  slug: 'red-control',
  title: 'Network Layer: Control Plane',
  short: 'Net · Control',
  icon: '🧭',
  color: '#818cf8',
  layerTag: 'Block 4 · Ch. 5',
  tagline: 'Dijkstra, Bellman-Ford, OSPF, BGP, ICMP and SDN.',
  topics: [
    {
      title: 'Link-State (Dijkstra) vs Distance-Vector (Bellman-Ford)',
      widget: 'dijkstra-detail',
      html: `
<p>The <strong>two families</strong> of routing algorithms. The underlying difference is <strong>how much information each router has</strong>: in link-state, <em>everyone knows everything</em>; in distance-vector, <em>each one only knows what its neighbors tell it</em>.</p>
<h4>Link-State (Dijkstra)</h4>
<p>Each router <strong>broadcasts the state of ITS links to the WHOLE network</strong> (by flooding). With that, <strong>everyone ends up knowing the complete topology</strong> (the same map) and each one runs <strong>Dijkstra locally</strong> to compute its shortest paths. It's a <strong>global algorithm with local computation</strong>: the information is shared, the computation isn't.</p>
<p><strong>How Dijkstra works</strong>, in two repeated steps: take the not-yet-processed node with the <strong>lowest tentative cost</strong> and make it final; then <strong>relax its neighbors</strong> (if reaching them through it is cheaper, update their tentative cost). Complexity <strong>O(n²)</strong> with the direct implementation (O(n log n) with a priority queue).</p>
<span class="warn"><strong>Link-state's pathology: route oscillation.</strong> If link costs depend on <strong>load</strong>, a vicious cycle appears: everyone sees a link is lightly loaded, everyone moves there, that link saturates, everyone flees to the next one… and routes <strong>oscillate indefinitely</strong>. It's a <strong>feedback</strong> problem: the algorithm reacts to a metric it changes itself. Mitigations: costs that do <strong>not</strong> depend on load, or desynchronizing when each router recomputes.</span>
<h4>Distance-Vector (Bellman-Ford)</h4>
<p>Each router knows <strong>ONLY its direct neighbors</strong> and the distance vector they report. With that it updates its estimates:</p>
<p><span class="formula">d_x(y) = min_v ( c(x,v) + d_v(y) )</span></p>
<p>which reads: "my cost to <em>y</em> is the minimum, trying each neighbor <em>v</em>, of <em>(what it costs me to reach v)</em> + <em>(what v says it costs to reach y)</em>". If the result <strong>changes</strong>, for better or worse, it updates and <strong>tells its neighbors</strong>.</p>
<p>The three properties that define it: it is <strong>iterative</strong> (repeated until nobody changes anything), <strong>asynchronous</strong> (nobody waits for anybody, there's no common clock) and <strong>distributed</strong> (no node has the full picture). <strong>No router knows the topology</strong>: it only knows, for each destination, how much it costs and which neighbor to go out through.</p>
<h4>"Good news travels fast; bad news, slowly"</h4>
<p>The phrase sums up DV's asymmetric behavior. If a link <strong>improves</strong>, the news spreads in a few exchanges. If a link <strong>goes down</strong>, <strong>count-to-infinity</strong> may start: a loop in which two routers each believe the other is the path to an unreachable destination and costs go up <strong>one by one</strong>, very slowly, until it's considered infinite.</p>
<p>The classic mitigation is <strong>poisoned reverse</strong>: "if I route to <em>x</em> through you, I tell you my distance to <em>x</em> is <strong>∞</strong>", so the neighbor will never try to send me traffic back. <strong>It solves 2-node loops, but NOT those of 3 or more</strong> (it's in the next topic's diagram).</p>
<h4>The comparison (this is what's asked)</h4>
<ul>
<li><strong>Messages</strong>: LS sends <strong>more</strong> (a network-wide flood for each link change) · DV sends <strong>fewer</strong> and <strong>only to neighbors</strong>, but may need many rounds.</li>
<li><strong>Convergence speed</strong>: LS converges <strong>quickly and predictably</strong> · DV may converge <strong>very slowly</strong> (count-to-infinity).</li>
<li><strong>Robustness to failures</strong>: the most important difference: in <strong>LS</strong>, if a router <strong>computes wrongly</strong>, <strong>it only ruins its own table</strong>, because each one computes on its own over the shared map. If it <strong>advertises a false cost</strong> for one of its links, that does reach everyone, but it can only lie about <strong>its own links</strong>. In <strong>DV</strong> it can advertise a false path to <strong>any destination</strong>, and the error <strong>PROPAGATES</strong>: what one router reports wrongly is used by its neighbors to compute, and they pass it on to theirs.</li>
<li><strong>Memory</strong>: LS stores <strong>the whole topology</strong> · DV only its vector and its neighbors'.</li>
</ul>
<p>In practice: <strong>OSPF is link-state</strong> and <strong>RIP is distance-vector</strong>. <strong>BGP</strong> is a DV variant (path-vector: instead of a distance, it reports the <strong>full path</strong> of ASes, which lets it detect loops instantly instead of suffering count-to-infinity).</p>`,
    },
    {
      title: 'Distance-Vector: converging from scratch (Bellman-Ford)',
      widget: 'dvconv-detail',
      html: `
<p>This is <strong>Kurose's classic example (Fig. 5.6)</strong>. There's a network of 3 routers (<strong>x</strong>, <strong>y</strong>, <strong>z</strong>) joined by links, each with a <strong>cost</strong>: c(x,y)=2, c(y,z)=1, c(x,z)=7. Each router's goal is to discover the <strong>cheapest path</strong> to all the others; but at the start it <strong>only knows its direct neighbors</strong> and estimates the rest with that little information.</p>

<p><strong>What is a "distance vector"?</strong> It's the row of costs a router estimates to each destination. x's is written <span class="formula">D<sub>x</sub> = [ D<sub>x</sub>(x), D<sub>x</sub>(y), D<sub>x</sub>(z) ]</span>, where <strong>D<sub>x</sub>(z)</strong> reads "the best cost x currently believes it takes to reach z". Each router has its own vector: it's its row in the diagram.</p>

<p class="reading"><strong>How to read each table in the diagram:</strong></p>
<ul>
<li>There's <strong>one table per router</strong> (one for x, one for y, one for z): it represents what <em>that</em> router believes it knows right now.</li>
<li>The <code>to →</code> row lists the <strong>destinations</strong> (x, y, z). The <code>cost</code> row is the minimum cost it currently estimates to each destination.</li>
<li><strong>0</strong> is the cost to itself; <strong>∞</strong> means "I don't know how to get there yet".</li>
<li>A cell <strong style="color:var(--st-act-fg)">highlighted in blue</strong> is a value that <strong>changed (improved) in that round</strong>. The blue dot traveling along the links is a router sending its vector to its neighbors.</li>
</ul>

<p><strong>How it progresses (Bellman-Ford):</strong> in each round, each router receives its neighbors' vectors and recomputes each destination with <span class="formula">D<sub>v</sub>(dest) = min<sub>w</sub> [ c(v,w) + D<sub>w</sub>(dest) ]</span>: that is, "the minimum, trying each neighbor <em>w</em>, of <em>(what it costs me to reach w)</em> + <em>(what w says it costs to reach the destination)</em>". If the result <strong>changes</strong>, for better or worse, it updates it and notifies its neighbors again. It's <strong>iterative, asynchronous and distributed</strong>, and it <strong>converges</strong> when a whole round changes no cell. It's the engine of <strong>RIP</strong>.</p>

<p>Look at the star case: x believes reaching z costs it <strong>7</strong> (its direct link). But when y tells it that <em>it</em> reaches z for only <strong>1</strong>, x discovers the shortcut x→y→z = 2+1 = <strong>3</strong>, which is &lt; 7 and so overwrites the 7. That, in one cell, is the whole idea of distance-vector.</p>`,
    },
    {
      title: 'Distance-Vector: when a link fails (count-to-infinity)',
      widget: 'dv-detail',
      html: `
<p><strong>"Good news travels fast; bad news, slowly."</strong> If a link <strong>improves</strong>, the news spreads in a few exchanges: someone discovers a cheaper path, tells the others, and in one or two rounds everyone knows. But if a link <strong>goes down</strong>, <strong>count-to-infinity</strong> may start.</p>
<h4>Why it happens</h4>
<p>The root of the problem is that in distance-vector <strong>a router knows the COST but not the PATH</strong>. When <em>y</em> tells <em>x</em> "I reach <em>z</em> with cost 5", <em>x</em> <strong>has no way of knowing whether that path goes through itself</strong>.</p>
<p>So when the link to <em>z</em> goes down:</p>
<ol>
<li><em>x</em> loses its direct route, but sees that <strong>its neighbor <em>y</em> claims to have a route to <em>z</em></strong>, without knowing that <strong>that route went through <em>x</em> itself</strong>.</li>
<li><em>x</em> adopts it and announces a slightly higher cost.</li>
<li><em>y</em> sees <em>x</em>'s announcement, updates <strong>its</strong> cost upwards, and reports it to <em>x</em>.</li>
<li>The two keep passing the ball back and forth, <strong>going up one at a time</strong>, in a kind of routing loop that resolves <strong>very slowly</strong>.</li>
</ol>
<p>It's called "count to infinity" because, without a cap, it would keep incrementing forever. The practical solution is to <strong>define a value that means "infinity"</strong>: in <strong>RIP it's 16</strong>, and that's why RIP can't have paths longer than 15 hops: the cap exists so the count <strong>ends quickly</strong>.</p>
<h4>The mitigations</h4>
<ul>
<li><strong>Split horizon</strong>: don't announce a route to the neighbor <strong>through which</strong> you reach that destination.</li>
<li><strong>Poisoned reverse</strong>: a stronger version: if I route to <em>x</em> <strong>through you</strong>, I explicitly announce to you that <strong>my distance to <em>x</em> is ∞</strong>. That way the neighbor <strong>will never</strong> try to send me traffic back toward that destination.</li>
</ul>
<span class="warn"><strong>The limit that is asked</strong>: poisoned reverse <strong>solves 2-node loops</strong>, but <strong>NOT those of 3 or more</strong>. With three routers, the "poisoning" can't cover all combinations: there is always an indirect path through which the false information circulates again. <strong>Count-to-infinity is a structural problem of distance-vector</strong>, not a bug that can be fully patched.</span>
<p><strong>How the others solve it</strong>: <strong>link-state</strong> (OSPF) simply doesn't have it, because each router knows the <strong>complete topology</strong> and sees where each path goes. And <strong>BGP</strong> avoids it because it's <strong>path-vector</strong>: it announces the <strong>full AS-PATH</strong>, so an AS that sees <strong>its own ASN</strong> in the path knows instantly it would be a loop and <strong>discards the route</strong>. That's exactly the information DV lacks.</p>`,
    },
    {
      title: 'Autonomous Systems: intra vs inter',
      html: `
<p>Everything seen so far (Dijkstra, Bellman-Ford) assumes a <strong>flat</strong> network: all routers running the same algorithm and knowing each other. On the Internet that <strong>is impossible</strong>, for <strong>two different reasons</strong> worth naming separately:</p>
<ul>
<li><strong>Scale</strong>: there are <em>hundreds of millions</em> of routers. No link-state could flood such a topology, no table could store it and no Dijkstra could compute it. Besides, routing traffic alone would <strong>choke</strong> the links.</li>
<li><strong>Administrative autonomy</strong>: each organization wants to <strong>control its own network</strong>, decide its metrics, and above all <strong>not publish its internal topology</strong> nor let a third party decide how routing works inside it.</li>
</ul>
<p>The solution is <strong>hierarchy</strong>: the Internet is organized into <strong>Autonomous Systems (AS)</strong>. Sets of routers under <strong>the same technical administration</strong>, identified by a globally unique number (<strong>ASN</strong>) assigned by the regional registries, just like IPs. An ISP, a large university or Google are each one or several ASes.</p>
<p>And with that the routing problem <strong>splits in two</strong>, with protocols of completely different nature:</p>
<ul>
<li><strong>Intra-AS (IGP)</strong>: how routing works <strong>inside</strong> an AS. The goal is <strong>purely technical</strong>: minimize cost, optimize performance. Since there's a single owner, everyone can be trusted and the full topology shared. Protocols: <strong>OSPF</strong>, RIP, IS-IS.</li>
<li><strong>Inter-AS (EGP)</strong>: how routing works <strong>between</strong> ASes. Here the goal <strong>is not the shortest path</strong>: <strong>policy and money</strong> rule (who pays transit to whom, who has a peering agreement with whom). And you have to assume the other AS <strong>is not trustworthy</strong> and won't show you its insides. The protocol, unique and de facto: <strong>BGP</strong>.</li>
</ul>
<span class="tip">The phrase that sums it all up: <strong>inside you optimize performance, outside you optimize policy</strong>. That's why OSPF chooses by cost and BGP chooses by local-preference before AS-PATH length. And that's why an AS <strong>announces routes, not its topology</strong>: it tells the neighbor "you can get there this way", not "this is how I'm built inside".</span>`,
    },
    {
      title: 'OSPF (link-state): LSAs and the area hierarchy',
      widget: 'ospf-detail',
      html: `
<p><strong>OSPF</strong> is the <strong>link-state</strong> IGP: each router broadcasts its links in an <strong>LSA</strong> by <strong>reliable flooding</strong> to the whole area, and runs <strong>Dijkstra</strong> over the complete map. Configurable costs (1 everywhere = minimum hops; or inversely proportional to bandwidth).</p>
<p><strong>OSPF's table is the LSDB (Link-State Database)</strong>: the panel in the diagram. Unlike RIP (which exchanges <em>already-computed distances</em>), OSPF exchanges <strong>the raw map</strong>: each <strong>LSA</strong> is a row saying "router X is connected to these neighbors with these costs". Flooding makes <strong>all 6 routers end up with the SAME LSDB</strong>. Only then does each one run <strong>Dijkstra</strong> locally over that map and build <em>its</em> forwarding table (destination → next hop). The full pipeline is: <span class="formula">LSA → flooding → identical LSDB everywhere → Dijkstra → forwarding table</span>.</p>
<span class="tip">That's why in OSPF a router that <strong>computes wrongly</strong> only ruins its own table (each one computes alone, with the shared map), whereas in RIP/DV that error <strong>propagates</strong> through the vectors. Careful: if it <strong>advertises a false cost</strong> for its links, flooding takes it to everyone and they all compute with it. OSPF's price: it sends more messages and stores more state (the whole LSDB).</span>
<p>Industrial extras: LSA <strong>authentication</strong> (so a rogue router can't inject routes), <strong>ECMP</strong> (equal-cost paths shared) and an <strong>area hierarchy</strong>: areas that run their own link-state, interconnected by a <strong>backbone (area 0)</strong> through <em>area border routers</em>. That way flooding and computation stay contained per area and OSPF scales to huge ASes.</p>`,
    },
    {
      title: 'RIP (distance-vector): the routing table',
      widget: 'rip-detail',
      html: `
<p><strong>RIP</strong> is the historical <strong>distance-vector</strong> IGP: one of the Internet's first routing protocols, and today mostly a case study.</p>
<h4>The metric: hops</h4>
<p>RIP measures cost in <strong>number of hops</strong>: each link is worth <strong>1</strong>, regardless of its speed. That makes it <strong>very simple</strong> but also <strong>crude</strong>: a 2-hop path over 1 Mbps links beats a 3-hop path over 10 Gbps fiber. It doesn't distinguish quality, only quantity.</p>
<p>The maximum is <strong>15 hops</strong>, and <strong>16 means infinity</strong> (unreachable destination). That cap serves <strong>two purposes at once</strong>: it puts a ceiling on <strong>count-to-infinity</strong> (the count stops at 16 instead of going on forever) and, as a side effect, it <strong>limits RIP to small networks</strong>: if your network has paths longer than 15 hops, RIP simply won't do.</p>
<h4>How it works</h4>
<ul>
<li>Neighbors exchange their <strong>distance vectors</strong> every <strong>~30 seconds</strong> (the <em>RIP advertisements</em>), and also on changes.</li>
<li>Each advertisement lists up to 25 destination subnets with their distance.</li>
<li>On receiving a vector, the router <strong>adds 1</strong> (the hop to that neighbor) and keeps the best option for each destination.</li>
<li>If a neighbor <strong>stops advertising for ~180 s</strong>, it's considered down and its routes are marked unreachable.</li>
</ul>
<p>Its <strong>routing table</strong> has the format shown in the diagram: <strong>(destination subnet, next router, number of hops)</strong>. Notice the router <strong>doesn't store the full path</strong>: only <em>whom to hand it to</em> and <em>how much it costs</em>: that's exactly the essence of distance-vector, and the reason for all its loop problems.</p>
<p>A curious detail: RIP is implemented as an <strong>application-level process</strong> (<em>routed</em>) running over <strong>UDP port 520</strong>. A routing protocol traveling on top of the transport it makes possible.</p>
<span class="tip"><strong>RIP vs OSPF</strong>, the closing comparison: RIP is <strong>distance-vector</strong>, <strong>hop</strong> metric, converges <strong>slowly</strong>, a cap of 15 and <strong>trivial configuration</strong>. OSPF is <strong>link-state</strong>, with <strong>configurable costs</strong>, converges <strong>quickly</strong>, scales with <strong>areas</strong> and brings authentication and ECMP. That's why today RIP is more of a <strong>museum piece and teaching tool</strong> than a real design choice, but it's the cleanest example of distance-vector at work.</span>`,
    },
    {
      title: 'BGP: the glue of the Internet',
      widget: 'bgp-detail',
      html: `
<p>The de facto inter-AS protocol, over <strong>TCP/179</strong>. <strong>eBGP</strong> (between ASes) learns external prefixes; <strong>iBGP</strong> (inside the AS) distributes them. It announces <strong>prefixes with attributes</strong>:</p>
<ul>
<li><strong>AS-PATH</strong>: the list of ASes traversed. Detects loops (is my ASN already there? discard) and a coarse metric.</li>
<li><strong>NEXT-HOP</strong>: the IP of the entry into the first AS on the path. The anchor with intra-AS routing.</li>
</ul>
<p><strong>Route selection (the order is asked)</strong>: 1) <strong>local preference</strong> (the administrator's policy: overrides everything), 2) <strong>shortest AS-PATH</strong>, 3) <strong>hot-potato</strong> (closest NEXT-HOP according to MY IGP: "get the packet off your hands right away"), 4) tie-break by identifiers.</p>
<p class="reading"><strong>How to read the diagram's route table</strong>: these are the candidate routes AS1 has to 138.16/16, one per row:</p>
<ul>
<li><strong>via</strong>: through which <em>neighbor AS</em> the route goes (AS2 or AS3). It's the first ASN in the AS-PATH.</li>
<li><strong>AS-PATH</strong>: the sequence of ASes to the destination. Here both routes are 2 ASes long → <strong>they tie</strong>, and that's why the decision falls to hot-potato.</li>
<li><strong>egress</strong>: the <em>exit router of MY own AS</em> (1a or 1b). The point where the packet leaves AS1 toward that neighbor. "Egress" = exit point.</li>
<li><strong>IGP</strong>: the <em>intra-domain cost</em> (computed by my own <strong>IGP</strong>: OSPF/RIP) to get from the host to that egress router. It's exactly what hot-potato looks at: <strong>the egress with the lowest IGP wins</strong> (1b, cost 4, versus 1a with 10).</li>
</ul>
<span class="tip"><strong>IGP</strong> = <em>Interior Gateway Protocol</em>, the routing protocol <em>inside</em> the AS (OSPF, RIP). As a column, "IGP" is short for "cost according to the IGP". Don't confuse it with BGP, which is the protocol <em>between</em> ASes (EGP).</span>
<p><strong>Commercial policies</strong>: customer-provider relationships (transit is paid) or peers (free between each other). Rule: an AS announces to providers/peers <strong>only its customers' routes</strong>: never routes from one provider to another (that would be free transit). Consequence: sometimes the short physical path isn't used because commercially it doesn't exist.</p>
<p><strong>IP anycast</strong>: the same IP announced from many points; BGP takes you to the "closest". That's how DNS root servers and CDNs work.</p>`,
    },
    {
      title: 'BGP: prefix propagation and AS-PATH',
      widget: 'bgppropag-detail',
      html: `
<p>How a prefix <strong>propagates</strong> across the Internet. The mechanics are simple and everything revolves around one attribute: the <strong>AS-PATH</strong>.</p>
<h4>The AS-PATH grows at each border</h4>
<p>The AS that <strong>owns</strong> the prefix announces it to its neighbors. At each border (<strong>eBGP</strong>), the AS that <strong>re-announces</strong> the route <strong>prepends its own ASN</strong> to the AS-PATH. So the path keeps growing: <code>[AS4]</code> → <code>[AS3 AS4]</code> → <code>[AS2 AS3 AS4]</code>. Read left to right, the AS-PATH is <strong>the complete list of ASes the announcement went through</strong>, from the nearest to the origin.</p>
<span class="warn">Keep the two directions apart, they get mixed up: <strong>announcements</strong> travel <em>from</em> the prefix owner <em>to</em> the rest; <strong>traffic</strong> then travels <strong>the opposite way</strong>, following the path the announcements left marked. Announcing a prefix means saying "<strong>this is the way to reach me</strong>".</span>
<h4>What the AS-PATH is for</h4>
<ul>
<li><strong>Loop detection</strong>: its main function. If an AS receives a route and <strong>sees its own ASN</strong> in the path, it knows accepting it would create a loop and <strong>discards it instantly</strong>. This is what makes BGP a <strong>path-vector</strong> and not a plain distance-vector: since it knows <em>the full path</em> and not just a distance, <strong>it doesn't suffer count-to-infinity</strong>. IP's TTL is still needed: while BGP converges there can be short-lived loops.</li>
<li><strong>Tie-break metric</strong>: fewer ASes ≈ better, though it's a <strong>coarse</strong> measure: an AS may be a small university or a continental carrier, and in the AS-PATH both <strong>count as 1</strong>. That's why the shortest AS-PATH <strong>doesn't mean the physically shortest or fastest path</strong>.</li>
</ul>
<p>In fact, an AS can do <strong>AS-PATH prepending</strong>: repeat its own ASN several times so its route <strong>looks longer</strong> and thus <strong>discourage</strong> incoming traffic over that link. It's traffic engineering done by "lying" about the metric.</p>
<h4>The route selection order</h4>
<p>When an AS receives <strong>several routes to the same prefix</strong>, it decides in this order (and it's asked this way):</p>
<ol>
<li><strong>Highest local-preference</strong>: the administrator's <strong>policy</strong>. <strong>It overrides everything else</strong>: this is where "I'd rather send through my customer than through my provider, because it charges me" is encoded.</li>
<li><strong>Shortest AS-PATH</strong>: only if they tie on policy.</li>
<li><strong>Hot-potato</strong>: the <strong>closest NEXT-HOP according to MY own IGP</strong>: get the packet out of my network as soon as possible.</li>
<li><strong>Tie-break by identifiers</strong> (lowest router-id).</li>
</ol>
<span class="tip">Having <strong>local-preference FIRST</strong> is BGP's central idea: <strong>policy rules over efficiency</strong>. BGP doesn't look for the shortest path: it looks for the path that is <strong>commercially convenient</strong>. The rest of the algorithm only runs when policy wasn't enough to decide.</span>`,
    },
    {
      title: 'ICMP and traceroute',
      widget: 'traceroute-detail',
      html: `
<p><strong>ICMP</strong> is the network layer's <strong>control and error-reporting</strong> protocol. IP is <em>best-effort</em> and silently drops packets; ICMP is the mechanism for someone to <strong>report that something went wrong</strong>.</p>
<p><strong>Where it lives</strong>: the tricky question: ICMP messages travel <strong>INSIDE IP datagrams</strong> (<em>protocol</em> field = <strong>1</strong>), so <em>architecturally</em> they ride on top of IP as if they were payload… but <strong>functionally they are part of the network layer</strong>, not the application layer. It's usually described as being "just above IP but belonging to layer 3".</p>
<p>Each message carries a <strong>type</strong> and a <strong>code</strong>, and (key) <strong>a copy of the IP header and the first 8 bytes of the datagram that caused the error</strong>, so the sender can identify <em>which</em> packet it's being told about.</p>
<h4>The messages to know</h4>
<ul>
<li><strong>Echo request / reply</strong> (types <strong>8 / 0</strong>): that's <code>ping</code>. It's the best-known pair among those that <strong>don't report an error</strong>: it's used to test reachability and measure RTT.</li>
<li><strong>Destination Unreachable</strong> (type <strong>3</strong>), with various <em>codes</em>: network unreachable, host unreachable, protocol unreachable and <strong>port unreachable</strong>. The last one is generated by <strong>the destination host</strong> when a <strong>UDP datagram arrives at a port with no process listening</strong>: exactly what traceroute exploits to know it reached the end.</li>
<li><strong>Time Exceeded</strong> (type <strong>11</strong>): sent by a <strong>router</strong> when the <strong>TTL reaches 0</strong>. It's the basis of traceroute.</li>
</ul>
<h4>How traceroute works</h4>
<p>It's an elegant trick on the TTL: a series of packets is sent with <strong>increasing TTL</strong>. The one with <strong>TTL=1</strong> dies at the <strong>first router</strong>, which returns a <strong>Time Exceeded</strong> revealing its IP. The one with <strong>TTL=2</strong> dies at the second, and so on. When the packet <strong>finally reaches the destination</strong>, there's no Time Exceeded any more: the destination answers <strong>Port Unreachable</strong> (because the packet was addressed to a high, odd UDP port, chosen precisely so that nobody is listening), and that's how traceroute knows it's done.</p>
<span class="warn">Why traceroute sometimes shows <strong>asterisks</strong>: many routers <strong>don't answer ICMP</strong> (by policy or rate-limiting), and many firewalls block it. A <code>* * *</code> <strong>doesn't mean</strong> the packet didn't go through there: it means that hop didn't want to answer. Same with <code>ping</code>: no answer doesn't prove the host is down.</span>
<p><strong>ICMPv6</strong> is quite a bit more than a replacement: besides error messages, it absorbs functions that were outside in IPv4. <strong>Neighbor Discovery</strong>, which <strong>replaces ARP</strong>, and <strong>Packet Too Big</strong>, needed because <strong>IPv6 doesn't fragment at routers</strong> and the source has to discover the path MTU (<em>Path MTU Discovery</em>).</p>`,
    },
    {
      title: 'SDN: the centralized control plane',
      widget: 'sdn-detail',
      html: `
<h4>The idea</h4>
<p>In traditional routing, each router <strong>computes alone</strong> and routers <strong>negotiate with each other</strong> (OSPF, BGP): control is <strong>distributed and embedded</strong> in each device. <strong>SDN</strong> inverts that: control logic <strong>moves out of the routers</strong> and is concentrated in a <strong>controller with a global view</strong>. The devices are reduced to <strong>"dumb boxes" that only do forwarding</strong> according to the rules installed on them.</p>
<p><strong>Careful with "centralized"</strong>: it's <strong>logically</strong> centralized but <strong>physically replicated</strong>: if it were a single machine it would be an unacceptable single point of failure.</p>
<p>The <strong>three motivations</strong>: simpler management (you configure <em>the network</em>, not device by device), being able to <strong>program</strong> behavior with software, and breaking away from each vendor's closed, proprietary devices.</p>
<h4>The three levels</h4>
<ul>
<li><strong>Southbound (OpenFlow)</strong>: the interface between the controller and the switches. <em>Switch to controller</em>: <strong>packet-in</strong> (something arrived that <strong>matched no rule</strong> → "what do I do with this?") and <strong>port-status</strong> (a link went down). <em>Controller to switch</em>: <strong>flow-mod</strong> ("install this rule in your table").</li>
<li><strong>State layer</strong>: the controller keeps the <strong>full picture</strong>: topology, link state, installed tables, traffic statistics. It's the "database" everything else reasons over.</li>
<li><strong>Northbound</strong>: the API the controller offers to <strong>network applications</strong>. And here's the conceptually powerful part: <strong>routing becomes an APP</strong>. Dijkstra stops being "what the router does" and becomes <strong>a program</strong> running on the API: just like a firewall, load-balancing or traffic-engineering app.</li>
</ul>
<h4>An end-to-end example</h4>
<ol>
<li>A <strong>link goes down</strong>.</li>
<li>The switch reports it with a <strong>port-status</strong>.</li>
<li>The controller <strong>updates its topology</strong>.</li>
<li>The <strong>routing app recomputes</strong> the paths with the full picture.</li>
<li>The controller sends <strong>flow-mods</strong> to the affected switches.</li>
</ol>
<p>What in the traditional model requires <strong>a thousand routers to flood LSAs and negotiate</strong> until they converge is done here by <strong>a program that already has all the information</strong>.</p>
<span class="tip">The connection with the rest of the chapter: SDN is the <strong>data plane / control plane separation taken to the extreme</strong>. The route computation that the routing processor did <em>inside</em> the router moves <strong>outside the box</strong>, to the controller. And <strong>generalized forwarding</strong> (match + action) is precisely the data model that lets the same box be a router, switch, firewall or NAT depending on the rules installed on it.</span>
<p><strong>In practice (TP2)</strong>: <strong>mininet</strong> emulates a complete network (hosts, OpenFlow switches and links) inside a single machine, and <strong>POX</strong> is an SDN controller written in Python. With the two you can program in one afternoon what would take hardware in a real network: the controller receives <em>packet-in</em>s from the emulated switches and installs rules with <em>flow-mod</em>, exactly the cycle in the diagram.</p>
<p>Real <strong>controllers</strong>: <strong>OpenDaylight</strong> and <strong>ONOS</strong>. <strong>The tensions</strong>, worth mentioning: the controller is a <strong>critical point</strong> (it must be replicated, and that brings consistency problems between replicas), the <strong>loop latency</strong> switch↔controller matters (which is why whatever can be handled is handled with pre-installed rules rather than asking each time), and at larger scale <strong>several controllers must be federated</strong>, which brings back, at another level, the distributed problem it was meant to avoid.</p>`,
    },
    {
      title: 'Network management: SNMP/MIB and NETCONF/YANG (§5.7)',
      html: `
<p>An organization's network has hundreds or thousands of devices, links and protocols interacting. <strong>Network management</strong> is everything that lets you <strong>monitor, test, poll, configure, analyze, evaluate and control</strong> those resources to meet performance and quality-of-service requirements at a reasonable cost.</p>
<h4>The components (Fig. 5.20)</h4>
<ul>
<li><strong>Managing server</strong>: an application, with humans in the loop, running in a network operations center (<strong>NOC</strong>). It collects, processes and analyzes the information, and everything is configured and controlled from there. It keeps its own copy of each device's data and of the network as a whole (for example, the topology).</li>
<li><strong>Managed device</strong>: router, switch, host, middlebox, modem… any device with configurable components and parameters.</li>
<li>The device's <strong>data</strong>, of three kinds:
<ul>
<li><strong>configuration</strong>: what the administrator sets by hand (an interface's IP, its speed);</li>
<li><strong>operational</strong>: what the device learns while running (the list of OSPF neighbors);</li>
<li><strong>statistics</strong>: counters and indicators (packets dropped on an interface, fan speed).</li>
</ul></li>
<li><strong>Agent</strong>: a process on the device that talks to the server and carries out local actions under its orders.</li>
<li><strong>Management protocol</strong>: the one running between the server and the agents. Note the subtlety the book points out: the protocol <strong>does not manage the network</strong> itself; it provides the tools for the administrator to manage it.</li>
</ul>
<h4>Three ways to manage</h4>
<ul>
<li><strong>CLI</strong>: direct commands on the device, via console, Telnet or SSH. They are vendor-specific, error-prone and hard to automate at scale. (Your home router's configuration web page is the friendly version of this, and it doesn't scale either.)</li>
<li><strong>SNMP/MIB</strong>: reading or modifying the device's <strong>MIB</strong> objects with <strong>SNMP</strong>. In practice it's used mostly for <strong>monitoring</strong>, and configuration ends up being done via CLI. Both manage devices <strong>one at a time</strong>.</li>
<li><strong>NETCONF/YANG</strong>: the modern approach, with a <strong>network-wide</strong> view and a focus on <strong>configuration</strong>: correctness constraints and <strong>atomic</strong> operations across several devices at once.</li>
</ul>
<h4>SNMP and the MIB</h4>
<p><strong>SNMPv3</strong> is an <strong>application-layer</strong> protocol that almost always runs over <strong>UDP</strong>. It's used in two ways: in <strong>request–response</strong> mode (the server reads or modifies MIB objects) and with <strong>traps</strong>, messages the agent sends <strong>on its own</strong> on an exceptional event (a link going down, a reboot, an authentication failure). The PDU types (Table 5.2):</p>
<ul>
<li><strong>GetRequest</strong>, <strong>GetNextRequest</strong> (walk a list or table), <strong>GetBulkRequest</strong> (a large block at once): server to agent, to read values.</li>
<li><strong>SetRequest</strong>: server to agent, to write values.</li>
<li><strong>InformRequest</strong>: from one managing server to another.</li>
<li><strong>Response</strong>: the reply to any of the requests.</li>
<li><strong>SNMPv2-Trap</strong>: agent to server, unrequested, and it needs no reply.</li>
</ul>
<p>Since it runs over UDP, the request or the reply may be lost. The <strong>Request ID</strong> field allows detecting it, but the standard <strong>doesn't define</strong> how to retransmit: it only asks the server to act "responsibly". SNMPv3 is basically SNMPv2 with <strong>security and administration</strong>; the lack of security in the earlier versions is the reason SNMP was used almost only for monitoring and hardly ever with SetRequest.</p>
<p>The <strong>MIB</strong> is the collection of <strong>objects</strong> describing a device's state: counters (IP datagrams dropped due to header errors), status (whether a device is working properly), protocol information. They are defined with the <strong>SMI</strong> language and grouped into <strong>MIB modules</strong>; there are more than 400 in RFCs plus each vendor's private ones. The book's example: <code>ipSystemStatsInDelivers</code>, a read-only 32-bit counter with the number of IP datagrams delivered to the layer above.</p>
<h4>NETCONF and YANG</h4>
<ul>
<li><strong>YANG</strong> is a <strong>data modeling language</strong>: it describes configuration and operational data, including constraints.</li>
<li><strong>NETCONF</strong> is the <strong>protocol</strong> that carries YANG-compatible actions and data. It uses <strong>RPC</strong> with <strong>XML</strong> messages, over a secure, connection-oriented session (<strong>TLS over TCP</strong>). A session: the server opens the connection, they exchange <code>&lt;hello&gt;</code> with their capabilities, <code>&lt;rpc&gt;</code>/<code>&lt;rpc-reply&gt;</code> pairs follow to read and modify configurations, the device may send <code>&lt;notification&gt;</code>s, and it ends with <code>&lt;close-session&gt;</code>.</li>
</ul>
<span class="tip">The comparison that is asked: <strong>SNMP</strong> runs over <strong>UDP</strong>, is good for <strong>monitoring</strong> and works <strong>device by device</strong>. <strong>NETCONF</strong> runs over <strong>TLS/TCP</strong>, targets <strong>configuration</strong> and offers <strong>atomic operations over several devices</strong>. And the connection with SDN: the centralized controller is, among other things, a modern way of doing network management (OpenDaylight speaks NETCONF/YANG).</span>`,
    },
  ],
};
