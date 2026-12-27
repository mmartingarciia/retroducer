import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SpotifyAuthService } from './spotify-auth.service';

const API_URL = 'https://api.spotify.com/v1';

/** Las consultas a la API de Spotify, con la cuenta conectada. */
@Injectable({ providedIn: 'root' })
export class SpotifyApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(SpotifyAuthService);

  async getAccountName(): Promise<string> {
    const user = await this.get<{ id: string; display_name: string | null }>('/me');
    return user.display_name ?? user.id;
  }

  private async get<T>(path: string): Promise<T> {
    const token = await this.auth.getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };
    return firstValueFrom(this.http.get<T>(API_URL + path, { headers }));
  }
}
