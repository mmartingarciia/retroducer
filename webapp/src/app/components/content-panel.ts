import { Component, input } from '@angular/core';
import { BackButton } from './back-button';

/** Panel crema donde va el contenido de cada pantalla. */
@Component({
  selector: 'app-content-panel',
  imports: [BackButton],
  host: { class: 'block min-h-full rounded-t-panel bg-cream px-5 py-6 md:px-12 md:py-8' },
  template: `
    <div class="mb-6 flex items-center gap-4">
      @if (canGoBack()) {
        <app-back-button />
      }
      <h1 class="min-w-0 font-title text-3xl md:text-4xl">{{ heading() }}</h1>
    </div>
    <ng-content />
  `,
})
export class ContentPanel {
  readonly heading = input.required<string>();
  readonly canGoBack = input(false);
}
