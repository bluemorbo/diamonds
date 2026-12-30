import type { Bot } from '../engine/bots';
import type { Game, Player } from '../engine/game';

export type Mood = 'normal' | 'unhappy' | 'happy';

/** How a bot feels: unhappy from its knock until its next turn, or once somebody else has won. */
export const moodOf = (bot: Bot, game: Game, knocked: readonly Player[]): Mood => {
  if (game.status === 'won') {
    if (game.winner === bot) {
      return 'happy';
    }

    return 'unhappy';
  }

  if (knocked.includes(bot) && game.turn !== bot) {
    return 'unhappy';
  }

  return 'normal';
};
