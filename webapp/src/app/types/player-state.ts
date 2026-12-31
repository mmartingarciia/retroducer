import type { Track } from './track';

/** Lo que muestra el reproductor: con esto se lo puede dibujar en otro aparato. */
export interface PlayerState {
  currentTrack: Track | null;
  upcoming: Track[];
  isShuffled: boolean;
  isPlaying: boolean;
  progress: number; // segundos enteros
  duration: number;
  volume: number;
  error: string | null;
}
