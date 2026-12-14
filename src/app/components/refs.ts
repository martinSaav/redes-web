import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Ref, RefKind, withVideos } from '../data/refs';
import { I18n, injectText } from '../i18n';

const ES = {
  heading: 'Referencias',
  kinds: { book: 'Libro', rfc: 'RFC', video: 'Video' } as Record<RefKind, string>,
  book: 'Kurose & Ross, Redes de computadoras: un enfoque descendente, 8ª ed.',
  video: 'Jim Kurose, clase en YouTube (en inglés)',
  newTab: '(se abre en otra pestaña)',
};

const EN: typeof ES = {
  heading: 'References',
  kinds: { book: 'Book', rfc: 'RFC', video: 'Video' },
  book: 'Kurose & Ross, Computer Networking: A Top-Down Approach, 8th ed.',
  video: 'Jim Kurose, lecture on YouTube',
  newTab: '(opens in a new tab)',
};

/**
 * References at the foot of a topic: the sections of the course book, the RFCs and the book
 * author's lecture videos for those sections. They go at
 * the end, not in the middle of the text, so they don't pull the reader out of the topic.
 */
@Component({
  selector: 'app-refs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="refs" [attr.aria-label]="t().heading">
      <h3>{{ t().heading }}</h3>
      <ul>
        @for (r of all(); track $index) {
          <li>
            <span class="kind" [class.book]="r.kind === 'book'" [class.video]="r.kind === 'video'">{{ t().kinds[r.kind] }}</span>
            <div>
              @if (r.url) {
                <a [href]="r.url" target="_blank" rel="noopener">{{ r.title }}<span class="ext" aria-hidden="true">↗</span><span class="sr">{{ t().newTab }}</span></a>
              } @else {
                <span class="ttl">{{ r.title }}</span>
                @if (r.by) { <span class="sep" aria-hidden="true"> · </span><span class="sec">{{ es() ? (r.byEs ?? r.by) : r.by }}</span> }
              }
              @if (r.kind === 'book') {
                <div class="meta">{{ t().book }}</div>
              } @else if (r.kind === 'video') {
                <div class="meta">{{ t().video }}</div>
              }
            </div>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .refs { margin-top: 20px; padding-top: 14px; border-top: 1px dashed var(--border); }
    h3 {
      margin: 0 0 10px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-dim);
    }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
    li { display: grid; grid-template-columns: 56px 1fr; gap: 10px; align-items: baseline; }
    .kind {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      text-align: center;
      color: var(--text-dim);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 1px 4px;
    }
    .kind.book { color: var(--c, var(--accent)); border-color: color-mix(in srgb, var(--c, var(--accent)) 45%, transparent); }
    .kind.video { color: var(--red); border-color: color-mix(in srgb, var(--red) 45%, transparent); }
    a, .ttl { color: var(--text); font-weight: 600; font-size: 0.92rem; text-decoration: none; overflow-wrap: anywhere; }
    a:hover { color: var(--c, var(--accent)); text-decoration: underline; }
    .sep { color: var(--text-dim); }
    .sec { font-size: 0.88rem; color: var(--text); }
    .ext { margin-left: 4px; font-size: 0.8em; color: var(--text-dim); }
    .meta { margin-top: 2px; font-size: 0.8rem; color: var(--text-dim); overflow-wrap: anywhere; }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
})
export class Refs {
  readonly refs = input.required<Ref[]>();
  readonly all = computed(() => withVideos(this.refs()));
  readonly t = injectText(ES, EN);
  private readonly i18n = inject(I18n);
  readonly es = () => this.i18n.lang() === 'es';
}
