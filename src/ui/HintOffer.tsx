import type { JSX } from 'preact';
import { whoseTurn } from '../engine/game';
import type { PlayingSession, ResultsSession } from '../session/session';
import { HintTimer } from './HintTimer';
import type { Dispatch } from './useSession';

type Props = Readonly<{ session: PlayingSession | ResultsSession; dispatch: Dispatch }>;

function HintButton({ onClick }: Readonly<{ onClick: () => void }>): JSX.Element {
  return (
    <button type="button" class="hint-button" onClick={onClick}>
      Need a hint?
    </button>
  );
}

function Offer({ session, dispatch }: Props): JSX.Element | null {
  if (session.screen === 'results' || session.hints || whoseTurn(session.game) !== 'human') {
    return null;
  }

  switch (session.turnHint) {
    case 'none':
      return <HintTimer isPaused={session.dialog !== null} onTimeUp={() => dispatch({ type: 'offer-hint' })} />;
    case 'offered':
      return <HintButton onClick={() => dispatch({ type: 'show-hint' })} />;
    case 'shown':
      return null;
  }
}

/** Offers help to a player who seems stuck. It is always on the page, so that screen readers notice the offer arriving. */
export function HintOffer(props: Props): JSX.Element {
  return (
    <div class="hint-offer" aria-live="polite">
      <Offer {...props} />
    </div>
  );
}
