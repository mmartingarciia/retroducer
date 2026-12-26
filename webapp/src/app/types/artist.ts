import type { Album } from './album';

/** En la música clásica es el compositor. */
export interface Artist {
  name: string;
  albums: Album[];
}
