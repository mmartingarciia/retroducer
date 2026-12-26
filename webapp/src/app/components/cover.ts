import { Component, input } from '@angular/core';
import type { Album } from '../types/album';
import { GeneratedCover } from './generated-cover';

/** Tapa del álbum: la del FLAC si trae, si no una dibujada. */
@Component({
  selector: 'app-cover',
  imports: [GeneratedCover],
  host: { class: 'block aspect-square overflow-hidden rounded-xl' },
  template: `
    @if (album().cover; as src) {
      <img [src]="src" alt="" loading="lazy" class="h-full w-full object-cover" />
    } @else {
      <app-generated-cover [seed]="album().id" class="h-full" />
    }
  `,
})
export class Cover {
  readonly album = input.required<Pick<Album, 'id' | 'cover'>>();
}
