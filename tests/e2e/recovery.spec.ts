import { expect, test } from '@playwright/test';
import { flipSetting, openGame, ROUND_OF_BOTS } from './helpers';

test('after a crash, the broken game is gone but the settings are kept', async ({ page }) => {
  await openGame(page);
  await flipSetting(page, 'Sound');
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await expect(page.getByRole('status')).toBeVisible();

  // The game's random numbers use Math.imul, so this breaks the next bot's turn.
  await page.evaluate(() => {
    Object.defineProperty(Math, 'imul', {
      value: () => {
        throw new Error('Broken on purpose');
      },
    });
  });
  await page.clock.runFor(ROUND_OF_BOTS);

  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeFocused();

  await page.getByRole('button', { name: 'Start a new game' }).click();

  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('switch', { name: 'Sound' })).not.toBeChecked();
});
