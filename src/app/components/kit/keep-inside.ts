import { DestroyRef, Directive, ElementRef, afterEveryRender, inject } from '@angular/core';

/** free space left between the card and the edge of the stage (px) */
const GAP = 6;

/**
 * For the cards that travel over a stage, centred on a point given in %: near an edge half of
 * the card would fall outside and the stage cuts it. This shifts it just enough to fit.
 * It uses the `translate` property, so it adds to the card's own transform.
 */
@Directive({ selector: '[appKeepInside]' })
export class KeepInside {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private dx = 0;

  constructor() {
    afterEveryRender({ read: () => this.place() });
    const ro = new ResizeObserver(() => this.place());
    ro.observe(this.el);
    if (this.el.parentElement) ro.observe(this.el.parentElement);
    inject(DestroyRef).onDestroy(() => ro.disconnect());
  }

  private place(): void {
    const stage = this.el.parentElement;
    if (!stage) return;
    const s = stage.getBoundingClientRect();
    const c = this.el.getBoundingClientRect();
    const left = c.left - this.dx; // where it would be without the shift
    const min = s.left + GAP;
    const max = s.right - GAP - c.width;
    // a card wider than the stage is centred on it
    const to = max < min ? (min + max) / 2 : Math.min(Math.max(left, min), max);
    const dx = Math.round(to - left);
    if (dx === this.dx) return;
    this.dx = dx;
    this.el.style.translate = dx ? `${dx}px` : '';
  }
}
