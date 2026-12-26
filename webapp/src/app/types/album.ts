import type { Track } from './track';

export interface Album {
  id: string;
  title: string;
  artist: string;
  year: number | null;
  cover: string | null;
  tracks: Track[];
}
