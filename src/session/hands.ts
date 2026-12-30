import type { Card, Suit } from '../engine/cards';
import { SUITS } from '../engine/cards';
import type { Player, WonGame } from '../engine/game';
import { PLAYERS } from '../engine/game';

const cardsInSuit = (hand: readonly Card[], suit: Suit): readonly Card[] =>
  hand.filter((card) => card.suit === suit).toSorted((a, b) => a.rank - b.rank);

/** Groups the hand by suit, in the same order as the table. The order never changes, so cards don't switch places. */
export const sortHand = (hand: readonly Card[]): readonly Card[] => SUITS.flatMap((suit) => cardsInSuit(hand, suit));

export type LeftoverHand = Readonly<{ player: Player; cards: readonly Card[] }>;

/** The cards everyone except the winner still held. The human comes first, unless they won. */
export const leftoverHands = ({ hands, winner }: WonGame): readonly LeftoverHand[] =>
  PLAYERS.filter((player) => player !== winner).map((player) => ({ player, cards: sortHand(hands[player]) }));
