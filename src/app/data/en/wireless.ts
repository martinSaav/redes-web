import { Section } from '../content';

export const WIRELESS: Section = {
  slug: 'wireless',
  title: 'Wireless and Mobility',
  short: 'Wireless',
  icon: '📶',
  color: '#ec4899',
  layerTag: 'Block 6 · Ch. 7',
  tagline: '802.11 in depth: association, CSMA/CA, frames, mobility and cellular.',
  topics: [
    {
      title: 'The wireless medium is hostile',
      widget: 'medium-detail',
      html: `
<p>Cable is a docile medium; the air is not. The enemies:</p>
<ul>
<li><strong>Attenuation</strong>: the signal weakens with <strong>distance</strong> and obstacles (walls). <strong>Fading</strong> is that variable loss.</li>
<li><strong>Interference</strong> from other sources in the same band (other WiFi networks, Bluetooth, microwave ovens).</li>
<li><strong>Multipath</strong>: the signal <strong>bounces</strong> and arrives along several paths with <strong>different delays</strong> → the copies overlap out of phase and get in each other's way.</li>
<li>The <strong>SNR</strong> (signal-to-noise ratio) determines the <strong>BER</strong> (bit error probability). It's a trade-off: <strong>rate ↔ power/distance ↔ errors</strong>.</li>
</ul>
<p><strong>Adaptive modulation</strong> (what the diagram shows): with a high SNR the sender packs <strong>many bits per symbol</strong> (64-QAM, high rate); as the SNR drops it falls back to <strong>more robust, slower</strong> modulations (16-QAM, BPSK) to keep the BER from shooting up. Farther away ⇒ lower speed.</p>
<span class="warn">The central consequence: in wireless <strong>you can't do CSMA/CD</strong>. Your own (very strong) signal drowns out the other's, and because of the <strong>hidden terminal</strong> you may not even notice the collision. That's why WiFi AVOIDS (CA) + ACK instead of DETECTING (CD): you'll see it in the diagram further down.</span>`,
    },
    {
      title: 'CDMA: sharing the channel by codes',
      widget: 'cdma-detail',
      html: `
<p><strong>CDMA</strong> (Code Division Multiple Access) is a <strong>channel partitioning</strong> protocol, like TDMA and FDMA. But instead of dividing <em>time</em> or <em>frequency</em>, it divides the <strong>code space</strong>: everyone transmits <strong>at the same time and in the same band</strong>, and each sender uses a different code. It was widely used in cellular networks (3G) and wireless LANs.</p>
<h4>Encoding (eq. 7.1)</h4>
<p>Each data bit <strong>d<sub>i</sub></strong> (representing 0 as <strong>−1</strong>) is multiplied by a <strong>code of M ±1 values</strong>, the <em>chips</em>. The code changes much faster than the data: that's the <strong>chipping rate</strong>. In the book's example M = 8 and the code is (1, 1, 1, −1, 1, −1, −1, −1):</p>
<p><span class="formula">Z<sub>i,m</sub> = d<sub>i</sub> · c<sub>m</sub></span> &nbsp;: chip m of bit i.</p>
<h4>Decoding (eq. 7.2)</h4>
<p>The receiver multiplies what it receives by <strong>the same code</strong>, adds up the M products and divides by M: <span class="formula">d<sub>i</sub> = (1/M) · Σ<sub>m</sub> Z<sub>i,m</sub> · c<sub>m</sub></span>. Since c<sub>m</sub> · c<sub>m</sub> = 1 on every chip, the sum comes to exactly <strong>±M</strong> and the bit is recovered.</p>
<h4>Several senders at once (eq. 7.3)</h4>
<p>CDMA assumes interfering signals <strong>add up</strong> on the channel: if three send 1 and one sends −1 on the same chip, a 2 arrives. The receiver applies the same formula to the <strong>sum</strong> <span class="formula">Z*<sub>i,m</sub> = Σ<sub>s</sub> Z<sup>s</sup><sub>i,m</sub></span>, using the code of the sender it cares about, and <strong>recovers only its data</strong>. The trick is that codes are chosen to be <strong>orthogonal</strong>: the product of two different codes sums to 0, so the other senders' contribution cancels out in the sum. It's like a party where each couple speaks a different language: you only understand the conversation in yours.</p>
<span class="warn">The two practical problems the book mentions: <strong>(1)</strong> codes must be chosen carefully so they're orthogonal; <strong>(2)</strong> the model assumes all senders' signals arrive with the <strong>same power</strong>, and in reality a nearby sender can drown out a distant one.</span>`,
    },
    {
      title: '802.11: architecture, channels and association with the AP',
      widget: 'assoc-detail',
      html: `
<p><strong>Infrastructure mode</strong> (the normal one): hosts associate with an <strong>AP</strong>, and the set <em>AP + associated hosts</em> is called a <strong>BSS</strong> (Basic Service Set). The <strong>SSID</strong> is the network's name; several APs can share an SSID to cover a building. In <strong>ad hoc mode</strong> there's no AP: hosts talk directly to each other.</p>
<p><strong>Channels</strong>: the <strong>2.4 GHz</strong> band is divided into 11 channels that <strong>overlap</strong> each other; that's why only <strong>1, 6 and 11</strong> are mutually <strong>non-overlapping</strong>: the trio used so that neighboring APs don't interfere. If two nearby APs use the same channel, their BSSs compete for the same medium.</p>
<p><strong>There are two ways to discover APs before associating</strong> (the diagram's toggle):</p>
<ul>
<li><strong>Passive scanning</strong>: the host <strong>just listens</strong> to the <strong>beacons</strong> each AP sends periodically (with its SSID and MAC). It transmits nothing → saves battery, but it's <strong>slower</strong> (you have to wait for the beacon on each channel).</li>
<li><strong>Active scanning</strong>: the host <strong>broadcasts a Probe Request</strong> and APs answer with a <strong>Probe Response</strong>. It discovers <strong>much faster</strong>, at the cost of battery and channel time.</li>
</ul>
<p>Then it picks the AP (typically the one with the <strong>strongest signal</strong>, the criterion is set by the OS, not the standard), sends an <strong>Association Request</strong> and receives an <strong>Association Response</strong>. Only then, already associated at layer 2, does it run <strong>DHCP</strong> to get an IP, mask, gateway and DNS.</p>
<span class="tip">The full sequence for the oral exam: <strong>scanning → (WPA2/WPA3 authentication) → association → DHCP</strong>. Associating is layer 2; having an IP is layer 3. They're two different things and are asked separately.</span>`,
    },
    {
      title: 'Hidden terminal: the invisible collision and RTS/CTS',
      widget: 'wifi-detail',
      html: `
<h4>Why CSMA/CD can't be done over the air</h4>
<p>There are <strong>two independent reasons</strong>, and it's worth stating them separately because that's how they're asked:</p>
<ol>
<li><strong>You can't listen while transmitting.</strong> The signal your own antenna emits is <strong>orders of magnitude stronger</strong> than the one reaching you from another station (power falls with the square of the distance). Your own transmission <strong>drowns out</strong> everything else: even if you wanted to detect the collision, you wouldn't hear it. A transceiver able to do that would be very expensive.</li>
<li><strong>The hidden terminal.</strong> Even if you could listen, <strong>the collision doesn't happen where you are</strong>: it happens <strong>at the receiver</strong>. And since radio range is limited, two senders may not hear each other and still spoil each other's signal at the AP.</li>
</ol>
<h4>The hidden terminal, concretely</h4>
<p><strong>A and C reach the AP, but NOT each other</strong> (neither is inside the other's coverage). Both listen to the channel, both find it free (and they're right, <em>from where they are</em>), both transmit, and the signals <strong>overlap at the AP</strong>. Both frames are lost and <strong>neither of them notices</strong>. <em>Carrier sense</em> fails because each one measures the channel <strong>at its own location</strong>, not at the receiver's.</p>
<span class="warn">There's also the <strong>reverse</strong> problem, the <strong>exposed terminal</strong>: a station hears someone else's transmission and <strong>stays quiet unnecessarily</strong>, even though its own destination was out of reach of that interference and it could have transmitted without bothering anyone. One causes <strong>undetected collisions</strong>; the other, <strong>wasted capacity</strong>.</span>
<h4>802.11's two answers</h4>
<ul>
<li><strong>An explicit layer-2 ACK for every frame.</strong> Since there's no collision detection, the <strong>absence of the ACK</strong> is <em>the only</em> sign that something went wrong. That's why WiFi confirms frame by frame, something Ethernet doesn't need to do.</li>
<li><strong>RTS/CTS</strong> (optional), which solves the hidden terminal with an elegant idea: <strong>have the AP announce the reservation</strong>, because the AP <strong>does reach everyone</strong>.
<ul>
<li>A sends a tiny <strong>RTS</strong> (Request To Send) asking for the channel for X time.</li>
<li>The AP answers <strong>CTS</strong> (Clear To Send), and <strong>C hears it too</strong>, even though it never heard A.</li>
<li>C sets its <strong>NAV</strong> (Network Allocation Vector): a counter saying "the channel is reserved until such time". While the NAV runs, C <strong>stays quiet</strong> even if its carrier says the channel is free.</li>
</ul>
</li>
</ul>
<p>The NAV is fed by the <strong>Duration</strong> field of the 802.11 frame (the one in the frame-format topic): it carries how long the transmission will last. It's called <strong>virtual carrier sensing</strong>, because it's a "busy channel" <strong>deduced from information</strong>, not measured from the signal.</p>
<span class="tip">RTS/CTS adds <strong>overhead</strong> (two extra control frames per send), which is why it's <strong>optional</strong> and only worth it for <strong>large frames</strong>: if an RTS collides you lose a few bytes, whereas if a whole data frame collided much more channel time would be lost. With small frames the cure costs more than the disease.</span>`,
    },
    {
      title: 'CSMA/CA over time: DIFS, frozen backoff and SIFS',
      widget: 'csmaca-detail',
      html: `
<p>The full protocol, with the timings that are asked:</p>
<ol>
<li><strong>Carrier sense</strong>: if the channel is <strong>idle</strong>, wait a <strong>DIFS</strong> and transmit straight away (step 4). If it is <strong>busy</strong>, wait (don't interrupt).</li>
<li>When it frees up, wait a <strong>DIFS</strong> with the channel idle.</li>
<li>Pick a <strong>random backoff</strong> and count it down one slot at a time. <strong>Even if the channel is free by now, you still wait</strong>: that randomness makes it <em>unlikely</em> that two stations that were both waiting start together.</li>
<li>On reaching <strong>0</strong>, transmit the <strong>whole</strong> frame (it can't abort: it doesn't detect collisions). If the ACK doesn't arrive, it goes back to the backoff with a larger window.</li>
<li>The receiver waits a <strong>SIFS</strong> and sends the <strong>ACK</strong>.</li>
</ol>
<span class="warn">👉 <strong>The two most-asked details.</strong><br>
<strong>(1) The backoff FREEZES, it doesn't restart.</strong> If someone takes the channel while you're counting, the counter <strong>is kept</strong> at the value it had and resumes after the next DIFS. In Ethernet (CSMA/CD) the wait <strong>keeps running</strong> even if the channel gets busy, and a new K is drawn only after <strong>another collision</strong>. Freezing it gives <strong>fairness</strong>: whoever already waited a long time doesn't go back to the end of the line.<br>
<strong>(2) SIFS &lt; DIFS, and that's on purpose.</strong> Since the ACK waits only a SIFS and anyone else has to wait a (longer) DIFS, <strong>the ACK always goes first</strong>: nobody can step on it. It's priority implemented with timing.</span>
<p>If the <strong>ACK doesn't arrive</strong>, a collision is assumed: the <strong>contention window is doubled</strong> (exponential backoff, just like Ethernet) and it retries.</p>`,
    },
    {
      title: 'The 802.11 frame: why it has 3 addresses (not 2)',
      widget: 'frame80211-detail',
      html: `
<p>A classic oral-exam question. Ethernet uses <strong>2 addresses</strong> (destination and source); 802.11 uses <strong>3</strong> in infrastructure mode. Why the extra one?</p>
<p>Because the <strong>AP is a bridge</strong> between two different media, and <em>two</em> questions must be answered at once: <strong>who picks up the frame now over the air</strong> and <strong>whom it's for on the other side of the AP</strong>:</p>
<ul>
<li><strong>Address 1</strong>: MAC of the <strong>immediate receiver</strong> over the radio (the AP, going up; the host, going down).</li>
<li><strong>Address 2</strong>: MAC of the <strong>transmitter</strong> over the radio. It's used to know <strong>whom to send the ACK to</strong>.</li>
<li><strong>Address 3</strong>: MAC of the <strong>other end</strong> (the LAN's router, or the real source). <strong>It's the one acting as glue</strong>: without it the AP wouldn't know whom to forward to on the wire, and going down the host would believe everything comes from the AP.</li>
<li><strong>Address 4</strong>: only in <strong>ad hoc</strong> / between APs of a distribution system. Not used in infrastructure mode.</li>
</ul>
<p>Other fields: <strong>Duration</strong> (how long the transmission will last, it's what feeds the others' <strong>NAV</strong>), <strong>Seq control</strong> (sequence number, to detect duplicates when retransmitting after a lost ACK) and <strong>CRC</strong>.</p>
<span class="tip">A fact to avoid confusion: people often say "the 802.11 frame has 4 addresses" because the <em>format</em> provides for them, but in the <strong>infrastructure mode you use every day there are 3</strong>.</span>`,
    },
    {
      title: 'Advanced 802.11: mobility within the subnet, rate adaptation and power saving',
      html: `
<h4>Mobility within the same subnet (§7.3.4)</h4>
<p>To cover a building, <strong>several BSSs are put in the same IP subnet</strong>, joined by a <strong>switch</strong> (not a router). When H1 moves away from AP1, it sees the signal weaken, scans, receives AP2's beacons (often with the <strong>same SSID</strong>), <strong>disassociates</strong> from AP1 and <strong>associates</strong> with AP2.</p>
<p>Since it's still on the same subnet, it <strong>keeps its IP and its TCP connections</strong>. If there were a <strong>router</strong> between the two BSSs, H1 would have to get a new IP, and that would <strong>break</strong> its connections: that case needs network-layer mobility (Mobile IP).</p>
<p><strong>The remaining problem is the switch</strong>: its learned table still says H1's MAC is on AP1's side, and it would keep sending the frames there. Switches are self-learning, but they weren't designed for users who move all the time. The solution (which the book calls "something of a hack") is for AP2, as soon as H1 associates, to send a <strong>broadcast Ethernet frame with H1's MAC as the source</strong>: the switch sees it and updates its table. The same works inside a <strong>VLAN</strong> spanning several buildings.</p>
<h4>Rate adaptation (§7.3.5)</h4>
<p>As you move away from the AP the SNR drops. If the modulation doesn't change, the <strong>BER</strong> becomes unacceptable and no frame gets through any more. That's why 802.11 implementations choose the modulation dynamically:</p>
<ul>
<li>If <strong>2 frames in a row go unACKed</strong> (an implicit sign of bit errors), it <strong>drops</strong> to the next lower rate.</li>
<li>If <strong>10 ACKs in a row</strong> are received, or a timer since the last drop expires, it <strong>goes up</strong> to the next rate.</li>
</ul>
<p>It's the <strong>same probing philosophy as TCP's congestion control</strong>: go up while all is well, go down when something fails. The standard doesn't fix the algorithm: it provides the mechanisms and each vendor implements its own variant.</p>
<h4>Power management</h4>
<ul>
<li>The node announces it's going to sleep by setting the <strong>power-management bit</strong> in a frame header to <strong>1</strong>.</li>
<li>The AP then <strong>sends it nothing</strong>: it <strong>buffers</strong> the frames that arrive for it.</li>
<li>The node sets a timer to <strong>wake up just before the next beacon</strong> (the AP sends one every ~100 ms). Waking up takes only ~250 μs.</li>
<li>The beacon carries the <strong>list of nodes with buffered frames</strong>. If the node isn't on the list, it goes back to sleep; if it is, it asks the AP for the frames with a <em>polling</em> message.</li>
</ul>
<p>Result: a node with nothing to send or receive can be <strong>asleep 99% of the time</strong>.</p>`,
    },
    {
      title: 'Bluetooth: personal area networks (piconets)',
      html: `
<p><strong>Bluetooth</strong> is the "cable replacement": keyboard, mouse, headphones, the car. Short range (tens of meters or less), low power and low cost. That's why they're called <strong>WPANs</strong> (wireless personal area networks) or <strong>piconets</strong>. They're small, but they use almost every link technique in the course: TDM, frequency division, random backoff, polling, error detection and ACK/NAK.</p>
<h4>The channel: TDM + frequency hopping</h4>
<ul>
<li>It operates in the unlicensed <strong>2.4 GHz ISM</strong> band, the same as microwave ovens, cordless phones and WiFi. It's designed with <strong>interference</strong> in mind.</li>
<li>Time is divided into <strong>625 μs slots</strong> (TDM). In each slot it transmits on one of <strong>79 channels</strong>, and the channel <strong>hops</strong> from slot to slot following a known pseudo-random sequence: <strong>FHSS</strong> (frequency-hopping spread spectrum). That way, another device interfering on one frequency only affects some slots.</li>
<li>Up to <strong>3 Mbps</strong>.</li>
</ul>
<h4>The piconet: master and clients</h4>
<p>It's an <strong>ad hoc</strong> network, with no AP. Up to <strong>8 active devices</strong>: one is the <strong>master</strong> and the rest are <strong>clients</strong>. The master rules everything: its clock defines the slots, it picks the hopping sequence, decides who joins, controls the clients' power and gives them permission to transmit by <strong>polling</strong>. There can also be up to <strong>255 "parked" devices</strong>, asleep to save energy, which can't communicate until the master activates them.</p>
<h4>How the network is set up</h4>
<ol>
<li><strong>Neighbor discovery</strong>: the master sends <strong>32 inquiry messages</strong>, each on a different frequency, and repeats the sequence up to 128 times. The client listens on one frequency; when it hears an inquiry it waits a random time between 0 and 0.3 s (so as not to collide with others, like Ethernet's backoff) and replies with its ID.</li>
<li><strong>Paging</strong>: the master invites the ones it wants to add, with messages addressed to each client (again on several frequencies, because the client doesn't know the hopping pattern yet). When the client answers, it's given the <strong>hopping pattern</strong>, <strong>clock synchronization</strong> and an active member address. It's the equivalent of associating with an AP in 802.11.</li>
</ol>`,
    },
    {
      title: 'Mobility management',
      widget: 'mobility-detail',
      html: `
<p>The problem: a device <strong>leaves its network</strong> but wants to keep receiving packets addressed to its usual address. The players:</p>
<ul>
<li><strong>Home network / home address</strong>: the mobile's network and <strong>permanent IP</strong>: the one the world knows and that never changes.</li>
<li><strong>Foreign network</strong>: the network it's visiting now.</li>
<li><strong>COA (care-of address)</strong>: the <strong>temporary IP</strong> it gets in the visited network. It says "where it is" right now.</li>
<li><strong>Home Agent</strong>: an entity in the home network that <strong>intercepts</strong> what arrives for the home address and forwards it. <strong>Foreign Agent</strong>: an entity in the visited network that receives and <strong>delivers</strong> to the mobile.</li>
</ul>
<p>Two strategies for getting the data there (see both in the diagram with the toggle):</p>
<ul>
<li><strong>Indirect routing</strong>: the correspondent writes to the home address; the <strong>Home Agent intercepts it and tunnels it</strong> (IP-in-IP encapsulation) to the COA. Transparent for the correspondent, but the reply goes back directly → an asymmetric route: the <strong>triangle routing problem</strong> (inefficient).</li>
<li><strong>Direct routing</strong>: the correspondent <strong>asks for the COA once</strong> and sends directly to the visited network. Optimal, but more complex, and the <strong>handoff</strong> has to be handled if the mobile moves to another foreign network.</li>
</ul>
<span class="tip"><strong>Mobile IP</strong> standardizes the agents, <strong>COA registration</strong> and <strong>tunneling</strong>. The book's analogy: you move and leave a <em>forwarding</em> order at the old post office to your new address (indirect); or you simply give your new address to whoever writes to you (direct).</span>
<h4>Mobile IP in concrete terms (§7.6.2)</h4>
<p>It was standardized more than 20 years ago (<strong>RFC 5944</strong> for IPv4; Mobile IPv6 applies the same principles) but <strong>was hardly ever deployed</strong>: real mobility was solved by cellular networks, and at home or at the office WiFi is enough. It's still studied because it implements the same principles. It has three pieces:</p>
<ul>
<li><strong>Agent discovery</strong>: the foreign agent <strong>advertises its services</strong> to the mobile arriving on its network. Giving it a care-of-address, registering it with its home agent and forwarding datagrams to it.</li>
<li><strong>Registration with the home agent</strong>: the mobile (or the foreign agent) <strong>registers and deregisters the COA</strong> with the home agent. That way the home agent always knows where it is.</li>
<li><strong>Indirect routing of datagrams</strong>: how the home agent forwards datagrams to the mobile, with <strong>tunneling</strong>, and how errors are handled.</li>
</ul>
<h4>Mobile IP vs 4G/5G (Table 7.3)</h4>
<p>The architecture is almost the same, with different names:</p>
<ul>
<li><strong>Home network / visited network</strong> ↔ home network / <strong>foreign</strong> network.</li>
<li>The permanent identifier: the <strong>IMSI</strong> in 4G ↔ the <strong>permanent IP</strong> (home address) in Mobile IP.</li>
<li>Who knows where the mobile is: the <strong>HSS</strong> ↔ the <strong>home agent</strong>.</li>
<li>Who serves it in the visited network: the <strong>MME</strong> ↔ the <strong>foreign agent</strong>.</li>
<li>Data plane: <strong>indirect routing</strong> through the home network, with tunnels, in both cases.</li>
</ul>`,
    },
    {
      title: '4G/5G cellular networks',
      widget: 'cellular-detail',
      html: `
<h4>Why "cellular": the idea of cells</h4>
<p>Radio spectrum is a <strong>scarce and expensive</strong> resource: there isn't enough to give each user in the country their own frequency. The solution is <strong>geographic</strong>: the territory is divided into <strong>cells</strong>, each covered by a <strong>base station</strong> with limited range, and <strong>the same frequencies are REUSED</strong> in cells far enough apart not to interfere (<em>frequency reuse</em>).</p>
<p>From that comes a counter-intuitive but central consequence: <strong>smaller cells = more total capacity</strong>, because the spectrum is reused more times. That's why in dense areas antennas are every few blocks, and why <strong>5G</strong> uses lots of small cells.</p>
<p>Within each cell the channel must be shared among users, with the same multiple-access families from the link chapter: <strong>combined FDMA/TDMA</strong>, and in 3G <strong>CDMA</strong> (each user transmits with a different code over the same band).</p>
<h4>4G/LTE architecture: the EPC core</h4>
<p><strong>LTE is all-IP</strong>: from the base station inwards <strong>everything is IP</strong>, even voice (VoLTE). And its core (the <strong>EPC</strong>) explicitly separates <strong>control</strong> from <strong>data</strong>: the same idea as SDN:</p>
<ul>
<li><strong>UE</strong> (User Equipment): your phone.</li>
<li><strong>eNodeB</strong>: the LTE base station. It's <strong>the only wireless segment</strong> in the whole chain; from there on it's a wired IP network. It handles the radio, user scheduling and coordinates handovers.</li>
<li><strong>MME</strong> (Mobility Management Entity): the <strong>control plane</strong>. It authenticates the user by querying the <strong>HSS</strong>, manages mobility and sets up the session's tunnels (<em>bearers</em>). <strong>It doesn't touch user data</strong>: it's pure signaling.</li>
<li><strong>HSS</strong> (Home Subscriber Server): the subscriber database: who you are, what plan you have, your authentication keys.</li>
<li><strong>S-GW</strong> (Serving Gateway): the <strong>anchor</strong> of the data plane. It's the fixed point that <strong>survives handovers</strong>: the base station changes, but the S-GW stays the same, and that's why the session doesn't drop.</li>
<li><strong>PDN-GW</strong> (Packet Data Network Gateway): the edge towards the Internet: it assigns the device's IP, acts as gateway and applies policies/billing.</li>
</ul>
<h4>Mobility in 4G/5G: the 4 steps (§7.6.1, Fig. 7.28)</h4>
<p>The book's scenario: a passenger with a phone enters a <strong>visited</strong> network, starts watching a video and moves from one cell to another.</p>
<ol>
<li><strong>Association with the base station</strong>: the mobile listens to nearby stations' signals, picks one and sets up a signaling channel. It hands over its <strong>IMSI</strong>, which identifies the subscriber and their home network.</li>
<li><strong>Control-plane setup</strong>: the base station contacts the visited network's <strong>MME</strong>. The MME obtains the authentication and encryption data (from its cache, from another MME or from the home network's <strong>HSS</strong>), <strong>mutual authentication</strong> takes place, and the MME tells the HSS that the mobile is now in the visited network.</li>
<li><strong>Data-plane setup</strong>: the MME sets up <strong>two tunnels</strong>: base station ↔ the visited network's <strong>S-GW</strong>, and S-GW ↔ the <strong>HOME network's P-GW</strong>. All traffic goes through the home network: it's <strong>symmetric indirect routing</strong>. The tunnels use <strong>GTP</strong>, whose header carries a <strong>TEID</strong> identifying which tunnel each datagram belongs to. (There's the <em>local breakout</em> alternative, going to the visited network's P-GW, but it's rarely used.)</li>
<li><strong>Handover</strong> between base stations, as it moves.</li>
</ol>
<h4>Handover in 7 steps (Fig. 7.30)</h4>
<p>Once or twice per second the mobile measures the signal from its station and the neighboring ones, and reports it to its current station. With that (and each cell's load) the source station decides. The standard doesn't fix the algorithm.</p>
<ol>
<li>The <strong>source</strong> station picks the <strong>target</strong> one and sends it a <strong>Handover Request</strong>.</li>
<li>The target checks it has resources and <strong>pre-allocates</strong> them (for example, time slots). That spares the mobile the slow association process. It answers with a <strong>Handover Request Acknowledge</strong> with everything the mobile needs.</li>
<li>The source passes the mobile the new station's identity and access data. <strong>For the mobile, the handover is over.</strong></li>
<li>The source stops sending data to the mobile and <strong>forwards to the target</strong> the datagrams that keep arriving through the tunnel.</li>
<li>The target notifies the <strong>MME</strong>, and the MME tells the <strong>S-GW</strong> that the tunnel now ends at the target station.</li>
<li>The target confirms to the source, which releases its resources.</li>
<li>The target delivers to the mobile both the forwarded datagrams and those already arriving through the new tunnel.</li>
</ol>
<p>It's all <strong>local</strong>: the home network's P-GW doesn't even notice the mobile moved.</p>
<span class="tip">The contrast with WiFi: within the <strong>same subnet</strong>, moving from one AP to another keeps the IP and the connections (§7.3.4), but if the change means <strong>another subnet</strong>, a new IP is needed and TCP connections drop. The cellular network is <strong>designed around mobility</strong>: the S-GW acts as anchor and the target station prepares in advance, so you can watch a video on the subway hopping from antenna to antenna without interruptions.</span>
<h4>From 4G to 5G</h4>
<ul>
<li><strong>More capacity</strong>: new bands, including <strong>millimeter waves</strong> (lots of bandwidth but <strong>short range</strong> and poor wall penetration → you need lots of <em>small cells</em>).</li>
<li><strong>Lower latency</strong>, aimed at applications that can't tolerate delay (industry, vehicles).</li>
<li><strong>A microservices core</strong>: the monolithic EPC is replaced by virtualized network functions. The control/data separation goes deeper.</li>
<li><strong>Network slicing</strong>: splitting the physical network into several <strong>virtual networks</strong> with different guarantees (a low-latency "slice" for cars, a high-bandwidth one for video), over the same infrastructure.</li>
</ul>`,
    },
    {
      title: 'Impact of wireless and mobility on TCP (§7.7)',
      html: `
<p>At first sight, wireless shouldn't affect the layers above: the network layer still provides the same best-effort service, and TCP and UDP work the same over wireless links. And it's true that they <strong>work</strong>. The problem is TCP's <strong>performance</strong>.</p>
<h4>The problem: TCP believes every loss is congestion</h4>
<p>In a network with mobiles, a segment can be lost for three different reasons:</p>
<ul>
<li><strong>Congestion</strong>: a full router buffer.</li>
<li><strong>Bit errors</strong> on the wireless link, which are far more frequent than on cable.</li>
<li><strong>Handover</strong>: delays while rerouting to the new point of attachment.</li>
</ul>
<p>But TCP's ACK only indicates that <strong>something didn't arrive correctly</strong>, not why. TCP always responds the same way: it retransmits and <strong>shrinks the congestion window</strong>. That is, it <strong>implicitly assumes every loss is congestion</strong>. If it was a bit error or a handover, lowering the rate makes no sense: the buffers may be empty and the path clear. TCP slows down for no reason.</p>
<h4>The three solutions</h4>
<ul>
<li><strong>Local recovery</strong>: fix errors <strong>where they happen</strong>, on the wireless link, before TCP sees them. That's what <strong>802.11's ARQ</strong> does (each frame with its ACK and retransmission), and in 4G/5G ARQ is combined with FEC.</li>
<li><strong>Making the TCP sender aware of the wireless link</strong>: distinguishing congestion losses in the wired part from error losses in the wireless part, and applying congestion control <strong>only</strong> to the former.</li>
<li><strong>Split connection</strong>: cutting the connection in <strong>two</strong>: one from the mobile to the access point and another from the access point to the other end. The wireless segment can use ordinary TCP or a special protocol over UDP. Measurements show it's widely used in cellular networks and improves performance considerably.</li>
</ul>
<h4>And at the application layer?</h4>
<p>Spectrum is shared and scarce, so applications must treat bandwidth as an expensive resource: a web server doesn't send a phone the same heavy content it sends a wired PC. In exchange, mobility enables applications that depend on <strong>location</strong> and <strong>context</strong>.</p>
<span class="tip">The idea that connects with chapter 3: TCP was designed for wired networks, where <strong>losing a packet ≈ congestion</strong>. Over the air that equivalence breaks, and that's why local recovery on the link and split connections appeared. It's a good example of one layer's (transport) assumption ceasing to hold when another (link) changes.</span>`,
    },
  ],
};
