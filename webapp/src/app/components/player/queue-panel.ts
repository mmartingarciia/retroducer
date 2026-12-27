import { Component, inject } from '@angular/core';
import { PlayerService } from '../../services/player.service';
import { TrackRow } from '../track-row';

/** Lo que sigue en la cola. Tocar un tema salta hasta ahí. */
@Component({
  selector: 'app-queue-panel',
  imports: [TrackRow],
  host: {
    class:
      'block max-h-[50vh] overflow-y-auto scrollbar-bean rounded-t-panel bg-cream p-5 text-ink ring-4 ring-forest',
  },
  template: `
    <h2 class="mb-2 font-title text-2xl">Sigue</h2>
    <!-- Por posición: el mismo tema puede estar dos veces -->
    @for (track of player.upcoming(); track $index) {
      <app-track-row
        [track]="track"
        [position]="$index + 1"
        [showArtist]="false"
        (click)="player.skip($index + 1)"
      />
    } @empty {
      <p class="text-muted">Este es el último tema.</p>
    }
  `,
})
export class QueuePanel {
  protected readonly player = inject(PlayerService);
}
