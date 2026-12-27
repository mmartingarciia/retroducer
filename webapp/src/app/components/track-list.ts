import { Component, inject, input } from '@angular/core';
import { TrackMenu } from '../directives/track-menu';
import { PlayerService } from '../services/player.service';
import type { Track } from '../types/track';
import { TrackRow } from './track-row';

/** Lista de temas. Tocar uno lo reproduce y deja el resto en la cola. */
@Component({
  selector: 'app-track-list',
  imports: [TrackMenu, TrackRow],
  host: { class: 'block' },
  template: `
    <!-- Por posición: en una playlist el mismo tema puede estar dos veces -->
    @for (track of tracks(); track $index) {
      <app-track-row
        [track]="track"
        [position]="$index + 1"
        [subtitle]="showAlbum() ? track.albumArtist + ' · ' + track.album : null"
        [active]="track.id === player.currentTrack()?.id"
        [appTrackMenu]="track"
        (playTrack)="player.play(tracks(), $index)"
        (click)="player.play(tracks(), $index)"
      />
    }
  `,
})
export class TrackList {
  protected readonly player = inject(PlayerService);
  readonly tracks = input.required<Track[]>();
  /** Muestra de qué álbum es cada tema, para listas que mezclan varios. */
  readonly showAlbum = input(false);
}
