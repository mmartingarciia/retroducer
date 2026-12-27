import { Component, computed, inject, input } from '@angular/core';
import { AlbumMenu } from '../directives/album-menu';
import { PlayerService } from '../services/player.service';
import type { Album } from '../types/album';
import { countLabel } from '../utils/count-label';
import { Cover } from './cover';
import { SendToDevice } from './device/send-to-device';
import { PlayButton } from './play-button';
import { OpenInSpotify } from './spotify/open-in-spotify';

/** Tapa, cantidad de temas y play de un álbum. El título o el artista van adentro. */
@Component({
  selector: 'app-album-summary',
  imports: [AlbumMenu, Cover, OpenInSpotify, PlayButton, SendToDevice],
  host: { class: 'mb-6 flex items-end gap-5' },
  template: `
    <app-cover [album]="album()" [appAlbumMenu]="album()" class="w-32 shrink-0 md:w-44" />
    <div class="min-w-0">
      <ng-content />
      <p class="mb-4 text-muted">{{ count() }}</p>
      <div class="flex flex-wrap items-center gap-3">
        <app-play-button
          [label]="'Reproducir ' + album().title"
          (click)="player.play(album().tracks)"
        />
        @if (album().source === 'local') {
          <app-send-to-device [albumId]="album().id" />
        }
        @if (album().link; as link) {
          <app-open-in-spotify [link]="link" />
        }
      </div>
    </div>
  `,
})
export class AlbumSummary {
  protected readonly player = inject(PlayerService);
  readonly album = input.required<Album>();
  protected readonly count = computed(() => countLabel(this.album().tracks.length, 'tema'));
}
