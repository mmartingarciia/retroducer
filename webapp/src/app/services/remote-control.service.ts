import { Injectable, Injector, computed, effect, inject } from '@angular/core';
import { PLAYER_COMMANDS, type PlayerCommand } from '../types/player-command';
import type { PlayerState } from '../types/player-state';
import { API_BASE } from '../utils/api-base';
import { PlayerService } from './player.service';

/**
 * Conecta el reproductor de esta ventana con el back: recibe las órdenes que llegan de afuera
 * de la página, como los botones del mouse, y avisa lo que va cambiando.
 */
@Injectable({ providedIn: 'root' })
export class RemoteControlService {
  private readonly player = inject(PlayerService);
  private readonly injector = inject(Injector);
  private readonly url = `${API_BASE}/api/remote/windows/${crypto.randomUUID()}`;

  /** El progreso va en segundos enteros, para no avisar varias veces por segundo. */
  private readonly second = computed(() => Math.floor(this.player.progress()));
  private readonly state = computed<PlayerState>(() => ({
    currentTrack: this.player.currentTrack(),
    upcoming: this.player.upcoming(),
    isShuffled: this.player.isShuffled(),
    isPlaying: this.player.isPlaying(),
    progress: this.second(),
    duration: this.player.duration(),
    volume: this.player.volume(),
    error: this.player.error(),
  }));

  /** Lo que el back ya sabe. */
  private reported: Partial<PlayerState> = {};
  private isConnected = false;
  private isReporting = false;

  /** Si se corta la conexión con el back, el navegador la vuelve a abrir solo. */
  listen() {
    const commands = new EventSource(this.url);
    commands.onopen = () => {
      this.isConnected = true;
      this.reported = {}; // el back pudo reiniciarse: se le cuenta todo de nuevo
      this.report();
    };
    commands.onerror = () => (this.isConnected = false);
    commands.onmessage = ({ data }) => this.run(JSON.parse(data));

    effect(
      () => {
        this.state();
        this.report();
      },
      { injector: this.injector },
    );
  }

  private run({ name, args }: PlayerCommand) {
    if (!PLAYER_COMMANDS.includes(name)) return;
    (this.player[name] as (...args: unknown[]) => void)(...args);
  }

  /** Avisa de a uno, para que los cambios lleguen en orden. Lo que cambia mientras tanto va junto. */
  private async report() {
    if (this.isReporting) return;
    this.isReporting = true;
    try {
      while (this.isConnected) {
        const reported = this.reported;
        const changes = differences(reported, this.state());
        if (!Object.keys(changes).length) break;
        const response = await fetch(this.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changes),
        });
        if (!response.ok) break;
        Object.assign(reported, changes);
      }
    } catch {
      // Se cortó: al reconectarse se avisa todo
    } finally {
      this.isReporting = false;
    }
  }
}

function differences(before: Partial<PlayerState>, now: PlayerState): Partial<PlayerState> {
  const changed = Object.entries(now).filter(
    ([key, value]) => before[key as keyof PlayerState] !== value,
  );
  return Object.fromEntries(changed);
}
