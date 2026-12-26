import { Component, input } from '@angular/core';

/** Panel crema donde va el contenido de cada pantalla. */
@Component({
  selector: 'app-content-panel',
  host: { class: 'block min-h-full rounded-t-panel bg-cream px-5 py-6 md:px-12 md:py-8' },
  template: `
    <h1 class="mb-6 font-title text-3xl md:text-4xl">{{ heading() }}</h1>
    <ng-content />
  `,
})
export class ContentPanel {
  readonly heading = input.required<string>();
}
