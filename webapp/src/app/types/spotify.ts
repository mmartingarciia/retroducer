/** Lo que se usa de las respuestas de la API de Spotify. */
export interface SpotifyTrack {
  uri: string;
  name: string;
  is_local: boolean;
  duration_ms: number;
  track_number: number;
  external_urls: { spotify?: string };
  artists: { name: string }[];
  album: SpotifyAlbum;
}

export interface SpotifyAlbum {
  name: string;
  artists: { name: string }[];
  release_date: string; // a veces solo el año
  images: { url: string }[]; // de la más grande a la más chica
}
