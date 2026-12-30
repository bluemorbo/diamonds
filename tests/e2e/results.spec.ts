import { expect, test } from '@playwright/test';
import type { Card, Rank } from '../../src/engine/cards';
import { DECK } from '../../src/engine/cards';
import type { Run } from '../../src/engine/game';
import type { ResultsSession } from '../../src/session/session';
import { openSavedGame, scrollableDistance } from './helpers';

const PLAYED_RANKS: readonly Rank[] = [6, 7, 8, 9];
const RUN: Run = { low: 6, high: 9 };

const unplayed = DECK.filter(({ rank }) => !PLAYED_RANKS.includes(rank));
const handFrom = (seat: number): readonly Card[] => unplayed.filter((_, index) => index % 3 === seat);

/** Cog wins with everyone else still holding 12 cards, which is far more than in a normal game. */
const manyLeftovers: ResultsSession = {
  screen: 'results',
  dialog: null,
  hints: false,
  fasterBots: false,
  sound: true,
  animations: true,
  seed: 1,
  lastMove: { player: 'cog', move: { type: 'play', card: { suit: 'clubs', rank: 9 } } },
  game: {
    status: 'won',
    winner: 'cog',
    table: { spades: RUN, hearts: RUN, clubs: RUN, diamonds: RUN },
    hands: { human: handFrom(0), rusty: handFrom(1), cog: [], vector: handFrom(2) },
  },
};

// Android and Linux don't have Palatino, and the font they use in its place has wider numbers. Georgia's are as wide.
const FONTS = [
  ['the usual font', '/* No change */'],
  ['a wide font', ':root { --serif: Georgia, serif !important; }'],
] as const;

FONTS.forEach(([name, css]) => {
  test(`a lot of leftover cards can all be read on the smallest phone, in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openSavedGame(page, manyLeftovers);
    await page.addStyleTag({ content: css });
    await expect(page.getByRole('heading', { name: 'Cog won' })).toBeVisible();

    const hiddenValues = await page.locator('.leftovers .card').evaluateAll((cards) =>
      cards
        .filter((card) => {
          const value = card.querySelector('.card-corner span');

          if (value === null) {
            return true;
          }

          const { left, right, top, height } = value.getBoundingClientRect();
          const ends = [left + 1, right - 1].map((x) => document.elementFromPoint(x, top + height / 2));

          return !ends.every((element) => card.contains(element));
        })
        .map((card) => card.parentElement?.getAttribute('aria-label')),
    );

    await expect(page.locator('.leftovers .card')).toHaveCount(36);
    expect(hiddenValues).toEqual([]);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});
