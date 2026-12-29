import { describe, expect, test } from 'vitest';
import { DECK } from '../../src/engine/cards';
import type { Game } from '../../src/engine/game';
import { canKnock, knock, newGame, play, PLAYERS, validCards } from '../../src/engine/game';
import {
  cardNames,
  clubs,
  deepFreeze,
  diamonds,
  gameWith,
  hearts,
  run,
  seeds,
  spades,
  tableWith,
  unwrap,
} from './testHelpers';

const wonGame: Game = deepFreeze({
  status: 'won',
  winner: 'cog',
  hands: { human: [spades(7)], rusty: [spades(2)], cog: [], vector: [spades(3)] },
  table: tableWith({ diamonds: run(7, 7) }),
});

describe('players', () => {
  test('sit clockwise as the human, Rusty, Cog, then Vector', () => {
    expect(PLAYERS).toEqual(['human', 'rusty', 'cog', 'vector']);
  });
});

describe('starting a game', () => {
  test('deals 13 cards to each player', () => {
    const { hands } = newGame(1).value;

    PLAYERS.forEach((player) => {
      expect(hands[player]).toHaveLength(13);
    });
  });

  test('deals every card in the deck exactly once', () => {
    const { hands } = newGame(1).value;

    expect(cardNames(PLAYERS.flatMap((player) => hands[player]))).toEqual(cardNames(DECK));
  });

  test('starts with nothing on the table', () => {
    expect(newGame(1).value.table).toEqual({ spades: null, hearts: null, diamonds: null, clubs: null });
  });

  test('gives the first turn to whoever holds the 7 of Diamonds', () => {
    seeds(50).forEach((seed) => {
      const { hands, turn } = newGame(seed).value;
      expect(hands[turn]).toContainEqual(diamonds(7));
    });
  });

  test('lets every player go first in some games', () => {
    const starters = new Set(seeds(100).map((seed) => newGame(seed).value.turn));

    expect(starters.size).toBe(4);
  });

  test('deals the same game for the same seed', () => {
    expect(newGame(5)).toEqual(newGame(5));
  });

  test('deals different games for different seeds', () => {
    expect(newGame(5).value).not.toEqual(newGame(6).value);
  });

  test('gives a different seed for the next use', () => {
    expect(newGame(5).seed).not.toBe(5);
  });
});

describe('valid cards', () => {
  test('are only the 7 of Diamonds on the first turn, even with another 7 in hand', () => {
    const game = gameWith({ hands: { human: [spades(7), diamonds(7), diamonds(8)] }, table: tableWith() });

    expect(validCards(game)).toEqual([diamonds(7)]);
  });

  test('include a 7 of any suit after the first turn', () => {
    const game = gameWith({ hands: { human: [spades(7), hearts(7), clubs(7)] } });

    expect(validCards(game)).toEqual([spades(7), hearts(7), clubs(7)]);
  });

  test('include the cards one below and one above a run', () => {
    const game = gameWith({
      hands: { human: [spades(3), spades(4), spades(10), spades(11)] },
      table: tableWith({ diamonds: run(7, 7), spades: run(5, 9) }),
    });

    expect(validCards(game)).toEqual([spades(4), spades(10)]);
  });

  test('do not include a card next to a run in another suit', () => {
    const game = gameWith({ hands: { human: [hearts(6), hearts(8), spades(6), clubs(8)] } });

    expect(validCards(game)).toEqual([]);
  });

  test('include the Ace after the 2', () => {
    const game = gameWith({ hands: { human: [diamonds(1)] }, table: tableWith({ diamonds: run(2, 7) }) });

    expect(validCards(game)).toEqual([diamonds(1)]);
  });

  test('include the King after the Queen', () => {
    const game = gameWith({ hands: { human: [diamonds(13)] }, table: tableWith({ diamonds: run(7, 12) }) });

    expect(validCards(game)).toEqual([diamonds(13)]);
  });

  test('do not include the Ace after the King, because Aces are low', () => {
    const game = gameWith({ hands: { human: [diamonds(1)] }, table: tableWith({ diamonds: run(7, 13) }) });

    expect(validCards(game)).toEqual([]);
  });

  test('do not include the King after the Ace, because runs do not wrap', () => {
    const game = gameWith({ hands: { human: [diamonds(13)] }, table: tableWith({ diamonds: run(1, 7) }) });

    expect(validCards(game)).toEqual([]);
  });

  test('are for the player whose turn it is', () => {
    const game = gameWith({ hands: { human: [diamonds(6)], cog: [diamonds(8)] }, turn: 'cog' });

    expect(validCards(game)).toEqual([diamonds(8)]);
  });

  test('are empty once the game is won', () => {
    expect(validCards(wonGame)).toEqual([]);
  });
});

describe('playing a card', () => {
  test('moves the card from the hand to the table', () => {
    const game = gameWith({ hands: { human: [diamonds(8), spades(2)] } });

    const next = unwrap(play(game, 'human', diamonds(8)));

    expect(next.hands.human).toEqual([spades(2)]);
    expect(next.table).toEqual(tableWith({ diamonds: run(7, 8) }));
  });

  test('extends a run downwards', () => {
    const game = gameWith({ hands: { human: [diamonds(6), spades(2)] } });

    expect(unwrap(play(game, 'human', diamonds(6))).table.diamonds).toEqual(run(6, 7));
  });

  test('starts a new run with a 7', () => {
    const game = gameWith({ hands: { human: [spades(7), spades(2)] } });

    const next = unwrap(play(game, 'human', spades(7)));

    expect(next.table).toEqual(tableWith({ diamonds: run(7, 7), spades: run(7, 7) }));
  });

  test("leaves the other players' hands alone", () => {
    const game = gameWith({ hands: { human: [diamonds(8), spades(2)], rusty: [hearts(3)] } });

    const { human: _, ...others } = unwrap(play(game, 'human', diamonds(8))).hands;

    expect(others).toEqual({ rusty: [hearts(3)], cog: [clubs(13)], vector: [clubs(13)] });
  });

  test('does not change the original game', () => {
    const game = gameWith({ hands: { human: [diamonds(8), spades(2)] } });
    const before = structuredClone(game);

    play(game, 'human', diamonds(8));

    expect(game).toEqual(before);
  });

  test.each([
    ['human', 'rusty'],
    ['rusty', 'cog'],
    ['cog', 'vector'],
    ['vector', 'human'],
  ] as const)('passes the turn from %s to %s', (player, nextPlayer) => {
    const game = gameWith({ hands: { [player]: [diamonds(8), spades(2)] }, turn: player });

    expect(unwrap(play(game, player, diamonds(8)))).toMatchObject({ status: 'playing', turn: nextPlayer });
  });

  test("is refused when it is not the player's turn", () => {
    const game = gameWith({ hands: { cog: [diamonds(8)] }, turn: 'human' });

    expect(play(game, 'cog', diamonds(8))).toEqual({ ok: false, error: 'not-your-turn' });
  });

  test('is refused when the player does not hold the card', () => {
    const game = gameWith({ hands: { human: [spades(2)] } });

    expect(play(game, 'human', diamonds(8))).toEqual({ ok: false, error: 'card-not-in-hand' });
  });

  test('is refused when the card is not valid', () => {
    const game = gameWith({ hands: { human: [diamonds(9)] } });

    expect(play(game, 'human', diamonds(9))).toEqual({ ok: false, error: 'card-not-valid' });
  });

  test('is refused for any other 7 on the first turn', () => {
    const game = gameWith({ hands: { human: [spades(7), diamonds(7)] }, table: tableWith() });

    expect(play(game, 'human', spades(7))).toEqual({ ok: false, error: 'card-not-valid' });
  });

  test('is refused once the game is won', () => {
    expect(play(wonGame, 'human', spades(7))).toEqual({ ok: false, error: 'game-over' });
  });
});

describe('knocking', () => {
  test('is allowed when the player has no valid card', () => {
    expect(canKnock(gameWith({ hands: { human: [spades(2)] } }))).toBe(true);
  });

  test('is not allowed when the player has a valid card', () => {
    expect(canKnock(gameWith({ hands: { human: [spades(2), diamonds(8)] } }))).toBe(false);
  });

  test('is not allowed once the game is won', () => {
    expect(canKnock(wonGame)).toBe(false);
  });

  test('passes the turn and changes nothing else', () => {
    const game = gameWith({ hands: { human: [spades(2)] } });

    expect(unwrap(knock(game, 'human'))).toEqual({ ...game, turn: 'rusty' });
  });

  test('passes the turn from Vector back to the human', () => {
    const game = gameWith({ turn: 'vector' });

    expect(unwrap(knock(game, 'vector'))).toMatchObject({ turn: 'human' });
  });

  test('is refused when the player has a valid card', () => {
    const game = gameWith({ hands: { human: [spades(2), diamonds(8)] } });

    expect(knock(game, 'human')).toEqual({ ok: false, error: 'has-valid-card' });
  });

  test('is refused on the first turn, because the 7 of Diamonds must be played', () => {
    const game = newGame(1).value;

    expect(knock(game, game.turn)).toEqual({ ok: false, error: 'has-valid-card' });
  });

  test("is refused when it is not the player's turn", () => {
    expect(knock(gameWith({ turn: 'human' }), 'cog')).toEqual({ ok: false, error: 'not-your-turn' });
  });

  test('is refused once the game is won', () => {
    expect(knock(wonGame, 'human')).toEqual({ ok: false, error: 'game-over' });
  });
});

describe('winning', () => {
  test.each(PLAYERS)('ends the game as soon as %s plays their last card', (player) => {
    const game = gameWith({ hands: { [player]: [diamonds(8)] }, turn: player });

    expect(unwrap(play(game, player, diamonds(8)))).toEqual({
      status: 'won',
      winner: player,
      hands: { ...game.hands, [player]: [] },
      table: tableWith({ diamonds: run(7, 8) }),
    });
  });

  test('does not happen while the player still has a card', () => {
    const game = gameWith({ hands: { human: [diamonds(8), diamonds(9)] } });

    expect(unwrap(play(game, 'human', diamonds(8))).status).toBe('playing');
  });
});
