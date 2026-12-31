import type { PlayerService } from '../services/player.service';

/** Lo que se le puede pedir al reproductor desde afuera de la página. */
export const PLAYER_COMMANDS = [
  'play',
  'addToQueue',
  'playNext',
  'togglePlay',
  'next',
  'prev',
  'skip',
  'moveInQueue',
  'removeFromQueue',
  'toggleShuffle',
  'seek',
  'setVolume',
] as const satisfies readonly (keyof PlayerService)[];

export interface PlayerCommand {
  name: (typeof PLAYER_COMMANDS)[number];
  args: unknown[];
}
