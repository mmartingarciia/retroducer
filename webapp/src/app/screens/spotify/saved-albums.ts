import { Component, computed, effect, inject, signal } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { SearchBar } from '../../components/search-bar';
import { ListStatus } from '../../components/spotify/list-status';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { Album } from '../../types/album';
import { matchesSearch } from '../../utils/matches-search';
import { SavedSort, compareText } from '../../utils/saved-sort';

@Component({
  selector: 'app-saved-albums',
  imports: [AlbumGrid, ContentPanel, ListStatus, PillButton, SearchBar],
  template: `
    <app-content-panel heading="Álbumes">
      <app-list-status [list]="albums" empty="Todavía no guardaste ningún álbum." />
      @if (albums.items().length) {
        <div class="mb-6 flex flex-wrap items-center gap-3">
          <app-search-bar
            class="w-full max-w-80"
            placeholder="Buscar en tus álbumes"
            [outlined]="true"
            [(value)]="query"
          />
          <app-pill-button icon="sort" [label]="'Orden: ' + sort.label()" (click)="sort.next()" />
        </div>
        @if (!shown().length) {
          <p role="status">Ningún álbum coincide con «{{ query() }}».</p>
        }
      }
      <app-album-grid [albums]="shown()" path="/spotify/albums" />
    </app-content-panel>
  `,
})
export class SavedAlbums {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly albums = inject(SpotifyLibraryService).albums;
  protected readonly sort = new SavedSort<Album>('spotify_albums_sort', [
    { label: 'recientes' },
    { label: 'alfabético', compare: (a, b) => compareText(a.title, b.title) },
    {
      label: 'por artista',
      compare: (a, b) => compareText(a.artist, b.artist) || compareText(a.title, b.title),
    },
  ]);
  protected readonly query = signal('');
  protected readonly shown = computed(() =>
    this.sort
      .apply(this.albums.items())
      .filter((item) => matchesSearch(this.query(), [item.title, item.artist])),
  );

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.albums.load();
    });
  }
}
