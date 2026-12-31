import { Injectable, type Signal, inject } from '@angular/core';
import type { Track } from '../types/track';
import { IS_REMOTE } from '../utils/is-remote';
import { PlayerService } from './player.service';
import { RemotePlayer } from './remote-player';

/** El reproductor que usan las pantallas: suena en esta ventana, o controla el de la compu. */
@Injectable({
  providedIn: 'root',
  useFactory: () => (inject(IS_REMOTE) ? inject(RemotePlayer) : inject(PlayerService)),
})
export abstract class Player {
  abstract readonly currentTrack: Signal<Track | null>;
  abstract readonly upcoming: Signal<Track[]>;
  abstract readonly isShuffled: Signal<boolean>;
  abstract readonly isPlaying: Signal<boolean>;
  abstract readonly progress: Signal<number>;
  abstract readonly duration: Signal<number>;
  abstract readonly volume: Signal<number>;
  abstract readonly error: Signal<string | null>;

  abstract play(tracks: Track[], start?: number): void;
  abstract addToQueue(tracks: Track[]): void;
  abstract playNext(tracks: Track[]): void;
  abstract togglePlay(): void;
  abstract next(): void;
  abstract prev(): void;
  abstract skip(steps: number): void;
  abstract moveInQueue(from: number, to: number): void;
  abstract removeFromQueue(steps: number): void;
  abstract toggleShuffle(): void;
  abstract seek(seconds: number): void;
  abstract setVolume(volume: number): void;
}
