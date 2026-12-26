import { Component, inject } from '@angular/core';
import { ArtistRow } from '../../components/artist-row';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { LocalAudioService } from '../../services/local-audio.service';

@Component({
  selector: 'app-artists',
  imports: [ArtistRow, ContentPanel, LibraryStatus],
  template: `
    <app-content-panel heading="Artistas">
      <app-library-status />
      @for (artist of library.artists(); track artist.name) {
        <app-artist-row [artist]="artist" />
      }
    </app-content-panel>
  `,
})
export class Artists {
  protected readonly library = inject(LocalAudioService);

  constructor() {
    this.library.load();
  }
}
