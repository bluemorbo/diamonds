import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { writeSave } from '../../src/session/save';
import type { Session } from '../../src/session/session';

// A game never takes more than 208 turns, so the human has at most 52.
const MAX_HUMAN_TURNS = 52;

/** Long enough for all three bots to take their turns. */
export const ROUND_OF_BOTS = 6000;

/** Long enough for a hint to be offered, once it is the human's turn. */
export const HINT_TIME = 10_000;

/** Keeps the tests quiet. Sounds still start and stop as normal, but are never connected to the speakers. */
const DISCONNECT_SPEAKERS = `
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) {
      return target;
    }

    return connect.call(this, target, ...rest);
  };
`;

/** Silently deals the same cards every time, and controls the clock so the bots don't slow the tests down. */
export const openGame = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    Math.random = () => 0.5; // oxlint-disable-line functional/no-mutation -- the only way to choose the page's first seed
  });
  await page.addInitScript({ content: DISCONNECT_SPEAKERS });
  await page.clock.install();
  await page.goto('/');
};

const WIDE_FONT = 'Verdana, "DejaVu Sans", sans-serif';

/** Phones and computers use different fonts, and some are a lot wider. Call this once the page is open. */
export const useWideFont = async (page: Page): Promise<void> => {
  await page.addStyleTag({
    content: `:root { --serif: ${WIDE_FONT} !important; } body, button { font-family: ${WIDE_FONT} !important; }`,
  });
};

/** Without hints every card can be tried, so tests that need a valid card turn them on. */
export const turnOnHints = async (page: Page): Promise<void> => {
  await page.locator('main').getByText('Show hints', { exact: true }).click();
};

/** Changes a setting that is only in Settings. */
export const flipSetting = async (page: Page, name: string): Promise<void> => {
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('dialog').getByText(name, { exact: true }).click();
  await page.getByRole('button', { name: 'Done' }).click();
};

export const heading = (page: Page): Locator => page.getByRole('heading', { level: 1 });

/** Takes the human's turns, with hints on, and lets the bots take theirs, until somebody wins. */
export const playToTheEnd = async (page: Page, takeTurn: () => Promise<void>, turnsLeft = MAX_HUMAN_TURNS): Promise<void> => {
  await page.clock.runFor(ROUND_OF_BOTS);

  if (/won/.test((await heading(page).textContent()) ?? '')) {
    return;
  }

  expect(turnsLeft).toBeGreaterThan(0);
  await expect(page.getByRole('status')).toHaveText(/^(Play|No card)/);
  await takeTurn();
  await expect(page.getByRole('status').or(page.getByRole('heading', { name: 'won' }))).not.toHaveText(
    /^(Play|No card)/,
  );
  await playToTheEnd(page, takeTurn, turnsLeft - 1);
};

/** How far the page could be scrolled, in pixels. */
export const scrollableDistance = (page: Page): Promise<Readonly<{ sideways: number; downwards: number }>> =>
  page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - innerWidth,
    downwards: document.documentElement.scrollHeight - innerHeight,
  }));

/** The key that moves to the next button. Safari's Tab key skips buttons unless Option is held or a setting is changed. */
export const nextButtonKey = (browserName: string): string => {
  if (browserName === 'webkit') {
    return 'Alt+Tab';
  }

  return 'Tab';
};

/** Starts from a saved game, so a test can begin at any point. */
export const openSavedGame = async (page: Page, session: Session): Promise<void> => {
  const save = writeSave(session);

  await page.addInitScript((text) => {
    localStorage.setItem('diamonds', text);
  }, save);
  await openGame(page);
};
