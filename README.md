# Redes

An interactive study site for the computer networking course at FIUBA, following Kurose & Ross, *Computer Networking: A Top-Down Approach* (8th edition). It covers the whole course layer by layer, from the application layer down to the link layer, plus wireless and security, with step-by-step animations of the key protocols. It also has an exam cheat sheet and a quiz.

The site is written in Spanish (rioplatense), and every page, widget and quiz question also has an English version you can switch to.

![Home page](docs/home.jpg)

![The CSMA/CD widget: the bus and its space-time diagram](docs/csmacd-widget.jpg)

## What's inside

**The summary**: 9 sections, 84 topics, 56 interactive widgets.

| Section | Topics | Widgets |
| --- | --- | --- |
| Internet fundamentals | The Internet, access networks, forwarding vs routing, packet vs circuit switching, the four nodal delays, layers and encapsulation | Circuit vs packet switching, nodal delays, playout buffer, encapsulation |
| Application layer | Client-server vs P2P, sockets, HTTP, cookies and caches, HTTP/2 and HTTP/3, SMTP and IMAP, DNS, BitTorrent, CDN and DASH | Sockets, HTTP/2 multiplexing, DNS resolution, CDN |
| Transport layer | UDP, reliable data transfer (rdt1.0 to 3.0), Go-Back-N and Selective Repeat, TCP, RTT and timeout, flow control, congestion control, CUBIC and BBR, QUIC | GBN/SR simulator, TCP sequence numbers, TCP simulator, retransmission scenarios, flow control, costs of congestion, cwnd chart |
| Network layer: data plane | Router internals, switching fabrics, IPv4 and fragmentation, CIDR and subnetting, NAT, DHCP, IPv6, generalized forwarding | Router, switching fabric, fragmentation, subnet calculator, NAT, DHCP, unicast/broadcast/multicast |
| Network layer: control plane | Link state vs distance vector, count to infinity, OSPF, RIP, BGP, ICMP and traceroute, SDN, network management | Dijkstra, distance-vector convergence and count to infinity, OSPF, RIP, BGP route selection and propagation, traceroute, SDN |
| Link layer | Error detection, multiple access, CSMA/CD, MAC and ARP, Ethernet, switches, VLANs, MPLS, datacenter networks | CRC, MAC protocols, CSMA/CD, ARP, switch learning, datacenter |
| Wireless and mobility | The wireless medium, CDMA, 802.11, hidden terminal and RTS/CTS, CSMA/CA, the 802.11 frame, Bluetooth, mobility, 4G/5G, TCP over wireless | Wireless medium, CDMA, association, hidden terminal, CSMA/CA timeline, 802.11 addresses, mobility, cellular |
| Network security | Security properties, threats, symmetric and public-key crypto, ECB vs CBC, the ap1.0 to ap5.0 ladder, hashes, HMAC and signatures, PGP, TLS, IPsec, WPA, 4G/5G AKA, firewalls and IDS | Security properties, MITM, crypto, ECB vs CBC, authentication ladder, signatures, TLS handshake, IPsec, WPA, firewall |
| A day in the life of a web request | The story that ties every layer together, and a checklist to review it | The whole request, from DHCP to the HTTP reply |

**Practice**

- **Exam cheat sheet**: the points that come up in the oral final, one card per layer.
- **Quiz**: 66 multiple-choice questions you can filter by section. Each one explains the trap behind the wrong answers.

**Around the content**

- **Search** with <kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>K</kbd> across every topic title and text.
- **Glossary popovers**: jargon such as *RTT*, *MSS*, *LPM* or *BGP* is underlined the first time it shows up in a topic, with a short definition, the Kurose & Ross section, a link to the topic that explains it and, for protocols, the RFC (74 terms).
- **References** at the foot of each topic: the Kurose & Ross sections it covers and the RFCs that define its protocols.
- **Language toggle** (ES/EN) in the sidebar, remembered between visits.
- Works on mobile, and the widgets load lazily as you scroll.

## Running it locally

You need npm and a version of Node.js that Angular 22.2 supports: 22.22.3 or later in the 22 line, 24.15 or later in the 24 line, or any 26.

```bash
npm install
npm start
```

Then open <http://localhost:4200/>. The page reloads when you change a source file.

To build for production:

```bash
npm run build
```

The output goes to `dist/redes/browser`.

## How it's built

An Angular 22 single-page app: standalone components, signals, zoneless change detection and `OnPush`. It has no UI library and no chart library. Every widget and diagram is hand-made SVG and CSS.

```text
src/
├── styles.css                  global styles and the classes used in topic HTML
└── app/
    ├── app.routes.ts           "/" (home) and "/s/:slug" (a section)
    ├── i18n.ts                 language signal, localStorage, injectText(es, en)
    ├── pages/
    │   ├── home.ts             landing page with the layer stack
    │   └── section.ts          renders a section's topics and picks each topic's widget
    ├── components/
    │   ├── detail/             one component per widget (dns-detail.ts, csmacd-detail.ts, ...)
    │   │   └── stepped.ts      base class for the step-by-step animations
    │   ├── kit/                shared widget pieces (event log, step controls, icons, common texts)
    │   ├── cwnd-chart.ts       the TCP congestion window chart
    │   ├── info-tip.ts         glossary popovers
    │   ├── search.ts           the Ctrl+K search
    │   └── refs.ts             references under a topic
    └── data/
        ├── content.ts          the Spanish sections and topics (HTML strings)
        ├── content.en.ts       the English sections, loaded lazily
        ├── en/                 English topics, one file per section
        ├── glossary.ts         glossary terms (ES/EN)
        └── refs.ts             Kurose & Ross sections and RFCs for each topic
```

## Adding or changing content

- **Both languages, always.** Spanish topics live in `data/content.ts`, and their English versions in `data/en/<slug>.ts`, with the same slugs and the same topic order. Widgets keep their texts in an `ES` object and an `EN` object read through `injectText(ES, EN)`.
- **Topics are HTML strings.** Besides plain HTML you can use `.tip` and `.warn` callouts, `h4` subheadings and `.formula`.
- **Colour only encodes state**, through the `--st-*` variables: idle grey, waiting amber, active blue, dead red, ok green. The state is always written as text too.
- **Code, comments and identifiers are in English** on both versions of the site.
- **A new widget** is a standalone component in `components/detail/`. Register it in the `@switch` in `pages/section.ts` inside `@defer (on viewport; prefetch on idle)`, then set `widget: '<name>'` on the topic. Widgets with an event log use `app-event-log` from the kit, and automatic runs stop by themselves after a bounded round.
- **New jargon** goes in `data/glossary.ts`, so its popover works.
- **References** for a new topic go in `data/refs.ts`, under the section's slug, and the topic points to them with `refs:`. The English topic takes them from the Spanish one.
- **A new topic** should come with quiz questions, in `components/detail/quiz-detail.ts` and `components/detail/quiz-questions.en.ts`.
- Code is formatted with Prettier (`.prettierrc`).

## Deployment

The repo is set up for Vercel. `vercel.json` runs `npm run build`, serves `dist/redes/browser`, and rewrites every path to `index.html` so that links like `/s/transporte` work on reload. Scripts are the exception: a missing `.js` file gets a 404.

## Disclaimer

This is an unofficial study aid, not course material. The content is based on Kurose & Ross, *Computer Networking: A Top-Down Approach* (8th edition), and on the course lectures.

## License

[MIT](LICENSE)
