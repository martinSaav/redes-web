import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, input, viewChild } from '@angular/core';

/**
 * Event log of the widgets: fixed height with scrolling, keeps the whole history and
 * follows the newest line, unless the reader scrolled up to read. Two ways to use it:
 *  - [entries]: a list of HTML lines, and the log draws them;
 *  - [count] + projected rows of your own (class .evlog-row), when each row carries
 *    markup styled by the widget. count has to change with every new row.
 * Whatever carries the "empty" attribute is shown while there is nothing yet.
 */
@Component({
  selector: 'app-event-log',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="evlog" [class.status]="framed()" [class.idle]="size() === 0" [class.done]="done()">
      <div class="evlog-box" #box role="log" aria-live="polite" (scroll)="onScroll()">
        @if (size() === 0) {
          <div class="evlog-empty"><ng-content select="[empty]" /></div>
        } @else if (entries()) {
          @for (e of entries(); track $index; let last = $last) {
            <div class="evlog-row" [class.now]="last" [innerHTML]="e"></div>
          }
        } @else {
          <ng-content />
        }
      </div>
    </div>
  `,
})
export class EventLog {
  readonly entries = input<string[] | null>(null);
  readonly count = input(0);
  /** with a box (the widgets' footer) or without one (inside a panel) */
  readonly framed = input(true);
  /** it ended well: the box turns green */
  readonly done = input(false);

  readonly size = computed(() => this.entries()?.length ?? this.count());

  private readonly box = viewChild.required<ElementRef<HTMLDivElement>>('box');
  private stick = true;

  constructor() {
    afterRenderEffect(() => {
      // entries changes reference with every line, even when the list is already at its cap
      this.entries();
      this.count();
      const el = this.box().nativeElement;
      // empty again (reset): follow the newest line again
      if (this.size() === 0) this.stick = true;
      if (this.stick) el.scrollTop = el.scrollHeight;
    });
  }

  onScroll(): void {
    const el = this.box().nativeElement;
    this.stick = el.scrollTop + el.clientHeight >= el.scrollHeight - 6;
  }
}
