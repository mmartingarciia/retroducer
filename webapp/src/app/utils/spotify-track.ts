import type { SpotifyTrack } from '../types/spotify';
import type { Track } from '../types/track';

/** Un tema de Spotify con la forma de los de la biblioteca. */
export function toTrack(track: SpotifyTrack): Track {
  const { album } = track;
  const year = parseInt(album.release_date, 10);
  return {
    source: 'spotify',
    id: track.uri,
    title: track.name,
    artist: names(track.artists),
    albumArtist: names(album.artists),
    composer: null,
    genre: null,
    album: album.name,
    year: Number.isNaN(year) ? null : year,
    trackNumber: track.track_number,
    duration: track.duration_ms / 1000,
    cover: album.images[1]?.url ?? album.images[0]?.url ?? null,
    audioUrl: track.uri,
    link: track.external_urls.spotify,
  };
}

function names(artists: { name: string }[]): string {
  return artists.map((artist) => artist.name).join(', ');
}
