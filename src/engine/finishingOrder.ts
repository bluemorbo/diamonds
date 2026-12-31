import { applyMove, chooseMove, viewFor } from './bots';
import type { Game, Player, WonGame } from './game';
import { PLAYERS, playOn } from './game';
import type { Random, Seed } from './random';

/** Plays the bots' turns until one of them runs out of cards. */
const playToNextFinish = (game: Game, seed: Seed): Random<WonGame> => {
  if (game.status === 'won') {
    return { value: game, seed };
  }

  const { turn } = game;

  if (turn === 'human') {
    throw new Error('Only the bots can play on by themselves');
  }

  const { value: move, seed: nextSeed } = chooseMove(turn, viewFor(game, turn), seed);
  const result = applyMove(game, turn, move);

  if (!result.ok) {
    throw new Error(`${turn} chose a move that was refused: ${result.error}`);
  }

  return playToNextFinish(result.value, nextSeed);
};

/**
 * Everyone from first to fourth, given those who have finished so far. The human must be one of them, or the last player
 * holding cards. The bots play their remaining turns by the usual rules. The same game and seed always give the same order.
 */
export const finishingOrder = (finished: readonly Player[], game: WonGame, seed: Seed): readonly Player[] => {
  const stillPlaying = PLAYERS.filter((player) => game.hands[player].length > 0);

  if (stillPlaying.length <= 1) {
    return [...finished, ...stillPlaying];
  }

  const { value: nextFinish, seed: nextSeed } = playToNextFinish(playOn(game), seed);

  return finishingOrder([...finished, nextFinish.winner], nextFinish, nextSeed);
};
