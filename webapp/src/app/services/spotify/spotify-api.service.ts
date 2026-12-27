import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Album } from '../../types/album';
import type { Playlist } from '../../types/playlist';
import type {
  SpotifyAlbumTrack,
  SpotifyPage,
  SpotifyPlaylist,
  SpotifySavedAlbum,
  SpotifyTrack,
} from '../../types/spotify';
import type { Track } from '../../types/track';
import { toAlbum, toPlaylist, toTracks } from '../../utils/from-spotify';
import { SpotifyAuthService } from './spotify-auth.service';

const API_URL = 'https://api.spotify.com/v1';
const PAGE_SIZE = 50;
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
    for await (const items of this.getPages<{ track: SpotifyTrack | null }>('/me/tracks')) {
      yield toTracks(items.map(({ track }) => track));
    }
  }

  async *getSavedAlbums(): AsyncGenerator<Album[]> {
    for await (const items of this.getPages<{ album: SpotifySavedAlbum }>('/me/albums')) {
      const albums: Album[] = [];
      for (const { album } of items) albums.push(toAlbum(album, await this.getAllTracks(album)));
      yield albums;
    }
  }

  async *getPlaylists(): AsyncGenerator<Playlist[]> {
    const { id } = await this.getAccount();
    for await (const items of this.getPages<SpotifyPlaylist>('/me/playlists')) {
      for (let i = 0; i < items.length; i += CHECKS_AT_ONCE) {
        yield await Promise.all(
          items
            .slice(i, i + CHECKS_AT_ONCE)
            .map(async (playlist) => toPlaylist(playlist, await this.canOpen(playlist, id))),
        );
      }
    }
  }

  async *getPlaylistTracks(id: string): AsyncGenerator<Track[]> {
    const path = `/playlists/${encodeURIComponent(id)}/items`;
    for await (const items of this.getPages<{ item: SpotifyTrack | null }>(path)) {
      yield toTracks(items.map(({ item }) => item));
    }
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
    if (error.status === 403) return 'Spotify no lo permitió';
    if (error.status === 429) return 'Spotify pide esperar un rato';
    return 'No se pudo hablar con Spotify';
  }

  /** Los álbumes vienen con sus primeros temas; los muy largos hay que completarlos. */
  private async getAllTracks(album: SpotifySavedAlbum): Promise<SpotifyAlbumTrack[]> {
    if (!album.tracks.next) return album.tracks.items;
    const tracks: SpotifyAlbumTrack[] = [];
    for await (const page of this.getPages<SpotifyAlbumTrack>(`/albums/${album.id}/tracks`)) {
      tracks.push(...page);
    }
    return tracks;
  }

  /** Spotify no dice de antemano qué playlists ajenas entrega: hay que pedirle una parte. */
  private async canOpen(playlist: SpotifyPlaylist, accountId: string): Promise<boolean> {
    if (playlist.owner.id === accountId || playlist.collaborative) return true;
    try {
      await this.get(`/playlists/${encodeURIComponent(playlist.id)}/items?limit=1`);
      return true;
    } catch (error) {
      const isRefused = error instanceof HttpErrorResponse && [403, 404].includes(error.status);
      if (isRefused) return false;
      throw error;
    }
  }

  private async *getPages<T>(path: string): AsyncGenerator<T[]> {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const page = await this.get<SpotifyPage<T>>(`${path}?limit=${PAGE_SIZE}&offset=${offset}`);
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
