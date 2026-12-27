import { Component, computed, inject, signal } from '@angular/core';
import { PlayerService } from '../../services/player.service';
import { formatTime } from '../../utils/format-time';
import { Cassette } from './cassette';
import { PlayerControls } from './player-controls';
import { QueuePanel } from './queue-panel';
import { VolumeSlider } from './volume-slider';

@Component({
  selector: 'app-player-bar',
  imports: [Cassette, PlayerControls, QueuePanel, VolumeSlider],
  host: { class: 'relative block bg-forest text-cream' },
  template: `
    @if (player.currentTrack(); as track) {
      @if (queueOpen()) {
        <app-queue-panel
          class="absolute inset-x-3 bottom-full md:left-auto md:right-9 md:w-[28rem]"
        />
      }

      <section
        aria-label="Reproductor"
        class="grid grid-cols-[7.5rem_1fr] items-center gap-x-4 gap-y-3 px-5 py-4 md:grid-cols-[14rem_1fr_auto] md:gap-x-8 md:px-9"
      >
        <app-cassette
          class="md:row-span-2"
          [progress]="player.progress()"
          [duration]="player.duration()"
          (seek)="player.seek($event)"
        />

        <div class="min-w-0 md:self-end">
          <p class="truncate font-title text-lg md:text-3xl">{{ track.title }}</p>
          <p class="truncate opacity-80">{{ player.error() ?? subtitle() }}</p>
          @if (track.link; as link) {
            <a
              class="text-sm font-semibold underline underline-offset-2"
              target="_blank"
              rel="noopener"
              [href]="link"
              >Abrir en Spotify</a
            >
          }
          <p class="text-sm font-semibold tabular-nums md:hidden">{{ time() }}</p>
        </div>

        <app-volume-slider class="hidden md:row-span-2 md:flex" />

        <div class="col-span-2 flex items-center gap-4 md:col-span-1 md:self-start">
          <app-player-controls class="flex-1 md:flex-none" [(queueOpen)]="queueOpen" />
          <span class="hidden font-semibold tabular-nums md:block">{{ time() }}</span>
        </div>
      </section>
    }
  `,
})
export class PlayerBar {
  protected readonly player = inject(PlayerService);
  protected readonly queueOpen = signal(false);

  protected readonly time = computed(
    () => `${formatTime(this.player.progress())} de ${formatTime(this.player.duration())}`,
  );
  protected readonly subtitle = computed(() => {
    const track = this.player.currentTrack();
    return track && `${track.artist}, ${track.album}`;
  });
}
