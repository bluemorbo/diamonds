import { hasCard } from '../engine/cards';
import type { Game, Player } from '../engine/game';
import { OPENING_CARD, validCards } from '../engine/game';
import { PLAYER_NAMES } from './wording';

const lastCardText = (winner: Player): string => {
  if (winner === 'human') {
    return "That's your last card!";
  }

  return `That's ${PLAYER_NAMES[winner]}'s last card!`;
};

/** What is happening in the game, or what the human should do next. */
export const statusLine = (game: Game): string => {
  if (game.status === 'won') {
    return lastCardText(game.winner);
  }

  if (game.turn !== 'human') {
    return `Waiting for ${PLAYER_NAMES[game.turn]}…`;
  }

  const valid = validCards(game);

  if (valid.length === 0) {
    return 'No card to play, so knock';
  }

  if (hasCard(valid, OPENING_CARD)) {
    return 'Play the 7 of Diamonds';
  }

  return 'Play a card';
};
