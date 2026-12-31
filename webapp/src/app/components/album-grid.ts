import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AlbumTracksService } from '../services/album-tracks.service';
import { Player } from '../services/player';
import type { AlbumInfo } from '../types/album';
import { AlbumMenu } from '../directives/album-menu';
import { AlbumCard } from './album-card';

@Component({
  selector: 'app-album-grid',
  imports: [AlbumCard, AlbumMenu],
  host: { class: 'grid grid-cols-2 gap-5 md:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]' },
  template: `
    @for (album of albums(); track album.id) {
      <app-album-card
        [album]="album"
        [hasMenu]="true"
        [appAlbumMenu]="album"
        (open)="router.navigate([path(), album.id])"
        (play)="play(album)"
      />
    }
  `,
})
export class AlbumGrid {
  private readonly player = inject(Player);
  private readonly albumTracks = inject(AlbumTracksService);
  protected readonly router = inject(Router);
  readonly albums = input.required<AlbumInfo[]>();
  /** Dónde está la pantalla de cada álbum. */
  readonly path = input('/albums');

  protected play(album: AlbumInfo) {
    this.albumTracks.use(album, (tracks) => this.player.play(tracks));
  }
}
