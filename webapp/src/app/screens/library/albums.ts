import { Component, inject } from '@angular/core';
import { AlbumGrid } from '../../components/album-grid';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { LocalAudioService } from '../../services/local-audio.service';

@Component({
  selector: 'app-albums',
  imports: [AlbumGrid, ContentPanel, LibraryStatus],
  template: `
    <app-content-panel heading="Álbumes">
      <app-library-status />
      <app-album-grid [albums]="library.albums()" />
    </app-content-panel>
  `,
})
export class Albums {
  protected readonly library = inject(LocalAudioService);

  constructor() {
    this.library.load();
  }
}
