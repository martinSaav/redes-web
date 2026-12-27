import { Section } from '../content';

export const TRANSPORTE: Section = {
  slug: 'transporte',
  title: 'Transport Layer',
  short: 'Transport',
  icon: '🚚',
  color: '#f59e0b',
  layerTag: 'Block 2 · Ch. 3',
  tagline: 'UDP, RDT, TCP, flow and congestion control, QUIC.',
  topics: [
    {
      title: 'Role: from host-to-host to process-to-process',
      widget: 'mux-detail',
      html: `
<p>The network layer delivers datagrams <strong>host to host</strong>: it knows how to take a packet to a machine, but has no idea <em>which program</em> inside was waiting for it. The transport layer <strong>extends that delivery to the process</strong>: the difference between "it reached your building" and "it reached your apartment".</p>
<p><strong>Where it lives</strong>: <strong>only in the hosts</strong>. Intermediate routers <strong>do not look at</strong> the transport layer: they open up to the IP header and no further. It is the first <strong>purely end-to-end</strong> layer of the stack, and that's why everything TCP does (reliability, flow control, congestion) is implemented <strong>at the ends</strong>, following the end-to-end principle.</p>
<span class="warn">Careful with that last point: <strong>middleboxes</strong> (NAT, firewalls) <strong>do</strong> look at and even modify layer-4 ports, and that's exactly why they are said to "violate layering".</span>
<h4>Multiplexing and demultiplexing</h4>
<ul>
<li><strong>Multiplexing</strong> (at the sender): gather the data from <strong>several sockets</strong>, put a <strong>header</strong> with the ports on each chunk, and hand them to the network layer. Many processes talking, <strong>a single channel</strong> going down.</li>
<li><strong>Demultiplexing</strong> (at the receiver): take each segment coming up from the network layer and <strong>deliver it to the right socket</strong>. The header says whom it belongs to.</li>
</ul>
<img class="fig" src="figs/mux-en.svg" alt="Multiplexing at the sender: data from three processes (browser, DNS, ssh) goes down to the transport layer, which adds the header with the ports and sends it all through one channel to the network layer. Demultiplexing at the receiver: the segment comes up from the network layer and the transport layer reads the ports in the header to hand it to the right socket." width="820" height="330" loading="lazy">
<h4>How each one demultiplexes</h4>
<p>Here lies the big conceptual difference between the two protocols:</p>
<ul>
<li><strong>UDP</strong> demultiplexes by <strong>2 values</strong>: <strong>(destination IP, destination port)</strong>. That is: <strong>two segments with different sources but the same destination port go to the SAME socket</strong>. UDP doesn't care who sent them: if the app wants to know, it has to read the source IP the API reports.</li>
<li><strong>TCP</strong> demultiplexes by the <strong>full 4-tuple</strong>: <strong>(source IP, source port, destination IP, destination port)</strong>. Two different clients connecting to the same <code>:80</code> form <strong>different</strong> 4-tuples → they go to <strong>different sockets</strong>.</li>
</ul>
<span class="tip">That's where the answer to "how does a web server serve thousands of clients on port 80?" comes from. It has <strong>one listening socket</strong> on :80, and every time a handshake completes, <code>accept()</code> creates a <strong>new, dedicated socket</strong> for that connection. The destination port is the same 80 for everyone, but <strong>the 4-tuple is unique</strong> in each case, and that's enough to tell them apart. It is the difference between being "connection-oriented" (TCP) or not (UDP), seen from demultiplexing.</span>`,
    },
    {
      title: 'UDP: no-frills transport',
      html: `
<p><strong>UDP</strong> does the <em>minimum</em> a transport layer can do: <strong>multiplexing/demultiplexing</strong> (the ports) and <strong>error detection</strong> (the checksum). Nothing else. It is <strong>connectionless</strong> (no handshake) and <strong>best-effort</strong>: segments can be lost, arrive out of order or duplicated, and UDP <strong>does nothing about it</strong>.</p>
<p><strong>An 8-byte header</strong>, four 16-bit fields: <strong>source port</strong>, <strong>destination port</strong>, <strong>length</strong> (header + data) and <strong>checksum</strong>.</p>
<h4>Why would anyone choose this?</h4>
<p>The question seems silly but it has four concrete answers, and all of them are "because TCP <em>forces</em> things on you that you sometimes don't want":</p>
<ul>
<li><strong>It doesn't spend an RTT on a handshake</strong>. For a DNS query (a tiny message and a reply) TCP's <em>three-way handshake</em> would <strong>double</strong> the total time (2 RTTs instead of 1). That's why DNS uses UDP.</li>
<li><strong>It keeps no state</strong>: no buffers, no sequence numbers, no per-connection timers. A server can handle <strong>far more clients</strong> with the same resources.</li>
<li><strong>Small header</strong>: 8 bytes versus TCP's 20.</li>
<li><strong>No congestion control</strong>, and this is the most important reason. TCP, faced with loss, <strong>lowers its rate</strong> whether you like it or not. A <strong>real-time</strong> app (voice, video, games) prefers <strong>to send at a constant rate and lose a bit</strong> rather than slow down: audio with a small gap is better than audio that stutters and lags.</li>
</ul>
<span class="warn">The counterpoint that is asked: UDP having no congestion control is an <strong>advantage for the app and a risk for the network</strong>. If everybody sent UDP at a fixed rate, the network could fall into <strong>congestion collapse</strong>: TCP flows would step aside (they are "polite") and UDP ones would take everything. It is called the <strong>fairness</strong> problem, and that's why serious streaming apps implement <strong>their own</strong> rate control on top of UDP.</span>
<h4>Where it's used</h4>
<p>DNS, streaming, VoIP, video games, <strong>DHCP</strong>, SNMP, NFS… and above all: it is the foundation of <strong>QUIC</strong>. And if an app wants reliability but doesn't want TCP, <strong>it implements it itself on top of UDP</strong>, which is exactly what QUIC does: it rebuilds reliability, congestion control and even security, but <strong>in user space</strong>, where it can evolve without touching the kernel or the middleboxes.</p>
<h4>The checksum</h4>
<p>The <strong>16-bit</strong> words are added in <strong>one's complement</strong> (with the carry wrapped around) and the <strong>complement</strong> of the result is transmitted. The receiver adds everything, checksum included: if it gets <strong>all ones</strong>, it's fine. It <strong>detects</strong> errors but <strong>does not correct</strong> them: if it fails, the segment is discarded (or passed to the app with a warning, depending on the implementation).</p>
<span class="tip">Why does UDP have a checksum if the link layer already does a CRC? Because of the <strong>end-to-end</strong> principle: the CRC protects <strong>each link</strong>, but <strong>does not protect what happens INSIDE the routers</strong> (an error in the router's memory while the packet is queued, for example). The only check that covers the whole path is the one done by <strong>the ends</strong>. It is the canonical example of the end-to-end argument.</span>`,
    },
    {
      title: 'RDT: building reliability (rdt1.0 → 3.0)',
      html: `
<p>One of the course classics. The idea is to <strong>build a reliable channel step by step</strong>, starting from a perfect channel and adding <strong>one at a time</strong> the things that can go wrong. What matters isn't memorizing the names but <strong>which problem each version solves</strong> and <strong>which mechanism appears</strong>.</p>
<h4>rdt1.0: perfect channel</h4>
<p>It is assumed that <strong>nothing gets corrupted or lost</strong>. The sender sends, the receiver receives. <strong>No mechanism is needed</strong>. It serves as the starting point.</p>
<h4>rdt2.0: bit errors appear</h4>
<p>The channel may <strong>corrupt</strong> bits (but not lose packets). New mechanisms:</p>
<ul>
<li><strong>Checksum</strong> to <em>detect</em> the error.</li>
<li><strong>ACK</strong> ("it arrived fine") and <strong>NAK</strong> ("it arrived damaged, send it again") so the receiver can <em>report back</em>.</li>
<li><strong>Retransmission</strong> on a NAK.</li>
</ul>
<p>These retransmission-based protocols are called <strong>ARQ</strong> (Automatic Repeat reQuest). The scheme is <strong>stop-and-wait</strong>: the sender sends one and <strong>stays still</strong> until it gets an answer.</p>
<h4>rdt2.1 and 2.2: what if the ACK gets corrupted?</h4>
<p><strong>rdt2.0's fatal flaw</strong>: if what gets corrupted is the <em>ACK/NAK</em>, the sender doesn't know what happened. If it retransmits "just in case" and the packet <strong>had</strong> arrived fine, the receiver ends up with a <strong>duplicate</strong> and has no way of knowing it is one.</p>
<p>The fix: <strong>sequence numbers</strong>. The receiver looks at the number and, if it's the one it already received, <strong>discards the duplicate</strong> (but still sends an ACK, because the sender clearly didn't get the news). An elegant detail: in stop-and-wait <strong>1 bit is enough</strong> (0 and 1 alternating), because there can only be one packet in flight.</p>
<p><strong>rdt2.2</strong> drops the NAK: instead of sending a NAK, the receiver sends an <strong>ACK for the last packet it did receive correctly</strong>. If the sender gets a <strong>duplicate ACK</strong>, it understands the next one arrived damaged. <strong>This anticipates TCP exactly</strong>, which has no NAK either and uses duplicate ACKs as a signal.</p>
<h4>rdt3.0: there are also losses</h4>
<p>Now the channel can <strong>lose</strong> packets (and ACKs). If a packet is lost, no ACK or NAK arrives: the sender <strong>would wait forever</strong>. New mechanism: a <strong>timer</strong>. If the ACK doesn't arrive before the <strong>timeout</strong>, it retransmits.</p>
<p>This is the <strong>alternating-bit protocol</strong>, and it is now correct: it handles corruption, loss and duplicates. The only cost is that a timeout that's too short generates <strong>unnecessary retransmissions</strong>, but since there are sequence numbers, the duplicates break nothing.</p>
<h4>The remaining problem: performance</h4>
<p>rdt3.0 <strong>works</strong>, but <strong>wastes the link</strong>, because after sending a packet it waits a whole RTT doing nothing. The utilization is:</p>
<p><span class="formula">U = (L/R) / (RTT + L/R)</span></p>
<p><strong>The exam calculation</strong>: a <strong>1 Gbps</strong> link, <strong>RTT 30 ms</strong>, <strong>8000-bit</strong> packets. The transmission time is L/R = 8 μs, so <span class="formula">U = 0.008 / (30 + 0.008) ≈ 0.00027</span> → <strong>0.027%</strong>. A billion-bits-per-second link used as if it were <strong>270 kbps</strong>: the protocol, not the link, is the bottleneck.</p>
<span class="tip">The conclusion you should state: <strong>stop-and-wait is correct but unusable</strong> on fast or high-RTT links. The solution is to stop waiting one at a time and have <strong>several packets in flight</strong> at once: <strong>pipelining</strong>, and that's where Go-Back-N and Selective Repeat come from.</span>`,
    },
    {
      title: 'Pipelining: Go-Back-N vs Selective Repeat',
      widget: 'gbn-sim',
      html: `
<p><strong>Pipelining</strong>: allowing <strong>several packets in flight</strong> without waiting for each one's ACK. That requires three things: a <strong>larger range of sequence numbers</strong>, <strong>buffers</strong> at the sender (and maybe the receiver), and a policy for what to do on loss. There are two classic answers to that last point.</p>
<h4>Go-Back-N (GBN)</h4>
<ul>
<li>The sender may have up to <strong>N unacknowledged packets</strong>: the <strong>sliding window</strong>, which advances as ACKs arrive.</li>
<li><strong>Cumulative ACK</strong>: "ACK n" means <strong>"I received everything up to and including n"</strong>. A single ACK can confirm several packets.</li>
<li><strong>A dead-simple receiver</strong>: it only accepts packets <strong>in order</strong>. If one arrives out of order, it <strong>discards</strong> it (even if it's perfect!) and re-ACKs the last in-order one it had. <strong>It needs no buffer</strong>: it only remembers which one it expects.</li>
<li><strong>ONE single timer</strong>, for the oldest unacknowledged packet. If it expires, it retransmits <strong>the whole window</strong> from there ("go back N", hence the name).</li>
</ul>
<p><strong>The cost</strong>: if one packet is lost but the next N−1 arrived fine, <strong>they are all retransmitted anyway</strong>. With large windows or lots of bandwidth, it's a huge waste.</p>
<h4>Selective Repeat (SR)</h4>
<ul>
<li><strong>Individual ACK</strong>: <strong>each packet is confirmed separately</strong>, in order or not.</li>
<li>The <strong>receiver buffers</strong> the ones arriving out of order and delivers them to the app once the gap is filled.</li>
<li><strong>One timer per packet</strong>.</li>
<li>On a timeout, <strong>only the lost packet</strong> is retransmitted.</li>
</ul>
<p><strong>The cost</strong>: much more complexity and state at both ends (per-packet buffers and timers). It's the classic <strong>efficiency ↔ complexity</strong> trade-off.</p>
<span class="warn"><strong>The detail that is always asked</strong>: in SR the window must be <strong>≤ half of the sequence number space</strong>. Why? Because numbers <strong>are recycled</strong>. If the window were too large, the receiver <strong>could not distinguish</strong> a <em>new</em> packet from the <strong>retransmission of an old one</strong> with the same number: sender and receiver would have incompatible views of where the window is, and a duplicate would be accepted as new data. With a window ≤ half the space, that ambiguity is impossible.</span>
<h4>And TCP, which one is it?</h4>
<p>Neither of the pure ones: TCP is a <strong>hybrid</strong>, and it's worth saying it that way:</p>
<ul>
<li><strong>From GBN</strong>: it uses <strong>cumulative ACKs</strong> and has <strong>a single timer</strong> (for the oldest unacknowledged segment).</li>
<li><strong>From SR</strong>: the receiver <strong>does buffer</strong> out-of-order segments (it doesn't throw them away), and on a timeout it retransmits <strong>a single segment</strong>, not the whole window.</li>
<li>And with the <strong>SACK</strong> option the receiver can report <em>exactly</em> which blocks it received, which makes TCP look even more like Selective Repeat.</li>
</ul>`,
    },
    {
      title: 'TCP: connection, header and byte stream',
      widget: 'tcp-seq',
      html: `
<p>The five features that define it: <strong>connection-oriented</strong> (with a prior <em>handshake</em>, and the state lives <strong>ONLY at the ends</strong>, routers don't know the connection exists), <strong>reliable</strong> and in order, <strong>full-duplex</strong> (data in both directions over the same connection), <strong>point-to-point</strong> (one sender, one receiver: <strong>there is no multicast in TCP</strong>) and with <strong>flow and congestion control</strong>.</p>
<h4>Byte stream: why it numbers bytes</h4>
<p>TCP doesn't see "messages": it sees a <strong>continuous stream of bytes</strong>. That's why sequence numbers <strong>count BYTES, not segments</strong>. With an <strong>MSS</strong> of 1000, segments carry seq <strong>0, 1000, 2000…</strong>: each one numbered by <strong>the first byte it carries</strong>.</p>
<span class="warn">Practical consequence: TCP <strong>does not preserve message boundaries</strong>. If the app does two <code>send()</code>s of 100 bytes, the receiver may get them in <strong>a single</strong> <code>recv()</code> of 200, or in three pieces. If the application needs messages, <strong>it has to delimit them itself</strong> (by length or by separator). With UDP that doesn't happen: there <strong>one datagram = one message</strong>.</span>
<h4>The header (20 bytes without options)</h4>
<ul>
<li>Source and destination <strong>ports</strong> (16 bits each): demultiplexing.</li>
<li><strong>Sequence number</strong>: that of the segment's <strong>first byte</strong>.</li>
<li><strong>ACK number</strong>: <strong>the next byte expected</strong> (not the last one received). It is <strong>cumulative</strong>: "ack = 1000" means "I have everything up to 999".</li>
<li><strong>Flags</strong>: <strong>SYN</strong> (open), <strong>ACK</strong> (the ack field is valid), <strong>FIN</strong> (orderly close), <strong>RST</strong> (abort), PSH, URG, plus <strong>ECE/CWR</strong> for ECN.</li>
<li><strong>rwnd</strong> (receive window): flow control.</li>
<li><strong>Checksum</strong>, and the urgent pointer (practically unused).</li>
</ul>
<p>Important <strong>options</strong>: <strong>MSS</strong> (typically <strong>1460</strong> = MTU 1500 − 20 IP − 20 TCP), <strong>window scaling</strong> (the 16-bit rwnd falls short on fast links: it scales up to 1 GB), <strong>SACK</strong> (report which loose blocks arrived) and <strong>timestamps</strong> (better RTT samples).</p>
<h4>Opening: the three-way handshake</h4>
<ol>
<li>Client → <strong>SYN</strong>, with its initial sequence number (<strong>ISN</strong>) chosen at random.</li>
<li>Server → <strong>SYN-ACK</strong>, with <em>its</em> ISN and confirming the client's.</li>
<li>Client → <strong>ACK</strong>, confirming the server's. This one can already carry data.</li>
</ol>
<p><strong>Why three and not two?</strong> Because the connection is <strong>full-duplex</strong> and <strong>two</strong> sequence numbers must be synchronized (one per direction) and each end needs to know that <em>the other received its own</em>. With two messages, the server would never know whether its ISN arrived. Besides, the third step prevents an <strong>old, delayed SYN</strong> from a previous connection from opening a ghost connection.</p>
<p><strong>And why are ISNs random?</strong> For security: if they were predictable, an attacker could <strong>inject segments</strong> into someone else's connection or <em>spoof</em> the handshake without seeing the traffic.</p>
<h4>Closing: four messages</h4>
<p>Since each direction is closed separately (<strong>half-close</strong>): <strong>FIN → ACK</strong> on one side, and <strong>FIN → ACK</strong> on the other. The side that closes first stays in <strong>TIME_WAIT</strong> for about <strong>2×MSL</strong>: it waits in case the final ACK was lost and needs retransmitting, and so that old, delayed segments don't contaminate a new connection with the same 4-tuple.</p>
<h4>SYN flood</h4>
<p><strong>The attack</strong>: the attacker sends thousands of <strong>SYNs</strong> and <strong>never completes</strong> the handshake. The server reserves memory for each <strong>half-open</strong> connection until it runs out → <strong>DoS</strong>.</p>
<p><strong>The mitigation (SYN cookies)</strong>: on a SYN, the server <strong>stores NOTHING</strong>. It computes the SYN-ACK's ISN as a <strong>secret-keyed hash of the 4-tuple</strong> (plus a timestamp): that's the "cookie". If the ACK arrives later, it checks that <code>ack − 1</code> is the cookie it would have generated, and <strong>only then</strong> creates the connection and reserves memory. Elegant: the <strong>state is stored in the sequence number</strong>, which the client itself sends back.</p>`,
    },
    {
      title: 'RTT, timeout and retransmission',
      widget: 'tcp-sim',
      html: `
<p><strong>The problem</strong>: TCP retransmits when a timeout expires, but <strong>how long should it wait?</strong> If the timeout is <strong>too short</strong>, it retransmits needlessly and <em>worsens</em> congestion. If it's <strong>too long</strong>, it reacts to losses far too late. And the RTT <strong>changes all the time</strong> with congestion, so it can't be a fixed value: it has to be <strong>estimated dynamically</strong>.</p>
<h4>The calculation (exam classic)</h4>
<p>The <strong>SampleRTT</strong> of some segments is measured and smoothed with an <strong>exponentially weighted moving average (EWMA)</strong>, which gives more weight to recent samples:</p>
<ul>
<li><span class="formula">EstimatedRTT = (1−α)·EstimatedRTT + α·SampleRTT</span> &nbsp; with <strong>α = 0.125</strong></li>
<li><span class="formula">DevRTT = (1−β)·DevRTT + β·|SampleRTT − EstimatedRTT|</span> &nbsp; with <strong>β = 0.25</strong></li>
<li><span class="formula">TimeoutInterval = EstimatedRTT + 4·DevRTT</span></li>
</ul>
<p><strong>Why DevRTT and that margin of 4?</strong> Because the average isn't enough: what matters is <strong>how much it varies</strong>. If the RTT is very stable, the margin can be small; if it jumps around, you have to be generous so as not to fire false timeouts. <strong>DevRTT measures that variability</strong> (it's an average deviation), and the "+4·DevRTT" is the <strong>safety cushion</strong>. That's why the timeout is called <strong>conservative</strong>: it always stays <em>above</em> the expected RTT.</p>
<h4>Karn's algorithm</h4>
<p>Two rules, and both have their reason:</p>
<ul>
<li><strong>Don't measure SampleRTT on retransmitted segments.</strong> If you sent a segment twice and an ACK arrives, <strong>you don't know which of the two it belongs to</strong>: measuring from the first send would give a huge RTT, and from the second, a tiny one. Faced with <strong>ambiguity</strong>, better not to measure.</li>
<li><strong>On a timeout, double the RTO</strong> (exponential backoff). Since a timeout is usually a symptom of <strong>congestion</strong>, insisting at the same frequency would only make things worse. When an ACK for a non-retransmitted segment arrives, the RTO is recomputed with the formula.</li>
</ul>
<h4>The two retransmission triggers</h4>
<ol>
<li><strong>Timeout</strong>: the timer expired. It's the <strong>slow</strong> signal, and TCP reads it as serious congestion (that's why Tahoe and Reno drop cwnd to 1 and go back to slow start).</li>
<li><strong>Three duplicate ACKs → fast retransmit</strong>: the receiver keeps asking for the same byte because it's missing a segment in the middle. The sender <strong>retransmits immediately</strong>, without waiting for the timeout. It's the <strong>fast</strong> signal, and since it implies that <em>the other segments are getting through</em>, the network isn't that bad → Reno does <strong>fast recovery</strong> instead of dropping to 1.</li>
</ol>
<span class="tip"><strong>Why 3 duplicate ACKs and not 1?</strong> Because the network can <strong>reorder</strong> packets: a single duplicate ACK may simply mean a segment took another path and arrived late, not that it was lost. Waiting for <strong>three</strong> is the compromise between reacting fast and not retransmitting needlessly on a mere reordering.</span>`,
    },
    {
      title: 'TCP: the retransmission scenarios (Figs. 3.34–3.37)',
      widget: 'tcpscen-detail',
      html: `
<p>The syllabus names it literally: <strong>"different scenarios"</strong>. They are the book's four figures, and they are asked by drawing the sequence diagram. In all of them, the sender follows three rules from the pseudocode in Fig. 3.33:</p>
<ul>
<li><strong>Data from the application</strong> → builds the segment with <code>NextSeqNum</code>, sends it, and if the timer was off, starts it.</li>
<li><strong>Timeout</strong> → retransmits <strong>only the oldest unacknowledged segment</strong> (the one at <code>SendBase</code>) and restarts the timer.</li>
<li><strong>An ACK with value y arrives</strong> → if <code>y &gt; SendBase</code>, it advances <code>SendBase = y</code> (cumulative ACK) and, if something is still unacknowledged, restarts the timer.</li>
</ul>
<p>There is <strong>a single timer</strong>, tied to the oldest unacknowledged segment, not one per segment as in Selective Repeat.</p>

<h4>1 · Lost ACK (Fig. 3.34)</h4>
<p>A sends <strong>Seq=92, 8 bytes</strong>. B receives it and answers <strong>ACK=100</strong>, which <strong>is lost</strong>. A receives nothing, <strong>the timer expires</strong> and it retransmits Seq=92. B already had those bytes: by the <strong>sequence number</strong> it detects the duplicate, <strong>discards the data</strong> and sends ACK=100 again. The lesson: sequence numbers allow retransmitting <strong>without duplicating data in the application</strong>.</p>

<h4>2 · Premature timeout (Fig. 3.35)</h4>
<p>A sends Seq=92 (8 bytes) and Seq=100 (20 bytes). Both arrive fine and B sends ACK=100 and ACK=120, but <strong>they are delayed</strong> and the timer for Seq=92 expires first. A retransmits <strong>only 92</strong> and restarts the timer. The ACKs arrive, <strong>SendBase = 120</strong>, and since ACK=120 arrived before the new timeout, <strong>segment 100 is never retransmitted</strong>. Nothing was lost: the problem was a short timeout.</p>

<h4>3 · The cumulative ACK avoids retransmission (Fig. 3.36)</h4>
<p>Same start, but now <strong>ACK=100 is lost</strong> and <strong>ACK=120 arrives before the timeout</strong>. Since ACK=120 means "I received <em>everything</em> up to byte 119", A knows both segments arrived and <strong>retransmits neither</strong>. A later ACK covers the loss of an earlier one.</p>

<h4>Doubling the timeout interval</h4>
<p>Each time the timer expires, TCP retransmits and sets the next interval to <strong>twice the previous one</strong>, instead of recomputing it from EstimatedRTT and DevRTT. The book's example: <strong>0.75 s → 1.5 s → 3.0 s</strong>, exponential growth. As soon as an ACK or new data from the application arrives again, the interval is recomputed with the formula. Why double? Because a timeout usually indicates <strong>congestion</strong>, and retransmitting further and further apart is a limited form of congestion control: the same idea as Ethernet's backoff.</p>

<h4>4 · Fast retransmit (Fig. 3.37)</h4>
<p>The problem with the timeout is that <strong>it's long</strong>. But loss can often be detected earlier, through <strong>duplicate ACKs</strong>. A sends five segments (92, 100, 120, 135, 141) and <strong>100 is lost</strong>. B receives 92 (ack=100) and then 120, 135 and 141 <strong>out of order</strong>: since TCP has no NAK, for each one it <strong>re-ACKs the last in-order byte</strong> → three duplicate ack=100. On the third, A <strong>retransmits 100 immediately</strong>, long before the timeout. B fills the gap and answers <strong>ack=157</strong>: a single cumulative ACK confirms all five segments.</p>

<h4>Table 3.2: when the receiver generates ACKs (RFC 5681)</h4>
<ul>
<li>An <strong>in-order</strong> segment arrives and everything before it was already acknowledged → <strong>delayed ACK</strong>: wait up to <strong>500 ms</strong> in case another one arrives, and if not, ACK.</li>
<li>It arrives in order and <strong>another one is waiting for its ACK</strong> → send <strong>right away</strong> a single cumulative ACK for both.</li>
<li>It arrives <strong>out of order</strong> (gap) → send <strong>right away</strong> a <strong>duplicate ACK</strong> with the expected byte.</li>
<li>A segment arrives that <strong>fully or partially fills the gap</strong> → send an ACK <strong>right away</strong>, if the segment starts at the lower edge of the gap.</li>
</ul>
<span class="tip">If you are asked to compare: TCP resembles <strong>Go-Back-N</strong> in its cumulative ACK and single timer, but <strong>Selective Repeat</strong> in that it keeps out-of-order segments and retransmits <strong>just one</strong>, not the whole window. That's why in Fig. 3.37 20 bytes are resent and not the three later segments.</span>`,
    },
    {
      title: 'Flow control (rwnd)',
      widget: 'flowctl-detail',
      html: `
<p><strong>The problem</strong>: the sender may send faster than the <strong>receiving application</strong> consumes. Arriving data is kept in the <strong>receive buffer</strong> while the app reads it; if the sender doesn't slow down, that buffer <strong>overflows</strong> and data is lost, not because of the network, but because of the receiver.</p>
<span class="warn"><strong>The distinction that is ALWAYS asked: flow control ≠ congestion control.</strong> <strong>Flow control</strong> protects <strong>the RECEIVER</strong> (its buffer must not fill up) and is governed by <strong>rwnd</strong>, which the receiver advertises explicitly. <strong>Congestion control</strong> protects <strong>the NETWORK</strong> (intermediate routers must not saturate) and is governed by <strong>cwnd</strong>, which the sender <strong>estimates on its own</strong>, because the network tells it nothing. They are <strong>independent</strong> mechanisms and they act at the same time.</span>
<h4>How it works</h4>
<p>The receiver computes how much free space it has left:</p>
<p><span class="formula">rwnd = RcvBuffer − (LastByteRcvd − LastByteRead)</span></p>
<p>where <code>LastByteRcvd − LastByteRead</code> is what already arrived but the application <strong>hasn't read yet</strong>. That <strong>rwnd</strong> travels in the <em>receive window</em> field of the header of <strong>every segment</strong> the receiver sends (ACKs included), so the sender always has the value fresh. The sender then respects:</p>
<p><span class="formula">LastByteSent − LastByteAcked ≤ rwnd</span></p>
<p>that is, it keeps the <strong>bytes in flight</strong> (sent and unacknowledged) below the space the receiver declared. Combined with congestion, the effective window is <span class="formula">min(rwnd, cwnd)</span>: <strong>the more restrictive of the two rules</strong>.</p>
<span class="tip"><strong>The edge case that is asked</strong>: if <code>rwnd = 0</code> the sender stops… and it would be <strong>blocked forever</strong>. Why? Because when the app finally reads and space frees up, the receiver <strong>would have no way to tell it</strong>: TCP only sends ACKs <em>in response</em> to received data, and it isn't receiving anything. It's a <strong>deadlock</strong>. The fix: with rwnd = 0 the sender keeps sending <strong>1-byte probes</strong> every so often, and the ACK of those probes carries the updated rwnd.</span>
<p>A historical detail: UDP <strong>has no flow control</strong>. It can overflow the receiver's buffer without noticing. It's part of the same package of "UDP does nothing for you".</p>`,
    },
    {
      title: 'Causes and costs of congestion (the 3 scenarios)',
      widget: 'congcost-detail',
      html: `
<p>Before seeing <em>how</em> TCP controls congestion, the book (§3.6.1) asks <strong>why congestion is bad</strong> and what it costs. It does so with three scenarios of increasing complexity, and each one uncovers a new cost. The underlying idea: retransmitting <strong>treats the symptom</strong> (a lost packet), but not the <strong>cause</strong>: too many sources sending too fast.</p>

<h4>Scenario 1: two senders, a router with an infinite buffer (Figs. 3.43–3.44)</h4>
<p>A and B send at rate <strong>λ<sub>in</sub></strong> and share an outgoing link of capacity <strong>R</strong>. There are no retransmissions or losses: the buffer is infinite.</p>
<ul>
<li><strong>Throughput</strong>: up to R/2, everything sent arrives (λ<sub>out</sub> = λ<sub>in</sub>). Above R/2 it <strong>sticks at R/2</strong>, because the link is split between the two connections. Sending faster doesn't increase what arrives.</li>
<li><strong>Delay</strong>: as λ<sub>in</sub> approaches R/2, the delay <strong>grows without bound</strong>. Beyond R/2 the queue grows forever and the delay is infinite.</li>
</ul>
<p><strong>Cost 1</strong>: even in this idealized case, operating near the link's capacity produces <strong>huge queuing delays</strong>. What is optimal for throughput is terrible for delay.</p>

<h4>Scenario 2: finite buffer and retransmissions (Figs. 3.45–3.46)</h4>
<p>Now the buffer is <strong>finite</strong>, so there are drops, and the connections are reliable, so dropped packets are retransmitted. Two rates must be distinguished: <strong>λ<sub>in</sub></strong> (original data the application sends) and <strong>λ'<sub>in</sub></strong> (originals + retransmissions entering the network, the <strong>offered load</strong>).</p>
<ul>
<li><strong>(a) Ideal case</strong>: A magically knows when there is room in the buffer and never loses anything. λ'<sub>in</sub> = λ<sub>in</sub> and the throughput is perfect.</li>
<li><strong>(b) It only retransmits what was really lost</strong>: with an offered load of R/2, only <strong>R/3</strong> of useful data reaches the receiver (what is usually called <strong>goodput</strong>: throughput minus retransmissions). Of the 0.5R sent, <strong>0.333R is original data and 0.166R retransmissions</strong>. <strong>Cost 2</strong>: the sender has to retransmit to make up for what is dropped because of full buffers.</li>
<li><strong>(c) Premature timeouts as well</strong>: packets that were only delayed are retransmitted, and the receiver gets copies that it discards. If each packet travels twice on average, the throughput tends to <strong>R/4</strong>. <strong>Cost 3</strong>: the router spends bandwidth on <strong>unnecessary copies</strong>.</li>
</ul>

<h4>Scenario 3: four senders and multi-hop paths (Figs. 3.47–3.48)</h4>
<p>Four hosts on a ring of routers, each connection crosses <strong>two hops</strong> and the connections overlap: A→C goes through R1 and R2, and at R2 it competes with B→D.</p>
<ul>
<li>With <strong>low load</strong> there are almost no overflows: more load, more throughput.</li>
<li>With <strong>high load</strong>, A→C traffic reaches R2 at rate R at most (limited by the R1→R2 link), while B→D can arrive much faster. At R2 both compete for the buffer, and A→C loses more and more.</li>
<li>In the limit, A→C's throughput <strong>tends to ZERO</strong>: that's <strong>congestion collapse</strong>. The curve rises, peaks and <strong>crashes</strong>.</li>
</ul>
<p><strong>Cost 4</strong>: when a packet is dropped at the second hop, <strong>all the capacity the earlier links spent</strong> carrying it there is wasted. It would have been the same to drop it at the first router.</p>

<span class="tip">The summary that is asked: <strong>(1)</strong> huge queuing delays near capacity, <strong>(2)</strong> retransmissions to make up for drops, <strong>(3)</strong> unnecessary retransmissions that take up the link, <strong>(4)</strong> upstream capacity wasted when the packet dies further along. Scenario 3 is the one that justifies the existence of congestion control: without it, <strong>adding load can lower the total throughput</strong>.</span>

<h4>Two approaches to congestion control (§3.6.2)</h4>
<ul>
<li><strong>End-to-end</strong>: the network says nothing and the ends <strong>infer</strong> congestion from loss and delay. It's TCP's classic approach.</li>
<li><strong>Network-assisted</strong>: routers tell the sender, with a bit or an explicit rate. That's what <strong>ECN</strong> does, and what ATM ABR did.</li>
</ul>`,
    },
    {
      title: 'Congestion control: slow start, AIMD, Tahoe vs Reno',
      widget: 'cwnd',
      html: `
<p>Here the problem isn't the receiver but <strong>the NETWORK</strong>: the buffers of the intermediate routers. And there is a fundamental difficulty: <strong>the network tells the sender nothing</strong>. There is no "hey, I'm congested" message: the sender has to <strong>work it out on its own</strong>, and the only clue it has is that <strong>packets get lost</strong>.</p>
<p>The sender keeps a <strong>congestion window (cwnd)</strong> and limits: <span class="formula">bytes in flight ≤ min(cwnd, rwnd)</span>, with an approximate rate of <span class="formula">cwnd / RTT</span>. The philosophy is to <strong>probe</strong>: go up as long as ACKs keep arriving, go down as soon as something is lost.</p>

<h4>The two states</h4>
<ul>
<li><strong>Slow start</strong>: starts at <strong>cwnd = 1 MSS</strong> and <strong>doubles it every RTT</strong>: <strong>EXPONENTIAL</strong> growth. It lasts until reaching <strong>ssthresh</strong> or until a packet is lost.</li>
<li><strong>Congestion avoidance</strong>: <strong>+1 MSS per RTT</strong>: <strong>LINEAR</strong> growth (<em>additive increase</em>). It is entered when cwnd reaches ssthresh.</li>
</ul>
<span class="warn">Naming trap: <strong>"slow start" does NOT mean it grows slowly</strong>. It grows exponentially, it's the most aggressive phase. The "slow" part is the <strong>starting point</strong>: it starts from 1 MSS instead of sending a large window all at once.</span>

<h4>What exactly ssthresh is</h4>
<p><strong>ssthresh</strong> (<em>slow start threshold</em>) is the boundary between the two phases: while <span class="formula">cwnd &lt; ssthresh</span> growth is exponential; once it's reached, it switches to linear. It's the estimate of "up to here it seems safe to go fast".</p>
<p><strong>And it's not a fixed value</strong>: it is <strong>recomputed on EVERY loss</strong> as <span class="formula">ssthresh = cwnd / 2</span>, that is, half of the window <em>there was at the moment of the loss</em>. When the connection opens it is initialized <strong>very high</strong> (practically infinite), because the sender still has no idea how much the network can take.</p>

<h4>What if a packet is lost BEFORE reaching ssthresh?</h4>
<p>That is, <strong>during slow start</strong>. It's a very common case: in fact, on the <strong>first</strong> connection it's almost always what happens, because ssthresh starts sky-high and is never reached: <strong>slow start ends because of a loss, not because of reaching the threshold</strong>.</p>
<p>What happens, step by step:</p>
<ol>
<li>The loss is detected (by <strong>timeout</strong> or by <strong>3 duplicate ACKs</strong>).</li>
<li><strong>ssthresh = cwnd / 2</strong>, using the cwnd <em>at the moment of the loss</em>. It doesn't matter that you hadn't reached the previous ssthresh: the threshold is <strong>redefined anyway</strong>, and ends up <strong>LOWER</strong> than before. The network just told you "you couldn't get this far".</li>
<li>Then, depending on the version:
<ul>
<li><strong>Tahoe</strong>: <strong>cwnd = 1</strong> and back to slow start, but now, with the new (lower) ssthresh, <strong>it will leave the exponential phase much earlier</strong>.</li>
<li><strong>Reno</strong>: if it was due to <strong>3 duplicate ACKs</strong>, it does <strong>fast recovery</strong>: <strong>cwnd = new ssthresh</strong> and goes <strong>STRAIGHT to congestion avoidance</strong>, <em>without going back to 1 or redoing slow start</em>. (In detail, Fig. 3.51: while the recovery lasts, cwnd is ssthresh <strong>+ 3 MSS</strong>, for the three segments that already arrived, and adds 1 MSS with each further duplicate; the new ACK brings it down to ssthresh.) If it was due to a <strong>timeout</strong>, it does go to cwnd = 1 and slow start.</li>
</ul>
</li>
</ol>
<span class="tip">The conclusion worth stating: in that cycle <strong>congestion avoidance was never reached</strong>. The loss happened while still in the exponential phase. And the net effect is that <strong>ssthresh "learns" and goes down</strong>: each loss adjusts the threshold downwards, bringing it closer to the real point where the network saturates. That continuous adjustment is the mechanism by which TCP <strong>finds the available capacity without knowing it in advance</strong>.</span>

<h4>Tahoe vs Reno</h4>
<ul>
<li><strong>Tahoe</strong>: <strong>EVERY</strong> loss (timeout or 3 dup ACKs) → ssthresh = cwnd/2, <strong>cwnd = 1</strong>, slow start. It doesn't distinguish severity.</li>
<li><strong>Reno</strong>: <strong>distinguishes the signal</strong>. <strong>3 duplicate ACKs</strong> = <em>mild</em> congestion, because if ACKs arrive, <strong>the other segments ARE getting through</strong> → cwnd = half and <strong>fast recovery</strong>. <strong>Timeout</strong> = <em>severe</em> congestion (everything stopped arriving) → cwnd = 1.</li>
</ul>
<p>That's why in the chart Tahoe always drops to 1 and Reno only drops to half when the loss was due to duplicate ACKs. <strong>Watch out for the numeric coincidence</strong>: if cwnd goes back to 1 after a loss, the 1 → 2 step is <strong>slow start (×2)</strong>, even though numerically it looks like a +1 of congestion avoidance.</p>

<h4>AIMD and fairness</h4>
<p>The result is <strong>AIMD</strong> (<em>additive increase, multiplicative decrease</em>): the characteristic <strong>sawtooth</strong>. It can be shown to be <strong>fair</strong>: two flows sharing a bottleneck <strong>converge to an equal split</strong>. Halving preserves the ratio between them, and additive increase brings them closer along a 45° diagonal.</p>
<p><strong>Caveats</strong>: the flow with the <strong>smaller RTT</strong> grows faster and takes more bandwidth; <strong>UDP doesn't take part</strong> in the split; and opening <strong>many parallel connections</strong> is a way of "cheating" (each one gets its share).</p>

<h4>ECN</h4>
<p>The alternative to waiting for loss: the <strong>router MARKS</strong> the packet (2 bits in the IP header) instead of dropping it, the <strong>receiver</strong> sets the <strong>ECE</strong> flag in its ACKs, and the <strong>sender</strong> reduces the window as if it had lost something (and confirms with <strong>CWR</strong>). This achieves <strong>signaling congestion without loss or retransmissions</strong>: the network warns <em>before</em> having to drop anything.</p>`,
    },
    {
      title: 'CUBIC and BBR (8th edition)',
      html: `
<h4>CUBIC: the problem with linear AIMD</h4>
<p>Reno's <strong>+1 MSS per RTT</strong> was designed for modest links. On networks with a <strong>high bandwidth × delay product</strong> (lots of capacity and a large RTT) the window needed to fill the pipe is <strong>enormous</strong>, and growing one segment per RTT takes <strong>forever</strong>: after a single loss, a 10 Gbps link may need <em>hours</em> to be saturated again. The link is underused almost all the time.</p>
<p><strong>CUBIC</strong> (the default on <strong>Linux and Windows</strong>) changes the shape of growth: instead of a straight line, it uses a <strong>cubic function of the time elapsed since the last loss</strong>, centered on <strong>W_max</strong> (the window there was when the loss happened). The result is an S-shaped curve:</p>
<ul>
<li><strong>Far from W_max</strong> (right after the loss): it grows <strong>fast</strong>, to recover the lost ground without delay.</li>
<li><strong>Near W_max</strong>: it <strong>flattens</strong>. It probes cautiously right at the point where we <em>already know</em> the network got congested. It stays there a while, "feeling its way".</li>
<li><strong>Past W_max</strong>: if there was no loss, it <strong>accelerates</strong> again to find out whether more capacity is available now.</li>
</ul>
<p>And another subtle advantage: growth depends on <strong>time</strong>, not on the number of RTTs. That makes it <strong>fairer between flows with different RTTs</strong>: in Reno, the flow with a small RTT grows faster and takes more bandwidth just for being closer.</p>
<h4>Vegas and BBR: changing the congestion signal</h4>
<p>All the previous ones use <strong>loss</strong> as the signal. The problem: <strong>loss arrives late</strong>. By the time a router drops a packet, its <strong>queues are already overflowing</strong>: that is, you've been adding latency for everyone for a while. It's exactly the mechanism that produces <strong>bufferbloat</strong>.</p>
<p><strong>Vegas</strong> and <strong>BBR</strong> look at the <strong>RTT</strong> instead: if the measured RTT starts to <strong>grow above the minimum observed</strong>, <strong>queues are forming</strong> → you have to back off <strong>BEFORE</strong> anything is lost. The signal arrives <em>before</em> the damage.</p>
<p><strong>BBR</strong> (Google, 2016) goes further: it separately estimates the <strong>available bandwidth</strong> and the path's <strong>minimum RTT</strong>, and aims to operate exactly at the optimal point: its motto is <em>"keep the pipe full, but no fuller"</em>. It runs on Google's <strong>B4</strong> backbone and on <strong>YouTube</strong>.</p>
<span class="warn">The cost of being "polite": a delay-based algorithm <strong>gives ground</strong> to a loss-based one. If a Vegas flow shares a link with a Reno/CUBIC one, Vegas slows down when it sees the RTT grow while the other <strong>keeps pushing until the buffer fills</strong> → the prudent one loses out. It's the problem of <strong>fairness between different algorithms</strong>, and the reason migrating the ecosystem is hard.</span>
<span class="tip"><strong>The full picture</strong>, ordered by congestion signal: <strong>loss</strong> → Tahoe, Reno, CUBIC · <strong>delay (RTT)</strong> → Vegas, BBR · <strong>explicit network signal</strong> → <strong>ECN</strong> (the router <em>marks</em> the packet instead of dropping it, and the receiver reports it to the sender, the only signal that requires neither losing nor guessing).</span>`,
    },
    {
      title: 'QUIC: the perfect close to the chapter',
      html: `
<p>It's called "the perfect close to the chapter" because it <strong>brings everything together</strong>: it is an <strong>application-layer</strong> protocol, running over <strong>UDP</strong>, that <strong>rebuilds TCP + TLS</strong> from scratch. It is the foundation of <strong>HTTP/3</strong>.</p>
<h4>What it improves, point by point</h4>
<ul>
<li><strong>Combined handshake</strong>: connection setup and the cryptographic one (<strong>TLS 1.3</strong>) are done <strong>together, not one after the other</strong> → connection + keys ready in <strong>1 RTT</strong>, versus the 2–3 of separate TCP+TLS. And <strong>0-RTT</strong> when reconnecting to a known server.</li>
<li><strong>Multiple streams with PER-STREAM retransmission</strong>: QUIC <strong>knows</strong> there are independent streams, so if a packet is lost <strong>only that stream waits</strong>. The others keep being delivered. It's the solution to <strong>TCP's HOL blocking</strong> that HTTP/2 couldn't solve.</li>
<li><strong>Congestion control in user space</strong>: it uses NewReno/CUBIC/BBR-style algorithms, but implemented in a <strong>library</strong>, not in the kernel. It's updated <strong>with an application deploy</strong>.</li>
<li><strong>Connection migration</strong>: the connection is identified by its <strong>own Connection ID</strong> and not by the IP/port 4-tuple. If you switch from WiFi to mobile data, <strong>the connection survives</strong>: with TCP it would drop, because the IP changes and with it the connection's identity.</li>
<li><strong>Almost everything is encrypted</strong>, including most of the transport header. That protects privacy and, incidentally, <strong>stops middleboxes from meddling</strong>.</li>
</ul>
<h4>Why UDP and not a new protocol</h4>
<p>This is <strong>the</strong> design question. The logical thing would have been to create a new transport protocol alongside TCP and UDP… but it would be <strong>undeployable</strong>:</p>
<ul>
<li><strong>Middleboxes</strong> (NATs, firewalls) <strong>drop</strong> what they don't recognize: a new IP protocol number simply <strong>wouldn't get through</strong> half the Internet. UDP, on the other hand, gets through everywhere.</li>
<li>TCP lives in the <strong>kernel</strong>: changing it means <strong>everyone has to update their operating system</strong>. Decades, as happened with IPv6. A library in the browser is updated in <strong>weeks</strong>.</li>
</ul>
<p>That's network <strong>ossification</strong>: the Internet's core is so cemented that the only way to innovate in transport is <strong>to do it on top, disguised as UDP</strong>.</p>
<span class="tip"><strong>The trick question</strong>: "Wasn't UDP unreliable? How can HTTP/3 run over UDP?" The answer: <strong>reliability is provided by QUIC, not UDP</strong>. QUIC implements <strong>on top</strong> of UDP its own sequence numbers, ACKs, retransmissions, flow control, congestion control and encryption. It uses UDP <strong>only as a wrapper</strong> to get across the network: it cares about its ports and its ability to pass anywhere, not its (nonexistent) service. It's the perfect example of <strong>if the transport doesn't give you what you need, you build it yourself on top</strong>.</span>`,
    },
  ],
};
