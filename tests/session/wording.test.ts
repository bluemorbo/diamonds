import { describe, expect, test } from 'vitest';
import { cardName, cardTip, knockTip, moveText, nextCardsText, rankLabel, runText } from '../../src/session/wording';
import { clubs, diamonds, gameWith, hearts, run, spades } from '../engine/testHelpers';

describe('card names', () => {
  test.each([
    [spades(1), 'Ace of Spades'],
    [hearts(10), '10 of Hearts'],
    [diamonds(11), 'Jack of Diamonds'],
    [clubs(12), 'Queen of Clubs'],
    [clubs(13), 'King of Clubs'],
  ])('are written in full', (card, name) => {
    expect(cardName(card)).toBe(name);
  });

  test.each([
    [1, 'A'],
    [2, '2'],
    [10, '10'],
    [11, 'J'],
    [12, 'Q'],
    [13, 'K'],
  ] as const)('are shortened on the card itself: %i is %s', (rank, label) => {
    expect(rankLabel(rank)).toBe(label);
  });
});

describe('describing a move', () => {
  test('says who played which card', () => {
    expect(moveText({ player: 'rusty', move: { type: 'play', card: hearts(8) } })).toBe('Rusty played the 8 of Hearts');
  });

  test('says who knocked', () => {
    expect(moveText({ player: 'vector', move: { type: 'knock' } })).toBe('Vector knocked');
  });

  test('calls the human "You"', () => {
    expect(moveText({ player: 'human', move: { type: 'knock' } })).toBe('You knocked');
  });
});

describe('describing a suit on the table', () => {
  test.each([
    ['nothing played', null, 'Clubs: not started'],
    ['one card', run(7, 7), 'Clubs: 7'],
    ['several cards', run(5, 11), 'Clubs: 5 to Jack'],
    ['every card', run(1, 13), 'Clubs: complete'],
  ])('with %s', (_, clubsRun, text) => {
    expect(runText('clubs', clubsRun)).toBe(text);
  });
});

describe('saying what a suit needs next', () => {
  test.each([
    ['nothing played', null, 'Next: 7 of Clubs'],
    ['both ends open', run(5, 10), 'Next: 4 or Jack of Clubs'],
    ['only the lower end open', run(3, 13), 'Next: 2 of Clubs'],
    ['only the upper end open', run(1, 12), 'Next: King of Clubs'],
    ['every card', run(1, 13), 'Every card has been played'],
  ])('with %s', (_, clubsRun, text) => {
    expect(nextCardsText('clubs', clubsRun)).toBe(text);
  });
});

describe('tooltips', () => {
  const game = gameWith({ hands: { human: [diamonds(8), spades(2)] } });
  const stuck = gameWith({ hands: { human: [spades(2)] } });
  const botsTurn = gameWith({ turn: 'cog' });

  test('say whether a card can be played', () => {
    expect(cardTip(game, diamonds(8), true)).toBe('Play the 8 of Diamonds');
    expect(cardTip(game, spades(2), true)).toBe("The 2 of Spades can't be played yet");
  });

  test("only name the card on a bot's turn", () => {
    expect(cardTip(botsTurn, clubs(13), true)).toBe('King of Clubs');
  });

  test('say whether the human can knock', () => {
    expect(knockTip(stuck, true)).toBe('End your turn without playing a card');
    expect(knockTip(game, true)).toBe('You can only knock when you have no card to play');
    expect(knockTip(botsTurn, true)).toBe('Wait for your turn');
  });
  test('give nothing away when hints are off', () => {
    expect(cardTip(game, diamonds(8), false)).toBe('8 of Diamonds');
    expect(cardTip(game, spades(2), false)).toBe('2 of Spades');
    expect(knockTip(stuck, false)).toBe(knockTip(game, false));
  });
});
