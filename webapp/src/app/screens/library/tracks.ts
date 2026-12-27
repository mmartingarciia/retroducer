import { Component, inject } from '@angular/core';
import { ContentPanel } from '../../components/content-panel';
import { LibraryStatus } from '../../components/library-status';
import { TrackList } from '../../components/track-list';
import { LocalAudioService } from '../../services/local-audio.service';

@Component({
  selector: 'app-tracks',
  imports: [ContentPanel, LibraryStatus, TrackList],
  template: `
    <app-content-panel heading="Temas">
      <app-library-status />
      <app-track-list [tracks]="library.tracks()" [showAlbum]="true" [sortable]="true" />
    </app-content-panel>
  `,
})
export class Tracks {
  protected readonly library = inject(LocalAudioService);

  constructor() {
    this.library.load();
  }
}
