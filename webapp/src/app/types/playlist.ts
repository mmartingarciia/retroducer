export interface Playlist {
  id: string;
  title: string;
  owner: string;
  isMine: boolean;
  cover: string | null;
  link: string | null; // su página en Spotify
  /** Spotify no entrega los temas de algunas playlists ajenas. */
  canOpen: boolean;
}
