import type { Tally } from './session/tally';
import { EMPTY_TALLY, readTally, writeTally } from './session/tally';

/** Kept apart from the game, so that a crash, a damaged save or a new version of the game doesn't wipe the player's results. */
const KEY = 'diamonds-results';

/** The player's results so far, or none if there aren't any that can be used. */
export const loadTally = (): Tally => {
  try {
    const text = localStorage.getItem(KEY);

    if (text === null) {
      return EMPTY_TALLY;
    }

    const tally = readTally(text);

    if (tally === null) {
      console.warn("The saved results are damaged, so they can't be used");
      return EMPTY_TALLY;
    }

    return tally;
  } catch (error) {
    console.warn("Saved results can't be read", error);
    return EMPTY_TALLY;
  }
};

export const saveTally = (tally: Tally): void => {
  try {
    localStorage.setItem(KEY, writeTally(tally));
  } catch (error) {
    console.warn("The results can't be saved", error);
  }
};
