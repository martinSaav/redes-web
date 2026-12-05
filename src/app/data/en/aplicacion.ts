import { Section } from '../content';

export const APLICACION: Section = {
  slug: 'aplicacion',
  title: 'Application Layer',
  short: 'Application',
  icon: '📱',
  color: '#4caf50',
  layerTag: 'Block 1 · Ch. 2',
  tagline: 'HTTP, DNS, mail, P2P, CDN — the protocols apps use.',
  topics: [
    {
      title: 'Architectures: client-server vs P2P',
      html: `
<p>Before choosing protocols you have to choose <strong>how the processes are organized</strong>. There are two pure models (and almost everything real is a mix).</p>
<h4>Client-server</h4>
<ul>
<li>An <strong>always-on server</strong>, with a <strong>fixed, well-known IP address</strong>, hosted in a datacenter.</li>
<li><strong>Clients</strong> connect intermittently, may have dynamic IPs, and <strong>never talk to each other</strong>: everything goes through the server.</li>
<li>Examples: the Web, mail, many APIs.</li>
</ul>
<p><strong>The limitation</strong>: a single server <strong>does not scale</strong>. As users are added, all of them hit the same machine and the server's upload bandwidth becomes the bottleneck. The industry's answer was <strong>datacenters</strong> (thousands of servers + load balancing) and <strong>CDNs</strong> (replicating content close to the user).</p>
<h4>P2P (peer-to-peer)</h4>
<ul>
<li>There is no (or almost no) server: the <strong>peers</strong> — ordinary user machines, intermittent and with changing IPs — <strong>communicate directly</strong> with each other.</li>
<li>Examples: BitTorrent, and the core of many P2P streaming apps.</li>
</ul>
<p><strong>The star property: self-scalability.</strong> This is what you must be able to explain. In client-server, each new user <strong>only adds demand</strong>. In P2P, each new peer adds demand <strong>but also adds capacity</strong>: while downloading, it also <strong>serves</strong> pieces to others. The system <strong>grows with its own users</strong> instead of drowning in them — that's why the time to distribute a file to N users <strong>does not explode linearly</strong> as it does in client-server.</p>
<p><strong>The cons</strong>, which are also asked:</p>
<ul>
<li><strong>Complex management</strong>: peers come and go all the time (<em>churn</em>), nobody is in charge, and you have to solve how they find each other.</li>
<li><strong>Security</strong>: you are receiving data from strangers; it is hard to guarantee integrity and to avoid malicious peers.</li>
<li><strong>Incentives</strong>: <em>free-riding</em> (downloading without uploading) must be prevented. BitTorrent solves it with the <strong>tit-for-tat</strong> strategy: I give priority to whoever gives me the most.</li>
<li><strong>Asymmetric ISPs</strong>: home connections have <strong>much less upload than download</strong>, and P2P depends precisely on upload.</li>
</ul>
<span class="tip">Almost no real app is 100% pure: the usual thing is a <strong>hybrid</strong>. BitTorrent uses a <strong>centralized tracker</strong> (so peers can discover each other) and then the <strong>exchange is P2P</strong>. The centralized part solves "who's there?", the distributed part does the heavy lifting.</span>`,
    },
    {
      title: 'Processes, sockets and ports',
      widget: 'socket-detail',
      html: `
<p>An important precision: <strong>it is not "the machines" that communicate, it is PROCESSES</strong>. A host runs dozens of programs at once, and the network has to be able to deliver the data <strong>to the right one</strong>.</p>
<h4>The socket</h4>
<p>A <strong>socket</strong> is the <strong>door</strong> between the application and the transport layer: the app <strong>pushes</strong> messages through it and <strong>receives</strong> them through it. It is the <strong>interface</strong> (the API) between the two layers.</p>
<p>The interesting part is the <strong>split of control</strong>: the developer controls <strong>everything on the application side</strong>, but on the transport side can only choose <strong>the protocol (TCP or UDP)</strong> and tune a few parameters (buffer sizes, for example). The rest — how retransmission works, how congestion is controlled — <strong>is off limits</strong>: the operating system decides it.</p>
<p>In every communication there is a <strong>client</strong> process (the one that <strong>initiates</strong> contact) and a <strong>server</strong> process (the one that <strong>waits</strong> to be contacted). That distinction is <strong>per session, not per machine</strong>: in P2P, the same program acts as a client in one transfer and as a server in another.</p>
<h4>How the destination is identified</h4>
<p>Two things are needed: the <strong>IP address</strong> (locates the <em>host</em>) and the <strong>port number</strong> (identifies the <em>process</em> inside that host). The same reasoning as always: the street and the apartment.</p>
<p>Ports are <strong>16 bits</strong> (0–65535) and are divided into:</p>
<ul>
<li><strong>Well-known</strong> (0–1023): reserved for standard services. They are fixed <strong>by convention</strong> — so the client knows which port to connect to without asking. The ones to know: <strong>HTTP 80 · HTTPS 443 · DNS 53 · SMTP 25 · DHCP 67/68 · BGP 179</strong> (plus FTP 20/21, SSH 22, POP3 110, IMAP 143).</li>
<li><strong>Ephemeral</strong> (the high ones): the ones the operating system assigns <strong>to the client</strong> automatically. That's why your browser's <em>source port</em> is an odd number that changes on every connection.</li>
</ul>
<h4>What an app can ask of the transport layer</h4>
<p>There are <strong>four dimensions</strong>, and they justify why each app chooses what it chooses:</p>
<ul>
<li><strong>Reliable transfer</strong> — can it tolerate losing data or not?</li>
<li><strong>Throughput</strong> — does it need a guaranteed minimum rate?</li>
<li><strong>Timing</strong> — does it care about delay?</li>
<li><strong>Security</strong> — does it need confidentiality and integrity?</li>
</ul>
<p>And that separates two families:</p>
<ul>
<li><strong>Elastic apps</strong> (web, mail, file transfer): they need <strong>full reliability</strong> — a file missing bytes is useless — but they <strong>tolerate delay</strong>: if it takes one more second, nothing happens. → <strong>TCP</strong>.</li>
<li><strong>Real-time apps</strong> (VoIP, video calls, games): they <strong>tolerate loss</strong> — audio with a small gap is still understandable — but they <strong>hate delay</strong>, and they have a <strong>minimum throughput</strong> below which they don't work. → <strong>UDP</strong> with their own control.</li>
</ul>
<span class="warn">What the Internet does <strong>NOT</strong> guarantee: <strong>neither throughput nor timing</strong>. There is no standard transport that promises "I'll give you 2 Mbps" or "I'll deliver in under 50 ms" — that would require reserving resources in the network, and IP's <strong>best-effort</strong> model has no reservations. <strong>TCP</strong> gives you reliability and congestion control; <strong>UDP</strong> almost nothing (and precisely because of that it works for real time); and <strong>security</strong> is provided by neither: <strong>TLS</strong> adds it on top.</span>
<h4>Socket programming: UDP vs TCP (§2.7)</h4>
<p>The book implements the same application twice: the client sends a sentence and the server returns it in uppercase, on <strong>port 12000</strong>. The diagram runs that code line by line. The differences that are asked:</p>
<ul>
<li><strong>Socket type</strong>: <code>SOCK_DGRAM</code> for UDP, <code>SOCK_STREAM</code> for TCP. The client never chooses its port: the operating system assigns it an <strong>ephemeral</strong> one. The server does: it fixes it with <code>bind</code>, because clients need to know it.</li>
<li><strong>Who carries the destination address?</strong> In UDP, <strong>every</strong> <code>sendto</code> attaches the destination (IP, port), and <code>recvfrom</code> returns the message <strong>and the sender's address</strong>, which the server needs to reply. In TCP, <code>connect</code> sets up the connection once and afterwards <code>send</code>/<code>recv</code> <strong>carry no address</strong>.</li>
<li><strong>How many sockets the server has</strong>. In UDP, <strong>just one</strong> for all clients. In TCP, <strong>two kinds</strong>: the <strong>welcoming socket</strong> (the one that calls <code>listen</code>, the door new clients knock on) and one <strong>connectionSocket per client</strong>, created by <code>accept()</code> when the handshake completes (Fig. 2.28).</li>
<li><strong>The handshake</strong>: the client's <code>connect</code> triggers the three-way handshake against the welcoming socket. TCP does it in the operating system; the application never sees the SYNs.</li>
</ul>
<span class="warn">The classic confusion: believing the TCP server serves everyone through the welcoming socket. No: that socket <strong>only accepts connections</strong>. Each client's data goes through <strong>its own connectionSocket</strong>. They all share local port 12000, and TCP tells them apart by the <strong>4-tuple</strong>.</span>`,
    },
    {
      title: 'HTTP: the protocol of the Web',
      html: `
<p>A web page <strong>is not a file</strong>: it is a set of <strong>objects</strong> (the base HTML plus images, CSS, JS…), each with its own <strong>URL</strong>. The base HTML is the one that <em>references</em> the others, so the browser first requests it, parses it, and only then knows what else it has to fetch.</p>
<p>HTTP runs over <strong>TCP</strong> (port <strong>80</strong>; HTTPS <strong>443</strong>) — it needs reliability: a page missing bytes is useless.</p>
<h4>Stateless: the key design decision</h4>
<p>HTTP is <strong>stateless</strong>: the server <strong>remembers nothing</strong> about previous requests from the same client. Each request is handled as if it were the first.</p>
<p><strong>Why?</strong> Because keeping per-client state is <strong>expensive and fragile</strong>: you'd have to store information for millions of users, decide when to discard it, and handle what happens if the server crashes mid-session. Without state, <strong>any server can handle any request</strong> — which is what allows putting a thousand machines behind a load balancer. It is simple and it <strong>scales</strong>. The cost: if the app needs to remember something (a cart, a login), it has to be added from the outside → <strong>cookies</strong>.</p>
<h4>Non-persistent vs persistent connections</h4>
<ul>
<li><strong>Non-persistent</strong> (HTTP/1.0): a <strong>new TCP connection for each object</strong>, closed when done. Cost: <strong>2 RTTs per object</strong> — one for the <em>three-way handshake</em> and one for the request/response — plus the transmission time. And on top of that every new connection starts in <strong>slow start</strong>, so it never picks up speed. With 20 images, that's 40 RTTs.</li>
<li><strong>Persistent</strong> (HTTP/1.1, the default): the <strong>same connection</strong> is reused for several objects. The handshake is paid <strong>only once</strong> and TCP can ramp up. With <strong>pipelining</strong>, in addition, the client sends requests back to back <strong>without waiting</strong> for each response.</li>
</ul>
<span class="warn">HTTP/1.1 pipelining was left with a problem: responses must come back <strong>in the same order</strong> as the requests, so a large object in front <strong>blocks</strong> the small ones behind it. That is <strong>head-of-line blocking</strong> at the HTTP level, and it is exactly what HTTP/2 comes to solve.</span>
<h4>Anatomy of the messages</h4>
<p><strong>Request</strong>: request line (<strong>method + URL + version</strong>), headers, blank line and optional body. Headers to know:</p>
<ul>
<li><code>Host:</code> — <strong>mandatory in 1.1</strong>. The same server (the same IP) hosts <strong>many domains</strong> (<em>virtual hosting</em>), so without this header it wouldn't know which site is being requested.</li>
<li><code>User-agent:</code> — which browser it is (allows serving different versions). <code>Connection: close</code> — ask for the connection to be closed when done.</li>
</ul>
<p><strong>Methods</strong>: <strong>GET</strong> (request an object; parameters go in the URL), <strong>POST</strong> (send data <strong>in the body</strong> — for forms and for things that shouldn't end up in the URL), <strong>HEAD</strong> (like GET but <strong>headers only</strong>, no body: useful to check whether something changed or exists without downloading it), <strong>PUT</strong> and <strong>DELETE</strong>.</p>
<p><strong>Response</strong>: status line (version + code + phrase), headers and body. Codes by family — <strong>2xx</strong> success, <strong>3xx</strong> redirection, <strong>4xx</strong> client error, <strong>5xx</strong> server error:</p>
<ul>
<li><strong>200 OK</strong> · <strong>301 Moved Permanently</strong> (the object moved; the new URL comes in <code>Location:</code>)</li>
<li><strong>304 Not Modified</strong> — the response to the <em>conditional GET</em>: "it didn't change, use your copy". <strong>It has no body</strong>, and that's where all the savings are.</li>
<li><strong>400 Bad Request</strong> · <strong>404 Not Found</strong> · <strong>505 HTTP Version Not Supported</strong></li>
</ul>`,
    },
    {
      title: 'Cookies and web caching',
      html: `
<h4>Cookies: state on top of a stateless protocol</h4>
<p>HTTP is stateless, but e-commerce needs to remember who you are. Cookies add that memory <strong>without touching HTTP</strong>, with <strong>four components</strong>:</p>
<ol>
<li>A <code>Set-cookie:</code> header in the server's <strong>response</strong> (the first time, with a unique ID).</li>
<li>A <code>Cookie:</code> header in <strong>every following request</strong> from the browser to that site.</li>
<li>A <strong>cookie file</strong> stored on the user's host and managed by the browser.</li>
<li>A <strong>back-end database</strong>, where the ID is associated with the real state (the cart, the preferences, the session).</li>
</ol>
<p>Notice that <strong>the state does not travel</strong>: what travels is an <strong>identifier</strong>, and the state lives on the server. They enable carts, persistent login and personalization… and also <strong>tracking</strong>: if the same third party (an ad network) is embedded in many sites, it can correlate your path across all of them. Hence the whole <strong>privacy</strong> problem and third-party cookies.</p>
<h4>Web caching (proxy)</h4>
<p>A <strong>web cache</strong> keeps copies of recently requested objects and answers itself, without going to the origin server. Its distinctive trait: it is a <strong>server to the browser and a client to the origin</strong> — it acts both ways depending on who it is talking to.</p>
<p>The flow: the browser asks the cache for everything; if it has it (<strong>hit</strong>), it answers right away; if not (<strong>miss</strong>), it requests it from the origin, <strong>keeps a copy</strong> and returns it.</p>
<p><strong>Three benefits</strong>: lower <strong>response time</strong> (the cache is close), less <strong>traffic on the institution's access link</strong>, and — at scale — less load on origin servers. Typical <em>hit rates</em> range from <strong>0.2 to 0.7</strong>.</p>
<span class="tip"><strong>The book's quantitative example</strong>, which is the one asked: if the access link is at <strong>100% traffic intensity</strong>, the queuing delay <strong>tends to infinity</strong> and the network becomes unusable. With a cache that serves <strong>40%</strong> of the requests, only 60% crosses the link → the intensity drops to ~<strong>0.6</strong> and the delay falls to <strong>milliseconds</strong>. The moral: <strong>a cache is far cheaper than upgrading the access link</strong>, and that is exactly the idea that later scales up to CDNs.</span>
<h4>Conditional GET: how not to serve stale content</h4>
<p>The risk of caching is delivering an <strong>out-of-date</strong> copy. The fix is cheap: the cache sends a GET with the <code>If-Modified-Since:</code> header and the date of its copy.</p>
<ul>
<li>If the object <strong>did not change</strong>: the server answers <strong>304 Not Modified</strong> <strong>with no body</strong> — a few bytes are transferred instead of the whole object.</li>
<li>If it <strong>did change</strong>: it answers <strong>200 OK</strong> with the new object, and the cache updates its copy.</li>
</ul>`,
    },
    {
      title: 'HTTP/2 and HTTP/3',
      widget: 'http2-detail',
      html: `
<p>First, to avoid confusion: <strong>HTTP/2 and HTTP/3 do not change HTTP's semantics</strong>. The methods, status codes and headers are <strong>the same</strong>. What changes is <strong>how messages are carried</strong> underneath.</p>
<h4>The problem with HTTP/1.1</h4>
<p>With pipelining, responses must come back <strong>in order</strong>. If the first object is a 10 MB video and three 2 KB icons come after it, the icons <strong>wait anyway</strong>. That is <strong>head-of-line blocking at the HTTP level</strong>. The patch of the time was to open <strong>several TCP connections in parallel</strong> (typically 6 per domain), which is wasteful: more handshakes, more slow starts, more load on the server.</p>
<h4>HTTP/2: real multiplexing</h4>
<ul>
<li><strong>Binary framing</strong>: messages are split into small <strong>frames</strong>, each tagged with the <strong>stream</strong> it belongs to. Frames from different objects are <strong>interleaved</strong> over <strong>ONE single TCP connection</strong> — the video and the icons progress <strong>in parallel</strong>, and there's no longer any blocking by order.</li>
<li><strong>Stream prioritization</strong>: the client can say what matters most to it (the CSS before a footer image).</li>
<li><strong>Server push</strong>: the server sends objects it <strong>knows</strong> will be requested (the CSS referenced by the HTML) without waiting for the request.</li>
<li><strong>Header compression</strong> (HPACK): HTTP headers are repetitive and bulky; compressing them saves quite a lot.</li>
</ul>
<span class="warn"><strong>The problem HTTP/2 does NOT solve</strong>, and it's the classic question: <strong>TCP's head-of-line blocking</strong>. It solved HOL at the HTTP layer, but underneath there is still <strong>a single TCP connection</strong>, and TCP <strong>delivers in order</strong>. If <em>one</em> segment is lost, TCP holds back <strong>everything</strong> that arrived after it until it is retransmitted — and since <strong>all streams now share that connection</strong>, a single loss <strong>stalls all of them</strong>. Ironically, on lossy networks HTTP/2 can do <em>worse</em> than 1.1 with parallel connections.</span>
<h4>HTTP/3 = HTTP over QUIC</h4>
<p>The only way to fix TCP's HOL is <strong>not to use TCP</strong>. HTTP/3 runs over <strong>QUIC</strong>, which runs over <strong>UDP</strong> and implements in user space everything that was needed:</p>
<ul>
<li><strong>Multiplexing without HOL</strong>: QUIC knows about streams, so a loss in one <strong>only blocks that one</strong>; the rest keep going.</li>
<li><strong>Built-in security</strong>: TLS 1.3 goes <em>inside</em> QUIC, not as a separate layer.</li>
<li><strong>Faster setup</strong>: the transport and security handshakes are done <strong>together</strong> → <strong>1-RTT</strong>, and <strong>0-RTT</strong> on reconnection.</li>
<li><strong>Connection migration</strong>: the connection is identified by its own ID rather than by the 4-tuple, so it <strong>survives a network change</strong> (moving from WiFi to mobile data without dropping).</li>
</ul>
<span class="tip">The design moral: QUIC is implemented <strong>in user space, over UDP</strong>, and that is deliberate. Changing TCP would mean updating <strong>kernels and middleboxes all over the world</strong> (it would take decades, like IPv6); changing a browser library takes <strong>weeks</strong>. It's the same argument as "the application evolves fast, the network doesn't".</span>`,
    },
    {
      title: 'Mail: SMTP and IMAP',
      html: `
<p><strong>Three components</strong>: <strong>user agents</strong> (the mail client), <strong>mail servers</strong> (each user has a <strong>mailbox</strong> there, plus an <strong>outgoing message queue</strong>) and the <strong>SMTP</strong> protocol, which moves mail <strong>between servers</strong> over <strong>TCP port 25</strong>.</p>
<h4>How an email travels</h4>
<p>Alice writes → her user agent hands it to <strong>her</strong> mail server → the message goes into the <strong>outgoing queue</strong> → Alice's server opens a <strong>DIRECT</strong> SMTP connection to Bob's server → transfers it → it lands in Bob's <strong>mailbox</strong> → Bob reads it whenever he wants.</p>
<p><strong>Two details that are asked</strong>: (1) the connection is <strong>direct between the two servers</strong>, with no intermediaries hopping from server to server; (2) if Bob's server is down, Alice's <strong>does not discard the message</strong>: it leaves it in the queue and <strong>retries</strong> every ~30 minutes for days.</p>
<h4>The SMTP dialogue</h4>
<p>It is a <strong>human-readable text</strong> protocol (you can do it by hand with telnet): <code>HELO</code> (introduce yourself), <code>MAIL FROM</code> (sender), <code>RCPT TO</code> (recipient), <code>DATA</code> (the message goes here, ended by a line with a single period) and <code>QUIT</code>. The server answers with numeric codes (250 OK, 354…), just like HTTP.</p>
<p><strong>Historical restriction</strong>: the body must be <strong>7-bit ASCII</strong> — SMTP is from 1982. That's why attachments and non-ASCII characters are encoded with <strong>MIME / base64</strong>, which packs binary data into printable text (at the cost of ~33% more size).</p>
<span class="tip"><strong>The contrast that always comes up: SMTP is PUSH, HTTP is PULL.</strong> In SMTP the sender <strong>pushes</strong> the message to the destination server on its own initiative; in HTTP the receiver <strong>goes and fetches</strong> what it wants. It makes sense: you want the mail to arrive even if the recipient isn't looking.</span>
<h4>READING mail needs another protocol</h4>
<p>SMTP is <strong>useless</strong> for Bob to read his mailbox: it is a <em>sending</em> protocol (push), and Bob needs to <em>pull</em> messages that are already on the server. That's why there is a second family:</p>
<ul>
<li><strong>IMAP</strong> — messages <strong>stay on the server</strong>, organized in folders, and so does their <strong>state</strong> (read, replied, which folder). That is what lets you see the same mailbox <strong>identically from your phone and your laptop</strong>. It's the one used today.</li>
<li><strong>POP3</strong> — the old model: <strong>download and delete</strong> from the server. Simple, but with no shared state: each device sees something different.</li>
<li><strong>Webmail</strong> — the user agent is the browser, and the transport between you and the server is <strong>HTTP</strong>. But between servers <strong>it is still SMTP</strong>.</li>
</ul>
<p>A fine-grained comparison with HTTP: both use text dialogues with codes, but HTTP wraps <strong>each object in its own response</strong>, while SMTP puts <strong>all of the message's objects into one</strong> (multipart MIME).</p>`,
    },
    {
      title: 'DNS: names → IPs',
      widget: 'dns-detail',
      html: `
<p>Humans use names; machines, IPs. DNS is a <strong>distributed, hierarchical database</strong> + a query protocol, over <strong>UDP/53</strong> (small queries, without spending the handshake RTT). Centralized it would be: a single point of failure, a bottleneck, far from everyone, unmaintainable. It is not a user app: it is <strong>infrastructure for the other apps</strong> — HTTP doesn't start until DNS has answered.</p>
<p><strong>Hierarchy</strong>: <strong>Root</strong> (13 logical servers, hundreds of replicas via anycast IP) → <strong>TLD</strong> (.com, .ar) → <strong>Authoritative</strong> (each organization's definitive records). The <strong>Local DNS</strong> (the ISP's resolver, configured via DHCP) is not part of the hierarchy: it is a proxy + <strong>cache</strong>.</p>
<p><strong>Recursive vs iterative</strong>: the host makes a recursive query to the Local one ("resolve the whole thing for me"); the Local one resolves iteratively ("I don't know, ask this other one").</p>
<p><strong>Resource Records</strong> (name, value, type, TTL): <strong>A</strong> (name→IPv4; AAAA for v6), <strong>NS</strong> (delegation), <strong>CNAME</strong> (alias→canonical), <strong>MX</strong> (mail server). <strong>Caching with TTL</strong> offloads the roots — and that's why DNS changes "take time to propagate".</p>
<p>Besides translating: host aliasing, mail aliasing and <strong>load distribution</strong> (one name → several rotated IPs).</p>`,
    },
    {
      title: 'P2P: why it scales + BitTorrent',
      html: `
<h4>The analysis that proves self-scalability</h4>
<p>It is the <strong>star calculation</strong> of the topic: how long it takes to distribute a file of size <strong>F</strong> to <strong>N</strong> peers. The <strong>minimum possible time</strong> is compared in each architecture, looking at where the bottleneck is.</p>
<p><strong>Client-server</strong>: <span class="formula">D_cs ≥ max( N·F/u_s , F/d_min )</span></p>
<ul>
<li><strong>N·F/u_s</strong> — the server has to upload <strong>N copies</strong> of the file, one per client, with its upload bandwidth <em>u_s</em>. This term <strong>grows linearly with N</strong>.</li>
<li><strong>F/d_min</strong> — the <strong>slowest</strong> client cannot finish before downloading the file at its own speed.</li>
</ul>
<p><strong>P2P</strong>: <span class="formula">D_p2p ≥ max( F/u_s , F/d_min , N·F/(u_s + Σu_i) )</span></p>
<ul>
<li><strong>F/u_s</strong> — the server has to upload the file <strong>at least once</strong> (not N times: the peers pass it among themselves).</li>
<li><strong>F/d_min</strong> — same as before, the slowest one rules.</li>
<li><strong>N·F/(u_s + Σu_i)</strong> — the total upload capacity is now the server's <strong>PLUS that of all the peers</strong>.</li>
</ul>
<span class="tip"><strong>The comparison you must be able to state</strong>: in client-server, N is in the <strong>numerator</strong> and nothing grows below → time explodes <strong>linearly</strong> with the number of users. In P2P, N is on top <strong>but the denominator also grows with N</strong> (each new peer contributes its <em>u_i</em>) → time <strong>tends to level off</strong>. That is <strong>self-scalability</strong>, and it is the answer to "why does P2P scale and client-server doesn't?".</span>
<h4>BitTorrent</h4>
<p>The file is split into <strong>chunks</strong> of ~256 KB. A centralized <strong>tracker</strong> keeps the list of peers in the <strong>torrent</strong> (the swarm); when you join, it gives you a random subset to connect to. From then on, the exchange is <strong>purely P2P</strong>.</p>
<p>Peers periodically tell each other <strong>which chunks each one has</strong>, and that powers the protocol's two smart policies:</p>
<ul>
<li><strong>Rarest first</strong> — request the <strong>scarcest</strong> chunks in the swarm first. The goal is to <strong>equalize availability</strong>: if a chunk is held by a single peer and that peer leaves, <strong>the file is left incomplete for everyone</strong>. By replicating the rare ones first, the torrent becomes robust and no chunk turns into a bottleneck.</li>
<li><strong>Tit-for-tat</strong> — the answer to <em>free-riding</em>. Each peer preferentially uploads to the <strong>4 peers that are sending to it the fastest</strong> (its <em>unchoked</em> ones), and recomputes that ranking every <strong>~10 seconds</strong>. Whoever doesn't upload stops receiving: reciprocity is <strong>incentivized by the protocol</strong>, not by goodwill.</li>
<li><strong>Optimistic unchoke</strong> — every <strong>~30 seconds</strong> one more <strong>random peer</strong> is chosen and uploaded to without it having given anything yet. It serves two essential purposes: <strong>discovering better partners</strong> than the current ones, and letting <strong>newcomers get started</strong> — without this, a peer that has <em>nothing</em> could never give anything, and would never receive (a chicken-and-egg problem).</li>
</ul>
<p>Terminology: a peer with the complete file that only uploads is a <strong>seed</strong>; one that is still downloading, a <strong>leecher</strong>.</p>`,
    },
    {
      title: 'CDN and streaming (DASH)',
      widget: 'cdn-detail',
      html: `
<h4>The problem</h4>
<p>Video is, by far, <strong>the bulk of Internet traffic</strong>, and it has two annoying requirements: <strong>huge volume</strong> and <strong>heterogeneity</strong> (each user has a different bandwidth, and their own varies minute by minute). Serving that to millions from <strong>one</strong> datacenter does not scale: the outgoing link isn't enough, it makes no sense to send the same bytes thousands of times to the same region, and you can't fight <strong>physical distance</strong> (the speed of light is not negotiable).</p>
<p>The solution is to <strong>replicate the content</strong> on servers distributed around the world and deliver it <strong>from the closest one</strong>. Two opposite philosophies:</p>
<ul>
<li><strong>Enter deep</strong> (Akamai) — <strong>thousands of small clusters placed INSIDE the ISPs' networks</strong>, as close to the user as possible. Maximum proximity and minimum transit traffic; in exchange, a huge number of sites to manage.</li>
<li><strong>Bring home</strong> (Limelight) — <strong>fewer but larger clusters</strong>, located at <strong>IXPs</strong> (exchange points). Easier to manage, a bit farther from the user.</li>
</ul>
<h4>How you're sent to the right server: DNS</h4>
<p>The trick is elegant: redirection is done with <strong>DNS</strong>. When you request <code>video.example.com</code>, example.com's DNS doesn't give you an IP: it returns a <strong>CNAME</strong> that delegates to the CDN's domain. Your resolver then asks the <strong>CDN's DNS</strong>, which <strong>picks the cluster for you</strong> and answers with <em>that</em> IP.</p>
<p>By what criterion does it choose? By <strong>proximity to the resolver that asked</strong> (assuming you are close to your DNS) and by <strong>real-time latency and load measurements</strong>. It is, in effect, <strong>DNS doing global load balancing</strong> — a use that wasn't in its original design.</p>
<span class="warn">The weak point of that assumption: if you use a public DNS (8.8.8.8), the CDN sees <strong>the resolver, not you</strong>, and may send you to a far-away cluster. That's why the <strong>EDNS Client Subnet</strong> extension exists, which passes part of your subnet in the query.</span>
<h4>DASH: adaptive streaming</h4>
<p><strong>DASH</strong> (Dynamic Adaptive Streaming over HTTP) solves heterogeneity:</p>
<ul>
<li>The video is <strong>encoded at several qualities</strong> (different bit rates) and each version is split into <strong>chunks</strong> of a few seconds.</li>
<li>A <strong>manifest</strong> tells the client which versions exist and where each chunk is.</li>
<li><strong>The CLIENT measures its bandwidth</strong> and decides, <strong>chunk by chunk</strong>, which quality to request. If the connection improves, it goes up in quality; if it worsens, it goes down — <strong>without interrupting playback</strong>. It's what you see when YouTube goes from blurry to sharp on its own.</li>
</ul>
<span class="tip">The two design decisions that are asked: <strong>(1) the intelligence is in the CLIENT</strong>, not the server — the server only serves files over HTTP, so <strong>ordinary web infrastructure and existing CDNs</strong> can be used, with no special streaming servers and no per-user state; <strong>(2) it runs over HTTP/TCP</strong>, which lets it <strong>traverse NATs and firewalls without trouble</strong> (port 80/443 is open everywhere). It's a case where building "on what already works" beat designing a custom protocol.</span>`,
    },
  ],
};
