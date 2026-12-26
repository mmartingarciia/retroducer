import { Component, input } from '@angular/core';
import { Icon } from './icon';

/** Botón de un solo ícono. El clic se escucha directo en <app-icon-button>. */
@Component({
  selector: 'app-icon-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="grid size-11 place-items-center rounded-full hover:bg-cream/10"
      [class.text-mustard]="pressed()"
      [attr.aria-label]="label()"
      [attr.aria-pressed]="pressed()"
      [title]="label()"
    >
      <app-icon [name]="icon()" class="text-3xl" />
    </button>
  `,
})
export class IconButton {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  /** Solo para botones que quedan prendidos, como el aleatorio. */
  readonly pressed = input<boolean>();
}
