import { describe, expect, test } from 'vitest';
import type { PlayingSession, Session } from '../../src/session/session';
import { countGame, EMPTY_TALLY, gamesPlayed, readTally, writeTally } from '../../src/session/tally';
import { diamonds, gameWith, run, spades, tableWith } from '../engine/testHelpers';
import { act, playingWith } from './testHelpers';

const humanAboutToWin = playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }) });

const vectorAboutToWin = playingWith({
  game: gameWith({ hands: { human: [diamonds(9)], vector: [diamonds(8)] }, turn: 'vector' }),
});

const vectorWon = act(vectorAboutToWin, { type: 'take-bot-turn', bot: 'vector' });

/** The human still has a card, and Rusty is about to be the third bot to finish. */
const humanAboutToComeFourth = playingWith({
  finished: ['vector', 'cog'],
  game: gameWith({
    table: tableWith({ spades: run(1, 13), hearts: run(1, 13), clubs: run(1, 13), diamonds: run(1, 7) }),
    hands: { human: [diamonds(9)], rusty: [diamonds(8)], cog: [], vector: [] },
    turn: 'rusty',
  }),
});

const playEight = (session: PlayingSession): Session => act(session, { type: 'play-card', card: diamonds(8) });

describe('counting a game', () => {
  test('counts a win as first', () => {
    expect(countGame(EMPTY_TALLY, humanAboutToWin, playEight(humanAboutToWin))).toEqual({ ...EMPTY_TALLY, first: 1 });
  });

  test('counts a loss as unfinished as soon as a bot wins', () => {
    expect(countGame(EMPTY_TALLY, vectorAboutToWin, vectorWon)).toEqual({ ...EMPTY_TALLY, unfinished: 1 });
  });

  test.each([
    ['second', ['vector']],
    ['third', ['vector', 'cog']],
  ] as const)('moves a loss to %s once the human has played on', (place, finished) => {
    const playingOn = { ...humanAboutToWin, finished };

    expect(countGame({ ...EMPTY_TALLY, unfinished: 3 }, playingOn, playEight(playingOn))).toEqual({
      ...EMPTY_TALLY,
      [place]: 1,
      unfinished: 2,
    });
  });

  test('moves a loss to fourth when every bot finishes first', () => {
    const over = act(humanAboutToComeFourth, { type: 'take-bot-turn', bot: 'rusty' });

    expect(countGame({ ...EMPTY_TALLY, unfinished: 1 }, humanAboutToComeFourth, over)).toEqual({ ...EMPTY_TALLY, fourth: 1 });
  });

  test('never goes below zero if the results were cleared while playing on', () => {
    const playingOn = { ...humanAboutToWin, finished: ['vector'] } as const;

    expect(countGame(EMPTY_TALLY, playingOn, playEight(playingOn))).toEqual({ ...EMPTY_TALLY, second: 1 });
  });

  test('ignores everything that does not end a game', () => {
    const game = playingWith({ game: gameWith({ hands: { human: [diamonds(8), spades(2)] } }) });
    const leaving = act(game, { type: 'ask-for-new-game' });

    expect(countGame(EMPTY_TALLY, game, playEight(game))).toEqual(EMPTY_TALLY);
    expect(countGame(EMPTY_TALLY, leaving, act(leaving, { type: 'confirm-new-game' }))).toEqual(EMPTY_TALLY);
    expect(countGame(EMPTY_TALLY, vectorWon, act(vectorWon, { type: 'play-on' }))).toEqual(EMPTY_TALLY);
    expect(countGame(EMPTY_TALLY, vectorWon, act(vectorWon, { type: 'open-settings' }))).toEqual(EMPTY_TALLY);
  });
});

test('every bar adds up to the games played', () => {
  expect(gamesPlayed({ first: 1, second: 2, third: 3, fourth: 4, unfinished: 5 })).toBe(15);
});

describe('saving the results', () => {
  test('gives back what was saved', () => {
    const tally = { first: 1, second: 2, third: 3, fourth: 4, unfinished: 5 };

    expect(readTally(writeTally(tally))).toEqual(tally);
  });

  test.each([
    ['not JSON', 'oops'],
    ['not a list of counts', '[]'],
    ['missing a count', '{"first":1}'],
    ['negative', '{"first":-1,"second":0,"third":0,"fourth":0,"unfinished":0}'],
    ['not whole', '{"first":1.5,"second":0,"third":0,"fourth":0,"unfinished":0}'],
    ['words', '{"first":"1","second":0,"third":0,"fourth":0,"unfinished":0}'],
  ])('refuses anything that is %s', (_, text) => {
    expect(readTally(text)).toBeNull();
  });
});
