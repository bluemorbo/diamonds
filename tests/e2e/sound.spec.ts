import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { openGame, ROUND_OF_BOTS } from './helpers';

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
    window.soundsStarted.push(this.context.state);
    return start.call(this, time);
  };
`;

const soundsStarted = (page: Page): Promise<unknown> => page.evaluate('window.soundsStarted');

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

  expect(await soundsStarted(page)).toEqual(['running', 'running']);
});

test('a knock is silent with sound turned off', async ({ page }) => {
  await page.addInitScript({ content: LISTEN });
  await openGame(page);
  await page.getByText('Sound', { exact: true }).click();
  await dealWithAKnock(page);

  expect(await soundsStarted(page)).toEqual([]);
});
