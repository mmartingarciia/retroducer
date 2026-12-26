import { Component, inject } from '@angular/core';
import { PlayerService } from '../../services/player.service';
import { Icon } from '../icon';

@Component({
  selector: 'app-volume-slider',
  imports: [Icon],
  host: { class: 'flex items-center gap-3' },
  template: `
    <app-icon name="volume_up" class="text-2xl" />
    <input
      #slider
      type="range"
      min="0"
      max="1"
      step="0.01"
      aria-label="Volumen"
      class="w-28 accent-mustard"
      [value]="player.volume()"
      (input)="player.setVolume(slider.valueAsNumber)"
    />
  `,
})
export class VolumeSlider {
  protected readonly player = inject(PlayerService);
}
