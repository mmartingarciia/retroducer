import { Component, input } from '@angular/core';
import { Icon } from './icon';

/** Botón redondo de play. El clic se escucha directo en <app-play-button>. */
@Component({
  selector: 'app-play-button',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="grid size-14 place-items-center rounded-full bg-mustard text-ink transition-transform hover:scale-105 active:scale-95"
      [attr.aria-label]="label()"
      [title]="label()"
    >
      <app-icon [name]="playing() ? 'pause' : 'play_arrow'" class="text-4xl" />
    </button>
  `,
})
export class PlayButton {
  readonly label = input.required<string>();
  readonly playing = input(false);
}
