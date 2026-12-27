import { ChangeDetectionStrategy, Component } from '@angular/core';
import { injectText } from '../i18n';

/**
 * Shown in place of a deferred widget whose code could not be downloaded (network cut, or a
 * tab left open since before a deploy). Angular doesn't retry a failed @defer, so the way out
 * is to reload the page: that also brings the current file names.
 */
@Component({
  selector: 'app-widget-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box" role="status">
      <strong>{{ t().title }}</strong>
      <span>{{ t().why }}</span>
      <button type="button" (click)="reload()">{{ t().reload }}</button>
    </div>
  `,
  styles: `
    /* same height as the placeholder it replaces, so the scroll doesn't jump */
    .box {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      min-height: 420px; margin: 18px 0; padding: 24px; text-align: center;
      background: var(--panel); border: 1px dashed var(--st-dead); border-radius: var(--radius);
      color: var(--text-dim); font-size: 0.9rem;
    }
    strong { color: var(--text); font-size: 1rem; }
    button {
      margin-top: 6px; height: 36px; padding: 0 16px; cursor: pointer;
      background: var(--panel-2); color: var(--text); border: 1px solid var(--border); border-radius: 8px;
      font: inherit; font-size: 0.86rem; font-weight: 600;
    }
    button:hover { border-color: var(--accent); }
    button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  `,
})
export class WidgetError {
  readonly t = injectText(
    {
      title: 'No se pudo cargar esta animación',
      why: 'Puede ser la conexión, o que el sitio se haya actualizado mientras lo tenías abierto.',
      reload: 'Recargar la página',
    },
    {
      title: 'This animation could not be loaded',
      why: 'It may be the connection, or the site may have been updated while you had it open.',
      reload: 'Reload the page',
    },
  );

  reload(): void {
    location.reload();
  }
}
