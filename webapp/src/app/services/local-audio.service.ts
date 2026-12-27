import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import type { Album } from '../types/album';
import type { LibraryResponse } from '../types/library';
import type { Track } from '../types/track';
import { API_BASE } from '../utils/api-base';
import { groupByArtist } from '../utils/group-by-artist';

/** Biblioteca de FLAC que sirve el backend local. */
@Injectable({ providedIn: 'root' })
export class LocalAudioService {
  private readonly http = inject(HttpClient);

  private readonly library = signal<Album[]>([]);
  private requested = false;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly albums = this.library.asReadonly();
  readonly tracks = computed(() => this.library().flatMap((album) => album.tracks));
  readonly artists = computed(() => groupByArtist(this.library()));

  /** Pide la biblioteca una sola vez; con force la vuelve a pedir. */
  load(force = false) {
    if (this.requested && !force) return;

    this.requested = true;
    this.loading.set(true);
    this.error.set(null);

    this.http.get<LibraryResponse>(`${API_BASE}/api/library`).subscribe({
      next: ({ albums }) => {
        this.library.set(albums.map((album) => this.withAlbumUrls(album)));
        this.loading.set(false);
      },
      error: () => {
        this.requested = false;
        this.error.set(`No me pude conectar al backend en ${API_BASE}. ¿Está corriendo?`);
        this.loading.set(false);
      },
    });
  }

  private withAlbumUrls(album: Album): Album {
    return {
      ...album,
      source: 'local',
      cover: this.coverUrl(album.cover),
      tracks: album.tracks.map((track) => ({
        ...this.withTrackUrls(track),
        albumArtist: album.artist,
      })),
    };
  }

  private withTrackUrls(track: Track): Track {
    const path = track.filename!.split(/[\\/]/).map(encodeURIComponent).join('/');
    return {
      ...track,
      source: 'local',
      cover: this.coverUrl(track.cover),
      audioUrl: `${API_BASE}/api/audio/${path}`,
    };
  }

  private coverUrl(cover: string | null) {
    return cover && API_BASE + cover;
  }
}
