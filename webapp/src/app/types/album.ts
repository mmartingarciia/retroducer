import type { Track } from './track';

/** Los datos de un álbum. Los que Spotify manda en una lista vienen sin sus temas. */
export interface AlbumInfo {
  source: Track['source'];
  id: string;
  title: string;
  artist: string;
  year: number | null;
  cover: string | null;
  tracks?: Track[];
  link?: string; // su página en Spotify
}

export interface Album extends AlbumInfo {
  tracks: Track[];
}
