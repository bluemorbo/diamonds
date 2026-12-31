import type { JSX, TargetedMouseEvent } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { BOTS } from '../engine/bots';
import type { Card } from '../engine/cards';
import { hasCard, isSameCard, SUITS } from '../engine/cards';
import type { Game, Player } from '../engine/game';
import { canKnock, validCards, whoseTurn } from '../engine/game';
import { sortHand } from '../session/hands';
import type { LastMove, LatestMoves, Mistake, PlayingSession, ResultsSession } from '../session/session';
import { isHinting, NO_MOVES } from '../session/session';
import { statusLine, statusTone } from '../session/statusLine';
import { cardName, cardTip, knockTip, moveText } from '../session/wording';
import { BotSeat } from './BotSeat';
import { CardFace } from './CardFace';
import { HintOffer } from './HintOffer';
import { SmallLogo } from './Logo';
import { Menu } from './Menu';
import { SuitRow } from './SuitRow';
import { findStartOf } from './useArrival';
import { useCardKeys } from './useCardKeys';
import type { Dispatch } from './useSession';

/** A finished game stays on the screen for a moment, so that the last card can be seen landing. */
type GameSession = PlayingSession | ResultsSession;

type Props = Readonly<{ session: GameSession; dispatch: Dispatch }>;

/** Tells screen readers about each move. The status line then says whose turn it is. */
function MoveAnnouncement({ lastMove, finished }: Readonly<{ lastMove: LastMove | null; finished: readonly Player[] }>): JSX.Element {
  if (lastMove === null) {
    return <p class="visually-hidden" aria-live="polite" />;
  }

  return (
    <p class="visually-hidden" aria-live="polite">
      {moveText(lastMove, finished)}
    </p>
  );
}

const isMistakenCard = (mistake: Mistake | null, card: Card): boolean =>
  mistake?.move.type === 'play' && isSameCard(mistake.move.card, card);

const isMistakenKnock = (mistake: Mistake | null): boolean => mistake?.move.type === 'knock';

const mistakenClass = (isMistaken: boolean): string => {
  if (isMistaken) {
    return 'mistaken';
  }

  return '';
};

/** Changes with every mistake. As a key, it draws what is inside a button again, so that it shakes each time. */
const shakeKey = (mistake: Mistake | null, isMistaken: boolean): number => {
  if (mistake === null || !isMistaken) {
    return 0;
  }

  return mistake.attempt;
};

type HandProps = Readonly<{
  game: Game;
  hints: boolean;
  mistake: Mistake | null;
  playCard: (card: Card, from: DOMRect) => void;
}>;

function Hand({ game, hints, mistake, playCard }: HandProps): JSX.Element {
  const isHumansTurn = whoseTurn(game) === 'human';
  const valid = validCards(game);

  return (
    <ul class="hand" aria-label="Your hand">
      {sortHand(game.hands.human).map((card) => {
        const isMistaken = isMistakenCard(mistake, card);

        return (
          <li key={cardName(card)}>
            <button
              type="button"
              class={mistakenClass(isMistaken)}
              aria-label={cardName(card)}
              title={cardTip(game, card, hints)}
              disabled={!isHumansTurn || (hints && !hasCard(valid, card))}
              onClick={(event: TargetedMouseEvent<HTMLButtonElement>) =>
                playCard(card, event.currentTarget.getBoundingClientRect())
              }
            >
              <CardFace key={shakeKey(mistake, isMistaken)} card={card} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type KnockButtonProps = Readonly<{ game: Game; hints: boolean; mistake: Mistake | null; onClick: () => void }>;

function KnockButton({ game, hints, mistake, onClick }: KnockButtonProps): JSX.Element {
  const isMistaken = isMistakenKnock(mistake);

  return (
    <button
      type="button"
      class={`knock-button ${mistakenClass(isMistaken)}`}
      title={knockTip(game, hints)}
      disabled={whoseTurn(game) !== 'human' || (hints && !canKnock(game))}
      onClick={onClick}
    >
      <span key={shakeKey(mistake, isMistaken)} class="knock-label">
        Knock
      </span>
    </button>
  );
}

/** The game when it is the human's to play, or null when it isn't. It changes with every turn. */
const humansTurn = ({ game, dialog }: GameSession): Game | null => {
  if (whoseTurn(game) !== 'human' || dialog !== null) {
    return null;
  }

  return game;
};

/** Once the game is won, only the winning card still matters. */
const latestMovesIn = (session: GameSession): LatestMoves => {
  if (session.screen === 'results') {
    return { ...NO_MOVES, [session.lastMove.player]: session.lastMove.move };
  }

  return session.latestMoves;
};

const mistakeIn = (session: GameSession): Mistake | null => {
  if (session.screen === 'results') {
    return null;
  }

  return session.mistake;
};

/** Bumps the hand when the human knocks, just as a bot's box bumps. Hints only show on the human's turn. */
const railClass = (session: GameSession): string => {
  const { game, lastMove } = session;

  if (lastMove?.player === 'human' && lastMove.move.type === 'knock') {
    return 'rail knocking';
  }

  if (isHinting(session) && whoseTurn(game) === 'human') {
    return 'rail hinting';
  }

  return 'rail';
};

export function GameScreen({ session, dispatch }: Props): JSX.Element {
  const { game, lastMove, finished } = session;
  const hints = isHinting(session);
  const mistake = mistakeIn(session);
  const latestMoves = latestMovesIn(session);
  const railRef = useRef<HTMLElement>(null);
  const seatsRef = useRef<HTMLDivElement>(null);
  const [chosenFrom, setChosenFrom] = useState<DOMRect | null>(null);

  const playCard = (card: Card, from: DOMRect): void => {
    setChosenFrom(from);
    dispatch({ type: 'play-card', card });
  };

  useCardKeys(railRef, humansTurn(session), hints);

  return (
    <main class="game">
      <header class="game-header">
        <h1>
          <SmallLogo />
        </h1>
        <Menu hasGameToLeave={session.screen === 'playing'} dispatch={dispatch} />
      </header>
      <div class="seats" ref={seatsRef}>
        {BOTS.map((bot) => (
          <BotSeat key={bot} bot={bot} game={game} lastMove={lastMove} latestMove={latestMoves[bot]} finished={finished} />
        ))}
      </div>
      <section class="table" aria-label="Table">
        {SUITS.map((suit) => (
          <SuitRow
            key={suit}
            suit={suit}
            run={game.table[suit]}
            hints={hints}
            findStart={() => findStartOf(lastMove, seatsRef.current, chosenFrom)}
          />
        ))}
      </section>
      <section class={railClass(session)} aria-label="Your cards" ref={railRef}>
        <MoveAnnouncement lastMove={lastMove} finished={finished} />
        <div class="prompt">
          <p class={`status ${statusTone(game, { hints, mistake })}`} role="status">
            {/* Screen readers only speak when something is added, so each mistake adds its words again. */}
            <span key={mistake?.attempt}>{statusLine(game, { hints, mistake })}</span>
          </p>
          <HintOffer session={session} dispatch={dispatch} />
        </div>
        <Hand game={game} hints={hints} mistake={mistake} playCard={playCard} />
        <KnockButton game={game} hints={hints} mistake={mistake} onClick={() => dispatch({ type: 'knock' })} />
      </section>
    </main>
  );
}
