import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openGame, playToTheEnd, ROUND_OF_BOTS, scrollableDistance, turnOnHints } from './helpers';

// Browser toolbars are already taken off these heights.
const SCREENS = [
  ['small phone on its side', 568, 320],
  ['phone on its side', 667, 331],
  ['large phone on its side', 844, 340],
  ['folded foldable', 344, 780],
  ['folded foldable on its side', 830, 344],
  ['unfolded foldable', 673, 780],
  ['unfolded foldable on its side', 841, 610],
  ['small unfolded foldable on its side', 720, 512],
  ['tablet', 820, 1106],
  ['tablet on its side', 1106, 746],
  ['short desktop window', 1280, 500],
] as const;

const NO_SCROLLING = { sideways: 0, downwards: 0 };

/** The cards in the hand whose value is covered by something else or off the screen. */
const unreadableCards = (page: Page): Promise<readonly (string | null)[]> =>
  page.locator('.hand button').evaluateAll((cards) =>
    cards
      .filter((card) => {
        const value = card.querySelector('.card-corner')?.getBoundingClientRect();

        if (value === undefined) {
          return true;
        }

        const middle = document.elementFromPoint(value.left + value.width / 2, value.top + value.height / 2);

        return !card.contains(middle);
      })
      .map((card) => card.getAttribute('aria-label')),
  );

/** How far the logo on the start screen is from the menu icon to its right. */
const gapBeforeMenu = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const logo = document.querySelector('.logo')?.getBoundingClientRect().right ?? Infinity;
    const icon = document.querySelector('.menu-button svg')?.getBoundingClientRect().left ?? 0;

    return icon - logo;
  });

SCREENS.forEach(([name, width, height]) => {
  test(`everything fits on a ${name} (${width} by ${height})`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'One of each browser engine is enough');
    await page.setViewportSize({ width, height });
    await openGame(page);
    expect(await scrollableDistance(page)).toEqual(NO_SCROLLING);
    expect(await gapBeforeMenu(page)).toBeGreaterThan(4);

    await page.getByRole('button', { name: 'How to play' }).click();
    const howToPlay = page.getByRole('dialog', { name: 'How to play' });
    expect(await howToPlay.evaluate((dialog) => dialog.scrollHeight - dialog.clientHeight)).toBe(0);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await settings.getByRole('button', { name: 'About faster bots' }).click();
    await settings.getByRole('heading', { name: 'Settings' }).click({ trial: true });
    expect(await settings.evaluate((dialog) => dialog.scrollHeight - dialog.clientHeight)).toBe(0);
    await page.keyboard.press('Escape');

    await turnOnHints(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await page.clock.runFor(ROUND_OF_BOTS);
    expect(await scrollableDistance(page)).toEqual(NO_SCROLLING);
    expect(await unreadableCards(page)).toEqual([]);

    await playToTheEnd(page, () => page.locator('.rail button:enabled').first().click());
    expect(await scrollableDistance(page)).toEqual(NO_SCROLLING);

    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible();
  });
});
