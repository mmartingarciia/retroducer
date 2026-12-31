import { Component, inject } from '@angular/core';
import { RemotePlayer } from '../../services/remote-player';

/** En otro aparato, avisa si no hay nada que controlar en la compu. */
@Component({
  selector: 'app-remote-status',
  template: `
    @if (player.problem(); as problem) {
      <p role="status" class="bg-maroon px-5 py-3 text-center font-semibold text-cream">
        {{ problem }}
      </p>
    }
  `,
})
export class RemoteStatus {
  protected readonly player = inject(RemotePlayer);
}
