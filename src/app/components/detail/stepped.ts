import { Signal, computed, signal } from '@angular/core';

/** reading speed of the autoplay, in words per second at 1× (240 per minute) */
const WORDS_PER_S = 4;

/**
 * Base for hand-made step-by-step animations.
 * Each step has a "travel" phase and a reading phase (dwell).
 * Subclasses define the number of steps and use index() + progress()
 * to render what they need.
 */
export abstract class SteppedAnim {
  protected abstract stepCount(): number;

  /** travel duration of step i (ms), overridable per step */
  protected stepTravel(_i: number): number {
    return 1100;
  }
  /** shortest pause after the travel of step i (ms); a long text gets more, see dwell() */
  protected stepDwell(_i: number): number {
    return 2400;
  }

  /** the text shown for the current step (HTML) */
  protected abstract readonly statusMsg: Signal<string>;

  readonly speedOptions = [0.5, 1, 1.5, 2];

  readonly index = signal(-1); // -1 = not started
  readonly playing = signal(false);
  readonly finished = signal(false);
  readonly speed = signal(1);
  protected readonly elapsed = signal(0); // ms within the current step

  /** travel progress of the current step: 0..1 */
  readonly progress = computed(() => {
    const i = this.index();
    if (i < 0) return 0;
    return Math.min(this.elapsed() / this.stepTravel(i), 1);
  });

  private rafId = 0;
  private lastTs = 0;

  toggle(): void {
    this.playing() ? this.pause() : this.play();
  }

  play(): void {
    if (this.finished()) this.resetState();
    if (this.index() < 0) {
      this.index.set(0);
      this.elapsed.set(0);
    } else {
      const i = this.index();
      if (this.elapsed() >= this.stepTravel(i) + this.dwell()) this.advance();
    }
    this.playing.set(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  pause(): void {
    this.playing.set(false);
    cancelAnimationFrame(this.rafId);
  }

  next(): void {
    this.pause();
    if (this.index() < 0) {
      this.index.set(0);
    } else if (this.index() >= this.stepCount() - 1) {
      this.finished.set(true);
      return;
    } else {
      this.index.update((i) => i + 1);
    }
    this.elapsed.set(this.stepTravel(this.index()));
  }

  prev(): void {
    this.pause();
    if (this.finished()) {
      this.finished.set(false);
      this.index.set(this.stepCount() - 1);
    } else if (this.index() <= 0) {
      this.resetState();
      return;
    } else {
      this.index.update((i) => i - 1);
    }
    this.elapsed.set(this.stepTravel(this.index()));
  }

  jump(i: number): void {
    this.pause();
    this.finished.set(false);
    this.index.set(i);
    this.elapsed.set(this.stepTravel(i));
  }

  reset(): void {
    this.resetState();
  }

  setSpeed(s: number): void {
    this.speed.set(s);
  }

  protected resetState(): void {
    this.pause();
    this.finished.set(false);
    this.index.set(-1);
    this.elapsed.set(0);
  }

  private advance(): void {
    if (this.index() >= this.stepCount() - 1) {
      this.finished.set(true);
      this.pause();
    } else {
      this.index.update((i) => i + 1);
      this.elapsed.set(0);
    }
  }

  /** pause of the current step: at least the time its text takes to read, counting the travel */
  private dwell(): number {
    const i = this.index();
    const words = this.statusMsg().replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length;
    return Math.max(this.stepDwell(i), (words / WORDS_PER_S) * 1000 - this.stepTravel(i));
  }

  private readonly tick = (now: number): void => {
    if (!this.playing()) return;
    const dt = Math.min(now - this.lastTs, 100) * this.speed();
    this.lastTs = now;
    const i = this.index();
    const total = this.stepTravel(i) + this.dwell();
    const nt = this.elapsed() + dt;
    if (nt >= total) {
      this.advance();
      if (!this.playing()) return;
    } else {
      this.elapsed.set(nt);
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  destroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}
