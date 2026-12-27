import { Component, computed, effect, inject, signal } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { SearchBar } from '../../components/search-bar';
import { ListStatus } from '../../components/spotify/list-status';
import { PlaylistGrid } from '../../components/spotify/playlist-grid';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { Playlist } from '../../types/playlist';
import { matchesSearch } from '../../utils/matches-search';
import { SavedSort, compareText } from '../../utils/saved-sort';

@Component({
  selector: 'app-playlists',
  imports: [ContentPanel, ListStatus, PillButton, PlaylistGrid, SearchBar],
  template: `
    <app-content-panel heading="Playlists">
      <app-list-status [list]="playlists" empty="Todavía no tenés playlists." />
      @if (playlists.items().length) {
        <div class="mb-6 flex flex-wrap items-center gap-3">
          <app-search-bar
            class="w-full max-w-80"
            placeholder="Buscar en tus playlists"
            [outlined]="true"
            [(value)]="query"
          />
          <app-pill-button icon="sort" [label]="'Orden: ' + sort.label()" (click)="sort.next()" />
        </div>
        @if (!shown().length) {
          <p role="status">Ninguna playlist coincide con «{{ query() }}».</p>
        }
      }
      <app-playlist-grid [playlists]="shown()" />
    </app-content-panel>
  `,
})
export class Playlists {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly playlists = inject(SpotifyLibraryService).playlists;
  protected readonly sort = new SavedSort<Playlist>('spotify_playlists_sort', [
    { label: 'mías primero', compare: (a, b) => mineFirst(a) - mineFirst(b) },
    { label: 'como en Spotify' },
    { label: 'alfabético', compare: (a, b) => compareText(a.title, b.title) },
  ]);
  protected readonly query = signal('');
  protected readonly shown = computed(() =>
    this.sort
      .apply(this.playlists.items())
      .filter((item) => matchesSearch(this.query(), [item.title, item.owner])),
  );

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.playlists.load();
    });
  }
}

/** Las mías, después las ajenas que se pueden abrir y al final las apagadas. */
function mineFirst({ isMine, canOpen }: Playlist): number {
  if (isMine) return 0;
  return canOpen ? 1 : 2;
}
