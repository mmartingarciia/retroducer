import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ContextMenuService } from '../services/context-menu.service';
import { DeviceService } from '../services/device.service';
import { PlayerService } from '../services/player.service';
import type { Album } from '../types/album';
import type { MenuItem } from '../types/menu';
import { deviceAlbumStatus } from '../utils/device-album-status';

/** Clic derecho sobre un álbum. */
@Directive({
  selector: '[appAlbumMenu]',
  host: { '(contextmenu)': 'open($event)' },
})
export class AlbumMenu {
  private readonly menu = inject(ContextMenuService);
  private readonly player = inject(PlayerService);
  private readonly device = inject(DeviceService);
  private readonly router = inject(Router);

  readonly album = input.required<Album>({ alias: 'appAlbumMenu' });

  protected open(event: MouseEvent) {
    const album = this.album();
    this.menu.open(event, {
      label: album.title,
      items: () => this.items(album),
      whileOpen:
        album.source === 'local' ? (destroyRef) => this.device.watch(destroyRef) : undefined,
    });
  }

  private items(album: Album): MenuItem[] {
    return [
      { icon: 'play_arrow', label: 'Reproducir', run: () => this.player.play(album.tracks) },
      {
        icon: 'playlist_play',
        label: 'Reproducir a continuación',
        run: () => this.player.playNext(album.tracks),
      },
      {
        icon: 'queue_music',
        label: 'Agregar a la cola',
        run: () => this.player.addToQueue(album.tracks),
      },
      // Lo de Spotify no se puede pasar al aparato
      ...(album.source === 'local' ? this.localItems(album) : []),
    ];
  }

  private localItems(album: Album): MenuItem[] {
    const status = deviceAlbumStatus(this.device.state(), album.id);
    return [
      {
        icon: status.icon,
        label: status.label,
        disabled: !status.canSend,
        run: () => this.device.send(album.id),
      },
      {
        icon: 'person',
        label: 'Ir al artista',
        run: () => this.router.navigate(['/artists', album.artist]),
      },
    ];
  }
}
