import { Component, inject } from '@angular/core';
import { LocalAudioService } from '../services/local-audio.service';

/** Avisa si la biblioteca está cargando, falló o está vacía. */
@Component({
  selector: 'app-library-status',
  template: `
    @if (library.loading()) {
      <p role="status">Leyendo tu música…</p>
    } @else if (library.error(); as error) {
      <p role="alert" class="mb-4">{{ error }}</p>
      <button
        type="button"
        class="rounded-full bg-ink px-5 py-2.5 font-semibold text-cream"
        (click)="library.load()"
      >
        Reintentar
      </button>
    } @else if (!library.tracks().length) {
      <p>No hay ningún FLAC en la carpeta de música.</p>
    }
  `,
})
export class LibraryStatus {
  protected readonly library = inject(LocalAudioService);
}
