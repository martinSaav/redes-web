import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationSkipped, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { InfoTip } from './components/info-tip';
import { Search } from './components/search';
import { I18n, Lang } from './i18n';
import { ScrollMemory } from './scroll-memory';

const ES = {
  sub: 'TCP/IP interactivo',
  home: 'Inicio',
  foot: 'Kurose & Ross · 8ª ed.',
  menu: 'Menú',
  langLabel: 'Idioma',
  homeTitle: 'Redes · TCP/IP capa por capa',
  description:
    'Resumen interactivo de Redes (FIUBA) según Kurose & Ross 8ª ed.: cada capa de TCP/IP con diagramas animados paso a paso y quiz.',
};
const EN: typeof ES = {
  sub: 'Interactive TCP/IP',
  home: 'Home',
  foot: 'Kurose & Ross · 8th ed.',
  menu: 'Menu',
  langLabel: 'Language',
  homeTitle: 'Redes · TCP/IP layer by layer',
  description:
    'Interactive summary of Computer Networks (FIUBA) following Kurose & Ross 8th ed.: every TCP/IP layer with step-by-step animated diagrams and a quiz.',
};

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Search, InfoTip],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);

  readonly lang = this.i18n.lang;
  readonly sections = this.i18n.sections;
  readonly enFailed = this.i18n.enFailed;
  readonly t = computed(() => (this.lang() === 'en' ? EN : ES));
  readonly menuOpen = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  constructor() {
    inject(ScrollMemory);

    // on mobile, any navigation (for example, a search result) closes the menu, also to the topic
    // that is already open (the router skips that one)
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd || e instanceof NavigationSkipped) this.closeMenu();
    });

    // tab title and description follow the section and the language
    const title = inject(Title);
    const meta = inject(Meta);
    effect(() => {
      const slug = /^\/s\/([^/?#]+)/.exec(this.url())?.[1];
      const s = slug ? this.sections().find((x) => x.slug === slug) : undefined;
      title.setTitle(s ? `${s.title} · Redes` : this.t().homeTitle);
      meta.updateTag({ name: 'description', content: this.t().description });
    });
  }

  setLang(l: Lang): void {
    this.i18n.set(l);
  }

  dismissEnFailed(): void {
    this.i18n.enFailed.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
