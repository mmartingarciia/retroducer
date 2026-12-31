import { Injectable } from '@angular/core';
import type { Track } from '../../types/track';
import { NEEDS_CLICK, type AudioListener, type AudioSource } from './audio-source';

/** Los FLAC que sirve el backend, con el reproductor del navegador. */
@Injectable({ providedIn: 'root' })
export class LocalSource implements AudioSource {
  private readonly audio = new Audio();
  private listener: AudioListener | null = null;

  listen(listener: AudioListener) {
    this.listener = listener;
    const audio = this.audio;
    audio.addEventListener('timeupdate', () => listener.onProgress(audio.currentTime));
    audio.addEventListener('loadedmetadata', () => listener.onDuration(audio.duration));
    audio.addEventListener('play', () => listener.onPlaying(true));
    audio.addEventListener('pause', () => listener.onPlaying(false));
    audio.addEventListener('ended', () => listener.onEnded());
    audio.addEventListener('error', () => listener.onError('No se pudo reproducir este tema'));
  }

  play(track: Track) {
    this.audio.src = track.audioUrl;
    this.resume();
  }

  pause() {
    this.audio.pause();
  }

  resume() {
    // Si se cambia de tema antes de que arranque, play() se rechaza: no es un error
    this.audio.play().catch((error) => {
      if (error.name === 'NotAllowedError') this.listener?.onError(NEEDS_CLICK);
    });
  }

  async stop() {
    this.audio.pause();
  }

  seek(seconds: number) {
    this.audio.currentTime = seconds;
  }

  setVolume(volume: number) {
    this.audio.volume = volume;
  }
}
