import type { JSX } from 'preact';
import type { Session } from './session/session';
import { ConfirmNewGame } from './ui/ConfirmNewGame';
import { CrashGuard } from './ui/CrashGuard';
import { GameScreen } from './ui/GameScreen';
import { HowToPlay } from './ui/HowToPlay';
import { ResultsScreen } from './ui/ResultsScreen';
import { StartScreen } from './ui/StartScreen';
import { useKnockSound } from './ui/useKnockSound';
import type { Dispatch } from './ui/useSession';
import { useSession } from './ui/useSession';

type Props = Readonly<{ session: Session; dispatch: Dispatch }>;

function CurrentScreen({ session, dispatch }: Props): JSX.Element {
  switch (session.screen) {
    case 'start':
      return <StartScreen session={session} dispatch={dispatch} />;
    case 'playing':
      return <GameScreen session={session} dispatch={dispatch} />;
    case 'results':
      return <ResultsScreen session={session} dispatch={dispatch} />;
  }
}

function CurrentDialog({ session, dispatch }: Props): JSX.Element | null {
  const onClose = (): void => {
    dispatch({ type: 'close-dialog' });
  };

  switch (session.dialog) {
    case 'how-to-play':
      return <HowToPlay onClose={onClose} />;
    case 'confirm-new-game':
      return <ConfirmNewGame onClose={onClose} onConfirm={() => dispatch({ type: 'confirm-new-game' })} />;
    case null:
      return null;
  }
}

type GameProps = Readonly<{
  initialSession: Session;
  playKnock: () => void;
  saveSession: (session: Session) => void;
}>;

function Game({ initialSession, playKnock, saveSession }: GameProps): JSX.Element {
  const [session, dispatch] = useSession(initialSession, saveSession);

  useKnockSound(session, playKnock);

  return (
    <>
      <CurrentScreen session={session} dispatch={dispatch} />
      <CurrentDialog session={session} dispatch={dispatch} />
    </>
  );
}

type AppProps = GameProps & Readonly<{ restart: () => void }>;

/** Everything that reaches outside the page, such as sound and saving, is passed in. */
export function App({ restart, ...game }: AppProps): JSX.Element {
  return (
    <CrashGuard restart={restart}>
      <Game {...game} />
    </CrashGuard>
  );
}
