import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

/** With hints on, only valid cards are enabled, or Knock when there are none. With hints off, everything is. */
const choicesOn = (rail: HTMLElement): readonly HTMLButtonElement[] =>
  Array.from(rail.querySelectorAll<HTMLButtonElement>('.hand button:enabled, .knock-button:enabled'));

const focusChoice = (choice: HTMLButtonElement | undefined): void => {
  choice?.focus({ preventScroll: true });
};

const isInUseElsewhere = (rail: HTMLElement): boolean => {
  const active = document.activeElement;

  return active !== null && active !== document.body && !rail.contains(active);
};

const isInMenu = (): boolean => {
  const menu = document.activeElement?.closest('[popover]') ?? null;

  return menu !== null;
};

/** Moves one choice left or right, going round at each end. */
const moveSelection = (rail: HTMLElement, step: -1 | 1): void => {
  const choices = choicesOn(rail);
  const current = choices.findIndex((choice) => choice === document.activeElement);

  if (current === -1) {
    focusChoice(choices[0]);
    return;
  }

  focusChoice(choices.at((current + step) % choices.length));
};

/**
 * Selects the first choice whenever `turn` changes to a new turn for the human, or hints change what can be chosen. Lets the
 * arrow keys move between them from anywhere on the page. A null turn means the human can't play at the moment.
 */
export const useCardKeys = (railRef: RefObject<HTMLElement | null>, turn: unknown, hints: boolean): void => {
  useEffect(() => {
    const rail = railRef.current;

    if (rail === null || turn === null) {
      return undefined;
    }

    if (!isInUseElsewhere(rail)) {
      focusChoice(choicesOn(rail)[0]);
    }

    const onKeyDown = (event: KeyboardEvent): void => {
      if (isInMenu()) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        moveSelection(rail, -1);
      }

      if (event.key === 'ArrowRight') {
        moveSelection(rail, 1);
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [railRef, turn, hints]);
};
