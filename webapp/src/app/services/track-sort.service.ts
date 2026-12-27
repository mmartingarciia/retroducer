import { Injectable } from '@angular/core';
import type { Track } from '../types/track';
import { SavedSort, compareText } from '../utils/saved-sort';

const ORIGINAL = 'original';
const BY_DATE = 'agregado hace poco';

/** El orden de los temas: uno solo para todas las listas. */
@Injectable({ providedIn: 'root' })
export class TrackSortService {
  private readonly sort = new SavedSort<Track>('tracks_sort', [
    { label: ORIGINAL },
    {
      label: 'por artista',
      compare: (a, b) => compareText(mainArtist(a), mainArtist(b)) || compareAlbum(a, b),
    },
    { label: 'por título', compare: (a, b) => compareText(a.title, b.title) },
    { label: 'por álbum', compare: compareAlbum },
    { label: BY_DATE, compare: compareDate },
  ]);

  apply(tracks: Track[]): Track[] {
    return this.sort.apply(tracks);
  }

  /** El orden con el que se ve esa lista. */
  label(tracks: Track[]): string {
    return this.isMissingDates(tracks) ? ORIGINAL : this.sort.label();
  }

  /** Pasa al siguiente orden que sirva para esa lista. */
  next(tracks: Track[]) {
    const shown = this.label(tracks);
    do this.sort.next();
    while (this.isMissingDates(tracks) || this.label(tracks) === shown);
  }

  /** Solo las playlists y los Me gusta traen la fecha en que se agregó cada tema. */
  private isMissingDates(tracks: Track[]): boolean {
    return this.sort.label() === BY_DATE && !tracks.some((track) => track.addedAt);
  }
}

function mainArtist(track: Track): string {
  return track.mainArtist ?? track.artist;
}

/** Por álbum y, adentro, como en el disco. */
function compareAlbum(a: Track, b: Track): number {
  return (
    compareText(a.album, b.album) ||
    compareText(a.albumArtist ?? '', b.albumArtist ?? '') ||
    comparePosition(a, b)
  );
}

/** Los FLAC ya llegan en el orden del disco, y su número de tema no siempre es confiable. */
function comparePosition(a: Track, b: Track): number {
  if (!a.discNumber || !b.discNumber) return 0;
  return a.discNumber - b.discNumber || (a.trackNumber ?? 0) - (b.trackNumber ?? 0);
}

/** Primero lo último que se agregó; los que no tienen fecha, al final. */
function compareDate(a: Track, b: Track): number {
  return dateOf(b) - dateOf(a);
}

function dateOf(track: Track): number {
  return track.addedAt ? Date.parse(track.addedAt) : 0;
}
