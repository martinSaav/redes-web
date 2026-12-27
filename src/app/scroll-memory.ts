import { Injectable, inject } from '@angular/core';
import { NavigationEnd, NavigationStart, Router, Scroll } from '@angular/router';

/** the block at the top of the screen (a child of a topic) and how much of it was already past */
interface Mark {
  topic: string;
  block: number;
  past: number;
}

/**
 * Back and Forward return to where the reader was. The router restores a position in pixels, and
 * in a section that isn't enough: widgets load as they come into view, so on the way back the ones
 * above are still placeholders, of another height. This corrects it with the block that was on top.
 */
@Injectable({ providedIn: 'root' })
export class ScrollMemory {
  constructor() {
    const marks = new Map<number, Mark | null>();
    let shown = 0; // the navigation that brought what is on screen
    let back: Mark | null = null;

    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationStart) {
        marks.set(shown, this.read());
        back = marks.get(e.restoredState?.navigationId ?? -1) ?? null;
      } else if (e instanceof NavigationEnd) {
        shown = e.id;
      } else if (e instanceof Scroll && e.position && back) {
        const mark = back;
        // after the router has moved the page
        queueMicrotask(() => this.restore(mark));
      }
    });
  }

  private read(): Mark | null {
    for (const topic of document.querySelectorAll('article.topic')) {
      if (topic.getBoundingClientRect().bottom <= 0) continue;
      const blocks = [...topic.children];
      const block = blocks.findIndex((b) => b.getBoundingClientRect().bottom > 0);
      // above the first topic nothing changes height: the router's position is right
      if (block < 0 || topic.getBoundingClientRect().top > window.innerHeight / 2) return null;
      return { topic: topic.id, block, past: -blocks[block].getBoundingClientRect().top };
    }
    return null;
  }

  private restore({ topic, block, past }: Mark): void {
    const el = document.getElementById(topic)?.children[block];
    if (el) window.scrollBy({ top: el.getBoundingClientRect().top + past, behavior: 'instant' });
  }
}
