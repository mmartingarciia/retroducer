import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlbumSummary } from '../../components/album-summary';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { TrackList } from '../../components/track-list';
import { LocalAudioService } from '../../services/local-audio.service';

/** Todos los álbumes del artista, uno abajo del otro, con sus temas. */
@Component({
  selector: 'app-artist-detail',
  imports: [AlbumSummary, ContentPanel, LibraryStatus, RouterLink, TrackList],
  template: `
    <app-content-panel [heading]="name()" [canGoBack]="true">
      <app-library-status />
      @for (album of artist()?.albums; track album.id) {
        <section class="mb-12">
          <app-album-summary [album]="album">
            <h2 class="font-title text-2xl md:text-3xl">
              <a [routerLink]="['/albums', album.id]" class="hover:underline">{{ album.title }}</a>
            </h2>
          </app-album-summary>
          <app-track-list [tracks]="album.tracks" />
        </section>
      } @empty {
        @if (library.tracks().length) {
          <p>Este artista ya no está en tu música.</p>
        }
      }
    </app-content-panel>
  `,
})
export class ArtistDetail {
  protected readonly library = inject(LocalAudioService);

  /** Viene de la ruta. */
  readonly name = input.required<string>();
  protected readonly artist = computed(() =>
    this.library.artists().find((a) => a.name === this.name()),
  );

  constructor() {
    this.library.load();
  }
}
