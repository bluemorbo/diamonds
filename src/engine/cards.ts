/** In the order they are laid out on the table, alternating black and red. */
export const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'] as const;
export type Suit = (typeof SUITS)[number];

/** Aces are low (1). Jack, Queen and King are 11, 12 and 13. */
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export type Rank = (typeof RANKS)[number];

export type Card = Readonly<{ suit: Suit; rank: Rank }>;

export const DECK: readonly Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ suit, rank })));

export const isSameCard = (a: Card, b: Card): boolean => a.suit === b.suit && a.rank === b.rank;

export const hasCard = (cards: readonly Card[], card: Card): boolean => cards.some((held) => isSameCard(held, card));
