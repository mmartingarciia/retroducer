import { Directive, inject, input, output } from '@angular/core';
import { ContextMenuService } from '../services/context-menu.service';
import { Player } from '../services/player';
import type { Track } from '../types/track';
import { TouchHold } from './touch-hold';

/** Clic derecho, o mantener apretado, sobre un tema. Reproducirlo depende de la lista, así que solo avisa. */
@Directive({
  selector: '[appTrackMenu]',
  hostDirectives: [TouchHold],
  host: { '(contextmenu)': 'open($event)' },
})
export class TrackMenu {
  private readonly menu = inject(ContextMenuService);
  private readonly player = inject(Player);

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
