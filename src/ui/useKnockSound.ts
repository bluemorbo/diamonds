import { useEffect } from 'preact/hooks';
import type { LastMove, Session } from '../session/session';

const lastMoveIn = (session: Session): LastMove | null => {
  if (session.screen === 'start') {
    return null;
  }

  return session.lastMove;
};

/** Plays the sound once for each knock, unless sound is turned off. */
export const useKnockSound = (session: Session, playKnock: () => void): void => {
  const lastMove = lastMoveIn(session);

  useEffect(() => {
    if (session.sound && lastMove?.move.type === 'knock') {
      playKnock();
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new move makes a sound, so turning sound back on doesn't repeat an old knock
  }, [lastMove]);
};
