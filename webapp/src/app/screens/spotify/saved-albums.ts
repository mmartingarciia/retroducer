import { Component, effect, inject } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';

@Component({
  selector: 'app-saved-albums',
  imports: [AlbumGrid, ContentPanel, ListStatus],
  template: `
    <app-content-panel heading="Álbumes">
      <app-list-status [list]="albums" empty="Todavía no guardaste ningún álbum." />
      <app-album-grid [albums]="albums.items()" path="/spotify/albums" />
    </app-content-panel>
  `,
})
export class SavedAlbums {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly albums = inject(SpotifyLibraryService).albums;

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.albums.load();
    });
  }
}
