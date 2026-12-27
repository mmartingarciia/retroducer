import type { Album, AlbumInfo } from '../types/album';
import type { FollowedArtist } from '../types/followed-artist';
import type { Playlist } from '../types/playlist';
import type {
  SpotifyAddedTrack,
  SpotifyAlbum,
  SpotifyAlbumTrack,
  SpotifyArtist,
  SpotifyPlaylist,
  SpotifyTrack,
} from '../types/spotify';
import type { Track } from '../types/track';

/** Los temas que se pueden reproducir: ni archivos locales, ni episodios, ni los dados de baja. */
export function toTracks(tracks: (SpotifyTrack | null)[]): Track[] {
  return tracks.flatMap((track) =>
    track && isPlayable(track) ? [toTrack(track, track.album)] : [],
  );
}

export function toAddedTracks(items: SpotifyAddedTrack[]): Track[] {
  return items.flatMap(({ track, added_at }) =>
    toTracks([track]).map((added) => ({ ...added, addedAt: added_at ?? undefined })),
  );
}

export function toAlbum(album: SpotifyAlbum, tracks: SpotifyAlbumTrack[]): Album {
  return {
    ...toAlbumInfo(album),
    tracks: tracks.filter(isPlayable).map((track) => toTrack(track, album)),
  };
}

export function toFollowedArtist(artist: SpotifyArtist): FollowedArtist {
  return { id: artist.id, name: artist.name, link: artist.external_urls.spotify ?? null };
}

export function toAlbumInfo(album: SpotifyAlbum): AlbumInfo {
  return {
    source: 'spotify',
    id: album.id,
    title: album.name,
    artist: names(album.artists),
    year: yearOf(album),
    cover: coverOf(album.images),
    link: album.external_urls.spotify,
  };
}

export function toPlaylist(
  playlist: SpotifyPlaylist,
  { isMine, canOpen }: Pick<Playlist, 'isMine' | 'canOpen'>,
): Playlist {
  return {
    id: playlist.id,
    title: playlist.name,
    owner: playlist.owner.display_name ?? playlist.owner.id,
    cover: coverOf(playlist.images),
    link: playlist.external_urls.spotify ?? null,
    isMine,
    canOpen,
  };
}

function toTrack(track: SpotifyAlbumTrack, album: SpotifyAlbum): Track {
  return {
    source: 'spotify',
    id: track.uri,
    title: track.name,
    artist: names(track.artists),
    mainArtist: track.artists[0]?.name,
    albumArtist: names(album.artists),
    composer: null,
    genre: null,
    album: album.name,
    year: yearOf(album),
    discNumber: track.disc_number,
    trackNumber: track.track_number,
    duration: track.duration_ms / 1000,
    cover: coverOf(album.images),
    audioUrl: track.uri,
    link: track.external_urls.spotify,
  };
}

function isPlayable(track: SpotifyAlbumTrack): boolean {
  return track.type === 'track' && !track.is_local && track.is_playable !== false;
}

function names(artists: { name: string }[]): string {
  return artists.map((artist) => artist.name).join(', ');
}

function yearOf(album: SpotifyAlbum): number | null {
  const year = parseInt(album.release_date, 10);
  return Number.isNaN(year) ? null : year;
}

/** La mediana, de unos 300 píxeles; las playlists a veces traen una sola. */
function coverOf(images: { url: string }[] | null): string | null {
  return images?.[1]?.url ?? images?.[0]?.url ?? null;
}
