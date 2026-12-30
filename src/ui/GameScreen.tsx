import type { JSX, TargetedMouseEvent } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { BOTS } from '../engine/bots';
import type { Card } from '../engine/cards';
import { hasCard, SUITS } from '../engine/cards';
import type { Game, Player } from '../engine/game';
import { canKnock, validCards, whoseTurn } from '../engine/game';
import { sortHand } from '../session/hands';
import type { LastMove, PlayingSession, ResultsSession } from '../session/session';
import { statusLine } from '../session/statusLine';
import { cardName, cardTip, knockTip, moveText } from '../session/wording';
import { BotSeat } from './BotSeat';
import { CardFace, SuitIcon } from './CardFace';
import { Menu } from './Menu';
import { SuitRow } from './SuitRow';
import { findStartOf } from './useArrival';
import { useCardKeys } from './useCardKeys';
import type { Dispatch } from './useSession';

/** A finished game stays on the screen for a moment, so that the last card can be seen landing. */
type GameSession = PlayingSession | ResultsSession;

type Props = Readonly<{ session: GameSession; dispatch: Dispatch }>;

/** Tells screen readers about each move. The status line then says whose turn it is. */
function MoveAnnouncement({ lastMove }: Readonly<{ lastMove: LastMove | null }>): JSX.Element {
  if (lastMove === null) {
    return <p class="visually-hidden" aria-live="polite" />;
  }

  return (
    <p class="visually-hidden" aria-live="polite">
      {moveText(lastMove)}
    </p>
  );
}

const handClass = (isHumansTurn: boolean): string => {
  if (isHumansTurn) {
    return 'hand choosing';
  }

  return 'hand';
};

type HandProps = Readonly<{ game: Game; playCard: (card: Card, from: DOMRect) => void }>;

function Hand({ game, playCard }: HandProps): JSX.Element {
  const isHumansTurn = whoseTurn(game) === 'human';
  const valid = validCards(game);

  return (
    <ul class={handClass(isHumansTurn)} aria-label="Your hand">
      {sortHand(game.hands.human).map((card) => (
        <li key={cardName(card)}>
          <button
            type="button"
            aria-label={cardName(card)}
            title={cardTip(game, card)}
            disabled={!isHumansTurn || !hasCard(valid, card)}
            onClick={(event: TargetedMouseEvent<HTMLButtonElement>) =>
              playCard(card, event.currentTarget.getBoundingClientRect())
            }
          >
            <CardFace card={card} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The game when it is the human's to play, or null when it isn't. It changes with every turn. */
const humansTurn = ({ game, dialog }: GameSession): Game | null => {
  if (whoseTurn(game) !== 'human' || dialog !== null) {
    return null;
  }

  return game;
};

const knockedIn = (session: GameSession): readonly Player[] => {
  if (session.screen === 'results') {
    return [];
  }

  return session.knocked;
};

/** Bumps the hand when the human knocks, just as a bot's box bumps. */
const railClass = (lastMove: LastMove | null): string => {
  if (lastMove?.player === 'human' && lastMove.move.type === 'knock') {
    return 'rail knocking';
  }

  return 'rail';
};

export function GameScreen({ session, dispatch }: Props): JSX.Element {
  const { game, lastMove } = session;
  const knocked = knockedIn(session);
  const railRef = useRef<HTMLElement>(null);
  const seatsRef = useRef<HTMLDivElement>(null);
  const [chosenFrom, setChosenFrom] = useState<DOMRect | null>(null);

  const playCard = (card: Card, from: DOMRect): void => {
    setChosenFrom(from);
    dispatch({ type: 'play-card', card });
  };

  useCardKeys(railRef, humansTurn(session));

  return (
    <main class="game">
      <header class="game-header">
        <h1>
          <SuitIcon suit="diamonds" />
          Diamonds
        </h1>
        <Menu sound={session.sound} animations={session.animations} dispatch={dispatch} />
      </header>
      <div class="seats" ref={seatsRef}>
        {BOTS.map((bot) => (
          <BotSeat key={bot} bot={bot} game={game} lastMove={lastMove} hasKnocked={knocked.includes(bot)} />
        ))}
      </div>
      <section class="table" aria-label="Table">
        {SUITS.map((suit) => (
          <SuitRow
            key={suit}
            suit={suit}
            run={game.table[suit]}
            findStart={() => findStartOf(lastMove, seatsRef.current, chosenFrom)}
          />
        ))}
      </section>
      <section class={railClass(lastMove)} aria-label="Your turn" ref={railRef}>
        <MoveAnnouncement lastMove={lastMove} />
        <p class="status" role="status">
          {statusLine(game)}
        </p>
        <Hand game={game} playCard={playCard} />
        <button
          type="button"
          class="knock-button"
          title={knockTip(game)}
          disabled={whoseTurn(game) !== 'human' || !canKnock(game)}
          onClick={() => dispatch({ type: 'knock' })}
        >
          Knock
        </button>
      </section>
    </main>
  );
}
