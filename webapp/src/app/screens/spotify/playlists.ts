import { Component, computed, effect, inject } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { ListStatus } from '../../components/spotify/list-status';
import { PlaylistGrid } from '../../components/spotify/playlist-grid';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { Playlist } from '../../types/playlist';
import { SavedSort, compareText } from '../../utils/saved-sort';

@Component({
  selector: 'app-playlists',
  imports: [ContentPanel, ListStatus, PillButton, PlaylistGrid],
  template: `
    <app-content-panel heading="Playlists">
      <app-list-status [list]="playlists" empty="Todavía no tenés playlists." />
      @if (playlists.items().length) {
        <app-pill-button
          class="mb-6"
          icon="sort"
          [label]="'Orden: ' + sort.label()"
          (click)="sort.next()"
        />
      }
      <app-playlist-grid [playlists]="sorted()" />
    </app-content-panel>
  `,
})
export class Playlists {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly playlists = inject(SpotifyLibraryService).playlists;
  protected readonly sort = new SavedSort<Playlist>('spotify_playlists_sort', [
    { label: 'como en Spotify' },
    { label: 'alfabético', compare: (a, b) => compareText(a.title, b.title) },
  ]);
  protected readonly sorted = computed(() => this.sort.apply(this.playlists.items()));

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.playlists.load();
    });
  }
}
