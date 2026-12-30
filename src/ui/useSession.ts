import { useEffect, useReducer } from 'preact/hooks';
import type { Action, Session } from '../session/session';
import { nextBotTurn, update } from '../session/session';

export type Dispatch = (action: Action) => void;

const applyAction = (session: Session, action: Action): Session => {
  const result = update(session, action);

  // Only late input is ever refused, such as the second click of a double click. The screen is already up to date.
  if (!result.ok) {
    return session;
  }

  return result.value;
};

/** Holds the session, and plays each bot's turn once it has had time to think. */
export const useSession = (initialSession: Session): readonly [Session, Dispatch] => {
  const [session, dispatch] = useReducer(applyAction, initialSession);

  useEffect(() => {
    const botTurn = nextBotTurn(session);

    if (botTurn === null) {
      return undefined;
    }

    const timer = setTimeout(() => {
      dispatch({ type: 'take-bot-turn', bot: botTurn.bot });
    }, botTurn.delay);

    return () => {
      clearTimeout(timer);
    };
  }, [session]);

  return [session, dispatch];
};
