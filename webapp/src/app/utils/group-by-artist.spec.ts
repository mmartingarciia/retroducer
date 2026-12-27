import type { Album } from '../types/album';
import { groupByArtist } from './group-by-artist';

const album = (title: string, artist: string): Album => ({
  source: 'local',
  id: title,
  title,
  artist,
  year: null,
  cover: null,
  tracks: [],
});

describe('groupByArtist', () => {
  it('junta los álbumes por artista y ordena por nombre, sin que molesten las tildes', () => {
    const artists = groupByArtist([
      album('Sinfonía n.º 3', 'Johannes Brahms'),
      album('Humoresques', 'Ángel'),
      album('Sinfonía n.º 4', 'Johannes Brahms'),
      album('Goldberg', 'Bach'),
    ]);

    expect(artists.map((a) => a.name)).toEqual(['Ángel', 'Bach', 'Johannes Brahms']);
    expect(artists[2].albums.map((a) => a.title)).toEqual(['Sinfonía n.º 3', 'Sinfonía n.º 4']);
  });
});
