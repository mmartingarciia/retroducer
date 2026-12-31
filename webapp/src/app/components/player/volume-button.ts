import { Component, signal } from '@angular/core';
import { IconButton } from '../icon-button';
import { VolumeSlider } from './volume-slider';

/** Parlante que despliega el volumen arriba de la barra. Tocar afuera lo cierra. */
@Component({
  selector: 'app-volume-button',
  imports: [IconButton, VolumeSlider],
  host: { '(keydown.escape)': 'isOpen.set(false)' },
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0" (click)="isOpen.set(false)"></div>
      <app-volume-slider
        class="absolute inset-x-3 bottom-full mb-2 block rounded-full bg-forest px-5 text-cream ring-4 ring-cream"
      />
    }
    <app-icon-button
      class="relative block"
      icon="volume_up"
      label="Volumen"
      [pressed]="isOpen()"
      (click)="isOpen.set(!isOpen())"
    />
  `,
})
export class VolumeButton {
  protected readonly isOpen = signal(false);
}
