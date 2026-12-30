import type { Card, Suit } from '../engine/cards';
import type { Player, WonGame } from '../engine/game';
import { PLAYERS } from '../engine/game';

const BLACK_SUITS: readonly Suit[] = ['spades', 'clubs'];
const RED_SUITS: readonly Suit[] = ['hearts', 'diamonds'];

const cardsInSuit = (hand: readonly Card[], suit: Suit): readonly Card[] =>
  hand.filter((card) => card.suit === suit).toSorted((a, b) => a.rank - b.rank);

/** Cards grouped by suit. */
type Groups = readonly (readonly Card[])[];

/** The hand split into the given suits, leaving out any it has no cards in. */
const groupBySuit = (hand: readonly Card[], suits: readonly Suit[]): Groups =>
  suits.map((suit) => cardsInSuit(hand, suit)).filter((cards) => cards.length > 0);

/** Takes a group from each side in turn. */
const alternate = (first: Groups, second: Groups): readonly Card[] =>
  first.flatMap((cards, index) => [...cards, ...(second[index] ?? [])]);

/**
 * Groups the hand by suit, each from Ace to King. Red and black suits alternate, so that Hearts and Diamonds are
 * easy to tell apart. When one suit has run out, the colour with two suits goes on the outside.
 */
export const sortHand = (hand: readonly Card[]): readonly Card[] => {
  const blackGroups = groupBySuit(hand, BLACK_SUITS);
  const redGroups = groupBySuit(hand, RED_SUITS);

  if (redGroups.length > blackGroups.length) {
    return alternate(redGroups, blackGroups);
  }

  return alternate(blackGroups, redGroups);
};

export type LeftoverHand = Readonly<{ player: Player; cards: readonly Card[] }>;

/** The cards everyone except the winner still held. The human comes first, unless they won. */
export const leftoverHands = ({ hands, winner }: WonGame): readonly LeftoverHand[] =>
  PLAYERS.filter((player) => player !== winner).map((player) => ({ player, cards: sortHand(hands[player]) }));
