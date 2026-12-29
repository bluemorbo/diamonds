export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type Suit = (typeof SUITS)[number];

/** Aces are low (1). Jack, Queen and King are 11, 12 and 13. */
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export type Rank = (typeof RANKS)[number];

export type Card = Readonly<{ suit: Suit; rank: Rank }>;

// Not implemented yet: should hold all 52 cards.
export const DECK: readonly Card[] = [];
