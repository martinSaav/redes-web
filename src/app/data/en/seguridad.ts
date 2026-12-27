import { Section } from '../content';

export const SEGURIDAD: Section = {
  slug: 'seguridad',
  title: 'Network Security',
  short: 'Security',
  icon: '🔐',
  color: '#ef4444',
  layerTag: 'Block 7 · Ch. 8',
  tagline: 'Crypto, authentication, TLS, IPsec, WPA, firewalls.',
  topics: [
    {
      title: 'The desired properties',
      widget: 'secprops-detail',
      html: `
<p>"Security" isn't one thing: it's <strong>five distinct, independent properties</strong>, and <strong>each one is achieved with a different mechanism</strong>.</p>
<ul>
<li><strong>Confidentiality</strong>: nobody else can <em>read</em> it. Attacked by <strong>sniffing</strong>; achieved with <strong>encryption</strong>.</li>
<li><strong>Integrity</strong>: nobody can <em>modify</em> it unnoticed. Attacked by <strong>tampering in transit</strong>; achieved with <strong>hash + MAC/HMAC</strong>.</li>
<li><strong>Authentication</strong>: knowing <em>whom</em> you're talking to (entity and message origin). Attacked by <strong>impersonation, MITM and replay</strong>; achieved with <strong>nonces + signature/MAC + certificates</strong>.</li>
<li><strong>Non-repudiation</strong>: the sender can't later <em>deny</em> having sent it. Achieved <strong>only with a digital signature</strong>.</li>
<li><strong>Availability</strong>: the service stays up. Attacked by <strong>DoS/DDoS</strong>; defended with <strong>redundancy, filtering and rate limiting</strong>.</li>
</ul>
<span class="warn"><strong>The three confusions that are asked:</strong> <strong>(1)</strong> integrity ≠ confidentiality: a message can arrive intact but read by everyone, or encrypted but altered; <strong>(2)</strong> <strong>encrypting doesn't authenticate</strong>: a message being encrypted doesn't prove who sent it; <strong>(3)</strong> <strong>HMAC doesn't give non-repudiation</strong>, because both ends share the secret and either of them could have generated it.</span>`,
    },
    {
      title: 'Threats',
      widget: 'mitm-detail',
      html: `
<p><strong>Passive</strong> (they observe, hard to detect): <strong>sniffing</strong>. <strong>Active</strong>: <strong>spoofing</strong> (fake source IP), <strong>MITM</strong> (gets in the middle and impersonates each party, the threat that justifies certificates), <strong>hijacking</strong> (taking over a session by guessing sequence numbers), <strong>replay</strong> (resending a recorded valid message, defense: nonces), <strong>DoS/DDoS</strong> (SYN flood → SYN cookies), <strong>DNS poisoning / pharming</strong>, malware.</p>`,
    },
    {
      title: 'Symmetric, asymmetric and hybrid: the full picture',
      widget: 'crypto-detail',
      html: `
<p>There are <strong>two families</strong> of cryptography, with opposite virtues, and the answer to "which one is used?" is <strong>both, combined</strong>.</p>
<p><strong>1 · Symmetric</strong> (AES, 3DES): <strong>one and the same key</strong> encrypts and decrypts. It's <strong>very fast</strong>, ideal for bulk data. Its two problems: <strong>how to distribute the key</strong> to someone you've never met without it being intercepted, and that it <strong>doesn't scale</strong>: for N users who want to talk to each other you need <strong>N(N−1)/2</strong> different keys.</p>
<p><strong>2 · Asymmetric</strong> (RSA, Diffie-Hellman, ECC): each party has a <strong>key pair</strong>. The <strong>public</strong> one is freely distributed, the <strong>private</strong> one never leaves its owner. What's encrypted with one can <strong>only</strong> be opened with the other. For <strong>confidentiality</strong> you encrypt with the <strong>receiver's public key</strong> (only they can open it). It solves key distribution and brings it down to <strong>2N</strong> keys… but it's <strong>~1000× slower</strong>: encrypting a whole video with RSA would be unfeasible.</p>
<p><strong>3 · Hybrid</strong> ⭐: what's actually used: <strong>each one is used for what it's good at</strong>. Asymmetric <strong>just once</strong>, to agree on a <strong>symmetric session key</strong>; and from then on <strong>AES for all the traffic</strong>. Since the session key is short, the cost of asymmetric crypto is paid once and doesn't hurt.</p>
<span class="tip"><strong>This is exactly TLS/HTTPS</strong> (and SSH, and VPNs). Also, since the session key is <strong>different per connection</strong>, breaking one doesn't compromise the others. The authenticity of the public key is guaranteed by the <strong>certificate</strong>: without it, the whole scheme falls to MITM.</span>
<p><strong>RSA</strong> rests on the fact that <strong>factoring the product of two large primes is unfeasible</strong> (<span class="formula">c = m^e mod n · m = c^d mod n</span>). <strong>Diffie-Hellman</strong> solves something else: it lets two parties <strong>agree on a shared key over an insecure channel without ever transmitting it</strong> (it rests on the hardness of the discrete logarithm). It's also vulnerable to MITM unless combined with authentication.</p>`,
    },
    {
      title: 'Block cipher modes: ECB vs CBC',
      widget: 'cbc-detail',
      html: `
<p>A symmetric cipher like AES works on <strong>fixed-size blocks</strong>. Choosing <em>how</em> to chain those blocks (the <strong>mode of operation</strong>) is as important as the algorithm.</p>
<p><strong>ECB</strong> (Electronic Code Book) is the obvious approach: encrypt <strong>each block separately</strong>, with no relation between them. It has a serious flaw: <strong>identical plaintext blocks produce identical ciphertext blocks</strong> → the message's <strong>structure leaks</strong>. The canonical example is the penguin image: encrypted with ECB <strong>you can still recognize the drawing</strong>. The attacker decrypts nothing, but sees what repeats and where.</p>
<p><strong>CBC</strong> (Cipher Block Chaining) fixes it by <strong>chaining</strong>: each block is mixed (XOR) with the <strong>ciphertext of the previous block</strong> before being encrypted (<span class="formula">c_i = K(m_i ⊕ c_(i−1))</span>) and the first is mixed with a <strong>random IV (initialization vector)</strong> sent in the clear. Result: repeated blocks give different ciphertexts, and <strong>the same message encrypted twice looks different</strong> (because the IV changes).</p>
<span class="warn"><strong>NEVER reuse an IV with the same key.</strong> If the IV repeats, the patterns come back and the encryption becomes attackable: it's exactly <strong>what broke WEP</strong> (an IV of only 24 bits, which repeated after a few hours of traffic).</span>`,
    },
    {
      title: 'Authentication: the ap1.0 → ap5.0 ladder',
      widget: 'authproto-detail',
      html: `
<p>The chapter's most-asked story: how each "obvious" attempt at authentication breaks.</p>
<ul>
<li><strong>ap1.0</strong>: "I am Alice": <strong>anyone can say that</strong>.</li>
<li><strong>ap2.0</strong>: + her IP address: falls to <strong>IP spoofing</strong> (nothing stops you from setting a fake source IP).</li>
<li><strong>ap3.0</strong>: + a password: falls to <strong>sniffing</strong> (it travels in the clear; hear it once and you're done).</li>
<li><strong>ap3.1</strong>: an <em>encrypted</em> password: <strong>falls anyway, to replay</strong>. And this is the fine point: Trudy <strong>doesn't need to decrypt anything</strong>: she records the encrypted bytes as they are and <strong>resends</strong> them. Bob decrypts them, they check out, and he lets her in.</li>
<li><strong>ap4.0</strong> ✔: Bob sends a <strong>nonce R</strong> (a random, use-once number) and Alice replies <span class="formula">K(R)</span>. Since R <strong>changes on every attempt</strong>, anything recorded earlier is useless.</li>
<li><strong>ap5.0</strong>: the same idea with a <strong>public key</strong>: Alice <strong>signs the nonce with her private key</strong> and Bob verifies with the public one. Advantage: no prior shared secret is needed. But it <strong>falls to MITM</strong> if Trudy manages to make Bob believe that <em>her</em> public key is Alice's.</li>
</ul>
<span class="tip">The two morals: the <strong>nonce</strong> proves Alice is <strong>alive and responding NOW</strong> (it kills replay), and public-key cryptography <strong>always needs certificates</strong> to avoid MITM. And the general one: <strong>encrypting is not authenticating</strong>.</span>`,
    },
    {
      title: 'Integrity: hash, HMAC, digital signature and PKI',
      widget: 'sign-detail',
      html: `
<p>Four steps, each one plugging the previous one's hole.</p>
<p><strong>1 · Cryptographic hash</strong> (SHA-256; MD5 and SHA-1 are no longer secure): a <strong>fixed-size</strong>, <strong>one-way</strong>, collision-resistant fingerprint. It detects alterations… <strong>but not against an attacker</strong>: since the hash is public, Trudy can change the message <strong>and recompute the fingerprint</strong>.</p>
<p><strong>2 · MAC / HMAC</strong>: the message is mixed with a <strong>shared secret</strong> before hashing. Now Trudy can't forge a valid fingerprint → <strong>integrity + origin authentication</strong>. <em>Mind the acronym: Message Authentication Code ≠ the layer-2 MAC address.</em> Its limit: since <strong>both ends share the secret, both can generate it</strong> → <strong>no non-repudiation</strong>.</p>
<p><strong>3 · Digital signature</strong>: the message's hash is computed and <strong>encrypted with the sender's PRIVATE key</strong> (the reverse of confidentiality, which used the receiver's public key). Anyone verifies it with the public one. It gives integrity + authentication + <strong>NON-REPUDIATION</strong>, because <strong>only the owner of the private key could have generated it</strong>. The <strong>hash</strong> is signed rather than the whole message for efficiency.</p>
<p><strong>4 · Certificates and PKI</strong>: everything above assumes you have the <strong>right public key</strong>. If Trudy substitutes the public key, signs with her own and makes Bob believe she's Alice → <strong>MITM</strong>. Solution: a <strong>CA</strong> verifies the identity and <strong>signs an X.509 certificate</strong> (identity + public key + validity + the CA's signature). The browser validates it with the CA's public key it already has in its <strong>trust store</strong>, following the <strong>chain of trust</strong> up to a <strong>root CA</strong>.</p>
<span class="warn">Two confusions that are asked: <strong>(1)</strong> neither HMAC nor signatures <strong>hide</strong> the message. They give integrity/authentication, <strong>not confidentiality</strong>; for that you have to encrypt separately. <strong>(2)</strong> integrity and confidentiality are <strong>independent</strong>: one doesn't imply the other.</span>`,
    },
    {
      title: 'Secure e-mail and PGP (§8.5)',
      html: `
<p>Security can be added at <strong>any of the top four layers</strong>, and the chapter goes through them top to bottom: e-mail (application), TLS (transport), IPsec (network) and 802.11 (link). Why at several layers and not just the network layer? For two reasons: network-layer security gives "blanket coverage", but it <strong>can't authenticate a user</strong> (a shopping site can't identify its customer with IPsec), and it's also <strong>much easier to deploy something at the higher layers</strong>: the client's and the server's code is enough.</p>
<h4>Designing secure e-mail, step by step</h4>
<p>Alice wants to send Bob an email, and Trudy wants to interfere. What they want: <strong>confidentiality</strong>, <strong>sender authentication</strong>, <strong>integrity</strong> and <strong>receiver authentication</strong> (Alice really is writing to Bob and not to an impostor).</p>
<ol>
<li><strong>Confidentiality only (Fig. 8.19)</strong>: encrypting everything with Bob's public key would be slow for long messages. So Alice picks a random <strong>symmetric session key K<sub>S</sub></strong>, encrypts the message with K<sub>S</sub>, encrypts K<sub>S</sub> with <strong>Bob's public key</strong>, and sends both together. Bob recovers K<sub>S</sub> with his private key and uses it to decrypt the message. It's the <strong>hybrid scheme</strong>.</li>
<li><strong>Authentication and integrity only (Fig. 8.20)</strong>: Alice computes the message's <strong>hash</strong>, <strong>signs it with her private key</strong> and sends the message in the clear along with the signature. Bob verifies the signature with <strong>Alice's public key</strong> and compares it with his own hash of the message.</li>
<li><strong>All three together (Fig. 8.21)</strong>: Alice first builds step 2's package (message + signed hash) and then treats it as a message and applies step 1 (encryption with K<sub>S</sub>, and K<sub>S</sub> encrypted with Bob's public key).</li>
</ol>
<p>Note the detail that is asked: <strong>each of them uses public-key cryptography TWICE</strong>. Alice uses <strong>her private key</strong> (to sign) and <strong>Bob's public key</strong> (to encrypt K<sub>S</sub>). Bob uses <strong>his private key</strong> (to recover K<sub>S</sub>) and <strong>Alice's public key</strong> (to verify the signature).</p>
<span class="warn">The remaining problem: Alice needs Bob's public key and vice versa. If Trudy manages to make Alice believe that <em>her</em> public key is Bob's, she receives the messages meant for Bob. The usual solution is <strong>certificates from a CA</strong>.</span>
<h4>PGP (Pretty Good Privacy)</h4>
<p>It was written by <strong>Phil Zimmermann in 1991</strong> and its design is, in essence, that of Fig. 8.21. Depending on the version it uses MD5 or SHA for the hash; CAST, triple-DES or IDEA as the symmetric cipher; and RSA for public-key encryption.</p>
<ul>
<li>On installation it generates the user's key pair. The public key is published on their website or a key server; the private key is protected with a <strong>password</strong>.</li>
<li>It allows <strong>signing</strong>, <strong>encrypting</strong>, or <strong>both</strong>. A signed message looks like the plaintext followed by a <code>BEGIN PGP SIGNATURE</code> block, which is the signed hash; an encrypted one is an entirely unreadable <code>BEGIN PGP MESSAGE</code> block.</li>
<li><strong>Certification without a CA: the web of trust.</strong> Alice can certify any key/user pair she believes legitimate, and can declare that she trusts another user to vouch for more keys. There are even <strong>key-signing parties</strong>: people meet in person, exchange public keys and sign them with their private keys.</li>
</ul>
<span class="tip">Why it's in the chapter: it's the example that <strong>with the pieces already seen</strong> (symmetric encryption, public-key encryption, hash, signature) a complete system can be built. And the difference from TLS: PGP uses <strong>distributed trust</strong> (web of trust) instead of <strong>central authorities</strong> (CAs).</span>`,
    },
    {
      title: 'TLS (transport) → HTTPS',
      widget: 'tls-detail',
      html: `
<p><strong>TLS</strong> is the previous section's <strong>hybrid</strong> scheme, made into a protocol. It sits <strong>between the application and TCP</strong>: the app hands bytes to TLS, TLS encrypts them and passes them to TCP. That's why <strong>HTTPS = HTTP over TLS</strong>, without changing HTTP at all, and that's also why SMTP, IMAP and any other app use it.</p>
<h4>The three phases</h4>
<ol>
<li><strong>Handshake</strong>: client and server reach agreement. The server sends its <strong>certificate</strong> (with its public key signed by a CA); the client <strong>validates it against its trust store</strong>. Only then does it know it's talking to whom it thinks.</li>
<li><strong>Key derivation</strong>: a shared secret is agreed (<strong>PMS</strong>, the <em>Pre-Master Secret</em>) and the <strong>Master Secret</strong> (MS) is derived from it.</li>
<li><strong>Data transfer</strong>: all traffic is encrypted with <strong>symmetric</strong> (fast) cryptography, in <em>records</em> with their MAC.</li>
</ol>
<h4>Why 4 keys come out and not 1</h4>
<p>From the Master Secret <strong>four</strong> different keys are derived: <strong>one encryption key and one MAC key for EACH direction</strong> of the communication. The reason: using separate keys for encrypting and authenticating, and separate per direction, <strong>isolates the risks</strong>. If one is compromised not everything falls, and attacks that mix messages from one direction with the other (reflection) are avoided.</p>
<p>This is the book's simplified TLS, close to TLS 1.2. In <strong>TLS 1.3</strong> encryption already includes integrity (AEAD), so there are no separate MAC keys.</p>
<h4>The three defenses that are asked</h4>
<ul>
<li><strong>Nonces</strong>: client and server each contribute a random number to the handshake, so <strong>the Master Secret is different in every session</strong>. That prevents <strong>replaying an entire session</strong>: recording yesterday's handshake is useless today.</li>
<li><strong>Sequence numbers</strong>: they're included in the computation of each record's MAC. They prevent <strong>replay or reordering WITHIN</strong> a single session. And since they're in the MAC and not in the clear, they can't be forged.</li>
<li><strong>close-notify</strong>: an explicit, authenticated close message. Without it, an attacker could <strong>cut the TCP connection midway</strong> and make the receiver believe the message ended there (<strong>truncation attack</strong>): dangerous if what's cut is, say, the final part of a transaction.</li>
</ul>
<h4>TLS 1.3</h4>
<ul>
<li><strong>1-RTT handshake</strong> (versus 2 in TLS 1.2), and <strong>0-RTT</strong> when reconnecting to a known server: useful data is sent in the first message. This matters enormously for web latency.</li>
<li><strong>Old, broken ciphers were removed</strong> (RC4, MD5, SHA-1, RSA key exchange): instead of "negotiate and hope they choose well", they're simply <strong>not available</strong>.</li>
<li><strong>Forward secrecy by default</strong>: key exchange is always <strong>ephemeral Diffie-Hellman</strong>. Key consequence: if someone steals the server's private key tomorrow, <strong>they can't decrypt the traffic they recorded yesterday</strong>, because the session keys were temporary and no longer exist.</li>
</ul>
<span class="tip">It ties in with the rest of the chapter: TLS is <strong>hybrid</strong> (asymmetric to agree, symmetric for bulk), uses <strong>certificates</strong> to stop MITM, <strong>MACs</strong> for integrity and <strong>nonces</strong> against replay. It's the integrating example of everything above.</span>`,
    },
    {
      title: 'IPsec (network) → VPNs',
      widget: 'ipsec-detail',
      html: `
<p>If TLS protects <strong>one connection</strong> from the transport layer, <strong>IPsec protects datagrams at the NETWORK layer</strong>. The difference in height has a big consequence: it's <strong>transparent to applications</strong>: it protects <em>all</em> IP traffic (including UDP, ICMP and whatever else) <strong>without apps having to know or be modified</strong>.</p>
<h4>Security Associations (SA)</h4>
<p>Before sending anything, the ends set up an <strong>SA</strong>: a "contract" fixing <strong>which keys and algorithms</strong> are used. Two details that are asked:</p>
<ul>
<li>SAs are <strong>UNIDIRECTIONAL</strong>: two-way communication needs <strong>two</strong>.</li>
<li>Each is identified by an <strong>SPI</strong> (Security Parameter Index), which travels in the packet so the receiver knows <strong>which SA to apply</strong> when decrypting it.</li>
</ul>
<h4>The two modes</h4>
<ul>
<li><strong>Transport mode</strong>: <strong>only the payload</strong> is protected; the original IP header stays <strong>visible</strong>. It's the <strong>host-to-host</strong> case, between two machines speaking IPsec directly.</li>
<li><strong>Tunnel mode</strong>: the <strong>ENTIRE IP datagram</strong> (header included) is encrypted and <strong>encapsulated as the payload of a new datagram</strong>. It's the case of <strong>gateway-to-gateway VPNs</strong>, and it has a key advantage: since the original header goes inside, encrypted, <strong>the internal IPs</strong> of both networks <strong>are hidden</strong>. An observer only sees traffic between the two gateways, without knowing who's talking to whom inside.</li>
</ul>
<h4>The two protocols</h4>
<ul>
<li><strong>AH</strong> (Authentication Header): gives <strong>integrity and origin authentication</strong>, but <strong>NO confidentiality</strong>: the data travels <strong>in the clear</strong>, only authenticated. It's hardly used.</li>
<li><strong>ESP</strong> (Encapsulating Security Payload): adds <strong>confidentiality</strong> to the above. It's <strong>the one used practically always</strong>: if you're going to set up all the cryptographic machinery, there's little point leaving the data readable.</li>
</ul>
<h4>IKE</h4>
<p>Configuring SAs by hand on hundreds of devices would be unfeasible. <strong>IKE</strong> (Internet Key Exchange) is <strong>IPsec's "handshake"</strong>: it authenticates the parties (with certificates or a shared secret) and <strong>automatically negotiates</strong> the SAs, algorithms and keys. Including their <strong>periodic renewal</strong>. It's the functional equivalent of the TLS handshake.</p>
<span class="tip"><strong>TLS vs IPsec</strong>, the comparison that closes the topic: <strong>TLS</strong> sits at <strong>transport</strong>, protects <strong>one application at a time</strong> (and the app has to use it explicitly), but deploys without touching the operating system. <strong>IPsec</strong> sits at the <strong>network</strong> layer, protects <strong>ALL traffic transparently</strong>, and that's why it's what's used for <strong>VPNs</strong>: connecting two branch offices or a remote employee as if they were on the same private LAN.</span>`,
    },
    {
      title: 'Secure WiFi: WEP → WPA2 → WPA3',
      widget: 'wpa-detail',
      html: `
<p>The chapter's perfect case study: a story of <strong>three attempts</strong>, each falling to a different, concrete design mistake.</p>
<h4>WEP: how NOT to do it</h4>
<p>WEP used the <strong>RC4</strong> stream cipher with a shared key plus an <strong>IV</strong> sent <strong>in the clear</strong> in every frame. Its flaws:</p>
<ul>
<li><strong>An IV of only 24 bits.</strong> On a network with traffic, IVs <strong>run out and repeat within a few hours</strong>. And with a stream cipher, <strong>reusing the (key, IV) pair is fatal</strong>: if two frames are encrypted with the same keystream, XORing the two ciphertexts <strong>cancels the key</strong> and leaves the XOR of the two plaintexts. It's exactly the golden rule from the cipher-modes topic: <strong>never reuse an IV with the same key</strong>.</li>
<li><strong>Short keys</strong> (40 bits in the original version) and <strong>static</strong> ones: the same for all users and with no rotation.</li>
<li><strong>Integrity with CRC-32</strong>, which is a <strong>linear, non-cryptographic</strong> checksum: an attacker can modify the message and <strong>adjust the CRC</strong> so it still checks out. It wasn't a MAC.</li>
<li><strong>No mutual authentication</strong>: the client didn't verify the AP → a <strong>rogue AP</strong> is trivial.</li>
</ul>
<p>Result: today a WEP network is broken in <strong>minutes</strong> with public tools.</p>
<h4>802.11i / WPA2: the four phases</h4>
<ol>
<li><strong>Discovery</strong>: the AP advertises its presence and which authentication and encryption forms it supports; the client chooses.</li>
<li><strong>Mutual authentication and master key (MSK)</strong>: here the two variants diverge:
<ul>
<li><strong>Enterprise</strong>: authentication with <strong>EAP</strong> against an external <strong>authentication server (AS)</strong>, typically RADIUS. Each user has <strong>their own credentials</strong>, and the AP only acts as intermediary. It's <strong>mutual authentication</strong>: the client also verifies the server, so a rogue AP won't get through.</li>
<li><strong>Personal (PSK)</strong>: a <strong>pre-shared key</strong>. Your home WiFi password.</li>
</ul>
</li>
<li><strong>Four-way handshake</strong>: client and AP exchange <strong>nonces</strong> and derive the session keys from them. Out comes a <strong>pairwise key (PTK)</strong>, different for each client, plus a <strong>group key (GTK)</strong> shared for <strong>broadcast/multicast</strong> traffic. It also serves to <strong>confirm both know the master key</strong> without transmitting it.</li>
<li><strong>Encrypted traffic</strong>: with <strong>AES-CCMP</strong> (AES in a mode that gives confidentiality <em>and</em> integrity with a real MAC, not a CRC).</li>
</ol>
<span class="tip">The two fine points of the four-way handshake: <strong>(1)</strong> session keys are <strong>per client and per session</strong>, so knowing the password isn't enough to read someone else's traffic. But in WPA2-Personal, whoever knows it <strong>and also captures that client's handshake</strong> can derive their PTK and decrypt it: the PTK comes from the password plus nonces and MACs that travel in the clear. <strong>WPA2-Enterprise</strong> (each user has their own master key) and <strong>WPA3-SAE</strong> prevent it; <strong>(2)</strong> the master key <strong>never travels</strong> over the air: what travels are nonces, and the keys are <em>derived</em> on both sides. It's the same idea as ap4.0's nonces.</span>
<h4>KRACK and WPA3</h4>
<p><strong>KRACK</strong> (2017) attacked precisely the <em>four-way handshake</em>: by forcing the <strong>retransmission</strong> of one of the messages, it made the client <strong>reinstall an already-used key</strong> and <strong>reset its nonce counter</strong> → keystream reuse came back, WEP's same sin. The serious part is that it was a flaw in the <strong>protocol</strong>, not in an implementation.</p>
<p><strong>WPA3</strong> (2018) still uses the four-way handshake, but it <strong>doesn't let a key already in use be reinstalled</strong>. It also adds:</p>
<ul>
<li><strong>SAE</strong> (<em>Simultaneous Authentication of Equals</em>) before the four-way handshake: a Diffie-Hellman-like exchange that produces the master key and makes <strong>offline dictionary attacks unfeasible</strong>. With WPA2, by capturing the handshake you could try passwords without limit on your own machine; with SAE each attempt requires <strong>interacting with the network</strong>.</li>
<li><strong>Forward secrecy</strong>: if someone discovers the WiFi password tomorrow, <strong>they can't decrypt the traffic they recorded yesterday</strong>.</li>
<li><strong>Longer keys</strong> and encryption (albeit unauthenticated) on <strong>open networks</strong>, so on a public WiFi the person next to you can't read your traffic in the clear.</li>
</ul>
<span class="warn">Mind the scope, which is asked: WPA/WPA2/WPA3 protect <strong>only the wireless link</strong>, between your device and the AP. <strong>From there on the traffic travels as usual</strong>. That's why <strong>WPA doesn't replace TLS</strong>: for end-to-end protection you still need HTTPS, and that's why connecting to a public WiFi is risky even if it has a password.</span>`,
    },
    {
      title: '4G/5G security: authentication and key agreement (AKA, §8.8.2)',
      html: `
<p>The goals are the same as in 802.11: the mobile and the base station <strong>derive a symmetric key</strong> to encrypt what travels over the air, the network <strong>authenticates the device</strong> and the device <strong>authenticates the network</strong>. That last one isn't a detail: there are documented cases of <strong>fake base stations</strong> luring phones in to attack them. The difference from WiFi is that the mobile may be on its home network or on a <strong>visited network</strong>, and then both networks have to cooperate.</p>
<p>The players (Fig. 8.33): the mobile (M), the base station (BS), the <strong>MME</strong> of the network it connects to and the <strong>HSS</strong> of its home network. The MME and HSS together play the role of 802.11's authentication server. The protocol's key: the mobile and the HSS share a secret <strong>in advance</strong>, <strong>K<sub>HSS-M</sub></strong>, stored on the <strong>SIM card</strong> and in the HSS's database.</p>
<h4>The 4G AKA protocol, step by step</h4>
<ol>
<li><strong>(a) Request to the HSS</strong>: the mobile sends an <em>attach</em> message with its <strong>IMSI</strong>. The MME forwards it to the home network's HSS together with information about the visited network.</li>
<li><strong>(b) The HSS's reply</strong>: with K<sub>HSS-M</sub>, the HSS computes an <strong>auth_token</strong> (something only someone who knows the secret could generate, for example the IMSI encrypted with K<sub>HSS-M</sub>) and an <strong>expected response xres<sub>HSS</sub></strong>. The MME keeps xres<sub>HSS</sub> and passes the token to the mobile. The MME only acts as intermediary: <strong>it never learns the secret</strong>.</li>
<li><strong>(c) The mobile authenticates the network</strong>: it decrypts the auth_token with its secret; if it gets its IMSI, it knows its legitimate HSS is on the other side. Then it computes <strong>res<sub>M</sub></strong>, doing the same computation the HSS did, and sends it to the MME.</li>
<li><strong>(d) The network authenticates the mobile</strong>: the MME compares res<sub>M</sub> with xres<sub>HSS</sub>. If they match, the mobile has proven it knows the secret. The MME announces that <strong>mutual authentication</strong> is complete and passes keys to the base station.</li>
<li><strong>(e) Key derivation</strong>: the mobile and the base station derive the keys to encrypt their frames, <strong>separate for the data plane and the control plane</strong>, with <strong>AES</strong> as in 802.11.</li>
</ol>
<h4>What changes in 5G</h4>
<ul>
<li>In 4G the decision is made by the <strong>visited</strong> network's MME; in 5G it's made by the <strong>home</strong> network, and the visited one becomes an intermediary.</li>
<li>Besides AKA, 5G adds <strong>AKA'</strong> (similar, but over <strong>EAP</strong>, like 802.11) and a protocol for <strong>IoT</strong> that doesn't need a prior shared secret.</li>
<li>The <strong>IMSI is encrypted with a public key</strong>, so the device's permanent identity <strong>never travels in the clear</strong>.</li>
</ul>
<span class="tip">It's the same pattern as the authentication ladder: proving you know a secret <strong>without sending it</strong>, and in both directions. Compared with WPA2: the SIM plays the role of the password, and the HSS that of the authentication server.</span>`,
    },
    {
      title: 'Firewalls and IDS/IPS',
      widget: 'firewall-detail',
      html: `
<p>A <strong>firewall</strong> has <strong>three goals</strong> that are asked together: <strong>(1)</strong> ALL traffic between inside and outside goes through it, <strong>(2)</strong> only what the policy authorizes gets through, <strong>(3)</strong> it is itself <strong>resistant</strong> to attacks (if it gets compromised, it was all for nothing).</p>
<p><strong>Stateless (packet) filter</strong>: decides with <strong>fixed rules on header fields</strong>. IPs, ports, protocol, flags. It evaluates each packet <strong>in isolation, with no memory</strong>. It's <strong>very fast</strong>, but <strong>blind to context</strong>: since letting web replies in requires allowing incoming traffic from port 80 to high ports, an attacker can <strong>forge a packet with source port 80 and the ACK flag</strong> and <strong>slip in</strong> even though that connection never existed (it's animated in the diagram).</p>
<p><strong>Stateful firewall</strong>: keeps a <strong>connection table</strong> and only lets in traffic that <strong>matches a connection the internal network initiated</strong>. The same forged packet from before <strong>is dropped</strong>, because there's no matching entry. When the connection closes (FIN) or times out, the entry is deleted. Cost: <strong>state must be kept</strong> (memory and CPU per connection).</p>
<p><strong>Application gateway / proxy</strong>: rather than looking at headers, it <strong>terminates the connection</strong> and inspects the <strong>application-layer content</strong>, opening the connection to the destination itself. It allows <strong>per-user</strong> policies and content filtering; in exchange it's slower and you need one per application.</p>
<p><strong>DMZ architecture</strong>: public servers (web, mail, DNS) go in an <strong>intermediate zone between two firewalls</strong>, not in the internal network. Why? Because they're the <strong>most exposed</strong>: they have to accept connections from anyone. If the web server is compromised, the attacker is <strong>trapped in the DMZ</strong>, with the internal firewall still in the way.</p>
<p><strong>IDS vs IPS</strong>: both do <strong>deep packet inspection</strong> (they look at content, not just headers) and detect by <strong>signature</strong> (a database of known attacks, <em>Snort</em>) or by <strong>anomaly</strong> (statistical deviations from normal traffic: they catch new attacks, but with more <strong>false positives</strong>). The difference: the <strong>IDS is passive</strong>. It sits to the side and <strong>alerts</strong>; the <strong>IPS is inline</strong> in the traffic's path and <strong>blocks</strong>. The IPS is more powerful but riskier: a false positive <strong>cuts legitimate traffic</strong>.</p>
<span class="tip"><strong>The chapter's conclusion</strong>: <strong>defense in depth</strong>, no single layer is enough. Security is a <strong>continuous process</strong>, not a product; a system is only as secure as its <strong>weakest link</strong>; and there's always a <strong>trade-off</strong> between security, performance and usability.</span>`,
    },
  ],
};
