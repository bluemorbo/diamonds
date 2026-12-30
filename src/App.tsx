import type { JSX } from 'preact';
import type { Session } from './session/session';
import { ConfirmNewGame } from './ui/ConfirmNewGame';
import { CrashGuard } from './ui/CrashGuard';
import { GameScreen } from './ui/GameScreen';
import { HowToPlay } from './ui/HowToPlay';
import { ResultsScreen } from './ui/ResultsScreen';
import { SettingsDialog } from './ui/SettingsDialog';
import { StartScreen } from './ui/StartScreen';
import { useKnockSound } from './ui/useKnockSound';
import type { Dispatch, Ending } from './ui/useSession';
import { useSession } from './ui/useSession';

type Props = Readonly<{ session: Session; dispatch: Dispatch }>;

type ScreenProps = Props & Readonly<{ ending: Ending }>;

function CurrentScreen({ session, ending, dispatch }: ScreenProps): JSX.Element {
  switch (session.screen) {
    case 'start':
      return <StartScreen session={session} dispatch={dispatch} />;
    case 'playing':
      return <GameScreen session={session} dispatch={dispatch} />;
    case 'results':
      if (ending === 'last-card') {
        return <GameScreen session={session} dispatch={dispatch} />;
      }

      return <ResultsScreen session={session} hasJustFinished={ending === 'results'} dispatch={dispatch} />;
  }
}

function CurrentDialog({ session, dispatch }: Props): JSX.Element | null {
  const onClose = (): void => {
    dispatch({ type: 'close-dialog' });
  };

  switch (session.dialog) {
    case 'how-to-play':
      return <HowToPlay onClose={onClose} />;
    case 'settings':
      return <SettingsDialog settings={session} dispatch={dispatch} onClose={onClose} />;
    case 'confirm-new-game':
      return <ConfirmNewGame onClose={onClose} onConfirm={() => dispatch({ type: 'confirm-new-game' })} />;
    case null:
      return null;
  }
}

/** The styles turn off all movement inside "still". */
const gameClass = (animations: boolean): string => {
  if (animations) {
    return '';
  }

  return 'still';
};

type GameProps = Readonly<{
  initialSession: Session;
  playKnock: () => void;
  saveSession: (session: Session) => void;
}>;

function Game({ initialSession, playKnock, saveSession }: GameProps): JSX.Element {
  const { session, ending, dispatch } = useSession(initialSession, saveSession);

  useKnockSound(session, playKnock);

  return (
    <div class={gameClass(session.animations)}>
      <CurrentScreen session={session} ending={ending} dispatch={dispatch} />
      <CurrentDialog session={session} dispatch={dispatch} />
    </div>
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
