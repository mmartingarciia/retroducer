import { Component, computed, effect, inject, input, resource } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { ConnectFirst } from '../../components/spotify/connect-first';
import { SearchResults } from '../../components/spotify/search-results';
import { SpotifyApiService } from '../../services/spotify/spotify-api.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import type { SpotifyResults } from '../../types/spotify-results';
import { matchesSearch } from '../../utils/matches-search';

/** Espera a que se deje de escribir, para no hacer un pedido por letra. */
const TYPING_MS = 400;

/** Primero lo que coincide en tu biblioteca, después lo de todo Spotify. */
@Component({
  selector: 'app-spotify-search',
  imports: [ConnectFirst, ContentPanel, PillButton, SearchResults],
  template: `
    <app-content-panel heading="Buscar" [canGoBack]="true">
      @if (!auth.isConnected()) {
        <app-connect-first />
      } @else if (!query()) {
        <p>Escribí una playlist, un álbum, un tema o un artista.</p>
      } @else {
        @if (hasAny(mine())) {
          <app-search-results heading="En tu biblioteca" [results]="mine()" />
        }
        @if (isLibraryLoading()) {
          <p role="status" class="mb-6 text-muted">Trayendo el resto de tu biblioteca…</p>
        }
        @if (found.error(); as error) {
          <p role="alert" class="mb-4">{{ error.message }}</p>
          <app-pill-button label="Reintentar" icon="refresh" (click)="found.reload()" />
        } @else if (found.isLoading()) {
          <p role="status" class="text-muted">Buscando en Spotify…</p>
        } @else if (hasAny(others())) {
          <app-search-results heading="En todo Spotify" [results]="others()" />
        } @else if (!hasAny(mine()) && !isLibraryLoading()) {
          <p>No encontré nada con «{{ query() }}».</p>
        }
      }
    </app-content-panel>
  `,
})
export class SpotifySearch {
  protected readonly auth = inject(SpotifyAuthService);
  private readonly api = inject(SpotifyApiService);
  private readonly library = inject(SpotifyLibraryService);

  /** Viene de la dirección: /spotify/search?q=... */
  readonly q = input<string>();
  protected readonly query = computed(() => (this.q() ?? '').trim());

  private readonly lists = [this.library.playlists, this.library.albums, this.library.likedTracks];
  protected readonly isLibraryLoading = computed(() => this.lists.some((list) => list.loading()));

  protected readonly mine = computed<SpotifyResults>(() => {
    const query = this.query();
    if (!query) return { playlists: [], albums: [], tracks: [] };
    return {
      playlists: this.library.playlists.items().filter((p) => matchesSearch(query, [p.title])),
      albums: this.library.albums.items().filter((a) => matchesSearch(query, [a.title, a.artist])),
      tracks: this.library.likedTracks
        .items()
        .filter((t) => matchesSearch(query, [t.title, t.artist, t.album])),
    };
  });

  protected readonly found = resource({
    params: () => (this.auth.isConnected() && this.query()) || undefined,
    loader: async ({ params: query, abortSignal }) => {
      await new Promise((resolve) => setTimeout(resolve, TYPING_MS));
      // Ya se escribió otra cosa: este resultado se descarta
      if (abortSignal.aborted) return null;
      try {
        return await this.api.search(query);
      } catch (error) {
        throw new Error(this.api.describe(error));
      }
    },
  });

  /** Lo de todo Spotify, sin repetir lo que ya aparece como tuyo. */
  protected readonly others = computed<SpotifyResults>(() => {
    const found = this.found.hasValue() ? this.found.value() : null;
    const mine = this.mine();
    return {
      playlists: without(found?.playlists, mine.playlists),
      albums: without(found?.albums, mine.albums),
      tracks: without(found?.tracks, mine.tracks),
    };
  });

  constructor() {
    effect(() => {
      if (!this.auth.isConnected()) return;
      for (const list of this.lists) list.load();
    });
  }

  protected hasAny({ playlists, albums, tracks }: SpotifyResults): boolean {
    return playlists.length + albums.length + tracks.length > 0;
  }
}

function without<T extends { id: string }>(items: T[] = [], shown: { id: string }[]): T[] {
  const ids = new Set(shown.map((item) => item.id));
  return items.filter((item) => !ids.has(item.id));
}
