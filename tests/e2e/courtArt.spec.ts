import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { newSession } from '../../src/session/session';
import { act } from '../session/testHelpers';
import { openSavedGame } from './helpers';

const PICTURES = /(jack|queen|king)-\w+.*\.svg$/;

/** The human's hand has several Jacks, Queens and Kings. */
const dealt = act(newSession(1), { type: 'deal' });

const courtCards = (page: Page): Locator => page.locator('.hand').locator('.jack, .queen, .king');

const symbols = (page: Page): Locator => courtCards(page).locator('.card-symbol');

const picturesDownloaded = (page: Page): Promise<readonly string[]> =>
  page
    .evaluate(() => performance.getEntriesByType('resource').map(({ name }) => name))
    .then((files) => files.filter((file) => PICTURES.test(file)));

test('every Jack, Queen and King has its own picture on a large screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have a large letter and suit instead');
  await openSavedGame(page, dealt);
  await expect(symbols(page).first()).toBeHidden();

  const cards = await courtCards(page).evaluateAll((elements) =>
    elements.map((element) => ({
      name: Array.from(element.classList).slice(1).toReversed().join('-'),
      picture: getComputedStyle(element, '::before').backgroundImage,
    })),
  );

  expect(cards.length).toBeGreaterThan(1);
  cards.forEach(({ name, picture }) => {
    expect(picture).toContain(name);
  });
  await expect(courtCards(page).locator('.card-corner').first()).toBeVisible();
});

test('phones never download the pictures', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Large screens show them');
  await openSavedGame(page, dealt);
  await page.waitForLoadState('networkidle');

  await expect(symbols(page).first()).toBeVisible();
  expect(await picturesDownloaded(page)).toEqual([]);
});

test('the cards stay plain if any picture is missing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones never ask for them');
  await page.route(/queen-hearts/, (route) => route.abort());
  const warning = page.waitForEvent('console', (message) => message.text().includes('illustrated cards'));
  await openSavedGame(page, dealt);
  await warning;

  await expect(symbols(page).first()).toBeVisible();
});

test('the pictures arrive when a small window is made larger', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones stay the same size');
  await page.setViewportSize({ width: 600, height: 800 });
  await openSavedGame(page, dealt);
  await page.waitForLoadState('networkidle');
  await expect(symbols(page).first()).toBeVisible();
  expect(await picturesDownloaded(page)).toEqual([]);

  await page.setViewportSize({ width: 1280, height: 800 });

  await expect(symbols(page).first()).toBeHidden();
});

test('tablets held upright show the pictures too', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones stay the same size');
  await page.setViewportSize({ width: 820, height: 1106 });
  await openSavedGame(page, dealt);

  await expect(symbols(page).first()).toBeHidden();
});
