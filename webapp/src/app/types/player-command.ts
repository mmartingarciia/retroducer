import type { Player } from '../services/player';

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
] as const satisfies readonly (keyof Player)[];

export interface PlayerCommand {
  name: (typeof PLAYER_COMMANDS)[number];
  args: unknown[];
}
