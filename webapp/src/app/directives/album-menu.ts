import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AlbumTracksService } from '../services/album-tracks.service';
import { ContextMenuService } from '../services/context-menu.service';
import { DeviceService } from '../services/device.service';
import { Player } from '../services/player';
import type { AlbumInfo } from '../types/album';
import type { MenuItem } from '../types/menu';
import { deviceAlbumStatus } from '../utils/device-album-status';
import { IS_REMOTE } from '../utils/is-remote';
import { TouchHold } from './touch-hold';

/** Clic derecho, o mantener apretado, sobre un álbum. */
@Directive({
  selector: '[appAlbumMenu]',
  hostDirectives: [TouchHold],
  host: { '(contextmenu)': 'open($event)' },
})
export class AlbumMenu {
  private readonly menu = inject(ContextMenuService);
  private readonly player = inject(Player);
  private readonly albumTracks = inject(AlbumTracksService);
  private readonly device = inject(DeviceService);
  private readonly router = inject(Router);
  private readonly isRemote = inject(IS_REMOTE);

  readonly album = input.required<AlbumInfo>({ alias: 'appAlbumMenu' });

  protected open(event: MouseEvent) {
    const album = this.album();
    this.menu.open(event, {
      label: album.title,
      items: () => this.items(album),
      whileOpen: this.canSend(album) ? (destroyRef) => this.device.watch(destroyRef) : undefined,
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
      ...(this.canSend(album) ? [this.sendItem(album)] : []),
      ...(album.source === 'local' ? [this.artistItem(album)] : []),
    ];
  }

  /** Lo de Spotify no se puede pasar al aparato, y eso se maneja solo desde la compu. */
  private canSend(album: AlbumInfo): boolean {
    return album.source === 'local' && !this.isRemote;
  }

  private sendItem(album: AlbumInfo): MenuItem {
    const status = deviceAlbumStatus(this.device.state(), album.id);
    return {
      icon: status.icon,
      label: status.label,
      disabled: !status.canSend,
      run: () => this.device.send(album.id),
    };
  }

  private artistItem(album: AlbumInfo): MenuItem {
    return {
      icon: 'person',
      label: 'Ir al artista',
      run: () => this.router.navigate(['/artists', album.artist]),
    };
  }
}
