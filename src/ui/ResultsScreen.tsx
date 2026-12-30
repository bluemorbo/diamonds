import type { JSX } from 'preact';
import type { Player } from '../engine/game';
import type { LeftoverHand } from '../session/hands';
import { leftoverHands } from '../session/hands';
import type { LastMove, ResultsSession } from '../session/session';
import { cardName, PLAYER_NAMES } from '../session/wording';
import { BotFace } from './BotFace';
import { CardFace } from './CardFace';
import { focusOnArrival } from './focusOnArrival';
import { FasterBotsSwitch } from './Switches';
import type { Dispatch } from './useSession';

const heading = (winner: Player): string => {
  if (winner === 'human') {
    return 'You won!';
  }

  return `${PLAYER_NAMES[winner]} won`;
};

const summary = ({ player, move }: LastMove): string => {
  const leftovers = 'Here are the cards everyone else had left.';

  if (player === 'human' && move.type === 'play') {
    return `You finished on the ${cardName(move.card)}. ${leftovers}`;
  }

  return leftovers;
};

/** The card the human won with, or the face of the bot that beat them. */
function Winner({ player, move }: LastMove): JSX.Element | null {
  if (player !== 'human') {
    return (
      <div class="winner">
        <BotFace bot={player} />
      </div>
    );
  }

  if (move.type === 'knock') {
    return null;
  }

  return (
    <div class="winner" aria-hidden="true">
      <CardFace card={move.card} />
    </div>
  );
}

function LeftoverFace({ player }: Readonly<{ player: Player }>): JSX.Element | null {
  if (player === 'human') {
    return null;
  }

  return <BotFace bot={player} />;
}

function Leftovers({ player, cards }: LeftoverHand): JSX.Element {
  return (
    <div class="leftovers">
      <h2>
        <LeftoverFace player={player} />
        {PLAYER_NAMES[player]}
      </h2>
      <ul aria-label={PLAYER_NAMES[player]}>
        {cards.map((card) => (
          <li key={cardName(card)}>
            <span role="img" aria-label={cardName(card)}>
              <CardFace card={card} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = Readonly<{ session: ResultsSession; dispatch: Dispatch }>;

export function ResultsScreen({ session, dispatch }: Props): JSX.Element {
  const { game, lastMove, fasterBots } = session;

  return (
    <main class="panel-screen">
      <Winner player={lastMove.player} move={lastMove.move} />
      <h1 class="title" tabIndex={-1} ref={focusOnArrival}>
        {heading(game.winner)}
      </h1>
      <p>{summary(lastMove)}</p>
      <div class="leftovers-list">
        {leftoverHands(game).map(({ player, cards }) => (
          <Leftovers key={player} player={player} cards={cards} />
        ))}
      </div>
      <div class="panel">
        <FasterBotsSwitch isOn={fasterBots} dispatch={dispatch} />
        <button type="button" class="main-button" onClick={() => dispatch({ type: 'deal' })}>
          New game
        </button>
      </div>
    </main>
  );
}
