import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';
import { BOTS } from '../engine/bots';
import type { LastMove } from '../session/session';

/** Finds where on the screen the last card played came from, or null if that isn't known. */
export type FindStart = () => DOMRect | null;

/** Phones show each bot's cards as one card back and larger screens as a fan, so this looks for whichever is visible. */
const topCardBack = (seat: Element): DOMRect | null => {
  const places = Array.from(seat.querySelectorAll('.card-back')).map((cardBack) => cardBack.getBoundingClientRect());

  return places.findLast(({ width }) => width > 0) ?? null;
};

/** A bot's card comes from its seat. The human's comes from its place in the hand, noted when it was chosen. */
export const findStartOf = (lastMove: LastMove | null, seats: Element | null, chosenFrom: DOMRect | null): DOMRect | null => {
  if (lastMove === null || seats === null) {
    return null;
  }

  if (lastMove.player === 'human') {
    return chosenFrom;
  }

  const seat = seats.children[BOTS.indexOf(lastMove.player)];

  if (seat === undefined) {
    return null;
  }

  // A bot's last card leaves nothing behind on larger screens, so it comes from the bot itself.
  return topCardBack(seat) ?? seat.querySelector('.bot-face')?.getBoundingClientRect() ?? null;
};

/** Tells the "arrive" animation in the styles how far a new card has to travel, and how big it was to begin with. */
export const useArrival = (cardRef: RefObject<HTMLElement | null>, isArriving: boolean, findStart: FindStart): void => {
  useLayoutEffect(() => {
    const card = cardRef.current;

    if (card === null || !isArriving) {
      return;
    }

    const start = findStart();
    const end = card.getBoundingClientRect();

    if (start === null || end.width === 0) {
      return;
    }

    const across = start.left + start.width / 2 - (end.left + end.width / 2);
    const down = start.top + start.height / 2 - (end.top + end.height / 2);

    card.style.setProperty('--from-x', `${across}px`);
    card.style.setProperty('--from-y', `${down}px`);
    card.style.setProperty('--from-scale', `${start.width / end.width}`);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a card only arrives once, so later moves must not change its journey
  }, []);
};
