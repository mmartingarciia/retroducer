import { Injectable, inject, signal } from '@angular/core';
import type { Track } from '../types/track';
import type { AudioSource } from './audio/audio-source';
import { LocalSource } from './audio/local-source';
import { SpotifySource } from './audio/spotify-source';
import type { Player } from './player';
import { Queue } from './queue';

const RESTART_AFTER_SECONDS = 3;
const VOLUME_KEY = 'player_volume';

/** El reproductor de esta ventana: la cola y los controles. El sonido sale de una fuente distinta según de dónde es el tema. */
@Injectable({ providedIn: 'root' })
export class PlayerService implements Player {
  private readonly sources: Record<Track['source'], AudioSource> = {
    local: inject(LocalSource),
    spotify: inject(SpotifySource),
  };
  private active: AudioSource = this.sources.local;
  /** Lo que falta para que se calle la fuente anterior: nunca suenan dos a la vez. */
  private silence: Promise<void> = Promise.resolve();
  private plays = 0;
  private hasFinished = false;
  private readonly queue = new Queue<Track>();

  readonly currentTrack = signal<Track | null>(null);
  readonly upcoming = signal<Track[]>([]);
  readonly isShuffled = signal(false);
  readonly isPlaying = signal(false);
  readonly progress = signal(0); // segundos
  readonly duration = signal(0); // segundos
  readonly volume = signal(1); // 0 a 1
  readonly error = signal<string | null>(null);

  constructor() {
    for (const source of Object.values(this.sources)) {
      const ifActive =
        <T extends unknown[]>(run: (...args: T) => void) =>
        (...args: T) => {
          if (source === this.active) run(...args);
        };
      source.listen({
        onPlaying: ifActive((isPlaying) => this.isPlaying.set(isPlaying)),
        onProgress: ifActive((seconds) => this.progress.set(seconds)),
        onDuration: ifActive((seconds) => this.duration.set(seconds)),
        onEnded: ifActive(() => {
          this.hasFinished = true;
          this.next();
        }),
        onError: ifActive((message) => {
          this.error.set(message);
          this.isPlaying.set(false);
        }),
      });
    }
    this.setVolume(savedVolume());
  }

  /** Reemplaza la cola y arranca. Sin `start`, la cola decide por dónde empezar. */
  play(tracks: Track[], start?: number) {
    if (!tracks.length) return;
    this.queue.load(tracks, start);
    this.playCurrent();
  }

  addToQueue(tracks: Track[]) {
    this.add(tracks, () => this.queue.append(tracks));
  }

  playNext(tracks: Track[]) {
    this.add(tracks, () => this.queue.insertNext(tracks));
  }

  togglePlay() {
    if (!this.currentTrack()) return;
    if (this.isPlaying()) {
      this.active.pause();
      return;
    }
    this.hasFinished = false;
    this.error.set(null);
    this.active.resume();
  }

  next() {
    this.skip(1);
  }

  /** Vuelve al tema anterior, o al principio si ya pasaron unos segundos. */
  prev() {
    if (this.progress() > RESTART_AFTER_SECONDS || !this.queue.prev()) {
      this.seek(0);
      return;
    }
    this.playCurrent();
  }

  skip(steps: number) {
    if (this.queue.skip(steps)) this.playCurrent();
  }

  /** Cambia de lugar un tema de los que faltan: 1 es el que sigue. */
  moveInQueue(from: number, to: number) {
    this.queue.move(from, to);
    this.syncQueue();
  }

  removeFromQueue(steps: number) {
    this.queue.remove(steps);
    this.syncQueue();
  }

  toggleShuffle() {
    this.queue.toggleShuffle();
    this.syncQueue();
  }

  /** Va a ese segundo del tema. */
  seek(seconds: number) {
    if (!this.currentTrack()) return;
    const time = Math.min(Math.max(seconds, 0), this.duration());
    this.hasFinished = false;
    this.active.seek(time);
    this.progress.set(time);
  }

  /** Vale para las dos fuentes, y se acuerda para la próxima vez. */
  setVolume(volume: number) {
    const level = Math.min(Math.max(volume, 0), 1);
    for (const source of Object.values(this.sources)) source.setVolume(level);
    this.volume.set(level);
    localStorage.setItem(VOLUME_KEY, String(level));
  }

  /** Si no había nada sonando o la cola ya terminó, arranca con lo que se sumó. */
  private add(tracks: Track[], insert: () => void) {
    if (!tracks.length) return;
    if (!this.currentTrack()) {
      this.play(tracks);
      return;
    }
    insert();
    if (this.hasFinished) this.next();
    else this.syncQueue();
  }

  private async playCurrent() {
    const track = this.queue.current;
    if (!track) return;
    this.syncQueue();
    this.error.set(null);
    this.progress.set(0);
    this.duration.set(track.duration ?? 0);
    this.isPlaying.set(true);
    this.hasFinished = false;

    const source = this.sources[track.source];
    if (source !== this.active) {
      this.silence = this.active.stop();
      this.active = source;
    }
    // Mientras se callaba la otra pudieron pedir un tema distinto
    const play = ++this.plays;
    await this.silence;
    if (play === this.plays) source.play(track);
  }

  private syncQueue() {
    this.currentTrack.set(this.queue.current);
    this.upcoming.set(this.queue.upcoming);
    this.isShuffled.set(this.queue.isShuffled);
  }
}

/** El de la última vez, o el máximo si nunca se tocó. */
function savedVolume(): number {
  const volume = parseFloat(localStorage.getItem(VOLUME_KEY) ?? '');
  return Number.isNaN(volume) ? 1 : volume;
}
