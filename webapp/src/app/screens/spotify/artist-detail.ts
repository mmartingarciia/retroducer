import { Component, computed, effect, inject, input } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { OpenInSpotify } from '../../components/spotify/open-in-spotify';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';

/** Los álbumes y singles del artista, estén guardados o no. */
@Component({
  selector: 'app-spotify-artist-detail',
  imports: [AlbumGrid, ContentPanel, ListStatus, OpenInSpotify],
  template: `
    <app-content-panel [heading]="artist()?.name ?? 'Artista'" [canGoBack]="true">
      @if (artist()?.link; as link) {
        <app-open-in-spotify class="mb-6 block" [link]="link" />
      }
      <app-list-status [list]="albums()" empty="No hay álbumes de este artista." />
      <app-album-grid [albums]="albums().items()" path="/spotify/albums" />
    </app-content-panel>
  `,
})
export class SpotifyArtistDetail {
  private readonly auth = inject(SpotifyAuthService);
  private readonly library = inject(SpotifyLibraryService);

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly albums = computed(() => this.library.albumsOf(this.id()));
  protected readonly artist = computed(() =>
    this.library.artists.items().find((artist) => artist.id === this.id()),
  );

  constructor() {
    effect(() => {
      if (!this.auth.isConnected()) return;
      this.library.artists.load();
      this.albums().load();
    });
  }
}
