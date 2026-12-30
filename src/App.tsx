import type { JSX } from 'preact';
import type { Session } from './session/session';
import { ConfirmNewGame } from './ui/ConfirmNewGame';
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

type AppProps = Readonly<{ initialSession: Session; playKnock: () => void }>;

export function App({ initialSession, playKnock }: AppProps): JSX.Element {
  const [session, dispatch] = useSession(initialSession);

  useKnockSound(session, playKnock);

  return (
    <>
      <CurrentScreen session={session} dispatch={dispatch} />
      <CurrentDialog session={session} dispatch={dispatch} />
    </>
  );
}
