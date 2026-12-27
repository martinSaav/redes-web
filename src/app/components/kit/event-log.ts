import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core';

/**
 * Event log of the widgets: fixed height with scrolling, keeps the whole history and
 * follows the newest line, unless the reader scrolled up to read. The lines are HTML.
 * Whatever carries the "empty" attribute is shown while there is nothing yet.
 */
@Component({
  selector: 'app-event-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="evlog status" [class.idle]="entries().length === 0" [class.done]="done()">
      <div class="evlog-box" #box role="log" aria-live="polite" (scroll)="onScroll()">
        @if (entries().length === 0) {
          <div class="evlog-empty"><ng-content select="[empty]" /></div>
        } @else {
          @for (e of entries(); track $index; let last = $last) {
            <div class="evlog-row" [class.now]="last" [innerHTML]="e"></div>
          }
        }
      </div>
    </div>
  `,
})
export class EventLog {
  readonly entries = input.required<string[]>();
  /** it ended well: the box turns green */
  readonly done = input(false);

  private readonly box = viewChild.required<ElementRef<HTMLDivElement>>('box');
  private stick = true;

  constructor() {
    afterRenderEffect(() => {
      // changes reference with every line, even when the list is already at its cap
      const size = this.entries().length;
      const el = this.box().nativeElement;
      // empty (or empty again, after a reset): its text from the top, and follow the newest line again
      if (size === 0) this.stick = true;
      if (this.stick) el.scrollTop = size === 0 ? 0 : el.scrollHeight;
    });
  }

  onScroll(): void {
    if (this.entries().length === 0) return;
    const el = this.box().nativeElement;
    this.stick = el.scrollTop + el.clientHeight >= el.scrollHeight - 6;
  }
}
