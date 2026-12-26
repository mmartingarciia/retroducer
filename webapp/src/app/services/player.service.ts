import { Injectable, signal } from '@angular/core';
import type { Track } from '../types/track';
import { Queue } from './queue';

const RESTART_AFTER_SECONDS = 3;

@Injectable({ providedIn: 'root' })
export class PlayerService {
  private readonly audio = new Audio();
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
    this.audio.addEventListener('timeupdate', () => this.progress.set(this.audio.currentTime));
    this.audio.addEventListener('loadedmetadata', () => this.duration.set(this.audio.duration));
    this.audio.addEventListener('play', () => this.isPlaying.set(true));
    this.audio.addEventListener('pause', () => this.isPlaying.set(false));
    this.audio.addEventListener('ended', () => this.next());
    this.audio.addEventListener('error', () => this.error.set('No se pudo reproducir este tema'));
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
    if (this.audio.paused) this.resume();
    else this.audio.pause();
  }

  next() {
    this.skip(1);
  }

  /** Vuelve al tema anterior, o al principio si ya pasaron unos segundos. */
  prev() {
    if (this.audio.currentTime > RESTART_AFTER_SECONDS || !this.queue.prev()) {
      this.audio.currentTime = 0;
      return;
    }
    this.playCurrent();
  }

  skip(steps: number) {
    if (this.queue.skip(steps)) this.playCurrent();
  }

  toggleShuffle() {
    this.queue.toggleShuffle();
    this.syncQueue();
  }

  /** Va a ese segundo del tema. */
  seek(seconds: number) {
    if (!this.currentTrack()) return;
    const time = Math.min(Math.max(seconds, 0), this.duration());
    this.audio.currentTime = time;
    this.progress.set(time);
  }

  setVolume(volume: number) {
    const level = Math.min(Math.max(volume, 0), 1);
    this.audio.volume = level;
    this.volume.set(level);
  }

  /** Si no había nada sonando o la cola ya terminó, arranca con lo que se sumó. */
  private add(tracks: Track[], insert: () => void) {
    if (!tracks.length) return;
    if (!this.currentTrack()) {
      this.play(tracks);
      return;
    }
    const finished = this.audio.ended;
    insert();
    if (finished) this.next();
    else this.syncQueue();
  }

  private playCurrent() {
    const track = this.queue.current;
    if (!track) return;
    this.syncQueue();
    this.error.set(null);
    this.progress.set(0);
    this.duration.set(track.duration ?? 0);
    this.audio.src = track.audioUrl;
    this.resume();
  }

  private resume() {
    // Si se cambia de tema antes de que arranque, play() se rechaza: no es un error
    this.audio.play().catch(() => {});
  }

  private syncQueue() {
    this.currentTrack.set(this.queue.current);
    this.upcoming.set(this.queue.upcoming);
    this.isShuffled.set(this.queue.isShuffled);
  }
}
