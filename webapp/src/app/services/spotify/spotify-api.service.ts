import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { SpotifyTrack } from '../../types/spotify';
import type { Track } from '../../types/track';
import { toTrack } from '../../utils/spotify-track';
import { SpotifyAuthService } from './spotify-auth.service';

const API_URL = 'https://api.spotify.com/v1';
const PAGE_SIZE = 50;
const ATTEMPTS = 4;
const RETRY_AFTER_MS = 700;

interface Page<T> {
  items: T[];
  next: string | null;
}

/** Las consultas a la API de Spotify, con la cuenta conectada. */
@Injectable({ providedIn: 'root' })
export class SpotifyApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(SpotifyAuthService);

  async getAccountName(): Promise<string> {
    const user = await this.get<{ id: string; display_name: string | null }>('/me');
    return user.display_name ?? user.id;
  }

  /** Los Me gusta, del más nuevo al más viejo. Llegan de a páginas. */
  async *getLikedTracks(): AsyncGenerator<Track[]> {
    for await (const items of this.getPages<{ track: SpotifyTrack | null }>('/me/tracks')) {
      yield items.flatMap(({ track }) => (track && !track.is_local ? [toTrack(track)] : []));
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

  private async *getPages<T>(path: string): AsyncGenerator<T[]> {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const page = await this.get<Page<T>>(`${path}?limit=${PAGE_SIZE}&offset=${offset}`);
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
        const wait = waitBeforeRetry(error);
        if (wait === null || attempt === ATTEMPTS) throw error;
        await new Promise((resolve) => setTimeout(resolve, wait * attempt));
      }
    }
  }
}

/** Milisegundos, o null si no tiene sentido probar de nuevo. */
function waitBeforeRetry(error: unknown): number | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  // Recién conectado, Spotify tarda un poco en reconocer esta ventana como parlante
  if (error.status === 404) return RETRY_AFTER_MS;
  if (error.status !== 429) return null;
  const seconds = Number(error.headers.get('Retry-After') ?? 1);
  return seconds <= 10 ? seconds * 1000 : null;
}
