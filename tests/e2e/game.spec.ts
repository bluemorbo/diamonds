import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { flipSetting, heading, nextButtonKey, openGame, playToTheEnd, ROUND_OF_BOTS, scrollableDistance, turnOnHints } from './helpers';

test('a whole game can be played by clicking or tapping', async ({ page }) => {
  await openGame(page);
  await turnOnHints(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  await playToTheEnd(page, () => page.locator('.rail button:enabled').first().click());

  await expect(heading(page)).toHaveText(/won/);
  await page.getByRole('button', { name: 'New game' }).click();
  await expect(page.getByRole('list', { name: 'Your hand' }).getByRole('listitem')).toHaveCount(13);
});

test('a whole game can be played with only a keyboard', async ({ page, browserName }) => {
  await openGame(page);
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('button', { name: 'About hints' })).toBeFocused();
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('switch', { name: 'Show hints' })).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('button', { name: 'About faster bots' })).toBeFocused();
  await expect(page.getByRole('tooltip')).toBeVisible();
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('tooltip')).toBeHidden();
  await expect(page.getByRole('switch', { name: 'Faster bots' })).toBeFocused();
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeFocused();
  await page.keyboard.press('Enter');

  await playToTheEnd(page, async () => {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
  });

  await expect(heading(page)).toBeFocused();
});

test('the faster bots explanation opens on hover or tap', async ({ page, hasTouch }) => {
  await openGame(page);

  const info = page.getByRole('button', { name: 'About faster bots' });
  const explanation = page.getByRole('tooltip');
  await expect(explanation).toBeHidden();

  if (hasTouch) {
    await info.tap();
  } else {
    await info.hover();
  }

  await expect(explanation).toBeVisible();
  await expect(explanation).toBeInViewport({ ratio: 1 });
});

test('a game carries on after the page is refreshed', async ({ page }) => {
  await openGame(page);
  await turnOnHints(page);
  await flipSetting(page, 'Sound');
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await page.locator('.rail button:enabled').first().click();
  await page.clock.runFor(ROUND_OF_BOTS);

  const visibleState = () => page.locator('main').ariaSnapshot();
  const before = await visibleState();
  await page.reload();

  expect(await visibleState()).toBe(before);

  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('switch', { name: 'Sound' })).not.toBeChecked();
});

test('a damaged save is replaced by a fresh start', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.evaluate(() => {
    Object.keys(localStorage).forEach((key) => localStorage.setItem(key, '{"version":2,"session":{"screen":"playing"}}'));
  });
  await page.reload();

  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
});

test('the game still works when the browser refuses to save', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('Storage is blocked');
      },
    });
  });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  await expect(page.getByRole('list', { name: 'Your hand' })).toBeVisible();
});

test('a click on the very edge of a button counts, even though the button shrinks when pressed', async ({ page }) => {
  await openGame(page);
  const deal = page.getByRole('button', { name: 'Deal the cards' });
  const { width } = (await deal.boundingBox()) ?? { width: 0 };

  await deal.click({ position: { x: width - 3, y: 20 }, delay: 200 });

  await expect(page.getByRole('list', { name: 'Your hand' })).toBeVisible();
});

test('the menu and how to play work with a keyboard', async ({ page, browserName }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press(nextButtonKey(browserName));
  await expect(page.getByRole('button', { name: 'How to play' })).toBeFocused();
  await page.keyboard.press('Enter');

  const howToPlay = page.getByRole('dialog', { name: 'How to play' });
  await expect(howToPlay).toBeVisible();
  await expect(page.getByRole('button', { name: 'New game' })).toBeHidden();

  await page.keyboard.press('Escape');
  await expect(howToPlay).toBeHidden();
  await expect(menu).toBeFocused();
});

test('how to play closes with a click outside it, but not inside it', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'How to play' }).click();

  const howToPlay = page.getByRole('dialog', { name: 'How to play' });
  // The edge of the dialog, where there is only empty space.
  await howToPlay.click({ position: { x: 5, y: 100 } });
  await expect(howToPlay).toBeVisible();

  await page.mouse.click(5, 5);
  await expect(howToPlay).toBeHidden();
  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
});

test('a new game can be started from the menu', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('button', { name: 'Leave this game' }).click();

  await expect(page.getByRole('button', { name: 'Deal the cards' })).toBeVisible();
});

test('everything fits on the screen without scrolling', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);

  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
});

test('the start and results screens fit on a small screen', async ({ page, isMobile }) => {
  const smallScreens = { phone: { width: 360, height: 640 }, desktop: { width: 1280, height: 650 } };

  if (isMobile) {
    await page.setViewportSize(smallScreens.phone);
  } else {
    await page.setViewportSize(smallScreens.desktop);
  }

  await openGame(page);

  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });

  await turnOnHints(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await playToTheEnd(page, () => page.locator('.rail button:enabled').first().click());

  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
});

test('everything fits on the smallest screen with the desktop layout', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have their own layout');
  await page.setViewportSize({ width: 960, height: 600 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  expect(await scrollableDistance(page)).toEqual({ sideways: 0, downwards: 0 });
});

/** Where the middle of an element is, and where it starts and ends, from top to bottom. */
const verticalPosition = async (element: Locator): Promise<Readonly<{ top: number; middle: number; bottom: number }>> => {
  const box = await element.boundingBox();

  if (box === null) {
    throw new Error('The element is not on the screen');
  }

  return { top: box.y, middle: box.y + box.height / 2, bottom: box.y + box.height };
};

test('bots have one face-down card for each card they hold on a large screen, and a number on a phone', async ({
  page,
  isMobile,
}) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const rusty = page.getByRole('group', { name: 'Rusty' });
  const faceDownCards = rusty.locator('.card-fan .card-back');
  const count = rusty.getByText('13', { exact: true });
  await expect(faceDownCards).toHaveCount(13);

  if (isMobile) {
    await expect(count).toBeVisible();
    await expect(faceDownCards.first()).toBeHidden();
  } else {
    await expect(count).toBeHidden();
    await expect(faceDownCards.first()).toBeVisible();
  }
});

test('selecting a card does not hide the value of the next one', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await page.keyboard.press('ArrowRight');

  const isNextValueVisible = await page.evaluate(() => {
    const value = document.activeElement?.closest('li')?.nextElementSibling?.querySelector('.card-corner span') ?? null;

    if (value === null) {
      return 'the last card is selected';
    }

    const { x, y, width, height } = value.getBoundingClientRect();
    const topmost = document.elementFromPoint(x + width / 2, y + height / 2);

    return topmost !== null && value.closest('button')?.contains(topmost) === true;
  });

  expect(isNextValueVisible).toBe(true);
});

test('the table is in the middle of a large screen, with Cog halfway between it and the top', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Phones have the bots in a strip instead');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();

  const rows = page.locator('.suit-row');
  const firstRow = await verticalPosition(rows.first());
  const lastRow = await verticalPosition(rows.last());
  const cog = await verticalPosition(page.getByRole('group', { name: 'Cog' }));

  expect((firstRow.top + lastRow.bottom) / 2).toBeCloseTo(500, -1);
  expect(cog.middle).toBeCloseTo(firstRow.top / 2, -1);
});
