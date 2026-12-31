import { Component, inject, input, output } from '@angular/core';
import { Player } from '../../services/player';
import { IconButton } from '../icon-button';
import { PlayButton } from '../play-button';
import { VolumeButton } from './volume-button';

/** El reproductor del celular en una línea. Tocar el tema abre el grande. */
@Component({
  selector: 'app-mini-player',
  imports: [IconButton, PlayButton, VolumeButton],
  host: { class: 'flex items-center gap-1 py-2 pl-5 pr-3' },
  template: `
    <button
      type="button"
      class="min-w-0 flex-1 text-left"
      aria-haspopup="dialog"
      (click)="expand.emit()"
    >
      <span class="block truncate font-title text-lg">{{ player.currentTrack()?.title }}</span>
      <span class="block truncate text-sm opacity-80">{{ subtitle() }}</span>
    </button>
    <app-volume-button />
    <app-play-button
      class="mx-1"
      [label]="player.isPlaying() ? 'Pausar' : 'Reproducir'"
      [playing]="player.isPlaying()"
      [small]="true"
      (click)="player.togglePlay()"
    />
    <app-icon-button icon="skip_next" label="Siguiente" (click)="player.next()" />
  `,
})
export class MiniPlayer {
  protected readonly player = inject(Player);
  readonly subtitle = input.required<string>();
  readonly expand = output<void>();
}
