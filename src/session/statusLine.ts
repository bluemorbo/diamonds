import { hasCard } from '../engine/cards';
import type { Game, Player } from '../engine/game';
import { isFirstTurn, OPENING_CARD, validCards } from '../engine/game';
import type { Mistake } from './session';
import { PLAYER_NAMES } from './wording';

const lastCardText = (winner: Player): string => {
  if (winner === 'human') {
    return "That's your last card!";
  }

  return `That's ${PLAYER_NAMES[winner]}'s last card!`;
};

const hintText = (game: Game): string => {
  const valid = validCards(game);

  if (valid.length === 0) {
    return 'No card to play, so knock';
  }

  if (hasCard(valid, OPENING_CARD)) {
    return 'Play the 7 of Diamonds';
  }

  return 'Play a card';
};

/** Why a move wasn't allowed, without saying what to do instead. */
const mistakeText = (game: Game, { move }: Mistake): string => {
  if (move.type === 'knock') {
    return 'You have a card to play';
  }

  if (isFirstTurn(game.table)) {
    return '7 of Diamonds goes first';
  }

  return "That card doesn't fit yet";
};

const turnText = (game: Game): string => {
  if (isFirstTurn(game.table)) {
    return 'You go first';
  }

  return 'Your turn';
};

type Help = Readonly<{ hints: boolean; mistake: Mistake | null }>;

/** What is happening in the game. With hints on, it also says what the human should do next. */
export const statusLine = (game: Game, { hints, mistake }: Help): string => {
  if (game.status === 'won') {
    return lastCardText(game.winner);
  }

  if (game.turn !== 'human') {
    return `Waiting for ${PLAYER_NAMES[game.turn]}…`;
  }

  if (hints) {
    return hintText(game);
  }

  if (mistake !== null) {
    return mistakeText(game, mistake);
  }

  return turnText(game);
};

/** How much the status line should stand out. The styles use these names. */
export type StatusTone = 'your-turn' | 'waiting' | 'message';

export const statusTone = (game: Game, { hints, mistake }: Help): StatusTone => {
  if (game.status === 'won') {
    return 'message';
  }

  if (game.turn !== 'human') {
    return 'waiting';
  }

  if (hints || mistake !== null) {
    return 'message';
  }

  return 'your-turn';
};
