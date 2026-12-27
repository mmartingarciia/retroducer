import { Injectable, effect, inject, signal } from '@angular/core';
import type { Track } from '../../types/track';
import { SpotifyApiService } from './spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';

/** Lo que tenés guardado en Spotify. Queda en memoria mientras la ventana esté abierta. */
@Injectable({ providedIn: 'root' })
export class SpotifyLibraryService {
  private readonly api = inject(SpotifyApiService);
  private readonly auth = inject(SpotifyAuthService);

  private requested = false;
  /** Cambia al desconectar la cuenta: lo que estaba llegando ya no va. */
  private session = 0;

  readonly likedTracks = signal<Track[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.auth.isConnected()) this.clear();
    });
  }

  /** Pide los Me gusta una sola vez; con force los vuelve a pedir. */
  async loadLikedTracks(force = false) {
    if (!this.auth.isConnected() || this.loading() || (this.requested && !force)) return;
    const session = this.session;
    this.requested = true;
    this.loading.set(true);
    this.error.set(null);
    this.likedTracks.set([]);

    try {
      for await (const tracks of this.api.getLikedTracks()) {
        if (session !== this.session) return;
        this.likedTracks.update((all) => [...all, ...tracks]);
      }
    } catch (error) {
      if (session !== this.session) return;
      this.requested = false;
      this.error.set(this.api.describe(error));
    }
    this.loading.set(false);
  }

  private clear() {
    this.session++;
    this.requested = false;
    this.likedTracks.set([]);
    this.loading.set(false);
    this.error.set(null);
  }
}
