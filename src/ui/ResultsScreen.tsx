import type { JSX } from 'preact';
import { finishingOrder } from '../engine/finishingOrder';
import type { Card } from '../engine/cards';
import type { Hands, Player } from '../engine/game';
import { PLAYERS } from '../engine/game';
import { sortHand } from '../session/hands';
import type { Mood } from '../session/mood';
import { moodAtEnd } from '../session/mood';
import type { ResultsSession } from '../session/session';
import { canPlayOn } from '../session/session';
import { cardName, cardsLeftText, PLACE_LABELS, placeName, PLAYER_NAMES } from '../session/wording';
import { BotFace } from './BotFace';
import { CardFace } from './CardFace';
import { Confetti } from './Confetti';
import { focusOnArrival } from './focusOnArrival';
import { HumanFace } from './HumanFace';
import { Menu } from './Menu';
import type { Dispatch } from './useSession';

type SessionProps = Readonly<{ session: ResultsSession }>;

const heading = ({ finished, game, seed }: ResultsSession): string => {
  const [winner] = finished;

  if (winner === 'human') {
    return 'You won!';
  }

  if (finished.length === 1) {
    return `${PLAYER_NAMES[game.winner]} won`;
  }

  return `You came ${placeName(finishingOrder(finished, game, seed), 'human')}`;
};

const summary = (session: ResultsSession): string => {
  const { player, move } = session.lastMove;

  if (canPlayOn(session)) {
    return "Here's how many cards everyone else has left.";
  }

  if (player === 'human' && move.type === 'play') {
    return `You finished on the ${cardName(move.card)}. Here's what the others had left, and where they finished.`;
  }

  return 'Everyone else finished first. Here are the cards you had left.';
};

/** The card the human finished on, or the face of the bot in first place if they didn't. */
function Winner({ session: { finished, lastMove } }: SessionProps): JSX.Element | null {
  const [first] = finished;
  const { player, move } = lastMove;

  if (player !== 'human' && first !== undefined && first !== 'human') {
    return (
      <div class="winner">
        <BotFace bot={first} mood="happy" />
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

function Face({ player, mood }: Readonly<{ player: Player; mood: Mood }>): JSX.Element {
  if (player === 'human') {
    return <HumanFace mood={mood} />;
  }

  return <BotFace bot={player} mood={mood} />;
}

type LeftoverCardsProps = Readonly<{ player: Player; cards: readonly Card[] }>;

function LeftoverCards({ player, cards }: LeftoverCardsProps): JSX.Element | null {
  if (cards.length === 0) {
    return null;
  }

  return (
    <ul class="leftover-cards" aria-label={PLAYER_NAMES[player]}>
      {cards.map((card) => (
        <li key={cardName(card)}>
          <span role="img" aria-label={cardName(card)}>
            <CardFace card={card} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The number of cards a bot is holding, without giving away which ones they are. */
function FaceDownCards({ count }: Readonly<{ count: number }>): JSX.Element {
  return (
    <span class="face-down-cards">
      <span class="visually-hidden">{cardsLeftText(count)}</span>
      <span class="card-back" aria-hidden="true">
        {count}
      </span>
    </span>
  );
}

type CardsProps = LeftoverCardsProps & Readonly<{ isStillPlaying: boolean }>;

/** Seeing the bots' cards would be an unfair advantage if the human plays on, so they stay hidden until the game is over. */
function Cards({ player, cards, isStillPlaying }: CardsProps): JSX.Element {
  if (isStillPlaying && player !== 'human') {
    return <FaceDownCards count={cards.length} />;
  }

  return <LeftoverCards player={player} cards={cards} />;
}

type PlaceProps = Readonly<{ label: string | undefined }>;

function Place({ label }: PlaceProps): JSX.Element {
  if (label === undefined) {
    return (
      <span class="place">
        <span aria-hidden="true">–</span>
        <span class="visually-hidden">Still playing</span>
      </span>
    );
  }

  return <span class="place">{label}</span>;
}

/** The winner, then everyone else in their usual order, because nobody else has a place yet. */
const orderSoFar = (winner: Player): readonly Player[] => [winner, ...PLAYERS.filter((player) => player !== winner)];

type OrderProps = Readonly<{
  order: readonly Player[];
  finished: readonly Player[];
  placeCount: number;
  hands: Hands;
}>;

/**
 * Only the first few players have a place if the game could still be played on. The cards are the ones everyone had left
 * when the human's game ended, before the bots carried on.
 */
function FinishingOrder({ order, finished, placeCount, hands }: OrderProps): JSX.Element {
  const labels = PLACE_LABELS.slice(0, placeCount);

  return (
    <ol class="places" aria-label="Finishing order">
      {order.map((player, index) => (
        <li key={player}>
          <Place label={labels[index]} />
          <Face player={player} mood={moodAtEnd(player, finished)} />
          <span class="place-name">{PLAYER_NAMES[player]}</span>
          <Cards player={player} cards={sortHand(hands[player])} isStillPlaying={labels[index] === undefined} />
        </li>
      ))}
    </ol>
  );
}

function Outcome({ session }: SessionProps): JSX.Element {
  const { finished, game, seed } = session;

  if (canPlayOn(session)) {
    return (
      <FinishingOrder order={orderSoFar(game.winner)} finished={finished} placeCount={1} hands={game.hands} />
    );
  }

  return (
    <FinishingOrder
      order={finishingOrder(finished, game, seed)}
      finished={finished}
      placeCount={PLACE_LABELS.length}
      hands={game.hands}
    />
  );
}

type DispatchProps = SessionProps & Readonly<{ dispatch: Dispatch }>;

function PlayOnButton({ session, dispatch }: DispatchProps): JSX.Element | null {
  if (!canPlayOn(session)) {
    return null;
  }

  return (
    <button
      type="button"
      class="link-button"
      title="Carry on for second, third or fourth place"
      onClick={() => dispatch({ type: 'play-on' })}
    >
      <span>Play on</span>
    </button>
  );
}

function Celebration({ isCelebrating }: Readonly<{ isCelebrating: boolean }>): JSX.Element | null {
  if (!isCelebrating) {
    return null;
  }

  return <Confetti />;
}

type Props = DispatchProps & Readonly<{ hasJustFinished: boolean }>;

export function ResultsScreen({ session, hasJustFinished, dispatch }: Props): JSX.Element {
  const { finished, animations } = session;

  return (
    <main class="panel-screen results">
      <div class="corner">
        <Menu hasGameToLeave={false} dispatch={dispatch} />
      </div>
      <Celebration isCelebrating={hasJustFinished && animations && finished[0] === 'human'} />
      <Winner session={session} />
      <h1 class="title" tabIndex={-1} ref={focusOnArrival}>
        {heading(session)}
      </h1>
      <p>{summary(session)}</p>
      <Outcome session={session} />
      <div class="results-buttons">
        <button type="button" class="main-button" onClick={() => dispatch({ type: 'deal' })}>
          New game
        </button>
        <div class="results-links">
          <PlayOnButton session={session} dispatch={dispatch} />
          <button type="button" class="link-button" onClick={() => dispatch({ type: 'open-your-results' })}>
            <span>Your results</span>
          </button>
        </div>
      </div>
    </main>
  );
}
