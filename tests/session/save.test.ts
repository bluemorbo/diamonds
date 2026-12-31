import { describe, expect, test } from 'vitest';
import type { Card } from '../../src/engine/cards';
import { hasCard, isSameCard } from '../../src/engine/cards';
import { OPENING_CARD, PLAYERS, whoseTurn } from '../../src/engine/game';
import { readSave, readSettings, writeSave } from '../../src/session/save';
import type { Session } from '../../src/session/session';
import { newSession, NO_MOVES } from '../../src/session/session';
import { clubs, seeds } from '../engine/testHelpers';
import { act, playingWith, playThrough, playToResults } from './testHelpers';

const start = newSession(3);
const dealt = act(start, { type: 'deal' });
const midGame = playThrough(dealt)[20] ?? dealt;
const results = playToResults(dealt);

const damaged = { ok: false, error: 'damaged' };

/** A real save with some of its session replaced. */
const saveWith = (session: Session, changes: object): string =>
  JSON.stringify({ version: 3, session: { ...session, ...changes } });

const gameIn = (session: Session) => {
  if (session.screen === 'start') {
    throw new Error('There is no game on the start screen');
  }

  return session.game;
};

describe('saving', () => {
  test('brings back every point of a game exactly as it was', () => {
    seeds(20).forEach((seed) => {
      playThrough(act(newSession(seed), { type: 'deal' })).forEach((session) => {
        expect(readSave(writeSave(session))).toEqual({ ok: true, value: session });
      });
    });
  });

  test('keeps the settings', () => {
    const session = act(start, { type: 'set-hints', hints: true }, { type: 'set-faster-bots', fasterBots: true }, { type: 'set-sound', sound: false }, {
      type: 'set-animations',
      animations: false,
    });

    expect(readSave(writeSave(session))).toEqual({ ok: true, value: session });
  });

  test.each(['open-how-to-play', 'ask-for-new-game'] as const)('does not bring back a dialog opened by %s', (type) => {
    expect(readSave(writeSave(act(midGame, { type })))).toEqual({ ok: true, value: midGame });
  });
});

test('a save does not bring back a mistake', () => {
  const session = playingWith();

  expect(readSave(writeSave(act(session, { type: 'knock' })))).toMatchObject(readSave(writeSave(session)));
});

test('a save does not bring back a hint', () => {
  const offered = act(midGame, { type: 'set-hints', hints: false });
  const withHint = { ...offered, turnHint: 'shown' } as const;

  expect(readSave(writeSave({ ...offered, ...withHint }))).toEqual({ ok: true, value: offered });
});

test('games saved before hints could be offered still open', () => {
  expect(readSave(saveWith(midGame, { turnHint: undefined }))).toEqual({ ok: true, value: midGame });
});

test('games saved before the last card of each bot was remembered still open', () => {
  const opened = playThrough(dealt)[1] ?? dealt;
  const opening = { type: 'play', card: OPENING_CARD };
  const others = PLAYERS.filter((player) => player !== whoseTurn(gameIn(dealt)));
  const [knocker = 'cog'] = others;
  const older = saveWith(opened, { latestMoves: undefined, knocked: [knocker] });

  expect(readSave(older)).toEqual({
    ok: true,
    value: {
      ...opened,
      latestMoves: { ...NO_MOVES, [whoseTurn(gameIn(dealt)) ?? 'human']: opening, [knocker]: { type: 'knock' } },
    },
  });
});

describe('a save that cannot be used', () => {
  test.each([
    ['empty text', ''],
    ['cut short', writeSave(midGame).slice(0, 200)],
    ['null', 'null'],
    ['a number', '5'],
    ['a list', '[]'],
    ['no session', '{"version":3}'],
    ['an unknown screen', saveWith(midGame, { screen: 'shop' })],
    ['a missing setting', saveWith(start, { sound: undefined })],
    ['a missing animations setting', saveWith(start, { animations: undefined })],
    ['a missing hints setting', saveWith(start, { hints: undefined })],
    ['a setting of the wrong type', saveWith(start, { fasterBots: 'yes' })],
    ['a seed that is not a number', saveWith(start, { seed: null })],
    ['no game', saveWith(midGame, { game: undefined })],
    ['an unfinished game on the results screen', saveWith(results, { game: gameIn(midGame) })],
    ['a finished game on the game screen', saveWith(midGame, { game: gameIn(results) })],
    ['results without a last move', saveWith(results, { lastMove: null })],
    ['a last move by a stranger', saveWith(midGame, { lastMove: { player: 'bob', move: { type: 'knock' } } })],
    ['a last move that is not a move', saveWith(midGame, { lastMove: { player: 'cog', move: { type: 'fly' } } })],
    ['a last move with nothing in it', saveWith(midGame, { lastMove: { player: 'cog', move: null } })],
    ['a hint that makes no sense', saveWith(midGame, { turnHint: 'maybe' })],
    ['a player with no latest move', saveWith(midGame, { latestMoves: { ...NO_MOVES, cog: undefined } })],
    ['a latest move that is not a move', saveWith(midGame, { latestMoves: { ...NO_MOVES, cog: { type: 'fly' } } })],
    ['a latest card that is not on the table', saveWith(dealt, { latestMoves: { ...NO_MOVES, cog: { type: 'play', card: clubs(2) } } })],
    ['an older game with a knock by a stranger', saveWith(midGame, { latestMoves: undefined, knocked: ['bob'] })],
    ['results with no game', saveWith(results, { game: null })],
    ['results won by a stranger', saveWith(results, { game: { ...gameIn(results), winner: 'bob' } })],
    ['results with a missing hand', saveWith(results, { game: { ...gameIn(results), hands: {} } })],
    ['results with a missing table', saveWith(results, { game: { ...gameIn(results), table: {} } })],
  ])('is refused: %s', (_, text) => {
    expect(readSave(text)).toEqual(damaged);
  });

  const game = gameIn(dealt);

  test.each([
    ['a turn for a stranger', { ...game, turn: 'bob' }],
    ['a missing hand', { ...game, hands: { ...game.hands, cog: undefined } }],
    ['a card that does not exist', { ...game, hands: { ...game.hands, cog: [{ suit: 'stars', rank: 99 }] } }],
    ['a lost card', { ...game, hands: { ...game.hands, cog: game.hands.cog.slice(1) } }],
    ['a duplicated card', { ...game, hands: { ...game.hands, cog: [...game.hands.cog, ...game.hands.cog.slice(0, 1)] } }],
    ['a swapped card', { ...game, hands: { ...game.hands, cog: [...game.hands.cog.slice(1), ...game.hands.rusty.slice(0, 1)] } }],
    ['a missing suit', { ...game, table: { ...game.table, clubs: undefined } }],
    ['a run that misses out the 7', { ...game, table: { ...game.table, clubs: { low: 8, high: 9 } } }],
    ['a run that is back to front', { ...game, table: { ...game.table, clubs: { low: 9, high: 5 } } }],
  ])('is refused: %s', (_, changedGame) => {
    expect(readSave(saveWith(dealt, { game: changedGame }))).toEqual(damaged);
  });

  /** The same game, with one card taken from whoever holds it and put on the table alone. */
  const withOnlyOnTable = (card: Card) => {
    const handWithout = (player: (typeof PLAYERS)[number]) => game.hands[player].filter((other) => !isSameCard(other, card));

    return {
      ...game,
      hands: { human: handWithout('human'), rusty: handWithout('rusty'), cog: handWithout('cog'), vector: handWithout('vector') },
      table: { ...game.table, [card.suit]: { low: card.rank, high: card.rank } },
    };
  };

  test.each([6, 8] as const)('is refused if a suit was started with its %i instead of its 7', (rank) => {
    expect(readSave(saveWith(dealt, { game: withOnlyOnTable(clubs(7)) }))).toMatchObject({ ok: true });
    expect(readSave(saveWith(dealt, { game: withOnlyOnTable(clubs(rank)) }))).toEqual(damaged);
  });

  test('is refused if a card is missing from a finished game', () => {
    const { hands, table } = gameIn(results);
    const holder = PLAYERS.find((player) => hands[player].length > 1) ?? 'human';
    const lostCard = { ...hands, [holder]: hands[holder].slice(1) };

    expect(readSave(saveWith(results, { game: { ...gameIn(results), hands: lostCard, table } }))).toEqual(damaged);
  });

  test('is refused if the first turn is for someone without the 7 of Diamonds', () => {
    const turn = PLAYERS.find((player) => !hasCard(game.hands[player], OPENING_CARD));

    expect(readSave(saveWith(dealt, { game: { ...game, turn } }))).toEqual(damaged);
  });

  test('is refused if an unfinished game has a player with no cards', () => {
    const { hands, table } = gameIn(results);

    expect(readSave(saveWith(midGame, { game: { status: 'playing', hands, table, turn: 'human' } }))).toEqual(damaged);
  });

  test('is refused if the winner still has cards', () => {
    const { hands, table } = gameIn(midGame);
    const unearnedWin = { status: 'won', hands, table, winner: 'human' };

    expect(readSave(saveWith(results, { game: unearnedWin }))).toEqual(damaged);
  });

  test('is refused if it came from another version of the game', () => {
    expect(readSave(JSON.stringify({ version: 1, session: start }))).toEqual({ ok: false, error: 'outdated' });
  });
});

test('a card in a last move must exist', () => {
  const lastMove = { player: 'cog', move: { type: 'play', card: { suit: 'spades', rank: 0 } } };

  expect(readSave(saveWith(midGame, { lastMove }))).toEqual(damaged);
});

describe('the settings in a save', () => {
  const settings = { hints: true, fasterBots: true, sound: false, animations: false };

  test('can still be used when the game is from another version', () => {
    const text = JSON.stringify({ version: 1, session: { ...midGame, ...settings } });

    expect(readSave(text)).toEqual({ ok: false, error: 'outdated' });
    expect(readSettings(text)).toEqual(settings);
  });

  test('are used one by one, leaving out any that are missing or make no sense', () => {
    const session = { sound: false, animations: 'no', hints: null, volume: 11 };

    expect(readSettings(JSON.stringify({ version: 1, session }))).toEqual({ sound: false });
  });

  test.each([
    ['empty text', ''],
    ['null', 'null'],
    ['a list', '[]'],
    ['no session', '{"version":3}'],
  ])('are left out if there are none: %s', (_, text) => {
    expect(readSettings(text)).toEqual({});
  });
});
