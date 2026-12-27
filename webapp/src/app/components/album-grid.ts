import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PlayerService } from '../services/player.service';
import type { Album } from '../types/album';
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
        [appAlbumMenu]="album"
        (open)="router.navigate([path(), album.id])"
        (play)="player.play(album.tracks)"
      />
    }
  `,
})
export class AlbumGrid {
  protected readonly player = inject(PlayerService);
  protected readonly router = inject(Router);
  readonly albums = input.required<Album[]>();
  /** Dónde está la pantalla de cada álbum. */
  readonly path = input('/albums');
}
