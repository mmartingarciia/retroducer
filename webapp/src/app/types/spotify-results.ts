import type { AlbumInfo } from './album';
import type { Playlist } from './playlist';
import type { Track } from './track';

/** Lo que encuentra Spotify al buscar en todo su catálogo. */
export interface SpotifyResults {
  tracks: Track[];
  albums: AlbumInfo[];
  playlists: Playlist[];
}
