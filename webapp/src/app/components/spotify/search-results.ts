import { Component, input } from '@angular/core';
import type { SpotifyResults } from '../../types/spotify-results';
import { AlbumGrid } from '../album-grid';
import { TrackList } from '../track-list';
import { PlaylistGrid } from './playlist-grid';

/** Playlists, álbumes y temas encontrados, bajo un mismo título. */
@Component({
  selector: 'app-search-results',
  imports: [AlbumGrid, PlaylistGrid, TrackList],
  host: { class: 'mb-10 block' },
  template: `
    <h2 class="mb-4 font-title text-2xl md:text-3xl">{{ heading() }}</h2>
    @if (results().playlists.length) {
      <h3 class="mb-3 text-lg font-semibold text-muted">Playlists</h3>
      <app-playlist-grid class="mb-8" [playlists]="results().playlists" />
    }
    @if (results().albums.length) {
      <h3 class="mb-3 text-lg font-semibold text-muted">Álbumes</h3>
      <app-album-grid class="mb-8" [albums]="results().albums" path="/spotify/albums" />
    }
    @if (results().tracks.length) {
      <h3 class="mb-1 text-lg font-semibold text-muted">Temas</h3>
      <app-track-list [tracks]="results().tracks" [showAlbum]="true" />
    }
  `,
})
export class SearchResults {
  readonly heading = input.required<string>();
  readonly results = input.required<SpotifyResults>();
}
