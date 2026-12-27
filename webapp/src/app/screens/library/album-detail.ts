import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlbumSummary } from '../../components/album-summary';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { TrackList } from '../../components/track-list';
import { LocalAudioService } from '../../services/local-audio.service';

@Component({
  selector: 'app-album-detail',
  imports: [AlbumSummary, ContentPanel, LibraryStatus, RouterLink, TrackList],
  template: `
    @if (album(); as album) {
      <app-content-panel [heading]="album.title" [canGoBack]="true">
        <app-album-summary [album]="album" [sortable]="true">
          <a
            [routerLink]="['/artists', album.artist]"
            class="text-lg font-semibold hover:underline"
            >{{ album.artist }}</a
          >
        </app-album-summary>
        <app-track-list [searchable]="true" [sortable]="true" [tracks]="album.tracks" />
      </app-content-panel>
    } @else {
      <app-content-panel heading="Álbum" [canGoBack]="true">
        <app-library-status />
        @if (library.tracks().length) {
          <p>Este álbum ya no está en tu música.</p>
        }
      </app-content-panel>
    }
  `,
})
export class AlbumDetail {
  protected readonly library = inject(LocalAudioService);

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly album = computed(() => this.library.albums().find((a) => a.id === this.id()));

  constructor() {
    this.library.load();
  }
}
