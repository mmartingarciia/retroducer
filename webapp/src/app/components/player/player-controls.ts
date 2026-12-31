import { Component, inject, model } from '@angular/core';
import { Player } from '../../services/player';
import { IconButton } from '../icon-button';
import { PlayButton } from '../play-button';

@Component({
  selector: 'app-player-controls',
  imports: [IconButton, PlayButton],
  host: { class: 'flex items-center justify-between md:justify-start md:gap-3' },
  template: `
    <app-icon-button
      icon="shuffle"
      label="Aleatorio"
      [pressed]="player.isShuffled()"
      (click)="player.toggleShuffle()"
    />
    <app-icon-button icon="skip_previous" label="Anterior" (click)="player.prev()" />
    <app-play-button
      [label]="player.isPlaying() ? 'Pausar' : 'Reproducir'"
      [playing]="player.isPlaying()"
      (click)="player.togglePlay()"
    />
    <app-icon-button icon="skip_next" label="Siguiente" (click)="player.next()" />
    <app-icon-button
      icon="queue_music"
      label="Cola"
      [pressed]="queueOpen()"
      (click)="queueOpen.set(!queueOpen())"
    />
  `,
})
export class PlayerControls {
  protected readonly player = inject(Player);
  readonly queueOpen = model(false);
}
