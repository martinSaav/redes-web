import { Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { SECTIONS, Section } from './data/content';

export type Lang = 'es' | 'en';

const KEY = 'redes.lang';

function storedLang(): Lang {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

/**
 * Site language (Spanish or English). The choice is stored in localStorage and the language
 * is mirrored on <html lang>. The English content lives in its own chunk, downloaded only
 * when it is needed: Spanish readers never pay for it.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(storedLang());
  private readonly en = signal<Section[] | null>(null);
  /** English was chosen but its content could not be downloaded: the site went back to Spanish */
  readonly enFailed = signal(false);

  /**
   * the sections in the selected language; in English, anything untranslated stays in Spanish.
   * The references are written once, in the Spanish topics: the English topics take them from
   * the topic in the same position.
   */
  readonly sections = computed<Section[]>(() => {
    const en = this.lang() === 'en' ? this.en() : null;
    if (!en) return SECTIONS;
    return SECTIONS.map((s) => {
      const e = en.find((x) => x.slug === s.slug);
      if (!e) return s;
      return { ...e, topics: e.topics.map((t, i) => ({ ...t, refs: s.topics[i]?.refs })) };
    });
  });

  constructor() {
    effect(() => {
      const l = this.lang();
      document.documentElement.lang = l;
      if (l === 'en') void this.loadEn();
    });
  }

  /**
   * The reader's choice. Only this is stored: going back to Spanish because the download
   * failed doesn't overwrite it, so the next visit tries English again.
   */
  set(l: Lang): void {
    this.enFailed.set(false);
    this.lang.set(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* private mode without storage: the choice lasts as long as the tab */
    }
  }

  /** downloads the English content (only once); it never rejects: if it fails, back to Spanish */
  async loadEn(): Promise<void> {
    if (this.en()) return;
    try {
      const m = await import('./data/content.en');
      this.en.set(m.SECTIONS_EN);
    } catch {
      this.failEn();
    }
  }

  /** some English chunk could not be downloaded: back to Spanish, with a notice to try again */
  failEn(): void {
    // the reader may have gone back to Spanish while it was downloading
    if (this.lang() !== 'en') return;
    this.lang.set('es');
    this.enFailed.set(true);
  }
}

/**
 * A component's texts in the selected language. Call it when initializing a field:
 *   readonly t = injectText(ES, EN);
 * and use t().key in the template.
 */
export function injectText<T>(es: T, en: T): Signal<T> {
  const i18n = inject(I18n);
  return computed(() => (i18n.lang() === 'en' ? en : es));
}

/** the selected language, for whatever isn't a fixed text (number formatting, etc.) */
export function injectLang(): Signal<Lang> {
  return inject(I18n).lang;
}
