import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { heading, scrollableDistance } from './helpers';

/** Inside a folder that doesn't exist, where links to files are easiest to get wrong. */
const MISSING_PAGE = '/missing/folder/page';

/** Answers with 404.html, as Cloudflare Pages does. The preview server can't. */
const openMissingPage = async (page: Page): Promise<void> => {
  await page.route(`**${MISSING_PAGE}`, async (route) => {
    const response = await route.fetch({ url: new URL('/404.html', route.request().url()).href });

    await route.fulfill({ response, status: 404 });
  });
  await page.goto(MISSING_PAGE);
};

test('a missing page leads back to the game', async ({ page }) => {
  await openMissingPage(page);
  await expect(heading(page)).toHaveText('Page not found');

  await page.getByRole('link', { name: 'Go to the game' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
});

[
  [320, 568],
  [390, 664],
  [568, 320],
  [844, 340],
  [820, 1106],
  [1280, 500],
  [1280, 800],
  [2560, 1300],
].forEach(([width = 0, height = 0]) => {
  test(`the missing page message fits on the screen (${width} by ${height})`, async ({ page }, { project }) => {
    test.skip(project.name === 'phone', 'One of each browser engine is enough');
    await page.setViewportSize({ width, height });
    await openMissingPage(page);

    await expect(page.getByRole('link', { name: 'Go to the game' })).toBeInViewport({ ratio: 1 });
    expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
  });
});

[
  [390, 664, true],
  [844, 340, false],
  [1280, 800, false],
].forEach(([width, height, hasPanel]) => {
  test(`the missing page has its wooden panel only on upright screens (${String(width)} by ${String(height)})`, async ({ page }) => {
    await page.setViewportSize({ width: Number(width), height: Number(height) });
    await openMissingPage(page);

    const wood = await page.locator('.panel').evaluate((panel) => getComputedStyle(panel).backgroundImage);

    expect(wood !== 'none').toBe(hasPanel);
  });
});

test('the missing page keeps its explanation close to its heading on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await openMissingPage(page);

  const title = await heading(page).boundingBox();
  const explanation = await page.getByText("There's nothing at this address.").boundingBox();

  expect((explanation?.y ?? Infinity) - ((title?.y ?? 0) + (title?.height ?? 0))).toBeLessThan(24);
});
