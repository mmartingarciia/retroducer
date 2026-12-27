import { Component, computed, inject, input, signal } from '@angular/core';
import { TrackMenu } from '../directives/track-menu';
import { PlayerService } from '../services/player.service';
import type { Track } from '../types/track';
import { matchesSearch } from '../utils/matches-search';
import { SearchBar } from './search-bar';
import { TrackRow } from './track-row';

/** Lista de temas. Tocar uno lo reproduce y deja el resto en la cola. */
@Component({
  selector: 'app-track-list',
  imports: [SearchBar, TrackMenu, TrackRow],
  host: { class: 'block' },
  template: `
    @if (searchable() && tracks().length) {
      <app-search-bar
        class="mb-4 max-w-80"
        placeholder="Buscar en esta lista"
        [outlined]="true"
        [(value)]="query"
      />
      @if (!rows().length) {
        <p role="status">Ningún tema coincide con «{{ query() }}».</p>
      }
    }
    <!-- Por posición: en una playlist el mismo tema puede estar dos veces -->
    @for (row of rows(); track row.index) {
      @let track = row.track;
      <app-track-row
        [track]="track"
        [position]="row.index + 1"
        [subtitle]="showAlbum() ? track.albumArtist + ' · ' + track.album : null"
        [active]="track.id === player.currentTrack()?.id"
        [appTrackMenu]="track"
        (playTrack)="player.play(tracks(), row.index)"
        (click)="player.play(tracks(), row.index)"
      />
    }
  `,
})
export class TrackList {
  protected readonly player = inject(PlayerService);
  readonly tracks = input.required<Track[]>();
  /** Muestra de qué álbum es cada tema, para listas que mezclan varios. */
  readonly showAlbum = input(false);
  /** Agrega un campo para buscar. Solo cambia lo que se ve: la cola sigue con la lista completa. */
  readonly searchable = input(false);

  protected readonly query = signal('');
  protected readonly rows = computed(() => {
    const rows = this.tracks().map((track, index) => ({ track, index }));
    if (!this.searchable() || !this.query().trim()) return rows;
    return rows.filter(({ track }) =>
      matchesSearch(this.query(), [
        track.title,
        track.artist,
        track.composer,
        // En un álbum es el mismo para todos: no sirve para buscar
        this.showAlbum() ? track.album : null,
      ]),
    );
  });
}
