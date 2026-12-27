import { Component, computed, effect, inject, input } from '@angular/core';
import { AlbumSummary } from '../../components/album-summary';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { TrackList } from '../../components/track-list';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';

@Component({
  selector: 'app-saved-album-detail',
  imports: [AlbumSummary, ContentPanel, ListStatus, TrackList],
  template: `
    @if (album(); as album) {
      <app-content-panel [heading]="album.title" [canGoBack]="true">
        <app-album-summary [album]="album">
          <p class="text-lg font-semibold">{{ album.artist }}</p>
        </app-album-summary>
        <app-track-list [tracks]="album.tracks" />
      </app-content-panel>
    } @else {
      <app-content-panel heading="Álbum" [canGoBack]="true">
        <app-list-status [list]="albums" empty="Todavía no guardaste ningún álbum." />
      </app-content-panel>
    }
  `,
})
export class SavedAlbumDetail {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly albums = inject(SpotifyLibraryService).albums;

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly album = computed(() =>
    this.albums.items().find((album) => album.id === this.id()),
  );

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.albums.load();
    });
  }
}
