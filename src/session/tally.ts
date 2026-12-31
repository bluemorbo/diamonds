import { isFields, parseJson } from './save';
import type { Session } from './session';
import type { Place } from './wording';
import { placeName } from './wording';

/** How often the human came in each place. A game a bot won is unfinished unless the human plays on to the end. */
export type Tally = Readonly<Record<Place | 'unfinished', number>>;

export const EMPTY_TALLY: Tally = { first: 0, second: 0, third: 0, fourth: 0, unfinished: 0 };

export const gamesPlayed = ({ first, second, third, fourth, unfinished }: Tally): number =>
  first + second + third + fourth + unfinished;

/** The tally after the session changes. Only a game that ends while it is being played counts, so reopening its results doesn't. */
export const countGame = (tally: Tally, before: Session, after: Session): Tally => {
  if (before.screen !== 'playing' || after.screen !== 'results') {
    return tally;
  }

  if (before.finished.length === 0 && after.finished[0] !== 'human') {
    return { ...tally, unfinished: tally.unfinished + 1 };
  }

  if (before.finished.length === 0) {
    return { ...tally, first: tally.first + 1 };
  }

  // The human played on, so this game was counted as unfinished when the bot won.
  const place = placeName(after.finished, 'human') ?? 'fourth';

  return { ...tally, unfinished: Math.max(0, tally.unfinished - 1), [place]: tally[place] + 1 };
};

export const writeTally = (tally: Tally): string => JSON.stringify(tally);

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** The tally in a save, or null if it can't be used. */
export const readTally = (text: string): Tally | null => {
  const save = parseJson(text);

  if (!save.ok || !isFields(save.value)) {
    return null;
  }

  const { first, second, third, fourth, unfinished } = save.value;

  if (!isCount(first) || !isCount(second) || !isCount(third) || !isCount(fourth) || !isCount(unfinished)) {
    return null;
  }

  return { first, second, third, fourth, unfinished };
};
