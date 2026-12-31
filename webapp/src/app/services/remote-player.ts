import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import type { PlayerCommand } from '../types/player-command';
import type { PlayerState } from '../types/player-state';
import type { Track } from '../types/track';
import { API_BASE } from '../utils/api-base';
import type { Player } from './player';

const URL = `${API_BASE}/api/remote`;
const RETRY_MS = 3000;
/** Mientras se arrastra solo importa la última: las del medio se saltean. */
const ONLY_LAST: PlayerCommand['name'][] = ['setVolume', 'seek'];

const EMPTY: PlayerState = {
  currentTrack: null,
  upcoming: [],
  isShuffled: false,
  isPlaying: false,
  progress: 0,
  duration: 0,
  volume: 1,
  error: null,
};

/** Controla el reproductor de la compu: le manda las órdenes y muestra lo que avisa. */
@Injectable({ providedIn: 'root' })
export class RemotePlayer implements Player {
  private readonly document = inject(DOCUMENT);
  private readonly state = signal<PlayerState | null>(null);
  private readonly isConnected = signal(false);
  private events: EventSource | null = null;
  private readonly pending: PlayerCommand[] = [];
  private isSending = false;

  readonly currentTrack = computed(() => this.state()?.currentTrack ?? null);
  readonly upcoming = computed(() => this.state()?.upcoming ?? EMPTY.upcoming);
  readonly isShuffled = computed(() => this.state()?.isShuffled ?? false);
  readonly isPlaying = computed(() => this.state()?.isPlaying ?? false);
  readonly progress = computed(() => this.state()?.progress ?? 0);
  readonly duration = computed(() => this.state()?.duration ?? 0);
  readonly volume = computed(() => this.state()?.volume ?? EMPTY.volume);
  readonly error = computed(() => this.state()?.error ?? null);

  /** Por qué no se puede controlar nada, o null si está todo bien. */
  readonly problem = computed(() => {
    if (!this.isConnected()) return 'Conectando con la compu…';
    return this.state() ? null : 'Abrí Retroducer en la compu para escuchar música.';
  });

  constructor() {
    this.connect();
    // Con el celular bloqueado la conexión se puede cortar sin que nadie avise
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') this.connect();
    });
  }

  play(tracks: Track[], start?: number) {
    this.send('play', tracks, start);
  }

  addToQueue(tracks: Track[]) {
    this.send('addToQueue', tracks);
  }

  playNext(tracks: Track[]) {
    this.send('playNext', tracks);
  }

  togglePlay() {
    this.send('togglePlay');
  }

  next() {
    this.send('next');
  }

  prev() {
    this.send('prev');
  }

  skip(steps: number) {
    this.send('skip', steps);
  }

  moveInQueue(from: number, to: number) {
    this.send('moveInQueue', from, to);
    this.editQueue((tracks) => tracks.splice(to - 1, 0, ...tracks.splice(from - 1, 1)));
  }

  removeFromQueue(steps: number) {
    this.send('removeFromQueue', steps);
    this.editQueue((tracks) => tracks.splice(steps - 1, 1));
  }

  toggleShuffle() {
    this.send('toggleShuffle');
  }

  seek(seconds: number) {
    this.send('seek', seconds);
  }

  setVolume(volume: number) {
    this.send('setVolume', volume);
  }

  /**
   * Los temas se piden por su lugar, así que el cambio se muestra ya: si se esperara a la compu,
   * tocar dos seguidos sacaría uno que no es.
   */
  private editQueue(edit: (tracks: Track[]) => void) {
    this.state.update((state) => {
      if (!state) return state;
      const upcoming = [...state.upcoming];
      edit(upcoming);
      return { ...state, upcoming };
    });
  }

  /** Lo primero que llega es el estado entero; después, solo lo que cambia. */
  private connect() {
    this.events?.close();
    const events = new EventSource(`${URL}/state`);
    this.events = events;
    events.onmessage = ({ data }) => {
      const changes: Partial<PlayerState> | null = JSON.parse(data);
      this.state.update((state) => changes && { ...EMPTY, ...state, ...changes });
      this.isConnected.set(true);
    };
    events.onerror = () => {
      this.isConnected.set(false);
      // Casi siempre reintenta solo, pero si le contestan con un error se rinde
      if (events.readyState !== EventSource.CLOSED) return;
      setTimeout(() => {
        if (events === this.events) this.connect();
      }, RETRY_MS);
    };
  }

  private send(name: PlayerCommand['name'], ...args: unknown[]) {
    // Sin la compu no hay a quién pedirle: que no suene de golpe cuando vuelva
    if (this.problem()) return;
    if (ONLY_LAST.includes(name) && this.pending.at(-1)?.name === name) this.pending.pop();
    this.pending.push({ name, args });
    this.flush();
  }

  /** De a una, para que lleguen en orden. */
  private async flush() {
    if (this.isSending) return;
    this.isSending = true;
    while (this.pending.length) {
      const command = this.pending.shift();
      try {
        await fetch(`${URL}/commands`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(command),
        });
      } catch {
        this.pending.length = 0;
      }
    }
    this.isSending = false;
  }
}
