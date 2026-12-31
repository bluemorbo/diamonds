import type { Card, Rank, Suit } from '../engine/cards';
import { hasCard, RANKS } from '../engine/cards';
import type { Game, Player, Run } from '../engine/game';
import { canKnock, validCards, whoseTurn } from '../engine/game';
import type { LastMove } from './session';

export const PLAYER_NAMES: Readonly<Record<Player, string>> = {
  human: 'You',
  rusty: 'Rusty',
  cog: 'Cog',
  vector: 'Vector',
};

export const SUIT_NAMES: Readonly<Record<Suit, string>> = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
};

const COURT_AND_ACE_NAMES: Partial<Readonly<Record<Rank, string>>> = { 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' };

const rankName = (rank: Rank): string => COURT_AND_ACE_NAMES[rank] ?? String(rank);

/** What is printed on the card, such as "K" or "10". */
export const rankLabel = (rank: Rank): string => {
  const name = COURT_AND_ACE_NAMES[rank];

  if (name === undefined) {
    return String(rank);
  }

  return name.slice(0, 1);
};

export const cardName = ({ suit, rank }: Card): string => `${rankName(rank)} of ${SUIT_NAMES[suit]}`;

/** Finishing places, as they are labelled. */
export const PLACE_LABELS = ['1st', '2nd', '3rd', '4th'] as const;

const PLACE_NAMES = ['first', 'second', 'third', 'fourth'] as const;

export type Place = (typeof PLACE_NAMES)[number];

/** Where a player came, such as "second". Undefined if they haven't finished. */
export const placeName = (order: readonly Player[], player: Player): Place | undefined => PLACE_NAMES[order.indexOf(player)];

/** What a player has just done, including their place if it was their last card. */
export const moveText = ({ player, move }: LastMove, finished: readonly Player[] = []): string => {
  const place = placeName(finished, player);

  if (move.type === 'play' && place !== undefined) {
    return `${PLAYER_NAMES[player]} played the ${cardName(move.card)} and finished ${place}`;
  }

  if (move.type === 'play') {
    return `${PLAYER_NAMES[player]} played the ${cardName(move.card)}`;
  }

  return `${PLAYER_NAMES[player]} knocked`;
};

export const isComplete = (run: Run): boolean => run?.low === 1 && run.high === 13;

const runProgress = (run: Run): string => {
  if (run === null) {
    return 'not started';
  }

  if (isComplete(run)) {
    return 'complete';
  }

  if (run.low === run.high) {
    return rankName(run.low);
  }

  return `${rankName(run.low)} to ${rankName(run.high)}`;
};

/** How far a suit has got on the table, such as "Spades: 5 to 9". */
export const runText = (suit: Suit, run: Run): string => `${SUIT_NAMES[suit]}: ${runProgress(run)}`;

const nextRanks = (run: Run): readonly Rank[] => {
  if (run === null) {
    return [7];
  }

  return RANKS.filter((rank) => rank === run.low - 1 || rank === run.high + 1);
};

/** The cards that would extend a suit, such as "Next: 4 or 10 of Spades". */
export const nextCardsText = (suit: Suit, run: Run): string => {
  const ranks = nextRanks(run);

  if (ranks.length === 0) {
    return 'Every card has been played';
  }

  return `Next: ${ranks.map((rank) => rankName(rank)).join(' or ')} of ${SUIT_NAMES[suit]}`;
};

/** How many cards a bot is holding. */
export const cardsLeftText = (count: number): string => {
  if (count === 1) {
    return '1 card left';
  }

  return `${count} cards left`;
};

/** The tooltip for a card in the human's hand. */
export const cardTip = (game: Game, card: Card, hints: boolean): string => {
  if (!hints || whoseTurn(game) !== 'human') {
    return cardName(card);
  }

  if (hasCard(validCards(game), card)) {
    return `Play the ${cardName(card)}`;
  }

  return `The ${cardName(card)} can't be played yet`;
};

/** The tooltip for a suit on the table. */
export const rowTip = (suit: Suit, run: Run, hints: boolean): string => {
  if (!hints) {
    return runText(suit, run);
  }

  return nextCardsText(suit, run);
};

/** The tooltip for the Knock button. */
export const knockTip = (game: Game, hints: boolean): string => {
  if (whoseTurn(game) !== 'human') {
    return 'Wait for your turn';
  }

  if (!hints) {
    return 'End your turn if you have no card to play';
  }

  if (canKnock(game)) {
    return 'End your turn without playing a card';
  }

  return 'You can only knock when you have no card to play';
};
