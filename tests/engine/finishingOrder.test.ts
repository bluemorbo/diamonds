import { describe, expect, test } from 'vitest';
import { finishingOrder } from '../../src/engine/finishingOrder';
import type { Game, Hands, WonGame } from '../../src/engine/game';
import { newGame, PLAYERS } from '../../src/engine/game';
import { clubs, deepFreeze, diamonds, playOut, run, seeds, tableWith } from './testHelpers';

const FULL = run(1, 13);

/** The human has just won by playing the 8 of Diamonds, and every other suit is finished. */
const wonWith = (hands: Omit<Hands, 'human'>): WonGame =>
  deepFreeze({
    status: 'won',
    winner: 'human',
    hands: { human: [], ...hands },
    table: tableWith({ spades: FULL, hearts: FULL, clubs: FULL, diamonds: run(1, 8) }),
  });

const humanWins = (): readonly Readonly<{ game: WonGame; seed: number }>[] =>
  seeds(200).flatMap((seed) => {
    const deal = newGame(seed);
    const lineup = { human: 'vector', rusty: 'rusty', cog: 'cog', vector: 'vector' } as const;
    const end: Game | undefined = playOut(deal.value, deal.seed, lineup, 208).at(-1);

    if (end?.status !== 'won' || end.winner !== 'human') {
      return [];
    }

    return [{ game: deepFreeze(end), seed }];
  });

describe('the finishing order after the human wins', () => {
  test('is the order in which the bots run out of cards, with the last one holding cards at the end', () => {
    const game = wonWith({ rusty: [diamonds(9), diamonds(12)], cog: [diamonds(10)], vector: [diamonds(11), diamonds(13)] });

    expect(finishingOrder(['human'], game, 1)).toEqual(['human', 'cog', 'rusty', 'vector']);
  });

  test('starts with the player to the left of the winner, and lets bots knock', () => {
    const table = tableWith({ spades: FULL, hearts: FULL, clubs: run(1, 11), diamonds: run(1, 12) });
    const game: WonGame = {
      ...wonWith({ rusty: [clubs(13)], cog: [diamonds(13)], vector: [clubs(12)] }),
      table,
    };

    // Rusty has to knock, so Cog and then Vector finish first.
    expect(finishingOrder(['human'], game, 1)).toEqual(['human', 'cog', 'vector', 'rusty']);
  });

  test('keeps the places that were already decided', () => {
    const game: WonGame = {
      ...wonWith({ rusty: [diamonds(9), diamonds(11)], cog: [diamonds(10), diamonds(12), diamonds(13)], vector: [] }),
    };

    expect(finishingOrder(['vector', 'human'], game, 1)).toEqual(['vector', 'human', 'rusty', 'cog']);
  });

  test('includes everyone once in real games, and is always the same for the same game', () => {
    const games = humanWins();

    expect(games.length).toBeGreaterThan(20);
    games.forEach(({ game, seed }) => {
      const order = finishingOrder(['human'], game, seed);

      expect(order[0]).toBe('human');
      expect(order.toSorted()).toEqual(PLAYERS.toSorted());
      expect(finishingOrder(['human'], game, seed)).toEqual(order);
    });
  });
});
