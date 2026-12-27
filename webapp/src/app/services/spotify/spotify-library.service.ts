import { Injectable, effect, inject } from '@angular/core';
import type { Album, AlbumInfo } from '../../types/album';
import type { FollowedArtist } from '../../types/followed-artist';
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
  readonly artists = this.list<FollowedArtist>(() => this.api.getFollowedArtists());

  private readonly playlistTracks = new Map<string, RemoteList<Track>>();
  private readonly artistAlbums = new Map<string, RemoteList<AlbumInfo>>();
  /** De a uno: cada lista trae un solo álbum. */
  private readonly singleAlbums = new Map<string, RemoteList<Album>>();

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) return;
      for (const list of [this.likedTracks, this.albums, this.playlists, this.artists]) {
        list.clear();
      }
      for (const lists of [this.playlistTracks, this.artistAlbums, this.singleAlbums]) {
        for (const list of lists.values()) list.clear();
        lists.clear();
      }
    });
  }

  tracksOf(playlistId: string): RemoteList<Track> {
    return this.listFor(playlistId, this.playlistTracks, () =>
      this.api.getPlaylistTracks(playlistId),
    );
  }

  albumsOf(artistId: string): RemoteList<AlbumInfo> {
    return this.listFor(artistId, this.artistAlbums, () => this.api.getArtistAlbums(artistId));
  }

  /** Un álbum cualquiera con sus temas, aunque no esté guardado. */
  album(id: string): RemoteList<Album> {
    const api = this.api;
    return this.listFor(id, this.singleAlbums, async function* () {
      yield [await api.getAlbum(id)];
    });
  }

  private listFor<T>(
    id: string,
    lists: Map<string, RemoteList<T>>,
    getPages: () => AsyncIterable<T[]>,
  ): RemoteList<T> {
    const list = lists.get(id) ?? this.list(getPages);
    lists.set(id, list);
    return list;
  }

  private list<T>(getPages: () => AsyncIterable<T[]>) {
    return new RemoteList<T>(getPages, (error) => this.api.describe(error));
  }
}
