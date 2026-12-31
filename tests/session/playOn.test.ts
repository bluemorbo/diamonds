import { describe, expect, test } from 'vitest';
import { finishingOrder } from '../../src/engine/finishingOrder';
import { PLAYERS } from '../../src/engine/game';
import { readSave, writeSave } from '../../src/session/save';
import type { ResultsSession, Session } from '../../src/session/session';
import { newSession, update } from '../../src/session/session';
import { diamonds, gameWith, run, seeds, tableWith } from '../engine/testHelpers';
import { act, playingWith, playThrough } from './testHelpers';

const FULL = run(1, 13);
const table = tableWith({ spades: FULL, hearts: FULL, clubs: FULL, diamonds: run(1, 7) });

/** Vector is about to win, and then Rusty is stuck until the human plays the 9 of Diamonds. */
const vectorsLastCard = playingWith({
  game: gameWith({
    table,
    hands: {
      human: [diamonds(9), diamonds(13)],
      rusty: [diamonds(10)],
      cog: [diamonds(11), diamonds(12)],
      vector: [diamonds(8)],
    },
    turn: 'vector',
  }),
});

const vectorWon = act(vectorsLastCard, { type: 'take-bot-turn', bot: 'vector' });
const PLAY_ON = { type: 'play-on' } as const;

const resultsOf = (session: Session): ResultsSession => {
  if (session.screen !== 'results') {
    throw new Error('The game did not reach the results');
  }

  return session;
};

describe('playing on after a bot wins', () => {
  test('carries on from the same table with the next player, keeping the settings', () => {
    expect(vectorWon).toMatchObject({ screen: 'results', finished: ['vector'] });
    expect(act(vectorWon, PLAY_ON)).toMatchObject({
      screen: 'playing',
      finished: ['vector'],
      hints: true,
      game: { status: 'playing', turn: 'human', table: { diamonds: { low: 1, high: 8 } } },
    });
  });

  test('does not stop when another bot finishes, and skips everyone who has', () => {
    const session = act(vectorWon, PLAY_ON, { type: 'play-card', card: diamonds(9) }, { type: 'take-bot-turn', bot: 'rusty' });

    expect(session).toMatchObject({ screen: 'playing', finished: ['vector', 'rusty'], game: { turn: 'cog' } });
    expect(act(session, { type: 'take-bot-turn', bot: 'cog' })).toMatchObject({ game: { turn: 'human' } });
  });

  test('ends with the human in fourth place when they are the last one holding cards', () => {
    const session = act(
      vectorWon,
      PLAY_ON,
      { type: 'play-card', card: diamonds(9) },
      { type: 'take-bot-turn', bot: 'rusty' },
      { type: 'take-bot-turn', bot: 'cog' },
      { type: 'knock' },
      { type: 'take-bot-turn', bot: 'cog' },
    );

    expect(session).toMatchObject({ screen: 'results', finished: ['vector', 'rusty', 'cog'] });
  });

  test('is only offered once, and only when a bot won', () => {
    const humanWon = act(playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }) }), {
      type: 'play-card',
      card: diamonds(8),
    });
    const refusal = { ok: false, error: 'not-available' };

    expect(update(humanWon, PLAY_ON)).toEqual(refusal);
    expect(update(newSession(1), PLAY_ON)).toEqual(refusal);
    expect(update(playingWith(), PLAY_ON)).toEqual(refusal);
    expect(update({ ...resultsOf(vectorWon), finished: ['cog', 'rusty', 'vector'] }, PLAY_ON)).toEqual(refusal);
  });

  test('always gives everyone a place, and can be saved at every point', () => {
    const lost = seeds(60)
      .map((seed) => resultsOf(playThrough(act(newSession(seed), { type: 'deal' })).at(-1) ?? newSession(seed)))
      .filter(({ game }) => game.winner !== 'human');

    expect(lost.length).toBeGreaterThan(20);
    lost.forEach((session) => {
      const played = playThrough(act(session, PLAY_ON));
      const { finished, game, seed } = resultsOf(played.at(-1) ?? session);
      const order = finishingOrder(finished, game, seed);

      expect(order[0]).toBe(session.game.winner);
      expect(order.toSorted()).toEqual(PLAYERS.toSorted());
      played.forEach((point) => {
        expect(readSave(writeSave(point))).toEqual({ ok: true, value: point });
      });
    });
  });
});

const saveWith = (session: Session | undefined, changes: object): string =>
  JSON.stringify({ version: 3, session: { ...session, ...changes } });

describe('saves', () => {
  const [lost] = seeds(20)
    .map((seed) => resultsOf(playThrough(act(newSession(seed), { type: 'deal' })).at(-1) ?? newSession(seed)))
    .filter(({ game }) => game.winner !== 'human');
  const winner = lost?.game.winner ?? 'cog';
  const others = PLAYERS.filter((player) => player !== winner);

  test('from before playing on was possible still open', () => {
    const playing = act(newSession(1), { type: 'deal' });

    expect(readSave(saveWith(lost, { finished: undefined }))).toEqual({ ok: true, value: lost });
    expect(readSave(saveWith(playing, { finished: undefined }))).toEqual({ ok: true, value: playing });
  });

  test.each([
    ['nobody finished', []],
    ['a stranger', ['bob']],
    ['someone who still has cards', [others[0], winner]],
    ['the same player twice', [winner, winner]],
  ])('are refused if the finishers make no sense: %s', (_, finished) => {
    expect(readSave(saveWith(lost, { finished }))).toEqual({ ok: false, error: 'damaged' });
  });
});
