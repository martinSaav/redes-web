import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { Section } from '../data/content';
import { I18n, injectText } from '../i18n';

/* Buscador global sobre todos los temas: título + contenido.
   Se abre con Ctrl/Cmd+K y navega a /s/{slug}#t{i}. */

interface Entry {
  slug: string;
  secTitle: string;
  secShort: string;
  icon: string;
  color: string;
  idx: number;
  title: string;
  /** texto plano del tema, para buscar y para el snippet */
  text: string;
  /** título + texto, en minúsculas y sin tildes: sobre esto se matchea */
  hay: string;
  titleNorm: string;
}

/** quita tildes y pasa a minúsculas, para que "criptografia" encuentre "criptografía" */
function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function stripHtml(html: string): string {
  return html
    // subscripts as the texts write them elsewhere: D<sub>x</sub> is D_x, 2<sup>n</sup> is 2^n
    .replace(/<sub>/g, '_')
    .replace(/<sup>/g, '^')
    // these tags don't separate words, the rest do
    .replace(/<\/?(?:sub|sup|em|strong|b|i|code)>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** finds a (normalized) word, anywhere or only where a word starts */
function matcher(w: string, fromStart: boolean): RegExp {
  return new RegExp((fromStart && /^[a-z0-9]/.test(w) ? '(?<![a-z0-9])' : '') + escapeRe(w), 'g');
}
function wholeWord(w: string): RegExp {
  return new RegExp(`(?<![a-z0-9])${escapeRe(w)}(?![a-z0-9])`);
}

/** One index per language: it is built the first time a search runs in that language. */
const INDEX = new WeakMap<Section[], Entry[]>();
function buildIndex(sections: Section[]): Entry[] {
  const cached = INDEX.get(sections);
  if (cached) return cached;
  const out: Entry[] = [];
  for (const s of sections) {
    s.topics.forEach((t, i) => {
      const text = stripHtml(t.html);
      out.push({
        slug: s.slug,
        secTitle: s.title,
        secShort: s.short,
        icon: s.icon,
        color: s.color,
        idx: i,
        title: t.title,
        text,
        hay: norm(t.title + ' ' + text),
        titleNorm: norm(t.title),
      });
    });
  }
  INDEX.set(sections, out);
  return out;
}

const ES = {
  search: 'Buscar',
  opener: 'Buscar…',
  placeholder: (n: number) => `Buscar en los ${n} temas… (ej: nonce, crossbar, backoff)`,
  clear: 'Limpiar',
  noHits: 'Sin resultados para',
  noHitsTip: 'Probá con menos palabras o un término del libro.',
  hits: (n: number) => `${n} resultado${n === 1 ? '' : 's'}`,
  closeSearch: 'Cerrar',
  keys: 'Atajos',
  move: 'moverse',
  open: 'abrir',
  close: 'cerrar',
  tryThese: 'Probá con',
  examples: ['nonce', 'crossbar', 'backoff', 'LPM', 'no repudio', 'HOL', 'ARP', 'AS-PATH'],
};
const EN: typeof ES = {
  search: 'Search',
  opener: 'Search…',
  placeholder: (n: number) => `Search the ${n} topics… (e.g. nonce, crossbar, backoff)`,
  clear: 'Clear',
  noHits: 'No results for',
  noHitsTip: 'Try fewer words or a term from the book.',
  hits: (n: number) => `${n} result${n === 1 ? '' : 's'}`,
  closeSearch: 'Close',
  keys: 'Shortcuts',
  move: 'move',
  open: 'open',
  close: 'close',
  tryThese: 'Try',
  examples: ['nonce', 'crossbar', 'backoff', 'LPM', 'non-repudiation', 'HOL', 'ARP', 'AS-PATH'],
};

interface Hit extends Entry {
  score: number;
  snippet: { txt: string; hit: boolean }[];
}

@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // atajo global Ctrl/Cmd + K (Angular saca el listener solo al destruir el componente)
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  template: `
    <button class="opener" (click)="open()" [attr.aria-label]="t().search">
      <span class="oi">🔍</span>
      <span class="ot">{{ t().opener }}</span>
      <kbd>Ctrl K</kbd>
    </button>

    @if (isOpen()) {
      <dialog
        #dlg
        class="ov"
        [attr.aria-label]="t().search"
        (close)="isOpen.set(false)"
        (keydown)="onKey($event)"
        (pointerdown)="fromOutside = $event.target === dlg"
        (click)="fromOutside && $event.target === dlg && close()"
      >
        <div class="panel">
          <div class="ibar">
            <span class="ii" aria-hidden="true">🔍</span>
            <input
              #box
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-controls="search-res"
              [attr.aria-expanded]="hits().length > 0"
              [attr.aria-activedescendant]="hits().length > 0 ? 'search-r' + cursor() : null"
              [attr.aria-label]="t().search"
              [placeholder]="t().placeholder(topicCount())"
              [value]="term()"
              (input)="onInput($event)"
              autocomplete="off"
              spellcheck="false"
            />
            @if (term()) {
              <button type="button" class="clr" (click)="term.set(''); focusBox()" [attr.aria-label]="t().clear">✕</button>
            }
            <button type="button" class="x" (click)="close()" [attr.aria-label]="t().closeSearch">
              <kbd>Esc</kbd><span class="xt">{{ t().closeSearch }}</span>
            </button>
          </div>

          @if (term().trim().length >= 2 && hits().length === 0) {
            <div class="empty" role="status">
              {{ t().noHits }} <b>{{ term() }}</b>.
              <span>{{ t().noHitsTip }}</span>
            </div>
          }

          @if (hits().length > 0) {
            <div class="count" role="status">{{ t().hits(hits().length) }}</div>
            <div class="res" id="search-res" role="listbox" [attr.aria-label]="t().search">
              @for (h of hits(); track h.slug + '-' + h.idx; let i = $index) {
                <div
                  class="row"
                  role="option"
                  [id]="'search-r' + i"
                  [attr.aria-selected]="i === cursor()"
                  [class.sel]="i === cursor()"
                  [style.--c]="h.color"
                  (click)="go(h)"
                  (pointermove)="hover($event, i)"
                >
                  <span class="rsec"><span class="rico" aria-hidden="true">{{ h.icon }}</span>{{ h.secShort }}</span>
                  <span class="rtit">{{ h.title }}</span>
                  <span class="rsnip">
                    @for (p of h.snippet; track $index) {
                      @if (p.hit) { <mark>{{ p.txt }}</mark> } @else { <span>{{ p.txt }}</span> }
                    }
                  </span>
                </div>
              }
            </div>
          }

          @if (term().length === 0) {
            <div class="hintbox">
              <div class="hh">{{ t().keys }}</div>
              <div class="hl"><kbd>↑</kbd><kbd>↓</kbd> {{ t().move }} · <kbd>Enter</kbd> {{ t().open }} · <kbd>Esc</kbd> {{ t().close }}</div>
              <div class="hh">{{ t().tryThese }}</div>
              <div class="chips">
                @for (e of t().examples; track e) {
                  <button type="button" class="chip" (click)="term.set(e); focusBox()">{{ e }}</button>
                }
              </div>
            </div>
          }
        </div>
      </dialog>
    }
  `,
  styles: `
    .opener {
      display: flex; align-items: center; gap: 8px; width: 100%;
      background: var(--panel-2); color: var(--text-dim);
      border: 1px solid var(--border); border-radius: 9px;
      padding: 8px 10px; cursor: pointer; font: inherit; font-size: 0.82rem;
      transition: border-color 0.15s, color 0.15s;
    }
    .opener:hover { border-color: var(--accent); color: var(--text); }
    .oi { font-size: 0.9rem; }
    .ot { flex: 1; text-align: left; }
    kbd {
      font-family: Consolas, monospace; font-size: 0.62rem; color: var(--text-dim);
      background: var(--panel); border: 1px solid var(--border);
      border-radius: 4px; padding: 1px 5px; white-space: nowrap;
    }

    /* a native modal dialog: it goes over everything and the page behind can't be reached */
    .ov {
      width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; border: 0;
      color: inherit;
      visibility: visible; /* on a phone the closed menu, where it lives, is hidden */
      background: rgba(3, 6, 14, 0.72);
      backdrop-filter: blur(3px);
      display: flex; justify-content: center; align-items: flex-start;
      padding: 8vh 16px 16px;
      animation: fade 0.12s ease;
    }
    .ov::backdrop { background: none; }
    @keyframes fade { from { opacity: 0; } to { opacity: 1; } }

    .panel {
      width: 100%; max-width: 680px; max-height: min(76vh, 100%);
      display: flex; flex-direction: column;
      background: var(--panel); border: 1px solid var(--border);
      border-radius: 14px; overflow: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
      animation: pop 0.14s ease;
    }
    @keyframes pop { from { transform: translateY(-8px); opacity: 0; } to { transform: none; opacity: 1; } }

    .ibar { display: flex; align-items: center; gap: 9px; padding: 12px 14px; border-bottom: 1px solid var(--border); flex-shrink: 0; }
    .ii { font-size: 1rem; }
    .ibar input {
      flex: 1; min-width: 0; background: transparent; border: none; outline: none;
      color: var(--text); font: inherit; font-size: 1rem;
    }
    .ibar input::placeholder { color: #5c6a8e; }
    .clr { background: none; border: none; color: var(--text-dim); cursor: pointer; font-size: 0.8rem; padding: 2px 6px; border-radius: 5px; }
    .clr:hover { background: var(--panel-2); color: var(--text); }
    .x { flex-shrink: 0; background: none; border: none; color: var(--text-dim); cursor: pointer; font: inherit; font-size: 0.82rem; font-weight: 600; padding: 4px 2px; border-radius: 5px; }
    .x:hover, .x:hover kbd { color: var(--text); }
    .x kbd { padding: 2px 6px; }
    .xt { display: none; }
    .clr:focus-visible, .x:focus-visible, .chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }

    .count { padding: 8px 14px 4px; font-size: 0.66rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.04em; }
    .res { padding: 0 8px 8px; overflow-y: auto; }

    .row {
      display: grid; gap: 3px;
      border: 1px solid transparent; border-radius: 9px;
      padding: 9px 11px; cursor: pointer; line-height: normal;
      border-left: 3px solid transparent;
    }
    .row.sel { background: var(--panel-2); border-color: var(--border); border-left-color: var(--c); }
    .rsec { display: flex; align-items: center; gap: 5px; font-size: 0.64rem; color: var(--c); font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
    .rico { font-size: 0.78rem; }
    .rtit { font-size: 0.9rem; font-weight: 600; color: #fff; }
    .rsnip { font-size: 0.74rem; color: var(--text-dim); line-height: 1.45; }
    .rsnip mark { background: rgba(255, 213, 79, 0.22); color: #ffd54f; border-radius: 3px; padding: 0 2px; font-weight: 600; }

    .empty { padding: 22px 16px; color: var(--text-dim); font-size: 0.86rem; text-align: center; }
    .empty b { color: var(--text); }
    .empty span { display: block; margin-top: 5px; font-size: 0.76rem; }

    .hintbox { padding: 14px 16px 18px; }
    .hh { font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.05em; color: #5c6a8e; font-weight: 700; margin-bottom: 7px; }
    .hl { display: flex; align-items: center; gap: 5px; font-size: 0.74rem; color: var(--text-dim); margin-bottom: 16px; flex-wrap: wrap; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      background: var(--panel-2); border: 1px solid var(--border); border-radius: 14px;
      color: var(--text-dim); font: inherit; font-size: 0.74rem; padding: 4px 11px; cursor: pointer;
      transition: color 0.15s, border-color 0.15s;
    }
    .chip:hover { color: var(--accent); border-color: var(--accent); }

    @media (max-width: 640px) {
      .ov { padding: 10px; }
      .panel { max-height: 100%; }
      .opener kbd, .x kbd { display: none; }
      .xt { display: inline; }
    }
  `,
})
export class Search {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly boxRef = viewChild<ElementRef<HTMLInputElement>>('box');
  private readonly dlgRef = viewChild<ElementRef<HTMLDialogElement>>('dlg');

  readonly isOpen = signal(false);
  readonly term = signal('');
  /** the press began outside the panel: selecting text and releasing outside doesn't close */
  fromOutside = false;

  private readonly i18n = inject(I18n);
  readonly t = injectText(ES, EN);
  readonly topicCount = computed(() => this.i18n.sections().reduce((n, s) => n + s.topics.length, 0));

  constructor() {
    // once on the page, show it as a modal; the text of the last search is selected, ready to be replaced
    afterRenderEffect(() => {
      const dlg = this.dlgRef()?.nativeElement;
      if (!dlg || dlg.open) return;
      dlg.showModal();
      this.focusBox();
      this.boxRef()?.nativeElement.select();
    });
  }

  onGlobalKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.isOpen() ? this.close() : this.open();
    }
  }

  readonly hits = computed<Hit[]>(() => {
    const raw = this.term().trim();
    if (raw.length < 2) return [];
    const words = norm(raw).split(/\s+/).filter(Boolean);
    // "ACK" isn't "packet": look at the start of the words, and inside them only if nothing starts like that
    const hits = this.rank(words, true);
    return hits.length ? hits : this.rank(words, false);
  });

  /** the selected result; back to the first one whenever the list changes */
  readonly cursor = linkedSignal({ source: this.hits, computation: () => 0 });

  private rank(words: string[], fromStart: boolean): Hit[] {
    const phrase = words.join(' ');
    const res = words.map((w) => ({ w, re: matcher(w, fromStart), whole: wholeWord(w) }));
    const out: Hit[] = [];
    for (const e of buildIndex(this.i18n.sections())) {
      const found = res.map((r) => e.hay.match(r.re)?.length ?? 0);
      // todas las palabras deben aparecer en algún lado del tema
      if (found.includes(0)) continue;

      // la frase completa ("no repudio") pesa más que sus palabras sueltas
      let score = words.length > 1 && e.hay.includes(phrase) ? 150 : 0;
      res.forEach((r, i) => {
        // puntaje: título pesa mucho más que el cuerpo, y la palabra entera más que un comienzo
        if (r.whole.test(e.titleNorm)) score += 100;
        else if (e.titleNorm.search(r.re) >= 0) score += 60;
        score += Math.min(found[i], 8);
        if (r.whole.test(e.hay)) score += 8;
      });
      out.push({ ...e, score, snippet: this.makeSnippet(e.text, res.map((r) => r.re)) });
    }
    return out.sort((a, b) => b.score - a.score);
  }

  /** fragmento del texto alrededor del primer match, con las palabras resaltadas */
  private makeSnippet(text: string, words: RegExp[]): { txt: string; hit: boolean }[] {
    const n = norm(text);
    let at = -1;
    for (const w of words) {
      const i = n.search(w);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    }
    if (at < 0) return [{ txt: text.slice(0, 150) + '…', hit: false }];

    const from = Math.max(0, at - 60);
    const to = Math.min(text.length, at + 150);
    let frag = text.slice(from, to);
    if (from > 0) frag = '…' + frag;
    if (to < text.length) frag = frag + '…';

    // partir el fragmento marcando las coincidencias
    const fn = norm(frag);
    const marks: boolean[] = new Array(frag.length).fill(false);
    for (const w of words) {
      for (const m of fn.matchAll(w)) marks.fill(true, m.index, m.index + m[0].length);
    }
    const parts: { txt: string; hit: boolean }[] = [];
    let cur = marks[0];
    let buf = '';
    for (let i = 0; i < frag.length; i++) {
      if (marks[i] === cur) buf += frag[i];
      else {
        parts.push({ txt: buf, hit: cur });
        buf = frag[i];
        cur = marks[i];
      }
    }
    if (buf) parts.push({ txt: buf, hit: cur });
    return parts;
  }

  open(): void {
    this.isOpen.set(true);
  }

  /** closing the dialog gives the focus back, and its close event takes it out of the page */
  close(): void {
    this.dlgRef()?.nativeElement.close();
  }

  focusBox(): void {
    this.boxRef()?.nativeElement.focus();
  }

  onInput(e: Event): void {
    this.term.set((e.target as HTMLInputElement).value);
  }

  /** the arrows work from anywhere in the dialog; Enter, only from the box (on a button it presses it) */
  onKey(e: KeyboardEvent): void {
    const n = this.hits().length;
    if (!n) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.cursor.update((c) => (c + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      this.focusBox();
      afterNextRender(
        () => this.dlgRef()?.nativeElement.querySelector('.row.sel')?.scrollIntoView({ block: 'nearest' }),
        { injector: this.injector },
      );
    } else if (e.key === 'Enter' && e.target === this.boxRef()?.nativeElement) {
      e.preventDefault();
      this.go(this.hits()[this.cursor()]);
    }
  }

  private lastX = -1;
  private lastY = -1;
  /** the list also moves under a mouse that stays still: only a real movement selects */
  hover(e: PointerEvent, i: number): void {
    if (e.clientX === this.lastX && e.clientY === this.lastY) return;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.cursor.set(i);
  }

  go(h: Hit): void {
    this.close();
    this.router.navigate(['/s', h.slug], { fragment: 't' + h.idx }).then(() => {
      // el fragment no siempre alcanza (el tema puede montarse después): scroll manual
      setTimeout(() => document.getElementById('t' + h.idx)?.scrollIntoView({ block: 'start' }), 60);
    });
  }
}
