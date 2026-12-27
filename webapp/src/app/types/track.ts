export interface Track {
  source: 'local' | 'spotify';
  id: string;
  filename?: string; // solo los locales: ruta desde la carpeta de música
  title: string;
  artist: string;
  mainArtist?: string; // en Spotify, el primero de los que figuran en artist
  albumArtist?: string; // el del álbum: en la clásica, el compositor
  composer: string | null;
  genre: string | null;
  album: string;
  year: number | null;
  discNumber?: number; // solo en Spotify
  trackNumber: number | null;
  addedAt?: string; // cuándo se agregó a la playlist o a Me gusta
  duration: number | null; // seconds
  cover: string | null;
  audioUrl: string; // en Spotify, el uri
  link?: string; // página del tema en Spotify
}
