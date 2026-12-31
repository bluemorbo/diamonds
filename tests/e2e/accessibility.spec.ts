import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openGame, playToTheEnd, ROUND_OF_BOTS, turnOnHints } from './helpers';

const MINIMUM_CONTRAST = 4.5;

/** Hides the writing, so that a picture shows only what is behind it. */
const HIDE_WRITING = `
  .measuring, .measuring * { color: transparent !important; text-shadow: none !important; transition: none !important; }
  .measuring svg { visibility: hidden !important; }
`;

/** The contrast of the text against what is really drawn behind it, ignoring the few most extreme pixels. */
const contrastOf = async (page: Page, text: Locator): Promise<number> => {
  const textColour = await text.evaluate((element) => getComputedStyle(element).color);

  await text.evaluate((element) => element.classList.add('measuring'));
  const picture = await text.screenshot({ style: HIDE_WRITING });
  await text.evaluate((element) => element.classList.remove('measuring'));

  return page.evaluate(
    async ({ source, colour }) => {
      const image = new Image();
      image.setAttribute('src', source);
      await image.decode();

      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext('2d');

      if (context === null) {
        throw new Error('The picture could not be read');
      }

      context.drawImage(image, 0, 0);

      // The formulas are from the Web Content Accessibility Guidelines.
      // oxlint-disable-next-line unicorn/consistent-function-scoping -- the browser is only sent the code in this function
      const linear = (channel: number): number => {
        const share = channel / 255;

        if (share <= 0.04045) {
          return share / 12.92;
        }

        return ((share + 0.055) / 1.055) ** 2.4;
      };
      const luminance = ([red = 0, green = 0, blue = 0]: readonly number[]): number =>
        0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

      const textLuminance = luminance((colour.match(/[\d.]+/g) ?? []).map(Number));

      // Only the middle, to leave out rounded corners and borders.
      const left = Math.floor(image.width * 0.15);
      const top = Math.floor(image.height * 0.25);
      const width = Math.ceil(image.width * 0.7);
      const height = Math.ceil(image.height * 0.5);
      const { data } = context.getImageData(left, top, width, height);

      const contrasts = Array.from({ length: width * height }, (_, pixel) => {
        const background = luminance(Array.from(data.subarray(pixel * 4, pixel * 4 + 3)));
        const lighter = Math.max(textLuminance, background);
        const darker = Math.min(textLuminance, background);

        return (lighter + 0.05) / (darker + 0.05);
      }).toSorted((a, b) => a - b);

      return contrasts[Math.floor(contrasts.length * 0.05)] ?? 0;
    },
    { source: `data:image/png;base64,${picture.toString('base64')}`, colour: textColour },
  );
};

const expectGoodContrast = async (page: Page, selectors: readonly string[]): Promise<void> => {
  const [selector, ...others] = selectors;

  if (selector === undefined) {
    return;
  }

  const contrast = await contrastOf(page, page.locator(selector).first());
  expect.soft(contrast, `The contrast of ${selector}`).toBeGreaterThanOrEqual(MINIMUM_CONTRAST);

  await expectGoodContrast(page, others);
};

const expectEverythingNamed = async (page: Page): Promise<void> => {
  const outline = await page.locator('body').ariaSnapshot();

  // A name appears in quotes after the role, such as: button "Knock" [disabled]
  expect(outline).not.toMatch(/^\s*- (button|switch|img|dialog|group)\b(?! ")/m);
};

const RED_CARD = '.hand .hearts .card-corner';
const SHADED_RED_CARD = '.hand button:disabled .hearts .card-corner';

test.describe('contrast', () => {
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== 'chromium', 'The colours are the same in every browser');
  });

  test('is good on the start screen and in how to play', async ({ page }) => {
    await openGame(page);
    await expectGoodContrast(page, ['h1', 'main > p', '.opponents li', '.switch label', '.main-button', '.link-button']);

    await page.getByRole('button', { name: 'How to play' }).click();
    await expectGoodContrast(page, ['.dialog h2', '.dialog strong', '.dialog li', '.panel-position', '.picture-ends']);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'About faster bots' }).focus();
    await expectGoodContrast(page, ['.dialog .switch label', '.dialog .info-button:focus + .tooltip', '.dialog .main-button']);
  });

  test('is good during a game', async ({ page }) => {
    await openGame(page);
    await turnOnHints(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await expectGoodContrast(page, ['h1', '.seat-name', '.status.waiting', '.knock-button', '.thinking .badge', RED_CARD]);

    await page.clock.runFor(ROUND_OF_BOTS);
    await expectGoodContrast(page, ['.badge.knocked', '.badge.played', '.empty-place', SHADED_RED_CARD]);
  });

  test('is good on the offer of a hint', async ({ page }) => {
    await openGame(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await page.clock.runFor(ROUND_OF_BOTS + 20_000);
    await expect(page.locator('.hint-button')).toHaveCSS('opacity', '1');

    await expectGoodContrast(page, ['.hint-button', '.status.your-turn', '.knock-button:enabled']);
  });

  test('is good on the results', async ({ page }) => {
    await openGame(page);
    await turnOnHints(page);
    await page.getByRole('button', { name: 'Deal the cards' }).click();
    await playToTheEnd(page, () => page.locator('.rail button:enabled').first().click());

    await expectGoodContrast(page, ['h1', 'main > p', '.place', '.place-name', '.main-button', '.link-button']);

    await page.getByRole('button', { name: 'Your results' }).click();
    await expectEverythingNamed(page);
    await expectGoodContrast(page, ['.dialog h2', '.tally dt', '.tally dd', '.bar-name', '.bar-count', '.dialog .link-button']);
  });
});

test('everything a screen reader can reach has a name', async ({ page }) => {
  await openGame(page);
  await expectEverythingNamed(page);

  await page.getByRole('button', { name: 'How to play' }).click();
  await expectEverythingNamed(page);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await expectEverythingNamed(page);

  await page.getByRole('button', { name: 'Menu' }).click();
  await expectEverythingNamed(page);
});

test('the arrow keys do not take the keyboard away from an open menu', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);
  await page.getByRole('button', { name: 'Menu' }).click();

  const howToPlay = page.getByRole('button', { name: 'How to play' });
  await howToPlay.focus();
  await page.keyboard.press('ArrowRight');

  await expect(howToPlay).toBeFocused();
});

test('nothing moves for people who have asked for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGame(page);

  await expect(page.getByRole('button', { name: 'Deal the cards' })).toHaveCSS('transition-duration', '0s');

  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);

  const vector = page.getByRole('group', { name: 'Vector' });
  await expect(vector).toHaveClass(/knocking/);
  await expect(vector).toHaveCSS('animation-name', 'none');
});

test('cards keep their colours when Windows replaces everything else with high contrast ones', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can imitate this setting');
  await page.emulateMedia({ forcedColors: 'active' });
  await openGame(page);
  await turnOnHints(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);

  await expect(page.locator('.hand button:disabled .hearts').first()).toHaveCSS('color', 'rgb(138, 11, 21)');
  await expectGoodContrast(page, ['.hand button:enabled .card-corner', SHADED_RED_CARD]);
});
