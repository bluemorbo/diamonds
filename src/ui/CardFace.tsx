import type { JSX } from 'preact';
import type { Card, Rank, Suit } from '../engine/cards';
import { rankLabel } from '../session/wording';

const SUIT_SHAPES: Readonly<Record<Suit, string>> = {
  spades:
    'M12 2C9 7 3 10 3 15a4.5 4.5 0 0 0 7.5 3.3L9 22h6l-1.5-3.7A4.5 4.5 0 0 0 21 15c0-5-6-8-9-13z',
  hearts: 'M12 21C6 16 2 12.5 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4.5-4 8-10 13z',
  diamonds: 'M12 1.5 20.5 12 12 22.5 3.5 12z',
  clubs:
    'M12 2a4.6 4.6 0 0 0-4 6.9A4.6 4.6 0 1 0 10.6 17L9 22h6l-1.6-5A4.6 4.6 0 1 0 16 8.9 4.6 4.6 0 0 0 12 2z',
};

type SuitIconProps = Readonly<{ suit: Suit; class?: string }>;

export function SuitIcon({ suit, class: className = '' }: SuitIconProps): JSX.Element {
  return (
    <svg class={`suit-icon ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={SUIT_SHAPES[suit]} />
    </svg>
  );
}

/** Jacks, Queens and Kings have pictures on large screens, which the styles add. */
const COURT_CLASSES: Partial<Readonly<Record<Rank, string>>> = { 11: 'jack', 12: 'queen', 13: 'king' };

/** Only the look of a card. Whatever contains it gives it an accessible name. */
export function CardFace({ card }: Readonly<{ card: Card }>): JSX.Element {
  return (
    <span class={`card ${card.suit} ${COURT_CLASSES[card.rank] ?? ''}`}>
      <span class="card-corner">
        <span>{rankLabel(card.rank)}</span>
        <SuitIcon suit={card.suit} />
      </span>
      <SuitIcon suit={card.suit} class="card-symbol" />
    </span>
  );
}
