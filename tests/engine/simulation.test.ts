import { describe, expect, test } from 'vitest';
import type { Bot } from '../../src/engine/bots';
import { DECK } from '../../src/engine/cards';
import type { Game, WonGame } from '../../src/engine/game';
import { newGame, PLAYERS } from '../../src/engine/game';
import type { Lineup } from './testHelpers';
import { cardName, cardsOnTable, deepFreeze, playOut, seeds } from './testHelpers';

// At least one player in every round of four can always play, so 52 cards take at most 208 turns.
const MAX_TURNS = 208;

const STANDARD: Lineup = { human: 'rusty', rusty: 'rusty', cog: 'cog', vector: 'vector' };

const simulate = (lineup: Lineup, seed: number): readonly Game[] => {
  const deal = newGame(seed);
  return playOut(deepFreeze(deal.value), deal.seed, lineup, MAX_TURNS);
};

/** How the game finished. Fails the test if nobody won. */
const finalState = (states: readonly Game[]): WonGame => {
  const end = states.at(-1);

  if (end?.status !== 'won') {
    throw new Error(`Nobody won within ${MAX_TURNS} turns`);
  }

  return end;
};

const allCards = ({ hands, table }: Game): readonly string[] =>
  [...PLAYERS.flatMap((player) => hands[player].map((card) => cardName(card))), ...cardsOnTable(table)].toSorted();

const playGames = (): readonly (readonly Game[])[] => seeds(300).map((seed) => simulate(STANDARD, seed));

describe('bot-only games', () => {
  test('always finish with a winner who has no cards left', () => {
    playGames().forEach((states) => {
      const { hands, winner } = finalState(states);

      expect(hands[winner]).toEqual([]);
    });
  });

  test('never lose or duplicate a card', () => {
    const deck = DECK.map((card) => cardName(card)).toSorted();

    playGames().forEach((states) => {
      states.forEach((state) => {
        expect(allCards(state)).toEqual(deck);
      });
    });
  });

  test('play out the same way for the same seed', () => {
    expect(simulate(STANDARD, 3)).toEqual(simulate(STANDARD, 3));
  });
});

/** Two of each bot, sitting alternately. The seats swap every other game, so neither bot gains from its position. */
const lineupFor = (first: Bot, second: Bot, seed: number): Lineup => {
  if (seed % 2 === 0) {
    return { human: first, rusty: second, cog: first, vector: second };
  }

  return { human: second, rusty: first, cog: second, vector: first };
};

/** The share of games won by the first bot, with two of each bot at the table. */
const winShare = (first: Bot, second: Bot, games: number): number => {
  const wins = seeds(games).filter((seed) => {
    const lineup = lineupFor(first, second, seed);
    const { winner } = finalState(simulate(lineup, seed));

    return lineup[winner] === first;
  });

  return wins.length / games;
};

describe('difficulty', () => {
  test('Cog beats Rusty', () => {
    expect(winShare('cog', 'rusty', 2000)).toBeGreaterThan(0.6);
  });

  test('Vector beats Cog', () => {
    expect(winShare('vector', 'cog', 2000)).toBeGreaterThan(0.55);
  });
});
