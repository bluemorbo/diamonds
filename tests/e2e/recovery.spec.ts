import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { flipSetting, heading, openGame, ROUND_OF_BOTS, scrollableDistance } from './helpers';

/** The game's random numbers use Math.imul, so this breaks the next bot's turn. */
const crash = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    Object.defineProperty(Math, 'imul', {
      value: () => {
        throw new Error('Broken on purpose');
      },
    });
  });
  await page.clock.runFor(ROUND_OF_BOTS);
};

test('after a crash, the broken game is gone but the settings are kept', async ({ page }) => {
  await openGame(page);
  await flipSetting(page, 'Sound');
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await expect(page.getByRole('status')).toBeVisible();

  await crash(page);

  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeFocused();

  await page.getByRole('button', { name: 'Start a new game' }).click();

  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('switch', { name: 'Sound' })).not.toBeChecked();
});

[
  [320, 568],
  [390, 664],
  [844, 340],
  [1280, 800],
].forEach(([width = 0, height = 0]) => {
  test(`the crash message sits together in the middle of the screen (${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openGame(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await crash(page);
    await expect(heading(page)).toHaveText('Something went wrong');

    const title = await heading(page).boundingBox();
    const restart = await page.getByRole('button', { name: 'Start a new game' }).boundingBox();

    if (title === null || restart === null) {
      throw new Error('The message is not on the screen');
    }

    const spaceAbove = title.y;
    const spaceBelow = height - (restart.y + restart.height);

    expect(Math.abs(spaceAbove - spaceBelow)).toBeLessThan(20);
    expect(Math.abs(restart.x + restart.width / 2 - width / 2)).toBeLessThan(2);
    expect(restart.y - (title.y + title.height)).toBeLessThan(110);
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});
