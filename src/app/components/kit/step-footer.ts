import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SteppedAnim } from '../detail/stepped';
import { injectText } from '../../i18n';
import { COMMON_EN, COMMON_ES } from './text';

/**
 * Footer of the step-by-step animations: the explanation of the current step and one
 * (clickable) dot per step. The text box has a minimum height so the widget doesn't
 * jump in size between a short step and a long one.
 */
@Component({
  selector: 'app-step-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="status step" [class.done]="anim().finished() && !bad()" [class.bad]="anim().finished() && bad()" [class.idle]="anim().index() < 0" aria-live="polite">
      @if (anim().index() >= 0 && !anim().finished()) {
        <span class="stepno">{{ anim().index() + 1 }}/{{ total() }}</span>
      }
      @if (anim().finished()) {
        <span class="stepno" [class.ok]="!bad()" [class.fail]="bad()">{{ t().end }}</span>
      }
      <span class="status-text" [innerHTML]="msg()"></span>
    </div>
    <div class="dots">
      @for (i of range(); track i) {
        <button type="button" class="dot" [attr.aria-label]="t().goToStep(i + 1)"
                [class.past]="i < anim().index() || anim().finished()"
                [class.now]="i === anim().index() && !anim().finished()"
                (click)="anim().jump(i)"></button>
      }
    </div>
  `,
})
export class StepFooter {
  readonly anim = input.required<SteppedAnim>();
  readonly total = input.required<number>();
  readonly msg = input.required<string>();
  /** the scenario ends badly (for example, the attack gets through): at the end, the footer turns red */
  readonly bad = input(false);
  readonly t = injectText(COMMON_ES, COMMON_EN);

  readonly range = computed(() => Array.from({ length: this.total() }, (_, i) => i));
}
