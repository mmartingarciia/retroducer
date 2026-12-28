import { Injectable, inject } from '@angular/core';
import { API_BASE } from '../utils/api-base';
import { PlayerService } from './player.service';

/** Las órdenes que llegan de afuera de la página, como los botones del mouse. */
@Injectable({ providedIn: 'root' })
export class RemoteControlService {
  private readonly player = inject(PlayerService);

  /** Si se corta la conexión con el back, el navegador la vuelve a abrir solo. */
  listen() {
    const commands = new EventSource(`${API_BASE}/api/remote`);
    commands.onmessage = ({ data }) => {
      if (data === 'next') this.player.next();
      if (data === 'previous') this.player.prev();
      if (data === 'toggle') this.player.togglePlay();
    };
  }
}
