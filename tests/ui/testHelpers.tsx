import { act, render, screen } from '@testing-library/preact';
import type { UserEvent } from '@testing-library/user-event';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { App } from '../../src/App';
import type { Session } from '../../src/session/session';
import type { Tally } from '../../src/session/tally';
import { EMPTY_TALLY } from '../../src/session/tally';

/** Stands in for the real knocking sound. */
export const playKnock = vi.fn<() => void>();

export const saveSession = vi.fn<(session: Session) => void>();
export const saveTally = vi.fn<(tally: Tally) => void>();
export const restart = vi.fn<() => void>();

/** Stands in for downloading the illustrated cards. Nothing arrives unless a test says so. */
export const whenCourtArtIsReady = vi.fn<(show: () => void) => void>();

/** Shows the game from the given point, with time standing still until it is moved on. */
export const show = (session: Session, tally: Tally = EMPTY_TALLY): UserEvent => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  render(
    <App
      initialSession={session}
      playKnock={playKnock}
      saveSession={saveSession}
      initialTally={tally}
      saveTally={saveTally}
      restart={restart}
      whenCourtArtIsReady={whenCourtArtIsReady}
    />,
  );

  return userEvent.setup({ advanceTimers: (delay) => vi.advanceTimersByTime(delay) });
};

/** Opens Settings from the menu. jsdom can't open the menu, so what is inside counts as hidden. */
export const openSettings = async (user: UserEvent): Promise<void> => {
  await user.click(screen.getByRole('button', { name: 'Settings', hidden: true }));
};

export const wait = async (milliseconds: number): Promise<void> => {
  await act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
};

export const button = (name: string): HTMLElement => screen.getByRole('button', { name });

/** How long the table stays on the screen after the last card is played. */
export const LAST_CARD_TIME = 1000;

/** The bots' longest thinking time, with none of the randomness left to chance, after a card has landed. */
export const LONGEST_THINKING_TIME = 2500;
