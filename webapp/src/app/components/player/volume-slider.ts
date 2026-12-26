import { Component, inject } from '@angular/core';
import { PlayerService } from '../../services/player.service';
import { WheelStep } from '../../directives/wheel-step';
import { Icon } from '../icon';

@Component({
  selector: 'app-volume-slider',
  imports: [Icon, WheelStep],
  template: `
    <div
      class="flex items-center gap-3 py-3"
      (appWheelStep)="player.setVolume(player.volume() + $event * wheelStep)"
    >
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
    </div>
  `,
})
export class VolumeSlider {
  protected readonly player = inject(PlayerService);
  protected readonly wheelStep = 0.05;
}
