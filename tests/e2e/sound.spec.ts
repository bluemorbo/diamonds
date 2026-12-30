import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { flipSetting, openGame, ROUND_OF_BOTS } from './helpers';

/** Notes each sound as it starts, and keeps hold of the page's audio so the test can tell when it is allowed to play. */
const LISTEN = `
  window.audio = null;
  window.soundsStarted = [];

  const resume = AudioContext.prototype.resume;
  AudioContext.prototype.resume = function () {
    window.audio = this;
    return resume.call(this);
  };

  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (time) {
    window.soundsStarted.push({ state: this.context.state, time });
    return start.call(this, time);
  };
`;

type SoundStarted = Readonly<{ state: string; time: number }>;

const soundsStarted = (page: Page): Promise<readonly SoundStarted[]> => page.evaluate('window.soundsStarted');

// GitHub's computers have nothing to play sound through, and Firefox waits until there is something.
test.skip(
  ({ browserName }) => browserName === 'firefox' && process.platform === 'linux',
  'Firefox has no sound on Linux without speakers',
);

/** Deals a game in which Vector knocks in the first round. */
const dealWithAKnock = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await expect.poll(() => page.evaluate('window.audio?.state')).toBe('running');
  await page.clock.runFor(ROUND_OF_BOTS);
  await expect(page.getByRole('group', { name: 'Vector' }).getByText('Knocked')).toBeVisible();
};

test('a knock is two raps that the browser really plays', async ({ page }) => {
  await page.addInitScript({ content: LISTEN });
  await openGame(page);
  await dealWithAKnock(page);

  const [first, second, ...others] = await soundsStarted(page);

  expect(others).toEqual([]);
  expect([first?.state, second?.state]).toEqual(['running', 'running']);
  expect((second?.time ?? 0) - (first?.time ?? 0)).toBeCloseTo(0.16);
});

test('a knock is silent with sound turned off', async ({ page }) => {
  await page.addInitScript({ content: LISTEN });
  await openGame(page);
  await flipSetting(page, 'Sound');
  await dealWithAKnock(page);

  expect(await soundsStarted(page)).toEqual([]);
});

test('the game still works in a browser that has no sound', async ({ page }) => {
  await page.addInitScript({ content: 'delete window.AudioContext;' });
  await openGame(page);
  await page.getByRole('button', { name: 'Deal the cards' }).click();
  await page.clock.runFor(ROUND_OF_BOTS);

  await expect(page.getByRole('group', { name: 'Vector' }).getByText('Knocked')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Your turn');
});
