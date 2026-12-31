import { describe, expect, test } from 'vitest';
import type { Player } from '../../src/engine/game';
import { PLAYERS } from '../../src/engine/game';
import type { Session } from '../../src/session/session';
import { isHinting, newSession, nextBotTurn, NO_MOVES, update } from '../../src/session/session';
import { CARD_TRAVEL_TIME, thinkingTime } from '../../src/session/thinkingTime';
import { diamonds, gameWith, seeds, spades } from '../engine/testHelpers';
import { act, playingWith, playToResults } from './testHelpers';

/** The human wins by playing their last card, the 8 of Diamonds. */
const results: Session = act(playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }) }), {
  type: 'play-card',
  card: diamonds(8),
});

const KNOCK = { type: 'knock' } as const;

const botsTurn = playingWith({ game: gameWith({ hands: { rusty: [diamonds(8), spades(2)] }, turn: 'rusty' }) });

describe('starting', () => {
  test('begins on the start screen, with hints and faster bots off, and sound and animations on', () => {
    expect(newSession(1)).toEqual({
      screen: 'start',
      dialog: null,
      hints: false,
      fasterBots: false,
      sound: true,
      animations: true,
      seed: 1,
    });
  });

  test('deals a new game', () => {
    const session = act(newSession(1), { type: 'deal' });

    expect(session).toMatchObject({ screen: 'playing', lastMove: null, dialog: null, game: { status: 'playing' } });
    expect(session.seed).not.toBe(1);
  });

  test('keeps the faster bots choice when dealing', () => {
    const session = act(newSession(1), { type: 'set-faster-bots', fasterBots: true }, { type: 'deal' });

    expect(session).toMatchObject({ screen: 'playing', fasterBots: true });
  });

  test('refuses to deal over a game in progress', () => {
    expect(update(playingWith(), { type: 'deal' })).toEqual({ ok: false, error: 'not-available' });
  });
});

describe("the human's turn", () => {
  test('plays a card and remembers it as the last move', () => {
    const session = act(playingWith(), { type: 'play-card', card: diamonds(8) });

    expect(session).toMatchObject({
      screen: 'playing',
      game: { turn: 'rusty', hands: { human: [spades(2)] } },
      lastMove: { player: 'human', move: { type: 'play', card: diamonds(8) } },
    });
  });

  test('knocks and remembers it as the last move', () => {
    const stuck = playingWith({ game: gameWith({ hands: { human: [spades(2)] } }) });

    expect(act(stuck, { type: 'knock' })).toMatchObject({
      game: { turn: 'rusty' },
      lastMove: { player: 'human', move: { type: 'knock' } },
    });
  });

  test('remembers a card that is not valid as a mistake, and stays on the same turn', () => {
    const move = { type: 'play', card: spades(2) } as const;
    const once = act(playingWith(), { type: 'play-card', card: spades(2) });

    expect(once).toEqual({ ...playingWith(), mistake: { move, attempt: 1 } });
    expect(act(once, { type: 'play-card', card: spades(2) })).toEqual({
      ...playingWith(),
      mistake: { move, attempt: 2 },
    });
  });

  test('remembers a knock when a card can be played as a mistake', () => {
    expect(act(playingWith(), { type: 'knock' })).toEqual({
      ...playingWith(),
      mistake: { move: { type: 'knock' }, attempt: 1 },
    });
  });

  test('forgets a mistake after the next valid move', () => {
    const session = act(playingWith(), { type: 'knock' }, { type: 'play-card', card: diamonds(8) });

    expect(session).toMatchObject({ screen: 'playing', mistake: null });
  });

  test('refuses a card the human does not hold', () => {
    expect(update(playingWith(), { type: 'play-card', card: diamonds(6) })).toEqual({
      ok: false,
      error: 'card-not-in-hand',
    });
  });

  test("refuses a card on a bot's turn, such as from a double click", () => {
    const session = act(playingWith(), { type: 'play-card', card: diamonds(8) });

    expect(update(session, { type: 'play-card', card: spades(2) })).toEqual({ ok: false, error: 'not-your-turn' });
  });

  test('refuses a card or a knock when no game is being played', () => {
    const refusal = { ok: false, error: 'not-available' };

    expect(update(newSession(1), { type: 'play-card', card: diamonds(7) })).toEqual(refusal);
    expect(update(results, { type: 'knock' })).toEqual(refusal);
  });
});

describe("a bot's turn", () => {
  test('is announced with how long the bot will think', () => {
    expect(nextBotTurn(botsTurn)).toEqual({ bot: 'rusty', delay: thinkingTime('rusty', false, botsTurn.seed).value });
  });

  test('starts once the last card has landed, or straight away after a knock', () => {
    const { value: thinking } = thinkingTime('rusty', false, botsTurn.seed);
    const afterCard = { ...botsTurn, lastMove: { player: 'human', move: { type: 'play', card: diamonds(9) } } } as const;
    const afterKnock = { ...botsTurn, lastMove: { player: 'human', move: { type: 'knock' } } } as const;

    expect(nextBotTurn(afterCard)?.delay).toBe(CARD_TRAVEL_TIME + thinking);
    expect(nextBotTurn(afterKnock)?.delay).toBe(thinking);
  });

  test('is quicker with faster bots', () => {
    const vectorsTurn = playingWith({ game: gameWith({ turn: 'vector' }), fasterBots: true });

    expect(nextBotTurn(vectorsTurn)?.delay).toBeLessThanOrEqual(625);
  });

  test("is not due on the human's turn, or when no game is being played", () => {
    expect(nextBotTurn(playingWith())).toBeNull();
    expect(nextBotTurn(newSession(1))).toBeNull();
    expect(nextBotTurn(results)).toBeNull();
  });

  test('plays a card and moves on to the next player', () => {
    const session = act(botsTurn, { type: 'take-bot-turn', bot: 'rusty' });

    expect(session).toMatchObject({
      game: { turn: 'cog', hands: { rusty: [spades(2)] } },
      lastMove: { player: 'rusty', move: { type: 'play', card: diamonds(8) } },
    });
    expect(session.seed).not.toBe(botsTurn.seed);
  });

  test('knocks when the bot has no valid card', () => {
    const stuck = playingWith({ game: gameWith({ turn: 'cog' }) });

    expect(act(stuck, { type: 'take-bot-turn', bot: 'cog' })).toMatchObject({
      game: { turn: 'vector' },
      lastMove: { player: 'cog', move: { type: 'knock' } },
    });
  });

  test('is refused if the same bot is told to play twice', () => {
    const session = act(botsTurn, { type: 'take-bot-turn', bot: 'rusty' });

    expect(update(session, { type: 'take-bot-turn', bot: 'rusty' })).toEqual({ ok: false, error: 'not-your-turn' });
  });

  test('shows the results when a bot wins', () => {
    const lastCard = playingWith({ game: gameWith({ hands: { rusty: [diamonds(8)] }, turn: 'rusty' }) });

    expect(act(lastCard, { type: 'take-bot-turn', bot: 'rusty' })).toMatchObject({
      screen: 'results',
      game: { status: 'won', winner: 'rusty' },
      lastMove: { player: 'rusty' },
    });
  });
});

describe('how to play', () => {
  test.each([
    ['start', newSession(1)],
    ['game', botsTurn],
    ['results', results],
  ])('opens from the %s screen, and closing it changes nothing else', (_, session) => {
    const open = act(session, { type: 'open-how-to-play' });

    expect(open).toEqual({ ...session, dialog: 'how-to-play' });
    expect(act(open, { type: 'close-dialog' })).toEqual(session);
  });

  test('stops the bots while it is open, then lets them carry on', () => {
    const open = act(botsTurn, { type: 'open-how-to-play' });

    expect(nextBotTurn(open)).toBeNull();
    expect(update(open, { type: 'take-bot-turn', bot: 'rusty' })).toEqual({ ok: false, error: 'paused' });
    expect(nextBotTurn(act(open, { type: 'close-dialog' }))).toEqual(nextBotTurn(botsTurn));
  });

  test('stops the human from playing or knocking while it is open', () => {
    const open = act(playingWith(), { type: 'open-how-to-play' });
    const refusal = { ok: false, error: 'paused' };

    expect(update(open, { type: 'play-card', card: diamonds(8) })).toEqual(refusal);
    expect(update(open, { type: 'knock' })).toEqual(refusal);
  });
});

describe('abandoning a game', () => {
  test('asks first, and pauses the game while it waits', () => {
    const asking = act(botsTurn, { type: 'ask-for-new-game' });

    expect(asking).toEqual({ ...botsTurn, dialog: 'confirm-new-game' });
    expect(nextBotTurn(asking)).toBeNull();
  });

  test('carries on with the same game if the player changes their mind', () => {
    expect(act(botsTurn, { type: 'ask-for-new-game' }, { type: 'close-dialog' })).toEqual(botsTurn);
  });

  test('returns to the start screen once confirmed, keeping the settings', () => {
    const session = act(
      playingWith({ fasterBots: true, sound: false, animations: false, seed: 9 }),
      { type: 'ask-for-new-game' },
      { type: 'confirm-new-game' },
    );

    expect(session).toEqual({
      screen: 'start',
      dialog: null,
      hints: true,
      fasterBots: true,
      sound: false,
      animations: false,
      seed: 9,
    });
  });

  test('is refused without asking first', () => {
    expect(update(playingWith(), { type: 'confirm-new-game' })).toEqual({ ok: false, error: 'not-available' });
  });

  test('does not need asking about when there is no game in progress', () => {
    const refusal = { ok: false, error: 'not-available' };

    expect(update(newSession(1), { type: 'ask-for-new-game' })).toEqual(refusal);
    expect(update(results, { type: 'ask-for-new-game' })).toEqual(refusal);
  });
});

describe('results', () => {
  test('are shown when the human wins', () => {
    expect(results).toMatchObject({
      screen: 'results',
      game: { status: 'won', winner: 'human' },
      lastMove: { player: 'human', move: { type: 'play', card: diamonds(8) } },
    });
  });

  test('lead straight into another game, with a new choice of bot speed', () => {
    const session = act(results, { type: 'set-faster-bots', fasterBots: true }, { type: 'deal' });

    expect(session).toMatchObject({ screen: 'playing', fasterBots: true, lastMove: null });
  });
});

describe('remembering knocks', () => {
  const vectorKnocked = act(playingWith({ game: gameWith({ hands: { human: [diamonds(8), spades(2)] }, turn: 'vector' }) }), {
    type: 'take-bot-turn',
    bot: 'vector',
  });

  test('lasts while the other players take their turns', () => {
    const session = act(vectorKnocked, { type: 'play-card', card: diamonds(8) }, { type: 'take-bot-turn', bot: 'rusty' });

    expect(session).toMatchObject({
      latestMoves: { human: { type: 'play', card: diamonds(8) }, rusty: KNOCK, cog: null, vector: KNOCK },
    });
  });

  test('is replaced when that player plays a card', () => {
    const session = act(
      playingWith({
        game: gameWith({ hands: { vector: [diamonds(8), spades(9)] }, turn: 'vector' }),
        latestMoves: { ...NO_MOVES, vector: KNOCK, cog: KNOCK },
      }),
      { type: 'take-bot-turn', bot: 'vector' },
    );

    expect(session).toMatchObject({
      latestMoves: { human: null, rusty: null, cog: KNOCK, vector: { type: 'play', card: diamonds(8) } },
    });
  });

  test('does not carry over to the next game', () => {
    const lastCard = playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }), latestMoves: { ...NO_MOVES, cog: KNOCK } });

    expect(act(lastCard, { type: 'play-card', card: diamonds(8) }, { type: 'deal' })).toMatchObject({ latestMoves: NO_MOVES });
  });
});

describe('sound', () => {
  test.each([
    ['start', newSession(1)],
    ['game', playingWith()],
    ['results', results],
  ])('can be turned off from the %s screen', (_, session) => {
    const muted = act(session, { type: 'set-sound', sound: false });

    expect(muted).toEqual({ ...session, sound: false });
  });

  test('stays off when a new game is dealt', () => {
    expect(act(newSession(1), { type: 'set-sound', sound: false }, { type: 'deal' })).toHaveProperty('sound', false);
  });

  test('stays off when a game ends', () => {
    const lastCard = playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }), sound: false });

    expect(act(lastCard, { type: 'play-card', card: diamonds(8) })).toHaveProperty('sound', false);
  });
});

describe('animations', () => {
  test.each([
    ['start', newSession(1)],
    ['game', playingWith()],
    ['results', results],
  ])('can be turned off from the %s screen', (_, session) => {
    const still = act(session, { type: 'set-animations', animations: false });

    expect(still).toEqual({ ...session, animations: false });
  });

  test('stays off when a new game is dealt', () => {
    expect(act(newSession(1), { type: 'set-animations', animations: false }, { type: 'deal' })).toHaveProperty('animations', false);
  });

  test('stays off when a game ends', () => {
    const lastCard = playingWith({ game: gameWith({ hands: { human: [diamonds(8)] } }), animations: false });

    expect(act(lastCard, { type: 'play-card', card: diamonds(8) })).toHaveProperty('animations', false);
  });
});

describe('settings', () => {
  test.each([
    ['start', newSession(1)],
    ['game', playingWith()],
    ['results', results],
  ])('can be opened from the %s screen and closed again', (_, session) => {
    const opened = act(session, { type: 'open-settings' });

    expect(opened).toEqual({ ...session, dialog: 'settings' });
    expect(act(opened, { type: 'close-dialog' })).toEqual(session);
  });

  test('pause the game', () => {
    expect(nextBotTurn(act(botsTurn, { type: 'open-settings' }))).toBeNull();
  });

  test('can make the bots faster partway through a game', () => {
    const faster = act(
      botsTurn,
      { type: 'open-settings' },
      { type: 'set-faster-bots', fasterBots: true },
      { type: 'close-dialog' },
    );

    expect(faster).toEqual({ ...botsTurn, fasterBots: true });
  });
});

const winnerOf = (session: Session): Player => {
  if (session.screen !== 'results') {
    throw new Error('The game did not reach the results');
  }

  return session.game.winner;
};

describe('whole games', () => {
  const finished = seeds(100).map((seed) => playToResults(act(newSession(seed), { type: 'deal' })));

  test('always reach the results', () => {
    expect(finished.every(({ screen }) => screen === 'results')).toBe(true);
  });

  test('can be won by any player', () => {
    const winners = new Set(finished.map((session) => winnerOf(session)));

    expect(winners).toEqual(new Set(PLAYERS));
  });

  test('deal different cards when played one after another', () => {
    const first = act(newSession(1), { type: 'deal' });
    const second = act(playToResults(first), { type: 'deal' });

    expect(second.screen).toBe('playing');
    expect({ ...second, seed: 0 }).not.toEqual({ ...first, seed: 0 });
  });
});

test('a new session can start with settings kept from before', () => {
  expect(newSession(1, { sound: false })).toEqual({ ...newSession(1), sound: false });
});

describe('offering a hint', () => {
  const withoutHints = playingWith({ hints: false });
  const wrongCard = { type: 'play-card', card: spades(2) } as const;
  const refusal = { ok: false, error: 'not-available' };

  test('happens when the player has taken a long time, and shows once they accept', () => {
    const offered = act(withoutHints, { type: 'offer-hint' });

    expect(offered).toEqual({ ...withoutHints, turnHint: 'offered' });
    expect(isHinting(offered)).toBe(false);

    const shown = act(offered, { type: 'show-hint' });

    expect(shown).toEqual({ ...withoutHints, turnHint: 'shown' });
    expect(isHinting(shown)).toBe(true);
  });

  test('happens straight after the second wrong move of a turn, but not the first', () => {
    const once = act(withoutHints, wrongCard);
    const twice = act(once, { type: 'knock' });

    expect(once).toMatchObject({ turnHint: 'none' });
    expect(twice).toMatchObject({ turnHint: 'offered', mistake: { attempt: 2 } });
  });

  test('stays offered after more wrong moves, which are forgotten when it is accepted', () => {
    const offered = act(withoutHints, { type: 'offer-hint' }, wrongCard);

    expect(offered).toMatchObject({ turnHint: 'offered', mistake: { attempt: 1 } });
    expect(act(offered, { type: 'show-hint' })).toMatchObject({ turnHint: 'shown', mistake: null });
  });

  test.each(['offered', 'shown'] as const)('lasts for one turn when it is %s', (turnHint) => {
    const session = act(playingWith({ hints: false, turnHint }), { type: 'play-card', card: diamonds(8) });

    expect(session).toMatchObject({ screen: 'playing', turnHint: 'none', hints: false });
  });

  test('is refused when hints are always on', () => {
    expect(update(playingWith(), { type: 'offer-hint' })).toEqual(refusal);
    expect(act(playingWith(), wrongCard, wrongCard)).toMatchObject({ turnHint: 'none' });
  });

  test("is refused on a bot's turn, when no game is being played, or twice in one turn", () => {
    expect(update({ ...botsTurn, hints: false }, { type: 'offer-hint' })).toEqual(refusal);
    expect(update(newSession(1), { type: 'offer-hint' })).toEqual(refusal);
    expect(update(playingWith({ hints: false, turnHint: 'shown' }), { type: 'offer-hint' })).toEqual(refusal);
  });

  test('has to come before showing one', () => {
    expect(update(withoutHints, { type: 'show-hint' })).toEqual(refusal);
    expect(update(newSession(1), { type: 'show-hint' })).toEqual(refusal);
  });
});
