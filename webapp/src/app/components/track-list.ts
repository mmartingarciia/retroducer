import { Component, computed, inject, input, signal } from '@angular/core';
import { TrackMenu } from '../directives/track-menu';
import { Player } from '../services/player';
import { TrackSortService } from '../services/track-sort.service';
import type { Track } from '../types/track';
import { matchesSearch } from '../utils/matches-search';
import { PillButton } from './pill-button';
import { SearchBar } from './search-bar';
import { TrackRow } from './track-row';

/** Lista de temas. Tocar uno lo reproduce y deja el resto en la cola. */
@Component({
  selector: 'app-track-list',
  imports: [PillButton, SearchBar, TrackMenu, TrackRow],
  host: { class: 'block' },
  template: `
    @if ((searchable() || sortable()) && tracks().length) {
      <div class="mb-4 flex flex-wrap items-center gap-3">
        @if (searchable()) {
          <app-search-bar
            class="w-full max-w-80"
            placeholder="Buscar en esta lista"
            [outlined]="true"
            [(value)]="query"
          />
        }
        @if (sortable()) {
          <app-pill-button
            icon="sort"
            [label]="'Orden: ' + sort.label(tracks())"
            (click)="sort.next(tracks())"
          />
        }
      </div>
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
        [subtitle]="showAlbum() ? albumLabel(track) : null"
        [active]="track.id === player.currentTrack()?.id"
        [hasMenu]="true"
        [appTrackMenu]="track"
        (playTrack)="player.play(sorted(), row.index)"
        (click)="player.play(sorted(), row.index)"
      />
    }
  `,
})
export class TrackList {
  protected readonly player = inject(Player);
  protected readonly sort = inject(TrackSortService);
  readonly tracks = input.required<Track[]>();
  /** Muestra de qué álbum es cada tema, para listas que mezclan varios. */
  readonly showAlbum = input(false);
  /** Agrega un campo para buscar. Solo cambia lo que se ve: la cola sigue con la lista completa. */
  readonly searchable = input(false);
  /** Agrega el botón para ordenar. La cola sigue el orden que se ve. */
  readonly sortable = input(false);

  protected readonly query = signal('');
  protected readonly sorted = computed(() =>
    this.sortable() ? this.sort.apply(this.tracks()) : this.tracks(),
  );
  protected readonly rows = computed(() => {
    const rows = this.sorted().map((track, index) => ({ track, index }));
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

  /** En la clásica el álbum va con su compositor, salvo que ya figure como artista. */
  protected albumLabel({ album, albumArtist, artist, composer }: Track): string {
    const isByComposer = composer && composer === albumArtist && composer !== artist;
    return isByComposer ? `${composer} · ${album}` : album;
  }
}
