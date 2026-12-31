import type { Track } from '../../types/track';

/** Lo que una fuente le avisa al reproductor. Los tiempos van en segundos. */
export interface AudioListener {
  onPlaying(isPlaying: boolean): void;
  onProgress(seconds: number): void;
  onDuration(seconds: number): void;
  onEnded(): void;
  onError(message: string): void;
}

/** El navegador no deja arrancar el sonido en una página que nadie tocó todavía. */
export const NEEDS_CLICK = 'Dale play en la compu: el navegador no dejó arrancar la música';

/** De dónde sale el sonido. El reproductor maneja la cola y no sabe cómo suena cada tema. */
export interface AudioSource {
  listen(listener: AudioListener): void;
  play(track: Track): void;
  pause(): void;
  /** Sigue donde estaba, o de nuevo desde el principio si el tema ya había terminado. */
  resume(): void;
  /** Se calla para que suene otra fuente. Termina cuando ya no suena. */
  stop(): Promise<void>;
  seek(seconds: number): void;
  /** De 0 a 1. */
  setVolume(volume: number): void;
}
