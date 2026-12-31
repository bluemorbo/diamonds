import type { JSX } from 'preact';
import type { Bot, Move } from '../engine/bots';
import type { Card } from '../engine/cards';
import type { Game, Player } from '../engine/game';
import { whoseTurn } from '../engine/game';
import { moodOf } from '../session/mood';
import type { LastMove } from '../session/session';
import { cardName, PLACE_LABELS, PLAYER_NAMES, rankLabel } from '../session/wording';
import { BotFace } from './BotFace';
import { SuitIcon } from './CardFace';

const countText = (count: number): string => {
  if (count === 1) {
    return '1 card left';
  }

  return `${count} cards left`;
};

/** The front card of a fan is the last one, because each covers the one before it. */
const numberOn = (card: number, count: number): number | null => {
  if (card === count - 1) {
    return count;
  }

  return null;
};

/** Phones show one card back. Larger screens have room to show every card. Both have the number on the front one. */
function CardsLeft({ count }: Readonly<{ count: number }>): JSX.Element {
  const cards = Array.from({ length: count }, (_, index) => index);

  // Both keep their places, so that the box stays the same size and the last card can be seen leaving it.
  if (count === 0) {
    return (
      <>
        <span class="card-back card-count none" aria-hidden="true" />
        <span class="card-fan" aria-hidden="true" />
      </>
    );
  }

  return (
    <>
      <span class="visually-hidden">{countText(count)}</span>
      <span class="card-back card-count" aria-hidden="true">
        {count}
      </span>
      <span class="card-fan" aria-hidden="true">
        {cards.map((card) => (
          <span key={card} class="card-back">
            {numberOn(card, count)}
          </span>
        ))}
      </span>
    </>
  );
}

const isKnock = (bot: Bot, lastMove: LastMove | null): boolean =>
  lastMove?.player === bot && lastMove.move.type === 'knock';

function PlayedCard({ card }: Readonly<{ card: Card }>): JSX.Element {
  return (
    <span class={`badge played ${card.suit}`}>
      <span class="visually-hidden">{`Played the ${cardName(card)}`}</span>
      <span aria-hidden="true">{rankLabel(card.rank)}</span>
      <SuitIcon suit={card.suit} />
    </span>
  );
}

type BadgeProps = Readonly<{ isThinking: boolean; latestMove: Move | null; place: string | undefined }>;

/** What the bot is doing, or what it did on its latest turn. Once it has finished, it is the place it came. */
function Badge({ isThinking, latestMove, place }: BadgeProps): JSX.Element | null {
  if (place !== undefined) {
    return <span class="badge">{place}</span>;
  }

  if (isThinking) {
    return (
      <span class="badge">
        <span class="visually-hidden">Thinking</span>
        <span aria-hidden="true">•••</span>
      </span>
    );
  }

  if (latestMove === null) {
    return null;
  }

  if (latestMove.type === 'play') {
    return <PlayedCard card={latestMove.card} />;
  }

  return <span class="badge knocked">Knocked</span>;
}

const seatClass = (bot: Bot, isThinking: boolean, lastMove: LastMove | null): string => {
  if (isKnock(bot, lastMove)) {
    return `seat ${bot} knocking`;
  }

  if (isThinking && lastMove?.move.type === 'play') {
    return `seat ${bot} thinking after-card`;
  }

  if (isThinking) {
    return `seat ${bot} thinking`;
  }

  return `seat ${bot}`;
};

const seatTip = (name: string, count: number, place: string | undefined): string => {
  if (place !== undefined) {
    return `${name} finished ${place}`;
  }

  return `${name} has ${countText(count)}`;
};

type Props = Readonly<{
  bot: Bot;
  game: Game;
  lastMove: LastMove | null;
  latestMove: Move | null;
  finished: readonly Player[];
}>;

export function BotSeat({ bot, game, lastMove, latestMove, finished }: Props): JSX.Element {
  const isThinking = whoseTurn(game) === bot;
  const count = game.hands[bot].length;
  const name = PLAYER_NAMES[bot];
  const place = PLACE_LABELS[finished.indexOf(bot)];

  return (
    <div
      class={seatClass(bot, isThinking, lastMove)}
      role="group"
      aria-label={name}
      title={seatTip(name, count, place)}
    >
      <BotFace bot={bot} mood={moodOf(bot, game, latestMove, finished)} />
      <span class="seat-name">{name}</span>
      <CardsLeft count={count} />
      <Badge isThinking={isThinking} latestMove={latestMove} place={place} />
    </div>
  );
}
