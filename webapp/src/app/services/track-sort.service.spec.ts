import type { Track } from '../types/track';
import { TrackSortService } from './track-sort.service';

const track = (title: string, mainArtist: string, album: string, extra: Partial<Track> = {}) =>
  ({ title, mainArtist, artist: mainArtist, album, ...extra }) as Track;
const titles = (tracks: Track[]) => tracks.map(({ title }) => title);

function sortBy(label: string, tracks: Track[]) {
  const sort = new TrackSortService();
  for (let i = 0; sort.label(tracks) !== label; i++) {
    if (i > 10) throw new Error(`No aparece el orden ${label}`);
    sort.next(tracks);
  }
  return titles(sort.apply(tracks));
}

describe('TrackSortService', () => {
  const playlist = [
    track('d2', 'Beta', 'Uno', { discNumber: 2, trackNumber: 1, addedAt: '2024-01-01T00:00:00Z' }),
    track('z', 'alfa', 'Zeta', { discNumber: 1, trackNumber: 1, addedAt: '2026-01-01T00:00:00Z' }),
    track('d1', 'Beta', 'Uno', { discNumber: 1, trackNumber: 9, addedAt: '2025-01-01T00:00:00Z' }),
    track('con otro', 'Beta', 'Dos', { artist: 'Beta, Alfa', discNumber: 1, trackNumber: 1 }),
  ];

  it('por artista junta la banda, sus álbumes y los temas como en el disco', () => {
    expect(sortBy('por artista', playlist)).toEqual(['z', 'con otro', 'd1', 'd2']);
  });

  it('ordena por título, por álbum y por fecha; sin fecha van al final', () => {
    expect(sortBy('por título', playlist)).toEqual(['con otro', 'd1', 'd2', 'z']);
    expect(sortBy('por álbum', playlist)).toEqual(['con otro', 'd1', 'd2', 'z']);
    expect(sortBy('agregado hace poco', playlist)).toEqual(['z', 'd1', 'd2', 'con otro']);
  });

  it('los FLAC de un álbum quedan como llegaron, digan lo que digan sus números', () => {
    const album = [
      track('primero', 'Pianista', 'Preludios', { trackNumber: 59 }),
      track('segundo', 'Pianista', 'Preludios', { trackNumber: 3 }),
    ];
    expect(sortBy('por artista', album)).toEqual(['primero', 'segundo']);
  });

  it('saltea la fecha en las listas que no la traen', () => {
    const album = [track('b', 'A', 'X'), track('a', 'A', 'X')];
    const sort = new TrackSortService();
    const seen = [1, 2, 3, 4].map(() => (sort.next(album), sort.label(album)));
    expect(seen).toEqual(['por artista', 'por título', 'por álbum', 'original']);

    while (sort.label(playlist) !== 'agregado hace poco') sort.next(playlist);
    expect(sort.label(album)).toBe('original');
    expect(titles(sort.apply(album))).toEqual(['b', 'a']);
    sort.next(album);
    expect(sort.label(album)).toBe('por artista');
  });
});
