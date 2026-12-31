import type { CSSProperties, JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Card, Rank, Suit } from '../engine/cards';
import { RANKS } from '../engine/cards';
import type { Run } from '../engine/game';
import { isComplete, rowTip, runText } from '../session/wording';
import { CardFace, SuitIcon } from './CardFace';
import type { FindStart } from './useArrival';
import { useArrival } from './useArrival';

/** Each card has a fixed place in its row, from the Ace on the left to the King on the right. */
const placeFor = (rank: Rank): CSSProperties => ({ '--place': rank - 1 });

const ranksIn = (run: Run): readonly Rank[] => {
  if (run === null) {
    return [];
  }

  return RANKS.filter((rank) => rank >= run.low && rank <= run.high);
};

/** The outline showing where a suit's 7 goes. It stays until the 7 has landed on it. */
function EmptyPlace({ suit, cardCount }: Readonly<{ suit: Suit; cardCount: number }>): JSX.Element | null {
  if (cardCount > 1) {
    return null;
  }

  return (
    <span class="row-place empty-place" style={placeFor(7)}>
      7<SuitIcon suit={suit} />
    </span>
  );
}

const tableCardClass = (isArriving: boolean): string => {
  if (isArriving) {
    return 'row-place arriving';
  }

  return 'row-place';
};

type TableCardProps = Readonly<{ card: Card; isArriving: boolean; findStart: FindStart }>;

function TableCard({ card, isArriving, findStart }: TableCardProps): JSX.Element {
  const ref = useRef<HTMLSpanElement>(null);

  useArrival(ref, isArriving, findStart);

  return (
    <span class={tableCardClass(isArriving)} style={placeFor(card.rank)} ref={ref}>
      <CardFace card={card} />
    </span>
  );
}

const pileClass = (isGathering: boolean): string => {
  if (isGathering) {
    return 'row-place pile gathering';
  }

  return 'row-place pile';
};

function Pile({ suit, isGathering }: Readonly<{ suit: Suit; isGathering: boolean }>): JSX.Element {
  return (
    <span class={pileClass(isGathering)} style={placeFor(7)}>
      <CardFace card={{ suit, rank: 13 }} />
    </span>
  );
}

/** Appears once the cards of a finished suit have gathered on top of it. */
function FinishedPile({ suit, run }: Readonly<{ suit: Suit; run: Run }>): JSX.Element | null {
  if (!isComplete(run)) {
    return null;
  }

  return <Pile suit={suit} isGathering={true} />;
}

type RowCardsProps = Readonly<{ suit: Suit; run: Run; findStart: FindStart }>;

function RowCards({ suit, run, findStart }: RowCardsProps): JSX.Element {
  // Only cards played while the table is being watched need to arrive. The others were here already.
  const [firstRun] = useState(run);
  const ranks = ranksIn(run);
  const firstRanks = ranksIn(firstRun);

  if (isComplete(firstRun)) {
    return <Pile suit={suit} isGathering={false} />;
  }

  return (
    <>
      <EmptyPlace suit={suit} cardCount={ranks.length} />
      <FinishedPile suit={suit} run={run} />
      {ranks.map((rank) => (
        <TableCard key={rank} card={{ suit, rank }} isArriving={!firstRanks.includes(rank)} findStart={findStart} />
      ))}
    </>
  );
}

const rowCardsClass = (run: Run): string => {
  if (isComplete(run)) {
    return 'row-cards finished';
  }

  return 'row-cards';
};

type Props = RowCardsProps & Readonly<{ hints: boolean }>;

export function SuitRow({ suit, run, hints, findStart }: Props): JSX.Element {
  return (
    <div class="suit-row" role="img" aria-label={runText(suit, run)} title={rowTip(suit, run, hints)}>
      <div class={rowCardsClass(run)}>
        <RowCards suit={suit} run={run} findStart={findStart} />
      </div>
    </div>
  );
}
