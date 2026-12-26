import { Component, computed, inject, input } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { TrackList } from '../../components/track-list';
import { LocalAudioService } from '../../services/local-audio.service';
import { matchesSearch } from '../../utils/matches-search';

@Component({
  selector: 'app-search',
  imports: [AlbumGrid, ContentPanel, LibraryStatus, TrackList],
  template: `
    <app-content-panel heading="Buscar" [canGoBack]="true">
      <app-library-status />
      @if (!query()) {
        <p>Escribí un álbum, un tema, un compositor o un intérprete.</p>
      } @else if (library.tracks().length && !albums().length && !tracks().length) {
        <p>No encontré nada con «{{ query() }}» en tu música.</p>
      }
      @if (albums().length) {
        <h2 class="mb-4 font-title text-2xl">Álbumes</h2>
        <app-album-grid class="mb-8" [albums]="albums()" />
      }
      @if (tracks().length) {
        <h2 class="mb-2 font-title text-2xl">Temas</h2>
        <app-track-list [tracks]="tracks()" [showAlbum]="true" />
      }
    </app-content-panel>
  `,
})
export class Search {
  protected readonly library = inject(LocalAudioService);

  /** Viene de la dirección: /search?q=... */
  readonly q = input<string>();
  protected readonly query = computed(() => (this.q() ?? '').trim());

  protected readonly albums = computed(() =>
    this.query()
      ? this.library.albums().filter((a) => matchesSearch(this.query(), [a.title, a.artist]))
      : [],
  );
  protected readonly tracks = computed(() =>
    this.query()
      ? this.library
          .tracks()
          .filter((t) => matchesSearch(this.query(), [t.title, t.artist, t.composer, t.album]))
      : [],
  );

  constructor() {
    this.library.load();
  }
}
