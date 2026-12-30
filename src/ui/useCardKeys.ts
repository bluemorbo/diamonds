import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

/** The human's valid cards, or the Knock button when there are none. Everything else on the rail is disabled. */
const choicesOn = (rail: HTMLElement): readonly HTMLButtonElement[] =>
  Array.from(rail.querySelectorAll<HTMLButtonElement>('button:enabled'));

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
 * Selects the first valid card, or Knock, whenever `turn` changes to a new turn for the human, and lets the
 * arrow keys move between them from anywhere on the page. A null turn means the human can't play at the moment.
 */
export const useCardKeys = (railRef: RefObject<HTMLElement | null>, turn: unknown): void => {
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
  }, [railRef, turn]);
};
