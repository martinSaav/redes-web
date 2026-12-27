import { DestroyRef, Signal, inject, signal } from '@angular/core';

/**
 * true on a phone, for the diagrams that need a layout of their own there: scaled down to its
 * width, their text would be too small to read. Call it where inject() can be called.
 */
export function injectNarrow(): Signal<boolean> {
  const query = matchMedia('(max-width: 640px)');
  const narrow = signal(query.matches);
  const update = () => narrow.set(query.matches);
  query.addEventListener('change', update);
  inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  return narrow.asReadonly();
}
