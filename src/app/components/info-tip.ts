import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  isDevMode,
  signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { SECTIONS } from '../data/content';
import type { TermId } from '../data/glossary';
import { I18n, injectText } from '../i18n';

const ES = {
  concept: 'concepto',
  more: 'Para leer más',
  topic: 'Lo explica el tema',
  book: 'Kurose & Ross',
  newTab: '(se abre en otra pestaña)',
};
const EN: typeof ES = {
  concept: 'concept',
  more: 'Further reading',
  topic: 'Explained in',
  book: 'Kurose & Ross',
  newTab: '(opens in a new tab)',
};

/** where glossary terms are not looked for inside a topic's text */
const SKIP_TEXT = 'code, pre, a, button, label, .gl, h1, h2, h3, h4, h5, h6, svg';
const ANCHOR = '.gl';
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';
const OPEN_DELAY = 120;
const CLOSE_DELAY = 200;
const GAP = 6;
const MARGIN = 8;

type Glossary = typeof import('../data/glossary');
/** `inHome`: the term was opened inside the topic that explains it (no link to that same topic) */
interface Shown {
  id: TermId;
  inHome: boolean;
}
interface TopicRef {
  slug: string;
  idx: number;
}
interface Link {
  label: string;
  sub: string;
  href: string;
  /** link to a topic of the site (navigates without reloading); otherwise it is external */
  topic?: TopicRef;
}
interface View {
  title: string;
  html: string;
  /** Kurose & Ross section, as a plain line */
  kr: string | null;
  links: Link[];
}
interface Place {
  left: number;
  width: number;
  top: number | null;
  bottom: number | null;
  maxHeight: number;
}

/** section (data-scope) and topic number (article#tN) an element is in */
function placeOf(el: Element): { slug: string; idx: number } {
  return {
    slug: el.closest('[data-scope]')?.getAttribute('data-scope') ?? '',
    idx: Number(/^t(\d+)$/.exec(el.closest('article')?.id ?? '')?.[1] ?? -1),
  };
}

function host(url: string): string {
  return new URL(url).host;
}

/**
 * Small popover that explains the glossary terms in the text of the topics (wrapped in `.gl`,
 * the first occurrence in each topic): the definition, the topic that explains it, the
 * Kurose & Ross section and, for some, an external reference.
 * It marks everything as it renders. It opens on hover, on keyboard focus or on tap; hovering
 * opens it in passing, and a click, a tap or Enter pins it.
 */
@Component({
  selector: 'app-info-tip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (view(); as v) {
      <div
        id="info-tip"
        class="rtip"
        role="dialog"
        tabindex="-1"
        [attr.aria-label]="v.title"
        [style.left.px]="place().left"
        [style.width.px]="place().width"
        [style.top.px]="place().top"
        [style.bottom.px]="place().bottom"
        [style.max-height.px]="place().maxHeight"
        (pointerenter)="cancelClose()"
        (pointerleave)="leave($event)"
        (keydown)="tipKey($event)"
      >
        <div class="rt-head">
          <span class="rt-kind">{{ t().concept }}</span>
          <strong class="rt-term">{{ v.title }}</strong>
        </div>
        <p class="rt-desc" [innerHTML]="v.html"></p>
        @if (v.kr) {
          <div class="rt-book">{{ t().book }} <span class="rt-sub">§{{ v.kr }}</span></div>
        }
        @for (l of v.links; track l.href) {
          @if (l.topic; as to) {
            <a class="rt-link" [href]="l.href" (click)="goTo($event, to)">
              {{ l.label }} <span class="rt-sub">{{ l.sub }} →</span>
            </a>
          } @else {
            <a class="rt-link" [href]="l.href" target="_blank" rel="noopener">
              {{ l.label }} <span class="rt-sub">{{ l.sub }} ↗</span>
              <span class="rt-sr">{{ t().newTab }}</span>
            </a>
          }
        }
      </div>
    }
  `,
  styles: `
    .gl {
      cursor: help;
      border-radius: 3px;
      text-decoration: underline dotted color-mix(in srgb, currentColor 50%, transparent);
      text-decoration-thickness: 1px;
      text-underline-offset: 3px;
      transition: background-color 0.12s, text-decoration-color 0.12s;
    }
    .gl:hover,
    .gl[aria-expanded='true'] {
      background: rgba(255, 255, 255, 0.06);
      text-decoration-color: var(--accent);
    }
    .gl:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }

    .rtip {
      position: fixed;
      z-index: 150;
      box-sizing: border-box;
      overflow-y: auto;
      padding: 10px 12px 11px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 10px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
      color: var(--text);
      font-size: 0.86rem;
      line-height: 1.5;
      animation: rtip-in 0.12s ease-out;
    }
    .rtip:focus {
      outline: none;
    }
    .rtip code {
      padding: 0 4px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .rt-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px 8px;
      margin-bottom: 6px;
    }
    .rt-kind {
      flex: none;
      padding: 1px 7px;
      border: 1px solid var(--border);
      border-radius: 999px;
      color: var(--text-dim);
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .rt-term {
      font-size: 0.95rem;
    }
    .rt-desc {
      margin: 0 0 8px;
    }
    .rt-book {
      color: var(--text-dim);
      font-size: 0.8rem;
      margin-bottom: 4px;
    }
    .rt-link {
      display: block;
      color: var(--accent);
      font-weight: 600;
    }
    .rt-link + .rt-link {
      margin-top: 3px;
    }
    .rt-link:hover {
      text-decoration: underline;
    }
    .rt-sub {
      color: var(--text-dim);
      font-size: 0.76rem;
      font-weight: 400;
    }
    .rt-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    @keyframes rtip-in {
      from {
        opacity: 0;
        transform: translateY(2px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .rtip {
        animation: none;
      }
    }
  `,
})
export class InfoTip {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);

  readonly t = injectText(ES, EN);
  readonly shown = signal<Shown | null>(null);
  readonly place = signal<Place>({ left: 0, width: 0, top: null, bottom: null, maxHeight: 0 });

  readonly view = computed<View | null>(() => {
    const s = this.shown();
    if (!s || !this.glossary) return null;
    const t = this.t();
    const en = this.i18n.lang() === 'en';
    const term = this.glossary.TERMS[s.id];
    const text = en ? term.en : term.es;
    const links: Link[] = [];
    const home = this.topicOf(s.id);
    if (home && !s.inHome) {
      const title = this.i18n.sections().find((x) => x.slug === home.slug)?.topics[home.idx]?.title ?? '';
      links.push({ label: t.topic, sub: title, href: `/s/${home.slug}#t${home.idx}`, topic: home });
    }
    if (term.url) links.push({ label: t.more, sub: host(term.url), href: term.url });
    return { title: text.term, html: text.def, kr: term.kr ?? null, links };
  });

  /** the element the open popover belongs to */
  private anchor: HTMLElement | null = null;
  /** opened with a click, a tap or Enter: it doesn't close when the mouse leaves */
  private pinned = false;
  /** opened by the keyboard's focus: it stays while the term has it */
  private byFocus = false;
  /** to focus the element on close without the focus opening it again */
  private muted = false;
  /** what had the focus when the window lost it: getting it back doesn't open anything */
  private away: EventTarget | null = null;
  private openTimer = 0;
  private closeTimer = 0;
  private frame = 0;
  /** the glossary comes in its own chunk: nothing is marked until it arrives */
  private glossary: Glossary | null = null;
  private failed = false;
  private readonly homes = new Map<TermId, TopicRef | null>();
  private readonly pending = new Set<Element>();

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationStart) this.close();
      // it could not be downloaded: another try on the next page
      if (e instanceof NavigationEnd && this.failed) void this.load();
    });

    afterNextRender(() => {
      void this.load();
      const root = this.doc.querySelector('main') ?? this.doc.body;

      const reposition = () => {
        if (!this.anchor) return;
        cancelAnimationFrame(this.frame);
        this.frame = requestAnimationFrame(() => this.position());
      };

      // the content renders in parts (@defer, innerHTML, language switch): mark what shows up
      const observer = new MutationObserver((records) => {
        for (const r of records) {
          r.addedNodes.forEach((n) => {
            if (n instanceof Element) n.querySelectorAll('.topic-body').forEach((b) => this.queueScan(b));
            this.queueScan(n.parentElement?.closest('.topic-body') ?? null);
          });
        }
        // whatever renders above (a widget scrolling into view) moves the anchor
        if (this.anchor && !this.anchor.isConnected) this.close();
        else reposition();
      });
      observer.observe(root, { childList: true, subtree: true });
      const resized = new ResizeObserver(reposition);
      resized.observe(root);

      const on = <K extends keyof DocumentEventMap>(
        type: K,
        fn: (e: DocumentEventMap[K]) => void,
        opts?: AddEventListenerOptions,
      ) => {
        this.doc.addEventListener(type, fn, opts);
        return () => this.doc.removeEventListener(type, fn, opts);
      };
      const off = [
        on('pointerover', (e) => this.over(e)),
        on('pointerout', (e) => this.out(e)),
        on('pointerdown', (e) => this.down(e), { capture: true }),
        on('click', (e) => this.click(e)),
        on('keydown', (e) => this.key(e)),
        on('focusin', (e) => this.focusIn(e)),
        on('focusout', (e) => this.focusOut(e)),
        // inner scrolls too (the widgets' logs): the popover follows its anchor
        on('scroll', reposition, { capture: true, passive: true }),
      ];
      const win = this.doc.defaultView;
      win?.addEventListener('resize', reposition);

      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        resized.disconnect();
        off.forEach((f) => f());
        win?.removeEventListener('resize', reposition);
        this.clearTimers();
        cancelAnimationFrame(this.frame);
      });
    });
  }

  cancelClose(): void {
    clearTimeout(this.closeTimer);
  }

  leave(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    const to = e.relatedTarget as Node | null;
    if (to && this.anchor?.contains(to)) return;
    this.scheduleClose();
  }

  tipKey(e: KeyboardEvent): void {
    const a = this.anchor;
    if (!a || e.key !== 'Tab') return;
    const links = Array.from(this.doc.querySelectorAll<HTMLElement>('#info-tip a'));
    const at = links.indexOf(this.doc.activeElement as HTMLElement);
    if (links[at + (e.shiftKey ? -1 : 1)]) return; // on to the other link
    // the popover is at the end of the page: Tab goes back to the anchor and continues from there
    e.preventDefault();
    this.close(true);
    if (!e.shiftKey) this.focusAfter(a);
  }

  /** link to a topic: navigate without reloading and scroll down to the topic (it may mount after navigating) */
  goTo(e: MouseEvent, to: TopicRef): void {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    this.close();
    this.router.navigate(['/s', to.slug], { fragment: 't' + to.idx }).then(() => {
      setTimeout(() => this.doc.getElementById('t' + to.idx)?.scrollIntoView({ block: 'start' }), 60);
    });
  }

  private async load(): Promise<void> {
    this.failed = false;
    try {
      this.glossary = await import('../data/glossary');
    } catch {
      this.failed = true;
      return;
    }
    this.doc.querySelectorAll('.topic-body').forEach((b) => this.scan(b));
  }

  private shownFor(a: HTMLElement): Shown | null {
    const id = a.dataset['term'];
    if (!this.glossary || !id || !(id in this.glossary.TERMS)) return null;
    const home = this.topicOf(id as TermId);
    const at = placeOf(a);
    return { id: id as TermId, inHome: !!home && home.slug === at.slug && home.idx === at.idx };
  }

  /** the topic that explains a term (by the start of its Spanish title), or null */
  private topicOf(id: TermId): TopicRef | null {
    if (this.homes.has(id)) return this.homes.get(id)!;
    const want = this.glossary?.TERMS[id].topic;
    let ref: TopicRef | null = null;
    if (want) {
      const sec = SECTIONS.find((s) => s.slug === want.slug);
      const idx = sec?.topics.findIndex((t) => t.title.startsWith(want.title)) ?? -1;
      if (idx >= 0) ref = { slug: want.slug, idx };
      else if (isDevMode()) console.warn(`glossary: no topic found for "${id}"`, want);
    }
    this.homes.set(id, ref);
    return ref;
  }

  private makeAnchor(el: HTMLElement): void {
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-expanded', 'false');
  }

  private queueScan(body: Element | null): void {
    if (!body) return;
    if (!this.pending.size) {
      queueMicrotask(() => {
        const bodies = [...this.pending];
        this.pending.clear();
        bodies.forEach((b) => b.isConnected && this.scan(b));
      });
    }
    this.pending.add(body);
  }

  /**
   * Wraps in `.gl` the first occurrence of each glossary term in the text of a topic, except
   * in the topic that explains it (unless it has `markHome`) or when the topic defines it in a
   * `.defs` table. Scanning again changes nothing: what is already marked counts.
   */
  private scan(body: Element): void {
    const g = this.glossary;
    if (!g) return;
    // while the English content is on its way the topics are still in Spanish
    const { re, idOf } = g.termMatcher(this.i18n.sections() === SECTIONS ? 'es' : 'en');
    const { slug, idx } = placeOf(body);
    const done = new Set(Array.from(body.querySelectorAll<HTMLElement>('.gl'), (e) => e.dataset['term']));
    // a definitions table (table.defs) explains the terms in its first column: in this topic
    // those terms are already defined and get no popover anywhere
    for (const cell of body.querySelectorAll('table.defs tr > td:first-child')) {
      const s = cell.textContent ?? '';
      re.lastIndex = 0;
      for (let m = re.exec(s); m; m = re.exec(s)) {
        const id = idOf(m[1]);
        if (id) done.add(id);
      }
    }

    const walker = this.doc.createTreeWalker(body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement?.closest(SKIP_TEXT) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const texts: Text[] = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);

    for (const node of texts) {
      const s = node.data;
      const cuts: [number, number, TermId][] = [];
      re.lastIndex = 0;
      for (let m = re.exec(s); m; m = re.exec(s)) {
        const id = idOf(m[1]);
        if (!id || done.has(id)) continue;
        const term = g.TERMS[id];
        if (term.sections && !term.sections.includes(slug)) continue;
        const home = this.topicOf(id);
        if (home && !term.markHome && home.slug === slug && home.idx === idx) continue;
        done.add(id);
        cuts.push([m.index, m.index + m[0].length, id]);
      }
      if (!cuts.length) continue;
      const frag = this.doc.createDocumentFragment();
      let at = 0;
      for (const [from, to, id] of cuts) {
        if (from > at) frag.append(s.slice(at, from));
        const span = this.doc.createElement('span');
        span.className = 'gl';
        span.dataset['term'] = id;
        span.textContent = s.slice(from, to);
        this.makeAnchor(span);
        frag.append(span);
        at = to;
      }
      if (at < s.length) frag.append(s.slice(at));
      node.replaceWith(frag);
    }
  }

  private anchorOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(ANCHOR) : null;
  }

  private inTip(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('#info-tip') !== null;
  }

  private over(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    const a = this.anchorOf(e.target);
    if (!a) return;
    this.cancelClose();
    // a pinned popover is not replaced when passing over another anchor: click the other one for that
    if (a === this.anchor || this.pinned) return;
    clearTimeout(this.openTimer);
    this.openTimer = window.setTimeout(() => this.open(a, false), OPEN_DELAY);
  }

  private out(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    const a = this.anchorOf(e.target);
    if (!a || a.contains(e.relatedTarget as Node | null)) return;
    clearTimeout(this.openTimer);
    // also when it is another term that didn't get to open: entering it had cancelled the close
    if (!this.inTip(e.relatedTarget)) this.scheduleClose();
  }

  private down(e: PointerEvent): void {
    if (!this.anchor || this.anchor.contains(e.target as Node) || this.inTip(e.target)) return;
    this.close();
  }

  private click(e: MouseEvent): void {
    const a = this.anchorOf(e.target);
    if (!a) return;
    if (a === this.anchor && this.pinned) this.close();
    else this.open(a, true);
  }

  private key(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.anchor) {
      const back = this.anchor === this.doc.activeElement || this.inTip(this.doc.activeElement);
      this.close(back);
      return;
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const a = this.anchorOf(e.target);
    if (!a || e.target !== a) return;
    e.preventDefault();
    if (a === this.anchor && this.pinned) {
      this.close();
    } else {
      this.open(a, true);
      this.focusLink();
    }
  }

  private focusIn(e: FocusEvent): void {
    const back = e.target === this.away;
    this.away = null;
    if (this.muted || back) return;
    const a = this.anchorOf(e.target);
    if (!a || a === this.anchor) return;
    this.open(a, false, true);
  }

  private focusOut(e: FocusEvent): void {
    // switching to the reference's tab takes the focus away from the window: don't close for that
    if (!this.doc.hasFocus()) {
      this.away = e.target;
      return;
    }
    if (!this.anchor) return;
    const from = e.target as Node;
    if (from !== this.anchor && !this.inTip(from)) return;
    const to = e.relatedTarget as Node | null;
    if (to && (this.anchor.contains(to) || this.inTip(to))) return;
    this.close();
  }

  private open(a: HTMLElement, pinned: boolean, byFocus = false): void {
    const shown = this.shownFor(a);
    if (!shown) return;
    this.clearTimers();
    if (this.anchor && this.anchor !== a) this.expand(this.anchor, false);
    this.anchor = a;
    this.pinned = pinned;
    this.byFocus = byFocus;
    this.expand(a, true);
    this.shown.set(shown);
    this.position();
  }

  private close(refocus = false): void {
    this.clearTimers();
    const a = this.anchor;
    if (!a) return;
    this.expand(a, false);
    this.anchor = null;
    this.pinned = false;
    this.shown.set(null);
    if (refocus && a.isConnected) {
      this.muted = true;
      a.focus();
      this.muted = false;
    }
  }

  private scheduleClose(): void {
    if (this.pinned) return;
    clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => {
      const active = this.doc.activeElement;
      if (this.inTip(active) || (this.byFocus && active === this.anchor)) return;
      this.close();
    }, CLOSE_DELAY);
  }

  private clearTimers(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
  }

  private expand(a: HTMLElement, open: boolean): void {
    a.setAttribute('aria-expanded', String(open));
    if (open) {
      a.setAttribute('aria-controls', 'info-tip');
      a.setAttribute('aria-describedby', 'info-tip');
    } else {
      a.removeAttribute('aria-controls');
      a.removeAttribute('aria-describedby');
    }
  }

  /** below the anchor if it fits (or there is more room than above); otherwise above */
  private position(): void {
    const a = this.anchor;
    if (!a) return;
    if (!a.isConnected) {
      this.close();
      return;
    }
    // a term split over two lines: below the last one or above the first one
    const rects = a.getClientRects();
    const first = rects[0] ?? a.getBoundingClientRect();
    const last = rects[rects.length - 1] ?? first;
    const vw = this.doc.documentElement.clientWidth;
    const vh = this.doc.documentElement.clientHeight;
    if (last.bottom < 0 || first.top > vh) {
      this.close();
      return;
    }
    const width = Math.min(340, vw - 2 * MARGIN);
    const clamp = (x: number) => Math.max(MARGIN, Math.min(x, vw - width - MARGIN));
    const below = vh - last.bottom - GAP - MARGIN;
    const above = first.top - GAP - MARGIN;
    this.place.set(
      below >= 200 || below >= above
        ? { left: clamp(last.left), width, top: last.bottom + GAP, bottom: null, maxHeight: below }
        : { left: clamp(first.left), width, top: null, bottom: vh - first.top + GAP, maxHeight: above },
    );
  }

  private focusLink(): void {
    const focus = () => this.doc.querySelector<HTMLElement>('#info-tip a')?.focus();
    if (this.doc.getElementById('info-tip')) focus();
    else afterNextRender(focus, { injector: this.injector });
  }

  /** the next focusable element after `el`, in document order */
  private focusAfter(el: HTMLElement): void {
    const all = Array.from(this.doc.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (x) => x.tabIndex >= 0 && x.getClientRects().length > 0 && !this.inTip(x),
    );
    all[all.indexOf(el) + 1]?.focus();
  }
}
