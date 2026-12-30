import type { JSX } from 'preact';
import { useRef } from 'preact/hooks';
import { BOTS } from '../engine/bots';
import { hasCard, SUITS } from '../engine/cards';
import type { PlayingGame } from '../engine/game';
import { canKnock, validCards } from '../engine/game';
import { sortHand } from '../session/hands';
import type { LastMove, PlayingSession } from '../session/session';
import { statusLine } from '../session/statusLine';
import { cardName, cardTip, knockTip, moveText } from '../session/wording';
import { BotSeat } from './BotSeat';
import { CardFace, SuitIcon } from './CardFace';
import { Menu } from './Menu';
import { SuitRow } from './SuitRow';
import { useCardKeys } from './useCardKeys';
import type { Dispatch } from './useSession';

type Props = Readonly<{ session: PlayingSession; dispatch: Dispatch }>;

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

function Hand({ session: { game }, dispatch }: Props): JSX.Element {
  const isHumansTurn = game.turn === 'human';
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
            onClick={() => dispatch({ type: 'play-card', card })}
          >
            <CardFace card={card} />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The game when it is the human's to play, or null when it isn't. It changes with every turn. */
const humansTurn = ({ game, dialog }: PlayingSession): PlayingGame | null => {
  if (game.turn !== 'human' || dialog !== null) {
    return null;
  }

  return game;
};

export function GameScreen({ session, dispatch }: Props): JSX.Element {
  const { game, lastMove } = session;
  const railRef = useRef<HTMLElement>(null);

  useCardKeys(railRef, humansTurn(session));

  return (
    <main class="game">
      <header class="game-header">
        <h1>
          <SuitIcon suit="diamonds" />
          Diamonds
        </h1>
        <Menu sound={session.sound} dispatch={dispatch} />
      </header>
      <div class="seats">
        {BOTS.map((bot) => (
          <BotSeat key={bot} bot={bot} session={session} />
        ))}
      </div>
      <section class="table" aria-label="Table">
        {SUITS.map((suit) => (
          <SuitRow key={suit} suit={suit} run={game.table[suit]} />
        ))}
      </section>
      <section class="rail" aria-label="Your turn" ref={railRef}>
        <MoveAnnouncement lastMove={lastMove} />
        <p class="status" role="status">
          {statusLine(game)}
        </p>
        <Hand session={session} dispatch={dispatch} />
        <button
          type="button"
          class="knock-button"
          title={knockTip(game)}
          disabled={game.turn !== 'human' || !canKnock(game)}
          onClick={() => dispatch({ type: 'knock' })}
        >
          Knock
        </button>
      </section>
    </main>
  );
}
