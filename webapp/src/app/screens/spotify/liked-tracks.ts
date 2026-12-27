import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentPanel } from '../../components/content-panel';
import { PillButton } from '../../components/pill-button';
import { PlayButton } from '../../components/play-button';
import { TrackList } from '../../components/track-list';
import { PlayerService } from '../../services/player.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { countLabel } from '../../utils/count-label';

@Component({
  selector: 'app-liked-tracks',
  imports: [ContentPanel, PillButton, PlayButton, RouterLink, TrackList],
  template: `
    <app-content-panel heading="Me gusta">
      @if (!auth.isConnected()) {
        <p>
          Primero
          <a routerLink="/spotify/account" class="font-semibold underline">conectá tu cuenta</a>.
        </p>
      } @else {
        @if (library.error(); as error) {
          <p role="alert" class="mb-4">{{ error }}</p>
          <app-pill-button
            class="mb-6"
            label="Reintentar"
            icon="refresh"
            (click)="library.loadLikedTracks(true)"
          />
        } @else if (library.loading()) {
          <p role="status" class="mb-6 text-muted">Trayendo tus temas… {{ tracks().length }}</p>
        } @else if (tracks().length) {
          <div class="mb-6 flex items-center gap-4">
            <app-play-button label="Reproducir Me gusta" (click)="player.play(tracks())" />
            <p class="text-muted">{{ count() }}</p>
          </div>
        } @else {
          <p>Todavía no marcaste ningún tema.</p>
        }
        <app-track-list [tracks]="tracks()" [showAlbum]="true" />
      }
    </app-content-panel>
  `,
})
export class LikedTracks {
  protected readonly auth = inject(SpotifyAuthService);
  protected readonly library = inject(SpotifyLibraryService);
  protected readonly player = inject(PlayerService);

  protected readonly tracks = this.library.likedTracks;
  protected readonly count = computed(() => countLabel(this.tracks().length, 'tema'));

  constructor() {
    this.library.loadLikedTracks();
  }
}
