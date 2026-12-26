import { Component, computed, inject, input } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { Cover } from '../../components/cover';
import { LibraryStatus } from '../../components/library-status';
import { PlayButton } from '../../components/play-button';
import { TrackRow } from '../../components/track-row';
import { LocalAudioService } from '../../services/local-audio.service';
import { PlayerService } from '../../services/player.service';

@Component({
  selector: 'app-album-detail',
  imports: [ContentPanel, Cover, LibraryStatus, PlayButton, TrackRow],
  template: `
    @if (album(); as album) {
      <app-content-panel [heading]="album.title">
        <div class="mb-6 flex items-end gap-5">
          <app-cover [album]="album" class="w-32 shrink-0 md:w-44" />
          <div>
            <p class="text-lg font-semibold">{{ album.artist }}</p>
            <p class="mb-4 text-muted">
              {{ album.tracks.length }} {{ album.tracks.length === 1 ? 'tema' : 'temas' }}
            </p>
            <app-play-button label="Reproducir el álbum" (click)="player.play(album.tracks)" />
          </div>
        </div>

        @for (track of album.tracks; track track.id) {
          <app-track-row
            [track]="track"
            [position]="$index + 1"
            [active]="track.id === player.currentTrack()?.id"
            (click)="player.play(album.tracks, $index)"
          />
        }
      </app-content-panel>
    } @else {
      <app-content-panel heading="Álbum">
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
  protected readonly player = inject(PlayerService);

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly album = computed(() => this.library.albums().find((a) => a.id === this.id()));

  constructor() {
    this.library.load();
  }
}
