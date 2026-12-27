import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AlbumTracksService } from '../services/album-tracks.service';
import { ContextMenuService } from '../services/context-menu.service';
import { DeviceService } from '../services/device.service';
import { PlayerService } from '../services/player.service';
import type { AlbumInfo } from '../types/album';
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
  private readonly albumTracks = inject(AlbumTracksService);
  private readonly device = inject(DeviceService);
  private readonly router = inject(Router);

  readonly album = input.required<AlbumInfo>({ alias: 'appAlbumMenu' });

  protected open(event: MouseEvent) {
    const album = this.album();
    this.menu.open(event, {
      label: album.title,
      items: () => this.items(album),
      whileOpen:
        album.source === 'local' ? (destroyRef) => this.device.watch(destroyRef) : undefined,
    });
  }

  private items(album: AlbumInfo): MenuItem[] {
    return [
      {
        icon: 'play_arrow',
        label: 'Reproducir',
        run: () => this.albumTracks.use(album, (tracks) => this.player.play(tracks)),
      },
      {
        icon: 'playlist_play',
        label: 'Reproducir a continuación',
        run: () => this.albumTracks.use(album, (tracks) => this.player.playNext(tracks)),
      },
      {
        icon: 'queue_music',
        label: 'Agregar a la cola',
        run: () => this.albumTracks.use(album, (tracks) => this.player.addToQueue(tracks)),
      },
      // Lo de Spotify no se puede pasar al aparato
      ...(album.source === 'local' ? this.localItems(album) : []),
    ];
  }

  private localItems(album: AlbumInfo): MenuItem[] {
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
