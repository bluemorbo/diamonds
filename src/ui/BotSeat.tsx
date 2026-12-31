import type { JSX } from 'preact';
import type { Bot } from '../engine/bots';
import type { Game, Player } from '../engine/game';
import { whoseTurn } from '../engine/game';
import { moodOf } from '../session/mood';
import type { LastMove } from '../session/session';
import { PLAYER_NAMES } from '../session/wording';
import { BotFace } from './BotFace';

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

function Badge({ isThinking, hasKnocked }: Readonly<{ isThinking: boolean; hasKnocked: boolean }>): JSX.Element | null {
  if (isThinking) {
    return (
      <span class="badge">
        <span class="visually-hidden">Thinking</span>
        <span aria-hidden="true">•••</span>
      </span>
    );
  }

  if (hasKnocked) {
    return <span class="badge knocked">Knocked</span>;
  }

  return null;
}

const seatClass = (bot: Bot, isThinking: boolean, isKnocking: boolean): string => {
  if (isKnocking) {
    return `seat ${bot} knocking`;
  }

  if (isThinking) {
    return `seat ${bot} thinking`;
  }

  return `seat ${bot}`;
};

type Props = Readonly<{ bot: Bot; game: Game; lastMove: LastMove | null; knocked: readonly Player[] }>;

export function BotSeat({ bot, game, lastMove, knocked }: Props): JSX.Element {
  const isThinking = whoseTurn(game) === bot;
  const count = game.hands[bot].length;
  const name = PLAYER_NAMES[bot];

  return (
    <div
      class={seatClass(bot, isThinking, isKnock(bot, lastMove))}
      role="group"
      aria-label={name}
      title={`${name} has ${countText(count)}`}
    >
      <BotFace bot={bot} mood={moodOf(bot, game, knocked)} />
      <span class="seat-name">{name}</span>
      <CardsLeft count={count} />
      <Badge isThinking={isThinking} hasKnocked={knocked.includes(bot)} />
    </div>
  );
}
