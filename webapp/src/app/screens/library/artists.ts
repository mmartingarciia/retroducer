import { Component, inject } from '@angular/core';
import { ArtistRow } from '../../components/artist-row';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { LocalAudioService } from '../../services/local-audio.service';
import { countLabel } from '../../utils/count-label';

@Component({
  selector: 'app-artists',
  imports: [ArtistRow, ContentPanel, LibraryStatus],
  template: `
    <app-content-panel heading="Artistas">
      <app-library-status />
      @for (artist of library.artists(); track artist.name) {
        <app-artist-row
          [name]="artist.name"
          [path]="['/artists', artist.name]"
          [detail]="countLabel(artist.albums.length, 'álbum', 'álbumes')"
        />
      }
    </app-content-panel>
  `,
})
export class Artists {
  protected readonly library = inject(LocalAudioService);
  protected readonly countLabel = countLabel;

  constructor() {
    this.library.load();
  }
}
