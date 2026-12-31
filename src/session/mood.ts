import type { Bot, Move } from '../engine/bots';
import type { Game, Player } from '../engine/game';

export type Mood = 'normal' | 'unhappy' | 'happy';

/** How a bot feels: happy in first place, and unhappy from its knock until its next turn, or if it is still holding cards at the end. */
export const moodOf = (bot: Bot, game: Game, latestMove: Move | null, finished: readonly Player[]): Mood => {
  if (finished[0] === bot) {
    return 'happy';
  }

  if (finished.includes(bot)) {
    return 'normal';
  }

  if (game.status === 'won') {
    return 'unhappy';
  }

  if (latestMove?.type === 'knock' && game.turn !== bot) {
    return 'unhappy';
  }

  return 'normal';
};
