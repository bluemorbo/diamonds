import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openGame, playToTheEnd, ROUND_OF_BOTS, scrollableDistance, turnOnHints } from './helpers';

// Browser toolbars are already taken off these heights.
const SCREENS = [
  ['small phone on its side', 568, 320],
  ['phone on its side', 667, 331],
  ['large phone on its side', 844, 340],
  ['small iPhone', 375, 553],
  ['folded foldable', 344, 780],
  ['folded foldable on its side', 830, 344],
  ['unfolded foldable', 673, 780],
  ['unfolded foldable on its side', 841, 610],
  ['small unfolded foldable on its side', 720, 512],
  ['tablet', 820, 1106],
  ['tablet on its side', 1106, 746],
  ['short desktop window', 1280, 500],
  ['desktop monitor', 1920, 970],
  ['large monitor', 2560, 1300],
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
    const hiddenHeight = () => howToPlay.evaluate((dialog) => dialog.scrollHeight - dialog.clientHeight);
    expect(await hiddenHeight()).toBe(0);
    await howToPlay.getByRole('button', { name: 'Next' }).click();
    expect(await hiddenHeight()).toBe(0);
    await howToPlay.getByRole('button', { name: 'Next' }).click();
    expect(await hiddenHeight()).toBe(0);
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

[
  [568, 320],
  [667, 331],
].forEach(([width = 0, height = 0]) => {
  test(`a full hand is easy to tap on a phone on its side (${width} by ${height})`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'One of each browser engine is enough');
    await page.setViewportSize({ width, height });
    await openGame(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();

    // Each card covers part of the one before it, so the part to tap is as wide as the gap between their left edges.
    const gaps = await page.locator('.hand button').evaluateAll((cards) =>
      cards.slice(1).map((card, index) => {
        const previous = cards[index]?.getBoundingClientRect().left ?? 0;

        return card.getBoundingClientRect().left - previous;
      }),
    );

    expect(gaps).toHaveLength(12);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(33);
  });
});

// The least that each screen should manage, so that small ones can be read and large ones aren't mostly empty.
[
  [375, 553, 28],
  [360, 560, 28],
  [820, 1106, 85],
  [1920, 970, 80],
  [2560, 1300, 105],
].forEach(([width = 0, height = 0, smallest = 0]) => {
  test(`cards on the table suit the size of the screen (${width} by ${height})`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'One of each browser engine is enough');
    await page.setViewportSize({ width, height });
    await openGame(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await page.clock.runFor(ROUND_OF_BOTS);

    // Cards change size on their way to the table, so this waits for one to land.
    const cardWidth = async () => (await page.locator('.table .card').first().boundingBox())?.width;
    await expect.poll(cardWidth).toBeGreaterThanOrEqual(smallest);
  });
});

test('Knock stays close to the hand on a large monitor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones are never this wide');
  await page.setViewportSize({ width: 2560, height: 1300 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const lastCard = await page.locator('.hand button').last().boundingBox();
  const knock = await page.getByRole('button', { name: 'Knock' }).boundingBox();
  const gap = (knock?.x ?? Infinity) - ((lastCard?.x ?? 0) + (lastCard?.width ?? 0));

  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(150);
});

test('buttons in a dialog stay in proportion to it on a large monitor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones are never this wide');
  await page.setViewportSize({ width: 2560, height: 1300 });
  await openGame(page);
  await page.getByRole('button', { name: 'How to play' }).click();

  const next = await page.getByRole('button', { name: 'Next' }).boundingBox();

  expect(next?.height).toBe(48);
});
