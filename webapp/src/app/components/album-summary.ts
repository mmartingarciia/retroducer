import { Component, computed, inject, input } from '@angular/core';
import { AlbumMenu } from '../directives/album-menu';
import { Player } from '../services/player';
import { TrackSortService } from '../services/track-sort.service';
import type { Album } from '../types/album';
import { countLabel } from '../utils/count-label';
import { IS_REMOTE } from '../utils/is-remote';
import { Cover } from './cover';
import { SendToDevice } from './device/send-to-device';
import { MenuButton } from './menu-button';
import { PlayButton } from './play-button';
import { OpenInSpotify } from './spotify/open-in-spotify';

/** Tapa, cantidad de temas y play de un álbum. El título o el artista van adentro. */
@Component({
  selector: 'app-album-summary',
  imports: [AlbumMenu, Cover, MenuButton, OpenInSpotify, PlayButton, SendToDevice],
  host: { class: 'mb-6 flex items-end gap-5' },
  template: `
    <app-cover [album]="album()" [appAlbumMenu]="album()" class="w-32 shrink-0 md:w-44" />
    <div class="min-w-0">
      <ng-content />
      <p class="mb-4 text-muted">{{ count() }}</p>
      <div class="flex flex-wrap items-center gap-3">
        <app-play-button [label]="'Reproducir ' + album().title" (click)="play()" />
        @if (album().source === 'local' && !isRemote) {
          <app-send-to-device [albumId]="album().id" />
        }
        @if (album().link; as link) {
          <app-open-in-spotify [link]="link" />
        }
        <app-menu-button [name]="album().title" [appAlbumMenu]="album()" />
      </div>
    </div>
  `,
})
export class AlbumSummary {
  private readonly sort = inject(TrackSortService);
  private readonly player = inject(Player);
  protected readonly isRemote = inject(IS_REMOTE);
  readonly album = input.required<Album>();
  /** Si abajo se pueden ordenar los temas, el play sigue ese orden. */
  readonly sortable = input(false);
  protected readonly count = computed(() => countLabel(this.album().tracks.length, 'tema'));

  protected play() {
    const { tracks } = this.album();
    this.player.play(this.sortable() ? this.sort.apply(tracks) : tracks);
  }
}
