import { Section } from '../content';

export const INTEGRADOR: Section = {
  slug: 'integrador',
  title: 'A day in the life of a web request',
  short: 'Integrator',
  icon: '🚀',
  color: '#fbbf24',
  layerTag: 'Block 8 · Ch. 6.7',
  tagline: "The oral exam's star story: every layer in a single flow.",
  topics: [
    {
      title: 'The story that ties it all together',
      widget: 'day-detail',
      html: `
<p>Scenario: you plug a laptop into a network and type <code>www.google.com</code>. In 30 seconds of browsing, <strong>the entire course syllabus</strong> goes by. Press play and follow each step naming the layer and the protocol: that's what impresses in the oral exam.</p>`,
    },
    {
      title: 'The story checklist (to review without the animation)',
      html: `
<ul>
<li><strong>1. DHCP</strong> (app/UDP): DORA as broadcast → IP + mask + gateway + DNS.</li>
<li><strong>2. ARP</strong> (link): the gateway's MAC (not the final destination's!). The switch floods and learns.</li>
<li><strong>3. DNS</strong> (app/UDP 53): query to the Local server; no cache → root → TLD → authoritative. The CDN picks the server for you.</li>
<li><strong>4. NAT</strong> (network): IP:port rewriting on the way out and back.</li>
<li><strong>5. TCP</strong> (transport): three-way handshake, then reliability + congestion control.</li>
<li><strong>6. TLS</strong> (if HTTPS): certificate → root CA, PMS → session keys.</li>
<li><strong>7. HTTP</strong>: GET → 200 OK, and the browser renders.</li>
<li><strong>At every router</strong>: LPM, TTL−1 (ICMP if it dies), MACs rewritten. The IP doesn’t change, except at your home NAT. Routes pre-built by OSPF (intra) and BGP (inter).</li>
</ul>
<span class="tip">If you tell this straight through and with confidence, you show you understand how EVERYTHING fits together: exactly what an integrating oral exam is looking for.</span>`,
    },
  ],
};
