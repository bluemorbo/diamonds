import type { Card, Rank, Suit } from './cards';
import { DECK, hasCard, isSameCard, SUITS } from './cards';
import type { Random, Seed } from './random';
import { shuffle } from './random';
import type { Result } from './result';

/** In clockwise order. */
export const PLAYERS = ['human', 'rusty', 'cog', 'vector'] as const;
export type Player = (typeof PLAYERS)[number];

export type Hands = Readonly<Record<Player, readonly Card[]>>;

/** The lowest and highest cards played in a suit, or null before its 7 is played. */
export type Run = Readonly<{ low: Rank; high: Rank }> | null;
export type Table = Readonly<Record<Suit, Run>>;

export type PlayingGame = Readonly<{ status: 'playing'; hands: Hands; table: Table; turn: Player }>;
/** The winner is whoever has just run out of cards. Once a game has been played on, that may not be first place. */
export type WonGame = Readonly<{ status: 'won'; hands: Hands; table: Table; winner: Player }>;
export type Game = PlayingGame | WonGame;

export type PlayError = 'game-over' | 'not-your-turn' | 'card-not-in-hand' | 'card-not-valid';
export type KnockError = 'game-over' | 'not-your-turn' | 'has-valid-card';

const HAND_SIZE = DECK.length / PLAYERS.length;
/** Always the first card played. */
export const OPENING_CARD: Card = { suit: 'diamonds', rank: 7 };
const EMPTY_TABLE: Table = { spades: null, hearts: null, diamonds: null, clubs: null };

const PLAYER_TO_LEFT: Readonly<Record<Player, Player>> = {
  human: 'rusty',
  rusty: 'cog',
  cog: 'vector',
  vector: 'human',
};

/** The next player clockwise. Anyone who has finished is skipped. */
const nextToPlay = (hands: Hands, player: Player): Player => {
  const next = PLAYER_TO_LEFT[player];

  if (hands[next].length === 0) {
    return nextToPlay(hands, next);
  }

  return next;
};

const deal = (cards: readonly Card[]): Hands => {
  const handAt = (seat: number): readonly Card[] => cards.slice(seat * HAND_SIZE, (seat + 1) * HAND_SIZE);

  return { human: handAt(0), rusty: handAt(1), cog: handAt(2), vector: handAt(3) };
};

export const newGame = (seed: Seed): Random<PlayingGame> => {
  const { value: cards, seed: nextSeed } = shuffle(seed, DECK);
  const hands = deal(cards);
  const turn = PLAYERS.find((player) => hasCard(hands[player], OPENING_CARD));

  if (turn === undefined) {
    throw new Error('Nobody was dealt the 7 of Diamonds');
  }

  return { value: { status: 'playing', hands, table: EMPTY_TABLE, turn }, seed: nextSeed };
};

/** The player due to move, or null once somebody has won. */
export const whoseTurn = (game: Game): Player | null => {
  if (game.status === 'won') {
    return null;
  }

  return game.turn;
};

export const isFirstTurn = (table: Table): boolean => SUITS.every((suit) => table[suit] === null);

export const isValidCard = (table: Table, card: Card): boolean => {
  if (isFirstTurn(table)) {
    return isSameCard(card, OPENING_CARD);
  }

  const run = table[card.suit];

  if (run === null) {
    return card.rank === 7;
  }

  const isNextBelow = card.rank === run.low - 1;
  const isNextAbove = card.rank === run.high + 1;

  return isNextBelow || isNextAbove;
};

/** The cards the current player could play, in the order they are held. */
export const validCards = (game: Game): readonly Card[] => {
  if (game.status === 'won') {
    return [];
  }

  const hand = game.hands[game.turn];

  return hand.filter((card) => isValidCard(game.table, card));
};

export const canKnock = (game: Game): boolean => {
  if (game.status === 'won') {
    return false;
  }

  return validCards(game).length === 0;
};

const extendRun = (run: Run, rank: Rank): Run => {
  if (run === null) {
    return { low: rank, high: rank };
  }

  if (rank < run.low) {
    return { low: rank, high: run.high };
  }

  return { low: run.low, high: rank };
};

export const play = (game: Game, player: Player, card: Card): Result<Game, PlayError> => {
  if (game.status === 'won') {
    return { ok: false, error: 'game-over' };
  }

  if (game.turn !== player) {
    return { ok: false, error: 'not-your-turn' };
  }

  if (!hasCard(game.hands[player], card)) {
    return { ok: false, error: 'card-not-in-hand' };
  }

  if (!isValidCard(game.table, card)) {
    return { ok: false, error: 'card-not-valid' };
  }

  const hand = game.hands[player].filter((held) => !isSameCard(held, card));
  const hands: Hands = { ...game.hands, [player]: hand };
  const table: Table = { ...game.table, [card.suit]: extendRun(game.table[card.suit], card.rank) };

  if (hand.length === 0) {
    return { ok: true, value: { status: 'won', hands, table, winner: player } };
  }

  return { ok: true, value: { status: 'playing', hands, table, turn: nextToPlay(hands, player) } };
};

export const knock = (game: Game, player: Player): Result<Game, KnockError> => {
  if (game.status === 'won') {
    return { ok: false, error: 'game-over' };
  }

  if (game.turn !== player) {
    return { ok: false, error: 'not-your-turn' };
  }

  if (!canKnock(game)) {
    return { ok: false, error: 'has-valid-card' };
  }

  return { ok: true, value: { ...game, turn: nextToPlay(game.hands, player) } };
};

/** Carries on for the next place, without the players who have finished. Somebody must still hold cards. */
export const playOn = ({ hands, table, winner }: WonGame): PlayingGame => ({
  status: 'playing',
  hands,
  table,
  turn: nextToPlay(hands, winner),
});
