import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { AlbumInfo } from '../types/album';
import type { Track } from '../types/track';
import { SpotifyLibraryService } from './spotify/spotify-library.service';

/** Da los temas de un álbum, y si no los trae se los pide a Spotify. */
@Injectable({ providedIn: 'root' })
export class AlbumTracksService {
  private readonly library = inject(SpotifyLibraryService);
  private readonly router = inject(Router);

  async use(album: AlbumInfo, run: (tracks: Track[]) => void) {
    if (album.tracks) return run(album.tracks);

    const list = this.library.album(album.id);
    await list.load();
    const tracks = list.items()[0]?.tracks;
    // Si no se puede, la pantalla del álbum dice qué pasó
    if (tracks?.length) run(tracks);
    else this.router.navigate(['/spotify/albums', album.id]);
  }
}
