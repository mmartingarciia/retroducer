import type { Album } from './album';
import type { Track } from './track';

export interface LibraryResponse {
  albums: Album[];
  tracks: Track[];
}
