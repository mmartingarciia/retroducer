import { Component, computed, effect, inject } from '@angular/core';
import { ArtistRow } from '../../components/artist-row';
import { ContentPanel } from '../../components/content-panel';
import { ListStatus } from '../../components/spotify/list-status';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { compareText } from '../../utils/saved-sort';

@Component({
  selector: 'app-followed-artists',
  imports: [ArtistRow, ContentPanel, ListStatus],
  template: `
    <app-content-panel heading="Artistas">
      <app-list-status [list]="artists" empty="Todavía no seguís a ningún artista." />
      @for (artist of sorted(); track artist.id) {
        <app-artist-row [name]="artist.name" [path]="['/spotify/artists', artist.id]" />
      }
    </app-content-panel>
  `,
})
export class FollowedArtists {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly artists = inject(SpotifyLibraryService).artists;
  protected readonly sorted = computed(() =>
    [...this.artists.items()].sort((a, b) => compareText(a.name, b.name)),
  );

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.artists.load();
    });
  }
}
