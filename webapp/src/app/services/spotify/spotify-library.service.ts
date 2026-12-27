import { Injectable, effect, inject } from '@angular/core';
import type { Album } from '../../types/album';
import type { Playlist } from '../../types/playlist';
import type { Track } from '../../types/track';
import { RemoteList } from './remote-list';
import { SpotifyApiService } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';

/** Lo que tenés guardado en Spotify. Queda en memoria mientras la ventana esté abierta. */
@Injectable({ providedIn: 'root' })
export class SpotifyLibraryService {
  private readonly api = inject(SpotifyApiService);
  private readonly auth = inject(SpotifyAuthService);

  readonly likedTracks = this.list<Track>(() => this.api.getLikedTracks());
  readonly albums = this.list<Album>(() => this.api.getSavedAlbums());
  readonly playlists = this.list<Playlist>(() => this.api.getPlaylists());
  private readonly playlistTracks = new Map<string, RemoteList<Track>>();

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) return;
      for (const list of [this.likedTracks, this.albums, this.playlists]) list.clear();
      for (const list of this.playlistTracks.values()) list.clear();
      this.playlistTracks.clear();
    });
  }

  tracksOf(playlistId: string): RemoteList<Track> {
    let list = this.playlistTracks.get(playlistId);
    if (!list) {
      list = this.list(() => this.api.getPlaylistTracks(playlistId));
      this.playlistTracks.set(playlistId, list);
    }
    return list;
  }

  private list<T>(getPages: () => AsyncIterable<T[]>) {
    return new RemoteList<T>(getPages, (error) => this.api.describe(error));
  }
}
