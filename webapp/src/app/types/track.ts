export interface Track {
  source: 'local' | 'spotify';
  id: string;
  filename?: string; // solo los locales: ruta desde la carpeta de música
  title: string;
  artist: string;
  albumArtist?: string; // el del álbum: en la clásica, el compositor
  composer: string | null;
  genre: string | null;
  album: string;
  year: number | null;
  trackNumber: number | null;
  duration: number | null; // seconds
  cover: string | null;
  audioUrl: string; // en Spotify, el uri
  link?: string; // página del tema en Spotify
}
