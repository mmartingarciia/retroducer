import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import type { DeviceState } from '../types/device';
import { API_BASE } from '../utils/api-base';

const REFRESH_MS = 2000;

/** Estado del reproductor físico. El que habla con el aparato es el backend. */
@Injectable({ providedIn: 'root' })
export class DeviceService {
  private readonly url = `${API_BASE}/api/device`;
  private readonly http = inject(HttpClient);

  private readonly current = signal<DeviceState | null>(null);
  private watchers = 0;
  private refreshing = false;
  private timer?: ReturnType<typeof setTimeout>;

  /** null hasta la primera respuesta. */
  readonly state = this.current.asReadonly();
  readonly connected = computed(() => this.current()?.connected ?? false);
  readonly error = signal<string | null>(null);

  /** Mantiene el estado al día mientras exista quien lo pidió. */
  watch(destroyRef: DestroyRef) {
    this.watchers++;
    if (this.watchers === 1) this.refresh();
    destroyRef.onDestroy(() => {
      this.watchers--;
      if (!this.watchers) clearTimeout(this.timer);
    });
  }

  send(albumId: string) {
    this.request(
      this.http.post(`${this.url}/albums`, { albumId }, { responseType: 'text' }),
      'No pude pasar el álbum. Probá de nuevo.',
    );
  }

  remove(albumId: string) {
    this.request(
      this.http.delete(`${this.url}/albums/${albumId}`),
      'No pude borrar el álbum. Probá de nuevo.',
    );
  }

  private request(request: Observable<unknown>, errorMessage: string) {
    this.error.set(null);
    request.subscribe({
      next: () => this.refresh(),
      error: () => this.error.set(errorMessage),
    });
  }

  private refresh() {
    if (this.refreshing) return;
    this.refreshing = true;
    clearTimeout(this.timer);

    this.http.get<DeviceState>(this.url).subscribe({
      next: (state) => this.finishRefresh(state),
      error: () => this.finishRefresh(null),
    });
  }

  private finishRefresh(state: DeviceState | null) {
    this.refreshing = false;
    this.current.set(
      state ?? { connected: false, freeBytes: 0, totalBytes: 0, albums: [], transfers: [] },
    );
    // Recién ahora se cuenta la espera, para no encimar pedidos si el aparato tarda
    if (this.watchers) this.timer = setTimeout(() => this.refresh(), REFRESH_MS);
  }
}
