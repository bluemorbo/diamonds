import type { JSX } from 'preact';
import type { Rank } from '../engine/cards';
import { CardFace } from './CardFace';
import { closeDialog, Dialog } from './Dialog';

const EXAMPLE_RANKS: readonly Rank[] = [5, 6, 7, 8, 9];

export function HowToPlay({ onClose }: Readonly<{ onClose: () => void }>): JSX.Element {
  return (
    <Dialog title="How to play" onClose={onClose}>
      <button type="button" class="close-button" aria-label="Close" title="Close" onClick={closeDialog}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5 5 19" />
        </svg>
      </button>
      <div
        class="example"
        role="img"
        aria-label="The 5 to the 9 of Diamonds in a row. The row grows down to the Ace on the left and up to the King on the right."
      >
        <div class="example-cards">
          {EXAMPLE_RANKS.map((rank) => (
            <CardFace key={rank} card={{ suit: 'diamonds', rank }} />
          ))}
        </div>
        <div class="example-ends">
          <span>← Down to Ace</span>
          <span>Up to King →</span>
        </div>
      </div>
      <ol>
        <li>
          <strong>Start with the 7 of Diamonds.</strong> Whoever holds it goes first.
        </li>
        <li>
          <strong>Build each suit out from its 7.</strong> On your turn, play a 7, or the next card at either end of a
          suit.
        </li>
        <li>
          <strong>If you can play, you must.</strong> Cards you can play are raised.
        </li>
        <li>
          <strong>Nothing to play? Knock.</strong> Your turn passes to the next player.
        </li>
        <li>
          <strong>Empty your hand first to win.</strong> The game ends straight away.
        </li>
      </ol>
      <button type="button" class="main-button" onClick={closeDialog}>
        Got it
      </button>
    </Dialog>
  );
}
