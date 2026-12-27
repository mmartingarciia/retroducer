import { Component, computed, effect, inject } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { ListStatus } from '../../components/spotify/list-status';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { Album } from '../../types/album';
import { SavedSort, compareText } from '../../utils/saved-sort';

@Component({
  selector: 'app-saved-albums',
  imports: [AlbumGrid, ContentPanel, ListStatus, PillButton],
  template: `
    <app-content-panel heading="Álbumes">
      <app-list-status [list]="albums" empty="Todavía no guardaste ningún álbum." />
      @if (albums.items().length) {
        <app-pill-button
          class="mb-6"
          icon="sort"
          [label]="'Orden: ' + sort.label()"
          (click)="sort.next()"
        />
      }
      <app-album-grid [albums]="sorted()" path="/spotify/albums" />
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
  protected readonly sorted = computed(() => this.sort.apply(this.albums.items()));

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.albums.load();
    });
  }
}
