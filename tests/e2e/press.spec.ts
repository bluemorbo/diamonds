import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openGame, ROUND_OF_BOTS } from './helpers';

/** The page, and any menu or dialog that is open, if there is more inside than fits. */
const overflowing = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('html, .menu, .dialog'))
      .filter(
        ({ scrollWidth, clientWidth, scrollHeight, clientHeight }) =>
          scrollWidth > clientWidth || scrollHeight > clientHeight,
      )
      .map(({ tagName, className }) => `${tagName} ${className}`),
  );

/** Holds down each button in turn, then lets go somewhere else, so that nothing is clicked. */
const expectNoOverflowWhenPressed = async (page: Page, buttons: Locator): Promise<void> => {
  const all = await buttons.all();
  expect(all.length).toBeGreaterThan(0);

  await all.reduce(async (previous, button) => {
    await previous;
    await button.hover();
    await page.mouse.down();
    await expect(button).toHaveCSS('scale', '0.95');
    expect(await overflowing(page), await button.innerText()).toEqual([]);
    await page.locator('h1, .dialog h2').last().hover({ force: true });
    await page.mouse.up();
  }, Promise.resolve());
};

test('pressing a button never makes a scrollbar appear', async ({ page }) => {
  test.slow();
  await openGame(page);
  await expectNoOverflowWhenPressed(page, page.locator('main button:visible'));

  await page.getByRole('button', { name: 'Menu' }).click();
  await expectNoOverflowWhenPressed(page, page.locator('.menu button:visible'));
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'How to play' }).click();
  await expectNoOverflowWhenPressed(page, page.locator('.dialog button:visible'));
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expectNoOverflowWhenPressed(page, page.locator('main button:enabled:visible'));
});
