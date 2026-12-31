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

/** How a player feels on the results. A human who played on and finished hasn't won, but has nothing to be sad about. */
export const moodAtEnd = (player: Player, finished: readonly Player[]): Mood => {
  if (finished[0] === player) {
    return 'happy';
  }

  if (player === 'human' && finished.includes(player)) {
    return 'normal';
  }

  return 'unhappy';
};
