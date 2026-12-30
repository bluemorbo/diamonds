import type { JSX } from 'preact';
import type { Player } from '../engine/game';
import type { LeftoverHand } from '../session/hands';
import { leftoverHands } from '../session/hands';
import type { LastMove, ResultsSession } from '../session/session';
import { cardName, PLAYER_NAMES } from '../session/wording';
import { BotFace } from './BotFace';
import { CardFace } from './CardFace';
import { Confetti } from './Confetti';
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
        <BotFace bot={player} mood="happy" />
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

  return <BotFace bot={player} mood="unhappy" />;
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

function Celebration({ isCelebrating }: Readonly<{ isCelebrating: boolean }>): JSX.Element | null {
  if (!isCelebrating) {
    return null;
  }

  return <Confetti />;
}

type Props = Readonly<{ session: ResultsSession; hasJustFinished: boolean; dispatch: Dispatch }>;

export function ResultsScreen({ session, hasJustFinished, dispatch }: Props): JSX.Element {
  const { game, lastMove, fasterBots, animations } = session;

  return (
    <main class="panel-screen">
      <Celebration isCelebrating={hasJustFinished && animations && game.winner === 'human'} />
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
