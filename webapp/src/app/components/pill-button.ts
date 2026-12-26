import { Component, input } from '@angular/core';
import { Icon } from './icon';

/** Botón con ícono y texto. El clic se escucha directo en <app-pill-button>. */
@Component({
  selector: 'app-pill-button',
  imports: [Icon],
  host: { class: 'inline-block', '[class.pointer-events-none]': 'disabled()' },
  template: `
    <button
      type="button"
      class="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 font-semibold enabled:hover:bg-ink enabled:hover:text-cream disabled:border-muted disabled:text-muted"
      [disabled]="disabled()"
    >
      @if (icon(); as name) {
        <app-icon [name]="name" class="text-xl" />
      }
      {{ label() }}
    </button>
  `,
})
export class PillButton {
  readonly label = input.required<string>();
  readonly icon = input<string>();
  readonly disabled = input(false);
}
