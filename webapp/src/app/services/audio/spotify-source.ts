import { Injectable, effect, inject } from '@angular/core';
import type { SpotifyPlayer, SpotifyPlayerState } from '../../types/spotify-sdk';
import type { Track } from '../../types/track';
import { loadSpotifySdk } from '../spotify/load-spotify-sdk';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { SpotifyAuthService } from '../spotify/spotify-auth.service';
import type { AudioListener, AudioSource } from './audio-source';

const DEVICE_NAME = 'Retroducer';
const PROGRESS_EVERY_MS = 250;
const NO_ANSWER_MS = 15_000;
/** Al terminar, Spotify deja el tema en pausa en 0: se sabe porque venía llegando al final. */
const END_MARGIN_MS = 3000;

type Phase = 'idle' | 'loading' | 'playing' | 'paused' | 'ended';

/**
 * Los temas de Spotify, que suenan en esta ventana con su reproductor oficial.
 * Para Spotify es un parlante más: se le pide el tema por la API y él avisa en qué anda.
 */
@Injectable({ providedIn: 'root' })
export class SpotifySource implements AudioSource {
  private readonly api = inject(SpotifyApiService);
  private readonly auth = inject(SpotifyAuthService);

  private listener: AudioListener | null = null;
  private connecting: Promise<void> | null = null;
  private player: SpotifyPlayer | null = null;
  private deviceId = '';
  private volume = 1;

  private track: Track | null = null;
  private phase: Phase = 'idle';
  private wantsToPlay = false;
  /** Cambia con cada pedido: así se descarta lo que ya no hace falta. */
  private request = 0;
  /** Las órdenes van de a una, porque Spotify no asegura cumplirlas en orden. */
  private orders: Promise<void> = Promise.resolve();
  /** Con cambios de región, Spotify puede tocar el mismo tema con otra dirección. */
  private playingUri = '';

  // Spotify avisa la posición solo cuando algo cambia: en el medio se calcula
  private positionMs = 0;
  private durationMs = 0;
  private measuredAt = 0;
  private clock: ReturnType<typeof setInterval> | undefined;

  constructor() {
    effect(() => {
      if (!this.auth.isConnected()) this.disconnect();
    });
  }

  listen(listener: AudioListener) {
    this.listener = listener;
  }

  play(track: Track) {
    this.playFrom(track, 0);
  }

  pause() {
    this.wantsToPlay = false;
    if (this.phase === 'playing') this.player?.pause();
    // Si todavía está cargando, se pausa apenas arranque
    else this.listener?.onPlaying(false);
  }

  resume() {
    this.wantsToPlay = true;
    if (this.phase === 'paused') this.player?.resume();
    else if (this.phase === 'loading') this.listener?.onPlaying(true);
    else if (this.phase !== 'playing' && this.track) this.playFrom(this.track, this.positionMs);
  }

  async stop() {
    this.request++;
    this.wantsToPlay = false;
    this.phase = 'idle';
    this.stopClock();
    // Sin reproductor todavía no hay nada sonando
    if (this.player) await this.order(() => this.player?.pause());
  }

  seek(seconds: number) {
    if (this.phase === 'loading') return;
    this.positionMs = seconds * 1000;
    this.measuredAt = Date.now();
    if (this.phase === 'playing' || this.phase === 'paused') this.player?.seek(this.positionMs);
  }

  setVolume(volume: number) {
    this.volume = volume;
    this.player?.setVolume(volume);
  }

  private playFrom(track: Track, positionMs: number) {
    const request = ++this.request;
    this.track = track;
    this.phase = 'loading';
    this.wantsToPlay = true;
    this.stopClock();
    this.positionMs = positionMs;

    this.order(async () => {
      if (request !== this.request) return;
      try {
        await this.connect();
        if (request !== this.request) return;
        await this.api.startPlayback(this.deviceId, track.audioUrl, positionMs);
        setTimeout(() => {
          if (request === this.request && this.phase === 'loading')
            this.fail('Spotify no responde');
        }, NO_ANSWER_MS);
      } catch (error) {
        if (request === this.request) this.fail(this.api.describe(error));
      }
    });
  }

  private order(run: () => Promise<void> | undefined): Promise<void> {
    this.orders = this.orders.then(run).catch(() => {});
    return this.orders;
  }

  private onState(state: SpotifyPlayerState | null) {
    if (!state) {
      // La música se pasó a otro aparato
      if (this.phase === 'playing' || this.phase === 'paused') this.halt();
      return;
    }

    const current = state.track_window.current_track;
    if (this.phase === 'idle' || this.phase === 'ended') {
      // Un pedido que llegó tarde, o Spotify siguiendo por su cuenta
      if (!state.paused) this.player?.pause();
      return;
    }
    if (this.phase === 'loading') {
      // Todavía pueden llegar avisos del tema anterior
      if (!current || state.paused || !this.isRequested(current)) return;
      this.playingUri = current.uri;
      if (!this.wantsToPlay) this.player?.pause();
    } else if (current?.uri !== this.playingUri || this.hasReachedEnd(state)) {
      this.end(state.paused);
      return;
    }

    this.phase = state.paused ? 'paused' : 'playing';
    this.durationMs = state.duration;
    this.positionMs = state.position;
    this.listener?.onDuration(state.duration / 1000);
    this.listener?.onProgress(state.position / 1000);
    this.listener?.onPlaying(!state.paused);
    if (state.paused) this.stopClock();
    else this.startClock();
  }

  private isRequested(current: NonNullable<SpotifyPlayerState['track_window']['current_track']>) {
    const uri = this.track?.audioUrl;
    return (
      current.uri === uri || current.linked_from?.uri === uri || current.name === this.track?.title
    );
  }

  private hasReachedEnd(state: SpotifyPlayerState) {
    return (
      state.paused && state.position === 0 && this.position() >= this.durationMs - END_MARGIN_MS
    );
  }

  private end(isPaused: boolean) {
    this.stopClock();
    this.positionMs = 0;
    this.phase = 'ended';
    if (!isPaused) this.order(() => this.player?.pause());
    this.listener?.onPlaying(false);
    this.listener?.onEnded();
  }

  private halt() {
    this.stopClock();
    this.phase = 'idle';
    this.listener?.onPlaying(false);
  }

  private fail(message: string) {
    this.request++;
    this.halt();
    this.listener?.onError(message);
  }

  private position() {
    if (!this.clock) return this.positionMs;
    return Math.min(this.positionMs + Date.now() - this.measuredAt, this.durationMs);
  }

  private startClock() {
    this.measuredAt = Date.now();
    this.clock ??= setInterval(
      () => this.listener?.onProgress(this.position() / 1000),
      PROGRESS_EVERY_MS,
    );
  }

  private stopClock() {
    this.positionMs = this.position();
    clearInterval(this.clock);
    this.clock = undefined;
  }

  /** La primera vez carga el reproductor de Spotify; después ya está. */
  private connect(): Promise<void> {
    this.connecting ??= this.createPlayer().catch((error) => {
      this.dropPlayer();
      throw error;
    });
    return this.connecting;
  }

  private async createPlayer() {
    const sdk = await loadSpotifySdk();
    const player = new sdk.Player({
      name: DEVICE_NAME,
      volume: this.volume,
      getOAuthToken: (callback) => {
        this.auth.getAccessToken().then(callback, (error) => this.fail(this.api.describe(error)));
      },
    });
    this.player = player;

    player.addListener('player_state_changed', (state) => this.onState(state));
    player.addListener('playback_error', () => this.fail('No se pudo reproducir este tema'));
    player.addListener('autoplay_failed', () => this.fail('Tocá play otra vez para que arranque'));

    await new Promise<void>((resolve, reject) => {
      let isReady = false;
      const failWith = (message: string) => () => {
        if (isReady) this.fail(message);
        else reject(new Error(message));
      };
      player.addListener('initialization_error', failWith('Este navegador no puede tocar Spotify'));
      player.addListener('authentication_error', failWith('Volvé a conectar tu cuenta de Spotify'));
      player.addListener('account_error', failWith('Hace falta Spotify Premium'));
      player.addListener('ready', ({ device_id }) => {
        this.deviceId = device_id;
        isReady = true;
        resolve();
      });
      setTimeout(() => reject(new Error('Spotify no responde')), NO_ANSWER_MS);

      player.activateElement().catch(() => {});
      player.connect().then((connected) => {
        if (!connected) reject(new Error('No me pude conectar a Spotify'));
      }, reject);
    });
  }

  private dropPlayer() {
    this.player?.disconnect();
    this.player = null;
    this.connecting = null;
  }

  private disconnect() {
    this.dropPlayer();
    if (this.phase !== 'idle') {
      this.request++;
      this.halt();
    }
  }
}
