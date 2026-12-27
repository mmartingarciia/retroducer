import { Component, effect, inject } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { PlaylistGrid } from '../../components/spotify/playlist-grid';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';

@Component({
  selector: 'app-playlists',
  imports: [ContentPanel, ListStatus, PlaylistGrid],
  template: `
    <app-content-panel heading="Playlists">
      <app-list-status [list]="playlists" empty="Todavía no tenés playlists." />
      <app-playlist-grid [playlists]="playlists.items()" />
    </app-content-panel>
  `,
})
export class Playlists {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly playlists = inject(SpotifyLibraryService).playlists;

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.playlists.load();
    });
  }
}
