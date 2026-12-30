import type { CSSProperties, JSX } from 'preact';
import type { Rank, Suit } from '../engine/cards';
import { RANKS } from '../engine/cards';
import type { Run } from '../engine/game';
import { isComplete, nextCardsText, runText } from '../session/wording';
import { CardFace, SuitIcon } from './CardFace';

/** Each card has a fixed place in its row, from the Ace on the left to the King on the right. */
const placeFor = (rank: Rank): CSSProperties => ({ '--place': rank - 1 });

function RowCards({ suit, run }: Readonly<{ suit: Suit; run: Run }>): JSX.Element {
  if (run === null) {
    return (
      <span class="row-place empty-place" style={placeFor(7)}>
        7<SuitIcon suit={suit} />
      </span>
    );
  }

  if (isComplete(run)) {
    return (
      <span class="row-place pile" style={placeFor(7)}>
        <CardFace card={{ suit, rank: 13 }} />
      </span>
    );
  }

  return (
    <>
      {RANKS.filter((rank) => rank >= run.low && rank <= run.high).map((rank) => (
        <span key={rank} class="row-place" style={placeFor(rank)}>
          <CardFace card={{ suit, rank }} />
        </span>
      ))}
    </>
  );
}

export function SuitRow({ suit, run }: Readonly<{ suit: Suit; run: Run }>): JSX.Element {
  return (
    <div class="suit-row" role="img" aria-label={runText(suit, run)} title={nextCardsText(suit, run)}>
      <div class="row-cards">
        <RowCards suit={suit} run={run} />
      </div>
    </div>
  );
}
