import { CdkDrag, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { Component, inject } from '@angular/core';
import { PlayerService } from '../../services/player.service';
import type { Track } from '../../types/track';
import { Icon } from '../icon';
import { TrackRow } from '../track-row';

/** Lo que sigue en la cola. Tocar un tema salta hasta ahí, y arrastrarlo lo cambia de lugar. */
@Component({
  selector: 'app-queue-panel',
  imports: [CdkDrag, CdkDropList, Icon, TrackRow],
  // Para que al arrastrar hasta el borde la lista siga bajando
  hostDirectives: [CdkScrollable],
  host: {
    class:
      'block max-h-[50vh] overflow-y-auto scrollbar-bean rounded-t-panel bg-cream p-5 text-ink ring-4 ring-forest',
  },
  template: `
    <h2 class="mb-2 font-title text-2xl">Sigue</h2>
    <div cdkDropList cdkDropListLockAxis="y" (cdkDropListDropped)="move($event)">
      <!-- Por posición: el mismo tema puede estar dos veces -->
      @for (track of player.upcoming(); track $index) {
        <div
          cdkDrag
          class="row flex bg-cream text-ink"
          [cdkDragStartDelay]="holdToDrag"
          (cdkDragStarted)="dragged = track"
        >
          <app-track-row
            class="min-w-0 flex-1"
            [track]="track"
            [position]="$index + 1"
            [showArtist]="false"
            [showTime]="false"
            (click)="player.skip($index + 1)"
          />
          <div class="flex items-center border-b border-rule text-muted">
            <app-icon name="drag_indicator" class="cursor-grab text-2xl" />
            <button
              type="button"
              class="grid size-11 place-items-center rounded-full hover:bg-rule hover:text-ink"
              [attr.aria-label]="'Quitar ' + track.title + ' de la cola'"
              (click)="player.removeFromQueue($index + 1)"
            >
              <app-icon name="close" class="text-xl" />
            </button>
          </div>
        </div>
      } @empty {
        <p class="text-muted">Este es el último tema.</p>
      }
    </div>
  `,
  styles: `
    .cdk-drag-preview {
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.3);
    }
    .cdk-drag-placeholder {
      opacity: 0.3;
    }
    .cdk-drag-animating,
    .cdk-drop-list-dragging .row:not(.cdk-drag-placeholder) {
      transition: transform 150ms ease-out;
    }
  `,
})
export class QueuePanel {
  protected readonly player = inject(PlayerService);
  /** Con el dedo hay que mantener apretado: si no, deslizar la lista movería temas. */
  protected readonly holdToDrag = { touch: 300, mouse: 0 };
  protected dragged: Track | null = null;

  protected move({ previousIndex, currentIndex }: CdkDragDrop<unknown>) {
    // Si mientras tanto cambió el tema, los lugares ya son otros
    if (this.player.upcoming()[previousIndex] !== this.dragged) return;
    this.player.moveInQueue(previousIndex + 1, currentIndex + 1);
  }
}
