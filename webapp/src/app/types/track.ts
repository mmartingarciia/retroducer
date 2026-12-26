export interface Track {
  id: string;
  filename: string; // relative path from library root (for audio URL)
  title: string;
  artist: string;
  composer: string | null;
  genre: string | null;
  album: string;
  year: number | null;
  trackNumber: number | null;
  duration: number | null; // seconds
  cover: string | null;
  audioUrl: string;
}
