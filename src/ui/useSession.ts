import { useEffect, useLayoutEffect, useReducer } from 'preact/hooks';
import type { Action, Session } from '../session/session';
import { nextBotTurn, update } from '../session/session';

export type Dispatch = (action: Action) => void;

/** How long the table stays on the screen after the last card is played, so that everyone sees it land. */
const LAST_CARD_TIME = 1000;

/** A game that has ended since the page was opened: first its last card lands, and then the results are shown. */
export type Ending = 'last-card' | 'results' | null;

type State = Readonly<{ session: Session; ending: Ending; crash: Error | null }>;

type LastCardLanded = Readonly<{ type: 'last-card-landed' }>;

const nextEnding = ({ session, ending }: State, nextSession: Session): Ending => {
  if (nextSession.screen !== 'results') {
    return null;
  }

  if (session.screen === 'playing') {
    return 'last-card';
  }

  return ending;
};

const applyAction = (state: State, action: Action | LastCardLanded): State => {
  if (action.type === 'last-card-landed') {
    return { ...state, ending: 'results' };
  }

  try {
    const result = update(state.session, action);

    // Mistakes aren't refused, only late input is, such as the second click of a double click. The screen is already up to date.
    if (!result.ok) {
      return state;
    }

    return { session: result.value, ending: nextEnding(state, result.value), crash: null };
  } catch (error) {
    return { ...state, crash: new Error(`The action "${action.type}" failed`, { cause: error }) };
  }
};

/** Holds the session, saves it after every change, and plays each bot's turn once it has had time to think. */
export const useSession = (
  initialSession: Session,
  saveSession: (session: Session) => void,
): Readonly<{ session: Session; ending: Ending; dispatch: Dispatch }> => {
  const [{ session, ending, crash }, dispatch] = useReducer(applyAction, {
    session: initialSession,
    ending: null,
    crash: null,
  });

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

  useEffect(() => {
    if (ending !== 'last-card') {
      return undefined;
    }

    const timer = setTimeout(() => {
      dispatch({ type: 'last-card-landed' });
    }, LAST_CARD_TIME);

    return () => {
      clearTimeout(timer);
    };
  }, [ending]);

  return { session, ending, dispatch };
};
