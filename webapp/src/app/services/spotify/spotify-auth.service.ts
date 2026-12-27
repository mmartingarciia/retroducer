import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REFRESH_KEY = 'spotify_refresh_token';
const VERIFIER_KEY = 'spotify_verifier';
const STATE_KEY = 'spotify_state';
const RENEW_BEFORE_MS = 60_000;

const SCOPES = [
  // Reproducir en esta ventana
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  // Playlists, Me gusta y álbumes guardados
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
  // Artistas que seguís
  'user-follow-read',
];

interface TokenResponse {
  access_token: string;
  expires_in: number; // segundos
  refresh_token?: string;
}

/** La sesión de Spotify, con PKCE: no necesita ninguna clave secreta. */
@Injectable({ providedIn: 'root' })
export class SpotifyAuthService {
  private readonly http = inject(HttpClient);

  private readonly refreshToken = signal(localStorage.getItem(REFRESH_KEY));
  private accessToken: { value: string; expiresAt: number } | null = null;
  private renewing: Promise<string> | null = null;

  readonly isConfigured = !!environment.spotifyClientId;
  readonly isConnected = computed(() => this.refreshToken() !== null);

  /** Lleva a la página de Spotify, que después vuelve a /callback. */
  async login() {
    location.assign(await this.authorizeUrl());
  }

  async authorizeUrl(): Promise<string> {
    const verifier = randomText();
    const state = randomText();
    localStorage.setItem(VERIFIER_KEY, verifier);
    localStorage.setItem(STATE_KEY, state);

    const params = new URLSearchParams({
      client_id: environment.spotifyClientId,
      response_type: 'code',
      redirect_uri: this.redirectUri,
      code_challenge_method: 'S256',
      code_challenge: await challengeOf(verifier),
      scope: SCOPES.join(' '),
      state,
    });
    return `${AUTHORIZE_URL}?${params}`;
  }

  /** Termina de conectar con lo que Spotify mandó a /callback. */
  async finishLogin(code: string, state: string) {
    const verifier = localStorage.getItem(VERIFIER_KEY);
    const expectedState = localStorage.getItem(STATE_KEY);
    localStorage.removeItem(VERIFIER_KEY);
    localStorage.removeItem(STATE_KEY);
    if (!verifier || state !== expectedState) throw new Error('La respuesta no es de este pedido');

    await this.requestToken({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.redirectUri,
      code_verifier: verifier,
    });
  }

  logout() {
    this.accessToken = null;
    this.refreshToken.set(null);
    localStorage.removeItem(REFRESH_KEY);
  }

  /** Un token que sirve ahora: renueva el que tiene si está por vencer. */
  async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.accessToken.expiresAt) return this.accessToken.value;
    // Spotify puede anular el token de renovación al usarlo: varios pedidos juntos comparten uno
    this.renewing ??= this.renew().finally(() => (this.renewing = null));
    return this.renewing;
  }

  private async renew(): Promise<string> {
    const refreshToken = this.refreshToken();
    if (!refreshToken) throw new Error('No hay una cuenta de Spotify conectada');
    try {
      return await this.requestToken({ grant_type: 'refresh_token', refresh_token: refreshToken });
    } catch (error) {
      // 400: venció o se le quitó el permiso. Sin internet, en cambio, la sesión sigue valiendo
      if (error instanceof HttpErrorResponse && error.status === 400) this.logout();
      throw error;
    }
  }

  private async requestToken(fields: Record<string, string>): Promise<string> {
    const body = new HttpParams({
      fromObject: { client_id: environment.spotifyClientId, ...fields },
    });
    const response = await firstValueFrom(this.http.post<TokenResponse>(TOKEN_URL, body));
    this.accessToken = {
      value: response.access_token,
      expiresAt: Date.now() + response.expires_in * 1000 - RENEW_BEFORE_MS,
    };
    if (response.refresh_token) {
      localStorage.setItem(REFRESH_KEY, response.refresh_token);
      this.refreshToken.set(response.refresh_token);
    }
    return response.access_token;
  }

  private get redirectUri() {
    return `${location.origin}/callback`;
  }
}

function randomText(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(48)));
}

async function challengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}
