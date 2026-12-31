import type { Bot, Move } from '../engine/bots';
import type { Game } from '../engine/game';

export type Mood = 'normal' | 'unhappy' | 'happy';

/** How a bot feels: unhappy from its knock until its next turn, or once somebody else has won. */
export const moodOf = (bot: Bot, game: Game, latestMove: Move | null): Mood => {
  if (game.status === 'won') {
    if (game.winner === bot) {
      return 'happy';
    }

    return 'unhappy';
  }

  if (latestMove?.type === 'knock' && game.turn !== bot) {
    return 'unhappy';
  }

  return 'normal';
};
