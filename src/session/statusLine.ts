import type { Bot } from '../engine/bots';
import { hasCard } from '../engine/cards';
import type { PlayingGame } from '../engine/game';
import { OPENING_CARD, validCards } from '../engine/game';

export const BOT_NAMES: Readonly<Record<Bot, string>> = { rusty: 'Rusty', cog: 'Cog', vector: 'Vector' };

/** What is happening in the game, or what the human should do next. */
export const statusLine = (game: PlayingGame): string => {
  if (game.turn !== 'human') {
    return `Waiting for ${BOT_NAMES[game.turn]}…`;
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
