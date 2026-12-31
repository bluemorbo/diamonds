import type { Card } from './cards';
import { hasCard, RANKS } from './cards';
import type { Game, KnockError, Player, PlayError, Table } from './game';
import { isValidCard, knock, play } from './game';
import type { Random, Seed } from './random';
import { randomInt } from './random';
import type { Result } from './result';

export const BOTS = ['rusty', 'cog', 'vector'] as const;
export type Bot = (typeof BOTS)[number];

export type Move = Readonly<{ type: 'play'; card: Card }> | Readonly<{ type: 'knock' }>;

export const applyMove = (game: Game, player: Player, move: Move): Result<Game, PlayError | KnockError> => {
  if (move.type === 'play') {
    return play(game, player, move.card);
  }

  return knock(game, player);
};

/** Everything a bot is allowed to know when choosing a move. */
export type BotView = Readonly<{
  hand: readonly Card[];
  table: Table;
}>;

export const viewFor = ({ hands, table }: Game, player: Player): BotView => ({
  hand: hands[player],
  table,
});

type Score = (hand: readonly Card[], card: Card) => number;

const OPPONENT_CARD_COST = 0.25;

/** The cards a play leads towards: down to the Ace below 7, up to the King above 7, and both ways for a 7. */
const cardsFurtherAlong = ({ suit, rank }: Card): readonly Card[] => {
  const cardsBelow = RANKS.filter((other) => other < rank).map((other) => ({ suit, rank: other }));
  const cardsAbove = RANKS.filter((other) => other > rank).map((other) => ({ suit, rank: other }));

  if (rank < 7) {
    return cardsBelow;
  }

  if (rank > 7) {
    return cardsAbove;
  }

  return [...cardsBelow, ...cardsAbove];
};

/** Every card scores the same, so Rusty always has a tie and chooses at random. */
const rustyScore: Score = () => 0;

/** Counts Cog's own cards further along the run. */
const cogScore: Score = (hand, card) => {
  const ownCards = cardsFurtherAlong(card).filter((other) => hasCard(hand, other));

  return ownCards.length;
};

/** Counts Vector's own cards further along the run, then takes off a little for each opponent's card. */
export const vectorScore: Score = (hand, card) => {
  const cards = cardsFurtherAlong(card);
  const ownCards = cards.filter((other) => hasCard(hand, other));
  const opponentCards = cards.filter((other) => !hasCard(hand, other));

  return ownCards.length - opponentCards.length * OPPONENT_CARD_COST;
};

const SCORES: Readonly<Record<Bot, Score>> = { rusty: rustyScore, cog: cogScore, vector: vectorScore };

/** Plays the valid card with the highest score, breaking ties at random, or knocks if there isn't one. */
export const chooseMove = (bot: Bot, { hand, table }: BotView, seed: Seed): Random<Move> => {
  const valid = hand.filter((card) => isValidCard(table, card));

  if (valid.length === 0) {
    return { value: { type: 'knock' }, seed };
  }

  const scoreCard = SCORES[bot];
  const scoredCards = valid.map((card) => ({ card, score: scoreCard(hand, card) }));
  const highestScore = Math.max(...scoredCards.map(({ score }) => score));
  const bestCards = scoredCards.filter(({ score }) => score === highestScore);

  const { value: index, seed: nextSeed } = randomInt(seed, bestCards.length);
  const choice = bestCards[index];

  if (choice === undefined) {
    throw new Error(`No card at position ${index} of ${bestCards.length}`);
  }

  return { value: { type: 'play', card: choice.card }, seed: nextSeed };
};
