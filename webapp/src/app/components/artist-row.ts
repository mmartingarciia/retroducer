import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './icon';

@Component({
  selector: 'app-artist-row',
  imports: [Icon, RouterLink],
  host: { class: 'block' },
  template: `
    <a
      [routerLink]="path()"
      class="flex items-center gap-4 border-b border-rule px-2 py-4 hover:bg-rule/50"
    >
      <span class="min-w-0 flex-1 truncate text-lg font-semibold">{{ name() }}</span>
      <span class="shrink-0 text-muted">{{ detail() }}</span>
      <app-icon name="chevron_right" class="text-2xl" />
    </a>
  `,
})
export class ArtistRow {
  readonly name = input.required<string>();
  /** La dirección de su pantalla. */
  readonly path = input.required<string[]>();
  readonly detail = input('');
}
