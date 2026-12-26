import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Artist } from '../types/artist';
import { countLabel } from '../utils/count-label';
import { Icon } from './icon';

@Component({
  selector: 'app-artist-row',
  imports: [Icon, RouterLink],
  host: { class: 'block' },
  template: `
    <a
      [routerLink]="['/artists', artist().name]"
      class="flex items-center gap-4 border-b border-rule px-2 py-4 hover:bg-rule/50"
    >
      <span class="min-w-0 flex-1 truncate text-lg font-semibold">{{ artist().name }}</span>
      <span class="shrink-0 text-muted">{{ count() }}</span>
      <app-icon name="chevron_right" class="text-2xl" />
    </a>
  `,
})
export class ArtistRow {
  readonly artist = input.required<Artist>();
  protected readonly count = computed(() =>
    countLabel(this.artist().albums.length, 'álbum', 'álbumes'),
  );
}
