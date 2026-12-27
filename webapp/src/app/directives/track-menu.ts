import { Directive, inject, input, output } from '@angular/core';
import { ContextMenuService } from '../services/context-menu.service';
import { PlayerService } from '../services/player.service';
import type { Track } from '../types/track';

/** Clic derecho sobre un tema. Reproducirlo depende de la lista, así que solo avisa. */
@Directive({
  selector: '[appTrackMenu]',
  host: { '(contextmenu)': 'open($event)' },
})
export class TrackMenu {
  private readonly menu = inject(ContextMenuService);
  private readonly player = inject(PlayerService);

  readonly track = input.required<Track>({ alias: 'appTrackMenu' });
  readonly playTrack = output<void>();

  protected open(event: MouseEvent) {
    const track = this.track();
    const items = [
      { icon: 'play_arrow', label: 'Reproducir', run: () => this.playTrack.emit() },
      {
        icon: 'playlist_play',
        label: 'Reproducir a continuación',
        run: () => this.player.playNext([track]),
      },
      {
        icon: 'queue_music',
        label: 'Agregar a la cola',
        run: () => this.player.addToQueue([track]),
      },
    ];
    this.menu.open(event, { label: track.title, items: () => items });
  }
}
