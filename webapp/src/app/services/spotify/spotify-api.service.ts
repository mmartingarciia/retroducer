import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Album, AlbumInfo } from '../../types/album';
import type { FollowedArtist } from '../../types/followed-artist';
import type { Playlist } from '../../types/playlist';
import type {
  SpotifyAddedTrack,
  SpotifyAlbum,
  SpotifyAlbumTrack,
  SpotifyArtist,
  SpotifyPage,
  SpotifyPlaylist,
  SpotifyFullAlbum,
  SpotifyTrack,
} from '../../types/spotify';
import type { SpotifyResults } from '../../types/spotify-results';
import type { Track } from '../../types/track';
import {
  toAddedTracks,
  toAlbum,
  toAlbumInfo,
  toFollowedArtist,
  toPlaylist,
  toTracks,
} from '../../utils/from-spotify';
import { SpotifyAuthService } from './spotify-auth.service';

const API_URL = 'https://api.spotify.com/v1';
const PAGE_SIZE = 50;
/** Al buscar y para los álbumes de un artista, Spotify no entrega más por página. */
const SMALL_PAGE_SIZE = 10;
const MAX_QUERY_LENGTH = 250;
const ATTEMPTS = 4;
const RETRY_AFTER_MS = 700;

/** De a cuántas playlists ajenas se pregunta a la vez, para no pasarse del límite de Spotify. */
const CHECKS_AT_ONCE = 5;

/** Las consultas a la API de Spotify, con la cuenta conectada. */
@Injectable({ providedIn: 'root' })
export class SpotifyApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(SpotifyAuthService);

  async getAccount(): Promise<{ id: string; name: string }> {
    const user = await this.get<{ id: string; display_name: string | null }>('/me');
    return { id: user.id, name: user.display_name ?? user.id };
  }

  /** Los Me gusta, del más nuevo al más viejo. Llegan de a páginas. */
  async *getLikedTracks(): AsyncGenerator<Track[]> {
    for await (const items of this.getPages<SpotifyAddedTrack>('/me/tracks')) {
      yield toAddedTracks(items);
    }
  }

  async *getSavedAlbums(): AsyncGenerator<Album[]> {
    for await (const items of this.getPages<{ album: SpotifyFullAlbum }>('/me/albums')) {
      const albums: Album[] = [];
      for (const { album } of items) albums.push(toAlbum(album, await this.getAllTracks(album)));
      yield albums;
    }
  }

  async getAlbum(id: string): Promise<Album> {
    const album = await this.get<SpotifyFullAlbum>(`/albums/${encodeURIComponent(id)}`);
    return toAlbum(album, await this.getAllTracks(album));
  }

  /** Los artistas que seguís. Acá la página siguiente se pide desde el último artista. */
  async *getFollowedArtists(): AsyncGenerator<FollowedArtist[]> {
    let after: string | null = null;
    do {
      const from: string = after ? `&after=${after}` : '';
      const { artists } = await this.get<{
        artists: SpotifyPage<SpotifyArtist> & { cursors: { after: string | null } };
      }>(`/me/following?type=artist&limit=${PAGE_SIZE}${from}`);
      yield artists.items.map(toFollowedArtist);
      after = artists.next && artists.cursors.after;
    } while (after);
  }

  /** Sin sus temas. No incluye compilados ni discos ajenos donde participa. */
  async *getArtistAlbums(id: string): AsyncGenerator<AlbumInfo[]> {
    const path = `/artists/${encodeURIComponent(id)}/albums`;
    const pages = this.getPages<SpotifyAlbum>(
      path,
      SMALL_PAGE_SIZE,
      '&include_groups=album,single',
    );
    for await (const albums of pages) yield albums.map(toAlbumInfo);
  }

  async *getPlaylists(): AsyncGenerator<Playlist[]> {
    const { id } = await this.getAccount();
    for await (const items of this.getPages<SpotifyPlaylist>('/me/playlists')) {
      for (let i = 0; i < items.length; i += CHECKS_AT_ONCE) {
        yield await Promise.all(
          items.slice(i, i + CHECKS_AT_ONCE).map(async (playlist) => {
            const isMine = playlist.owner.id === id;
            return toPlaylist(playlist, {
              isMine,
              canOpen: isMine || (await this.canOpen(playlist)),
            });
          }),
        );
      }
    }
  }

  async *getPlaylistTracks(id: string): AsyncGenerator<Track[]> {
    const path = `/playlists/${encodeURIComponent(id)}/items`;
    const pages = this.getPages<{ added_at: string | null; item: SpotifyTrack | null }>(path);
    for await (const items of pages) {
      yield toAddedTracks(items.map(({ added_at, item }) => ({ added_at, track: item })));
    }
  }

  /**
   * Busca en todo Spotify; no entrega más de 10 de cada tipo. Las playlists van apagadas: en una
   * app personal como esta, Spotify solo da los temas de las propias.
   */
  async search(query: string): Promise<SpotifyResults> {
    const q = encodeURIComponent(query.slice(0, MAX_QUERY_LENGTH));
    const { tracks, albums, playlists } = await this.get<{
      tracks: SpotifyPage<SpotifyTrack | null>;
      albums: SpotifyPage<SpotifyAlbum | null>;
      playlists: SpotifyPage<SpotifyPlaylist | null>;
    }>(`/search?type=track,album,playlist&limit=${SMALL_PAGE_SIZE}&q=${q}`);
    return {
      tracks: toTracks(tracks.items),
      albums: albums.items.flatMap((album) => (album ? [toAlbumInfo(album)] : [])),
      playlists: playlists.items.flatMap((item) =>
        item ? [toPlaylist(item, { isMine: false, canOpen: false })] : [],
      ),
    };
  }

  async startPlayback(deviceId: string, uri: string, positionMs: number) {
    const url = `/me/player/play?device_id=${encodeURIComponent(deviceId)}`;
    await this.send('PUT', url, { uris: [uri], position_ms: Math.round(positionMs) });
  }

  /** Lo que pasó, para mostrarlo. */
  describe(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error ? error.message : 'No se pudo hablar con Spotify';
    }
    if (error.status === 0) return 'No me pude conectar a Spotify. ¿Hay internet?';
    if (error.status === 403 && /scope/i.test(error.error?.error?.message)) {
      return 'Falta un permiso nuevo: en Cuenta, desconectá y volvé a conectar.';
    }
    if (error.status === 403) return 'Spotify no lo permitió';
    if (error.status === 429) return 'Spotify pide esperar un rato';
    return 'No se pudo hablar con Spotify';
  }

  /** Los álbumes vienen con sus primeros temas; los muy largos hay que completarlos. */
  private async getAllTracks(album: SpotifyFullAlbum): Promise<SpotifyAlbumTrack[]> {
    if (!album.tracks.next) return album.tracks.items;
    const tracks: SpotifyAlbumTrack[] = [];
    for await (const page of this.getPages<SpotifyAlbumTrack>(`/albums/${album.id}/tracks`)) {
      tracks.push(...page);
    }
    return tracks;
  }

  /** Spotify no dice de antemano qué playlists ajenas entrega: hay que pedirle una parte. */
  private async canOpen(playlist: SpotifyPlaylist): Promise<boolean> {
    if (playlist.collaborative) return true;
    try {
      await this.get(`/playlists/${encodeURIComponent(playlist.id)}/items?limit=1`);
      return true;
    } catch (error) {
      const isRefused = error instanceof HttpErrorResponse && [403, 404].includes(error.status);
      if (isRefused) return false;
      throw error;
    }
  }

  private async *getPages<T>(path: string, size = PAGE_SIZE, filters = ''): AsyncGenerator<T[]> {
    for (let offset = 0; ; offset += size) {
      const url = `${path}?limit=${size}&offset=${offset}${filters}`;
      const page = await this.get<SpotifyPage<T>>(url);
      yield page.items;
      if (!page.next) return;
    }
  }

  private get<T>(path: string): Promise<T> {
    return this.send<T>('GET', path);
  }

  private async send<T>(method: 'GET' | 'PUT', path: string, body?: object): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const headers = { Authorization: `Bearer ${await this.auth.getAccessToken()}` };
      try {
        return await firstValueFrom(
          this.http.request<T>(method, API_URL + path, { headers, body }),
        );
      } catch (error) {
        const wait = waitBeforeRetry(error, method);
        if (wait === null || attempt === ATTEMPTS) throw error;
        await new Promise((resolve) => setTimeout(resolve, wait * attempt));
      }
    }
  }
}

/** Milisegundos, o null si no tiene sentido probar de nuevo. */
function waitBeforeRetry(error: unknown, method: string): number | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  // Recién conectado, Spotify tarda un poco en reconocer esta ventana como parlante
  if (error.status === 404 && method === 'PUT') return RETRY_AFTER_MS;
  if (error.status !== 429) return null;
  const seconds = Number(error.headers.get('Retry-After') ?? 1);
  return seconds <= 10 ? seconds * 1000 : null;
}
