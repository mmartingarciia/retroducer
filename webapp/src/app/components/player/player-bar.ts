import { Component, computed, inject, signal } from '@angular/core';
import { Player } from '../../services/player';
import { formatTime } from '../../utils/format-time';
import { IS_NARROW } from '../../utils/is-narrow';
import { OpenInSpotify } from '../spotify/open-in-spotify';
import { Cassette } from './cassette';
import { FullPlayer } from './full-player';
import { MiniPlayer } from './mini-player';
import { PlayerControls } from './player-controls';
import { QueuePanel } from './queue-panel';
import { VolumeSlider } from './volume-slider';

@Component({
  selector: 'app-player-bar',
  imports: [
    Cassette,
    FullPlayer,
    MiniPlayer,
    OpenInSpotify,
    PlayerControls,
    QueuePanel,
    VolumeSlider,
  ],
  host: { class: 'relative block bg-forest text-cream' },
  template: `
    @if (player.currentTrack(); as track) {
      @if (isNarrow()) {
        <app-mini-player [subtitle]="subtitle()" (expand)="isExpanded.set(true)" />
        @if (isExpanded()) {
          <app-full-player
            [subtitle]="subtitle()"
            [time]="time()"
            (closed)="isExpanded.set(false)"
          />
        }
      } @else {
        @if (queueOpen()) {
          <!-- Tocar afuera cierra la cola; la barra queda encima para poder seguir usándola -->
          <div class="queue-backdrop fixed inset-0" (click)="queueOpen.set(false)"></div>
          <app-queue-panel
            class="absolute bottom-full right-9 max-h-[50vh] w-[28rem] rounded-t-panel ring-4 ring-forest"
          />
        }

        <section
          aria-label="Reproductor"
          class="relative grid grid-cols-[14rem_1fr_auto] items-center gap-x-8 gap-y-3 px-9 py-4"
        >
          <app-cassette
            class="row-span-2"
            [progress]="player.progress()"
            [duration]="player.duration()"
            (seek)="player.seek($event)"
          />

          <div class="min-w-0 self-end">
            <p class="truncate font-title text-3xl">{{ track.title }}</p>
            <p class="truncate opacity-80">{{ subtitle() }}</p>
            @if (track.link; as link) {
              <app-open-in-spotify [link]="link" />
            }
          </div>

          <app-volume-slider class="row-span-2 w-[9.25rem]" />

          <div class="flex items-center gap-4 self-start">
            <app-player-controls [(queueOpen)]="queueOpen" />
            <span class="font-semibold tabular-nums">{{ time() }}</span>
          </div>
        </section>
      }
    }
  `,
})
export class PlayerBar {
  protected readonly player = inject(Player);
  protected readonly isNarrow = inject(IS_NARROW);
  protected readonly queueOpen = signal(false);
  /** En el celular, si el reproductor está a pantalla completa. */
  protected readonly isExpanded = signal(false);

  protected readonly time = computed(
    () => `${formatTime(this.player.progress())} de ${formatTime(this.player.duration())}`,
  );
  protected readonly subtitle = computed(() => {
    const track = this.player.currentTrack();
    return this.player.error() ?? (track ? `${track.artist}, ${track.album}` : '');
  });
}
