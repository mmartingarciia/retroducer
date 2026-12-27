/** Lo que se usa de las respuestas de la API de Spotify. */
export interface SpotifyPage<T> {
  items: T[];
  next: string | null;
}

/** Los temas que vienen adentro de un álbum no repiten sus datos. */
export interface SpotifyAlbumTrack {
  type: string; // en las playlists también hay episodios
  uri: string;
  name: string;
  is_local: boolean;
  is_playable?: boolean;
  duration_ms: number;
  disc_number: number;
  track_number: number;
  external_urls: { spotify?: string };
  artists: { name: string }[];
}

export interface SpotifyTrack extends SpotifyAlbumTrack {
  album: SpotifyAlbum;
}

/** Un tema dentro de una playlist o de Me gusta. */
export interface SpotifyAddedTrack {
  added_at: string | null; // las playlists muy viejas no la tienen
  track: SpotifyTrack | null;
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  artists: { name: string }[];
  release_date: string; // a veces solo el año
  images: { url: string }[]; // de la más grande a la más chica
  external_urls: { spotify?: string };
}

export interface SpotifyFullAlbum extends SpotifyAlbum {
  tracks: SpotifyPage<SpotifyAlbumTrack>;
}

export interface SpotifyArtist {
  id: string;
  name: string;
  external_urls: { spotify?: string };
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  collaborative: boolean;
  owner: { id: string; display_name: string | null };
  images: { url: string }[] | null;
  external_urls: { spotify?: string };
}
