import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PlayerService } from '../../services/player.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { Playlist } from '../../types/playlist';
import { AlbumCard } from '../album-card';
import { Cover } from '../cover';
import { OpenInSpotify } from './open-in-spotify';

/** Las que no se pueden abrir acá quedan apagadas, con el enlace para verlas en Spotify. */
@Component({
  selector: 'app-playlist-grid',
  imports: [AlbumCard, Cover, OpenInSpotify],
  host: { class: 'grid grid-cols-2 gap-5 md:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]' },
  template: `
    @for (playlist of playlists(); track playlist.id) {
      @if (playlist.canOpen) {
        <app-album-card
          [album]="{
            id: playlist.id,
            title: playlist.title,
            artist: playlist.owner,
            cover: playlist.cover,
          }"
          (open)="router.navigate(['/spotify/playlists', playlist.id])"
          (play)="play(playlist)"
        />
      } @else {
        <div>
          <app-cover [album]="playlist" class="opacity-40" />
          <p class="mt-2 truncate text-lg font-semibold leading-snug text-muted">
            {{ playlist.title }}
          </p>
          @if (playlist.link; as link) {
            <app-open-in-spotify [link]="link" />
          }
        </div>
      }
    }
  `,
})
export class PlaylistGrid {
  protected readonly router = inject(Router);
  private readonly player = inject(PlayerService);
  private readonly library = inject(SpotifyLibraryService);

  readonly playlists = input.required<Playlist[]>();

  protected async play(playlist: Playlist) {
    const tracks = this.library.tracksOf(playlist.id);
    await tracks.load();
    // Si falló o está vacía no toca la cola: abre la playlist, que dice qué pasó
    if (tracks.items().length && !tracks.error()) this.player.play(tracks.items());
    else this.router.navigate(['/spotify/playlists', playlist.id]);
  }
}
