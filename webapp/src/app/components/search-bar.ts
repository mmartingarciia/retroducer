import { Component, input, model } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-search-bar',
  imports: [Icon],
  host: { class: 'block', role: 'search' },
  template: `
    <label
      class="flex h-11 items-center gap-2 rounded-full bg-cream px-4 focus-within:ring-2 focus-within:ring-ink"
      [class]="outlined() ? 'border-2 border-ink' : ''"
    >
      <app-icon name="search" class="text-2xl" />
      <input
        #field
        type="search"
        spellcheck="false"
        class="w-full min-w-0 bg-transparent placeholder:text-muted focus:outline-none"
        [placeholder]="placeholder()"
        [attr.aria-label]="label() || placeholder()"
        [value]="value()"
        (input)="value.set(field.value)"
      />
    </label>
  `,
})
export class SearchBar {
  readonly value = model('');
  readonly placeholder = input('Buscar');
  /** Para el lector de pantalla, si el texto que se ve es más corto. */
  readonly label = input('');
  /** Con borde, para que se distinga sobre el panel crema. */
  readonly outlined = input(false);
}
