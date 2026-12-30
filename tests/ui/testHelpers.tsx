import { act, render, screen } from '@testing-library/preact';
import type { UserEvent } from '@testing-library/user-event';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { App } from '../../src/App';
import type { Session } from '../../src/session/session';

/** Stands in for the real knocking sound. */
export const playKnock = vi.fn<() => void>();

/** Shows the game from the given point, with time standing still until it is moved on. */
export const show = (session: Session): UserEvent => {
  vi.useFakeTimers();
  playKnock.mockClear();
  render(<App initialSession={session} playKnock={playKnock} />);

  return userEvent.setup({ advanceTimers: (delay) => vi.advanceTimersByTime(delay) });
};

export const wait = async (milliseconds: number): Promise<void> => {
  await act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
};

export const button = (name: string): HTMLElement => screen.getByRole('button', { name });

/** The bots' longest thinking time, with none of the randomness left to chance. */
export const LONGEST_THINKING_TIME = 1875;
