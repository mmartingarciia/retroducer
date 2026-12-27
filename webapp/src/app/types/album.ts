import type { Track } from './track';

export interface Album {
  source: Track['source'];
  id: string;
  title: string;
  artist: string;
  year: number | null;
  cover: string | null;
  tracks: Track[];
  link?: string; // su página en Spotify
}
