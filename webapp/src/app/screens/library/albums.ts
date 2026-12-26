import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlbumCard } from '../../components/album-card';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { LocalAudioService } from '../../services/local-audio.service';
import { PlayerService } from '../../services/player.service';

@Component({
  selector: 'app-albums',
  imports: [AlbumCard, ContentPanel, LibraryStatus],
  template: `
    <app-content-panel heading="Álbumes">
      <app-library-status />
      <div class="grid grid-cols-2 gap-5 md:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
        @for (album of library.albums(); track album.id) {
          <app-album-card
            [album]="album"
            (open)="router.navigate(['/albums', album.id])"
            (play)="player.play(album.tracks)"
          />
        }
      </div>
    </app-content-panel>
  `,
})
export class Albums {
  protected readonly library = inject(LocalAudioService);
  protected readonly player = inject(PlayerService);
  protected readonly router = inject(Router);

  constructor() {
    this.library.load();
  }
}
