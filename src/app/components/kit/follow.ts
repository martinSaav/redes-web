import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * For a diagram that on a phone doesn't fit and scrolls sideways: keeps in view the point where
 * the animation is, so the reader doesn't have to chase it. When everything fits it does nothing.
 */
@Directive({ selector: '[appFollow]' })
export class Follow {
  /** where the animation is, from 0 (start of the diagram) to 1 (its end); null: leave it as it is */
  readonly appFollow = input.required<number | null>();

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const at = this.appFollow();
      const max = el.scrollWidth - el.clientWidth;
      if (at === null || max <= 0) return;
      const left = Math.max(0, Math.min(at * el.scrollWidth - el.clientWidth / 2, max));
      // following a packet is already smooth; a jump to another part of the diagram isn't
      el.scrollTo({ left, behavior: Math.abs(left - el.scrollLeft) > 40 ? 'smooth' : 'instant' });
    });
  }
}
