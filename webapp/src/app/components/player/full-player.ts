import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { LocalAudioService } from '../../services/local-audio.service';
import { Player } from '../../services/player';
import { IS_REMOTE } from '../../utils/is-remote';
import { Cover } from '../cover';
import { IconButton } from '../icon-button';
import { OpenInSpotify } from '../spotify/open-in-spotify';
import { Cassette } from './cassette';
import { PlayerControls } from './player-controls';
import { QueuePanel } from './queue-panel';
import { RemoteStatus } from './remote-status';
import { VolumeSlider } from './volume-slider';

/**
 * El reproductor del celular a pantalla completa. Es un <dialog> para que
 * el botón de volver de Android lo cierre en vez de cambiar de pantalla.
 */
@Component({
  selector: 'app-full-player',
  imports: [
    Cassette,
    Cover,
    IconButton,
    OpenInSpotify,
    PlayerControls,
    QueuePanel,
    RemoteStatus,
    VolumeSlider,
  ],
  template: `
    <dialog
      #dialog
      aria-label="Reproductor"
      class="m-0 h-dvh max-h-none w-full max-w-none flex-col gap-4 bg-forest px-5 pb-5 pt-2 text-cream open:flex"
      (close)="closed.emit()"
    >
      <app-icon-button
        class="-ml-2"
        icon="keyboard_arrow_down"
        label="Achicar el reproductor"
        (click)="dialog.close(); closed.emit()"
      />
      @if (isRemote) {
        <app-remote-status class="-mx-5" />
      }

      @if (player.currentTrack(); as track) {
        @if (queueOpen()) {
          <app-queue-panel class="min-h-0 flex-1 rounded-panel" />
        } @else {
          <!-- La tapa se queda con el alto que sobra, siempre cuadrada -->
          <div class="flex min-h-0 flex-1 justify-center">
            <app-cover class="h-full max-w-full" [album]="{ id: albumId(), cover: track.cover }" />
          </div>
          <div class="text-center">
            <p class="line-clamp-2 font-title text-2xl">{{ track.title }}</p>
            <p class="line-clamp-2 opacity-80">{{ subtitle() }}</p>
            @if (track.link; as link) {
              <app-open-in-spotify [link]="link" />
            }
          </div>
          <app-cassette
            class="mx-auto w-full max-w-sm [@media(max-height:680px)]:max-w-52"
            [progress]="player.progress()"
            [duration]="player.duration()"
            (seek)="player.seek($event)"
          />
        }
        <p class="text-center font-semibold tabular-nums">{{ time() }}</p>
        <app-player-controls [(queueOpen)]="queueOpen" />
        <app-volume-slider class="block" />
      }
    </dialog>
  `,
})
export class FullPlayer {
  protected readonly player = inject(Player);
  private readonly library = inject(LocalAudioService);
  protected readonly isRemote = inject(IS_REMOTE);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly subtitle = input.required<string>();
  readonly time = input.required<string>();
  readonly closed = output<void>();
  protected readonly queueOpen = signal(false);
  /** La tapa dibujada sale del id del álbum: así es la misma que en la lista. */
  protected readonly albumId = computed(() => {
    const track = this.player.currentTrack();
    const album = this.library.albums().find((a) => a.tracks.some((t) => t.id === track?.id));
    return album?.id ?? track?.album ?? '';
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());

    // En el iPhone, deslizar para volver cambia de pantalla: que no quede tapada
    const subscription = inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationStart) this.closed.emit();
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }
}
