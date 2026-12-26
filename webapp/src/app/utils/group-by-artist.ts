import type { Album } from '../types/album';
import type { Artist } from '../types/artist';

/** Junta los álbumes de cada artista, en orden alfabético por nombre. */
export function groupByArtist(albums: Album[]): Artist[] {
  const artists = new Map<string, Artist>();
  for (const album of albums) {
    const artist = artists.get(album.artist) ?? { name: album.artist, albums: [] };
    artist.albums.push(album);
    artists.set(album.artist, artist);
  }
  return [...artists.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
