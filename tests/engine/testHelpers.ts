import type { Bot, Move } from '../../src/engine/bots';
import { chooseMove, viewFor } from '../../src/engine/bots';
import type { Card, Rank, Suit } from '../../src/engine/cards';
import type { Game, Hands, Player, PlayingGame, Run, Table } from '../../src/engine/game';
import { knock, play } from '../../src/engine/game';
import type { Seed } from '../../src/engine/random';
import type { Result } from '../../src/engine/result';

export const spades = (rank: Rank): Card => ({ suit: 'spades', rank });
export const hearts = (rank: Rank): Card => ({ suit: 'hearts', rank });
export const diamonds = (rank: Rank): Card => ({ suit: 'diamonds', rank });
export const clubs = (rank: Rank): Card => ({ suit: 'clubs', rank });

export const cardName = ({ suit, rank }: Card): string => `${rank} of ${suit}`;
export const cardNames = (cards: readonly Card[]): readonly string[] => cards.map((card) => cardName(card)).toSorted();

/** The numbers 0 to count - 1, used as a range of seeds. */
export const seeds = (count: number): readonly Seed[] => Array.from({ length: count }, (_, index) => index);

/** Freezes a value and everything inside it, so any attempt to mutate it throws. */
export const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    const inner: readonly unknown[] = Object.values(value);
    inner.forEach((item) => deepFreeze(item));
  }
  return Object.freeze(value);
};

export const run = (low: Rank, high: Rank): Run => ({ low, high });

export const tableWith = (runs: Partial<Table> = {}): Table =>
  deepFreeze({ spades: null, hearts: null, diamonds: null, clubs: null, ...runs });

/**
 * A game in progress. Players without a given hand hold the King of Clubs, so they haven't won.
 * These positions are simplified: they don't account for all 52 cards.
 */
export const gameWith = ({
  hands = {},
  table = tableWith({ diamonds: run(7, 7) }),
  turn = 'human',
}: Readonly<{ hands?: Partial<Hands>; table?: Table; turn?: Player }>): PlayingGame =>
  deepFreeze({
    status: 'playing',
    hands: { human: [clubs(13)], rusty: [clubs(13)], cog: [clubs(13)], vector: [clubs(13)], ...hands },
    table,
    turn,
  });

/** The value of a successful result. Fails the test if the result is an error. */
export const unwrap = <T, E>(result: Result<T, E>): T => {
  if (!result.ok) {
    throw new Error(`Expected success but got the error ${JSON.stringify(result.error)}`);
  }

  return result.value;
};

const RUN_SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export const cardsOnTable = (table: Table): readonly string[] =>
  RUN_SUITS.flatMap((suit) => {
    const suitRun = table[suit];

    if (suitRun === null) {
      return [];
    }

    const cardCount = suitRun.high - suitRun.low + 1;

    return Array.from({ length: cardCount }, (_, index) => `${suitRun.low + index} of ${suit}`);
  });

export const applyMove = (game: Game, player: Player, move: Move): Game => {
  if (move.type === 'play') {
    return unwrap(play(game, player, move.card));
  }

  return unwrap(knock(game, player));
};

/** Which bot's logic plays each seat, so bots can also play the human's hand. */
export type Lineup = Readonly<Record<Player, Bot>>;

/** Every state of a game played entirely by bots, from the deal to the last turn. */
export const playOut = (game: Game, seed: Seed, lineup: Lineup, maxTurns: number): readonly Game[] => {
  if (game.status === 'won' || maxTurns === 0) {
    return [game];
  }

  const { value: move, seed: nextSeed } = chooseMove(lineup[game.turn], viewFor(game, game.turn), seed);
  return [game, ...playOut(applyMove(game, game.turn, move), nextSeed, lineup, maxTurns - 1)];
};
