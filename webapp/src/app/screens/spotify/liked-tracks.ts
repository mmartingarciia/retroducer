import { Component, computed, effect, inject } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { PlayButton } from '../../components/play-button';
import { ListStatus } from '../../components/spotify/list-status';
import { TrackList } from '../../components/track-list';
import { PlayerService } from '../../services/player.service';
import { TrackSortService } from '../../services/track-sort.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { countLabel } from '../../utils/count-label';

@Component({
  selector: 'app-liked-tracks',
  imports: [ContentPanel, ListStatus, PlayButton, TrackList],
  template: `
    <app-content-panel heading="Me gusta">
      <app-list-status [list]="liked" empty="Todavía no marcaste ningún tema." />
      @if (!liked.loading() && liked.items().length) {
        <div class="mb-6 flex items-center gap-4">
          <app-play-button
            label="Reproducir Me gusta"
            (click)="player.play(sort.apply(liked.items()))"
          />
          <p class="text-muted">{{ count() }}</p>
        </div>
      }
      <app-track-list
        [searchable]="true"
        [sortable]="true"
        [tracks]="liked.items()"
        [showAlbum]="true"
      />
    </app-content-panel>
  `,
})
export class LikedTracks {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly player = inject(PlayerService);
  protected readonly sort = inject(TrackSortService);
  protected readonly liked = inject(SpotifyLibraryService).likedTracks;
  protected readonly count = computed(() => countLabel(this.liked.items().length, 'tema'));

  constructor() {
    effect(() => {
      if (this.auth.isConnected()) this.liked.load();
    });
  }
}
