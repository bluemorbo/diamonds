import { useEffect, useLayoutEffect, useReducer } from 'preact/hooks';
import type { Action, Session } from '../session/session';
import { nextBotTurn, update } from '../session/session';

export type Dispatch = (action: Action) => void;

type State = Readonly<{ session: Session; crash: Error | null }>;

const applyAction = (state: State, action: Action): State => {
  try {
    const result = update(state.session, action);

    // Only late input is ever refused, such as the second click of a double click. The screen is already up to date.
    if (!result.ok) {
      return state;
    }

    return { session: result.value, crash: null };
  } catch (error) {
    return { ...state, crash: new Error(`The action "${action.type}" failed`, { cause: error }) };
  }
};

/** Holds the session, saves it after every change, and plays each bot's turn once it has had time to think. */
export const useSession = (
  initialSession: Session,
  saveSession: (session: Session) => void,
): readonly [Session, Dispatch] => {
  const [{ session, crash }, dispatch] = useReducer(applyAction, { session: initialSession, crash: null });

  // CrashGuard only sees errors thrown while drawing the screen, so any from a click or a bot's timer are thrown here.
  if (crash !== null) {
    throw crash;
  }

  // Runs before the screen is redrawn, so a move the player has seen is always saved.
  useLayoutEffect(() => {
    saveSession(session);
  }, [session, saveSession]);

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
