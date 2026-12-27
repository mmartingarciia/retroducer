import { Component, computed, effect, inject, input } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { Cover } from '../../components/cover';
import { PlayButton } from '../../components/play-button';
import { ListStatus } from '../../components/spotify/list-status';
import { OpenInSpotify } from '../../components/spotify/open-in-spotify';
import { TrackList } from '../../components/track-list';
import { PlayerService } from '../../services/player.service';
import { TrackSortService } from '../../services/track-sort.service';
import { SpotifyAuthService } from '../../services/spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../services/spotify/spotify-library.service';
import { countLabel } from '../../utils/count-label';

@Component({
  selector: 'app-playlist-detail',
  imports: [ContentPanel, Cover, ListStatus, OpenInSpotify, PlayButton, TrackList],
  template: `
    @if (playlist(); as playlist) {
      <app-content-panel [heading]="playlist.title" [canGoBack]="true">
        <div class="mb-6 flex items-end gap-5">
          <app-cover [album]="playlist" class="w-32 shrink-0 md:w-44" />
          <div class="min-w-0">
            <p class="text-lg font-semibold">{{ playlist.owner }}</p>
            @if (!tracks().loading() && tracks().items().length) {
              <p class="mb-4 text-muted">{{ count() }}</p>
              <app-play-button
                class="mb-3 block"
                [label]="'Reproducir ' + playlist.title"
                (click)="player.play(sort.apply(tracks().items()))"
              />
            }
            @if (playlist.link; as link) {
              <app-open-in-spotify [link]="link" />
            }
          </div>
        </div>
        <app-list-status [list]="tracks()" empty="Esta playlist no tiene temas para reproducir." />
        <app-track-list
          [searchable]="true"
          [sortable]="true"
          [tracks]="tracks().items()"
          [showAlbum]="true"
        />
      </app-content-panel>
    } @else {
      <app-content-panel heading="Playlist" [canGoBack]="true">
        <app-list-status [list]="library.playlists" empty="Todavía no tenés playlists." />
      </app-content-panel>
    }
  `,
})
export class PlaylistDetail {
  private readonly auth = inject(SpotifyAuthService);
  protected readonly player = inject(PlayerService);
  protected readonly sort = inject(TrackSortService);
  protected readonly library = inject(SpotifyLibraryService);

  /** Viene de la ruta. */
  readonly id = input.required<string>();
  protected readonly playlist = computed(() =>
    this.library.playlists.items().find((playlist) => playlist.id === this.id()),
  );
  protected readonly tracks = computed(() => this.library.tracksOf(this.id()));
  protected readonly count = computed(() => countLabel(this.tracks().items().length, 'tema'));

  constructor() {
    effect(() => {
      if (!this.auth.isConnected()) return;
      this.library.playlists.load();
      this.tracks().load();
    });
  }
}
