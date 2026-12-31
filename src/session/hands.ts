import type { Card, Suit } from '../engine/cards';
import { SUITS } from '../engine/cards';

const cardsInSuit = (hand: readonly Card[], suit: Suit): readonly Card[] =>
  hand.filter((card) => card.suit === suit).toSorted((a, b) => a.rank - b.rank);

/** Groups the hand by suit, in the same order as the table. The order never changes, so cards don't switch places. */
export const sortHand = (hand: readonly Card[]): readonly Card[] => SUITS.flatMap((suit) => cardsInSuit(hand, suit));
