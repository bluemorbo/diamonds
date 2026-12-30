import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { heading, openGame, ROUND_OF_BOTS, scrollableDistance } from './helpers';

const status = (page: Page) => page.getByRole('status');

/** Tries each card, then Knock, until one is allowed. */
const guess = async (page: Page, position = 0): Promise<void> => {
  await page.locator('.rail button').nth(position).click();

  if (/^(Waiting|That's)/.test((await status(page).textContent()) ?? '')) {
    return;
  }

  await guess(page, position + 1);
};

const guessToTheEnd = async (page: Page): Promise<void> => {
  await page.clock.runFor(ROUND_OF_BOTS);

  if (/won/.test((await heading(page).textContent()) ?? '')) {
    return;
  }

  await guess(page);
  await guessToTheEnd(page);
};

test('a whole game can be played without hints', async ({ page }) => {
  test.slow();
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await guessToTheEnd(page);

  await expect(heading(page)).toHaveText(/won/);
});

test('a card that does not fit shakes every time it is tried, and nothing else moves', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(status(page)).toHaveText('Your turn');

  const heightOf = () => page.locator('.rail').evaluate((rail) => rail.getBoundingClientRect().height);
  const before = await heightOf();
  const card = page.locator('.hand button').first();
  const shakes = () =>
    card.evaluate((button) => button.getAnimations({ subtree: true }).filter((shake) => shake instanceof CSSAnimation).length);

  await card.click();
  await expect(status(page)).toHaveText("That card doesn't fit yet");
  expect(await shakes()).toBe(1);
  expect(await heightOf()).toBe(before);
  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

  await expect.poll(shakes).toBe(0);
  await card.click();
  expect(await shakes()).toBe(1);
});
