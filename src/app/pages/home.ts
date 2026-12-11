import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Section } from '../data/content';
import { I18n, injectText } from '../i18n';

const ES = {
  tag: 'Kurose &amp; Ross · Computer Networking, 8ª ed. · Final oral FIUBA',
  title: 'Redes',
  titleHi: 'capa por capa',
  sub: `El resumen completo de la materia, organizado por capas del modelo TCP/IP + seguridad,
    con <strong>animaciones interactivas</strong> de los protocolos clave: DNS, TCP, DHCP, NAT,
    ARP, traceroute, TLS y el viaje completo de una petición web.`,
  all: 'Todas las secciones',
  topics: (n: number) => `${n} tema${n === 1 ? '' : 's'}`,
  anims: (n: number) => `${n} ${n === 1 ? 'animación' : 'animaciones'}`,
};
const EN: typeof ES = {
  tag: 'Kurose &amp; Ross · Computer Networking, 8th ed. · FIUBA oral final',
  title: 'Networks',
  titleHi: 'layer by layer',
  sub: `The complete course summary, organized by the layers of the TCP/IP model + security,
    with <strong>interactive animations</strong> of the key protocols: DNS, TCP, DHCP, NAT,
    ARP, traceroute, TLS and the full journey of a web request.`,
  all: 'All sections',
  topics: (n: number) => `${n} topic${n === 1 ? '' : 's'}`,
  anims: (n: number) => `${n} animation${n === 1 ? '' : 's'}`,
};

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="hero">
      <div class="hero-tag" [innerHTML]="t().tag"></div>
      <h1>{{ t().title }} <span class="grad">{{ t().titleHi }}</span></h1>
      <p class="sub" [innerHTML]="t().sub"></p>
      <div class="stack">
        @for (s of layers(); track s.slug) {
          <a class="layer" [routerLink]="['/s', s.slug]" [style.--c]="s.color">
            <span class="icon">{{ s.icon }}</span>
            <span class="name">{{ s.title }}</span>
            <span class="arrow">→</span>
          </a>
        }
      </div>
    </div>

    <h2 class="grid-title">{{ t().all }}</h2>
    <div class="grid">
      @for (s of sections(); track s.slug) {
        <a class="card" [routerLink]="['/s', s.slug]" [style.--c]="s.color">
          <div class="card-top">
            <span class="card-icon">{{ s.icon }}</span>
            <span class="chip">{{ s.layerTag }}</span>
          </div>
          <div class="card-title">{{ s.title }}</div>
          <div class="card-tag">{{ s.tagline }}</div>
          <div class="card-meta">
            {{ t().topics(s.topics.length) }}
            @if (animCount(s); as n) {
              · {{ t().anims(n) }} ▶
            }
          </div>
        </a>
      }
    </div>
  `,
  styles: `
    .hero {
      text-align: center;
      padding: 40px 16px 26px;
      max-width: 880px;
      margin: 0 auto;
    }
    .hero-tag {
      display: inline-block;
      font-size: 0.8rem;
      color: var(--text-dim);
      border: 1px solid var(--border);
      background: var(--panel);
      border-radius: 20px;
      padding: 5px 14px;
      margin-bottom: 18px;
    }
    h1 { font-size: clamp(2rem, 5vw, 3.2rem); margin: 0 0 14px; line-height: 1.15; }
    .grad {
      background: linear-gradient(90deg, #58a6ff, #a78bfa, #ec4899);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    .sub { color: var(--text-dim); font-size: 1.05rem; max-width: 640px; margin: 0 auto 28px; }
    .sub strong { color: var(--text); }

    .stack { display: flex; flex-direction: column; gap: 6px; max-width: 480px; margin: 0 auto; }
    .layer {
      display: flex;
      align-items: center;
      gap: 12px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-left: 4px solid var(--c);
      border-radius: 10px;
      padding: 11px 18px;
      color: var(--text);
      font-weight: 600;
      transition: transform 0.15s, border-color 0.15s, background 0.15s;
    }
    .layer:hover { transform: translateX(6px); background: var(--panel-2); border-color: var(--c); }
    .layer .icon { font-size: 1.2rem; }
    .layer .arrow { margin-left: auto; color: var(--c); }

    .grid-title { max-width: 1180px; margin: 40px auto 14px; padding: 0 16px; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 14px;
      max-width: 1180px;
      margin: 0 auto 56px;
      padding: 0 16px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 18px;
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: transform 0.15s, border-color 0.15s, box-shadow 0.15s;
    }
    .card:hover {
      transform: translateY(-3px);
      border-color: var(--c);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }
    .card-top { display: flex; justify-content: space-between; align-items: center; }
    .card-icon { font-size: 1.6rem; }
    .chip {
      font-size: 0.7rem;
      color: var(--c);
      border: 1px solid var(--c);
      border-radius: 12px;
      padding: 2px 9px;
      opacity: 0.9;
    }
    .card-title { font-weight: 700; font-size: 1.1rem; }
    .card-tag { color: var(--text-dim); font-size: 0.87rem; flex: 1; }
    .card-meta { color: var(--c); font-size: 0.8rem; font-weight: 600; }
  `,
})
export class Home {
  readonly sections = inject(I18n).sections;
  readonly t = injectText(ES, EN);

  // a TCP/IP-style layer stack (from application downwards) + extras
  private static readonly STACK = ['aplicacion', 'transporte', 'red-data', 'red-control', 'enlace', 'wireless', 'seguridad'];
  readonly layers = computed(() => Home.STACK.map((slug) => this.sections().find((s) => s.slug === slug)!));

  animCount(s: Section): number {
    return s.topics.filter((t) => t.widget).length;
  }
}
