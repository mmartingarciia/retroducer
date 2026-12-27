import { Component, computed, effect, inject, input } from '@angular/core';
import { AlbumSummary } from '../../components/album-summary';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { TrackList } from '../../components/track-list';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';

/** Cualquier álbum de Spotify, esté guardado o no. */
@Component({
  selector: 'app-spotify-album-detail',
  imports: [AlbumSummary, ContentPanel, ListStatus, TrackList],
  template: `
    @if (album(); as album) {
      <app-content-panel [heading]="album.title" [canGoBack]="true">
        <app-album-summary [album]="album" [sortable]="true">
          <p class="text-lg font-semibold">{{ album.artist }}</p>
        </app-album-summary>
        <app-track-list [searchable]="true" [sortable]="true" [tracks]="album.tracks" />
      </app-content-panel>
    } @else {
      <app-content-panel heading="Álbum" [canGoBack]="true">
        <app-list-status [list]="requested()" empty="No encontré este álbum." />
      </app-content-panel>
    }
  `,
})
export class SpotifyAlbumDetail {
  private readonly auth = inject(SpotifyAuthService);
  private readonly library = inject(SpotifyLibraryService);

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly requested = computed(() => this.library.album(this.id()));
  private readonly saved = computed(() =>
    this.library.albums.items().find((album) => album.id === this.id()),
  );
  protected readonly album = computed(() => this.saved() ?? this.requested().items()[0]);

  constructor() {
    effect(() => {
      if (this.auth.isConnected() && !this.saved()) this.requested().load();
    });
  }
}
