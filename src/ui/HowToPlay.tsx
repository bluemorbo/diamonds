import type { ComponentChildren, JSX, TargetedMouseEvent } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Rank } from '../engine/cards';
import { CardFace } from './CardFace';
import { closeDialog, Dialog } from './Dialog';

type PictureProps = Readonly<{ label: string; children: ComponentChildren }>;

function Picture({ label, children }: PictureProps): JSX.Element {
  return (
    <div class="picture" role="img" aria-label={label}>
      {children}
    </div>
  );
}

const RUN_RANKS: readonly Rank[] = [5, 6, 7, 8, 9];

function RunPicture(): JSX.Element {
  return (
    <Picture label="The 5 to the 9 of Diamonds in a row. The row grows down to the Ace on the left and up to the King on the right.">
      <div class="picture-cards">
        {RUN_RANKS.map((rank) => (
          <CardFace key={rank} card={{ suit: 'diamonds', rank }} />
        ))}
      </div>
      <div class="picture-ends">
        <span>← Down to Ace</span>
        <span>Up to King →</span>
      </div>
    </Picture>
  );
}

function HandPicture(): JSX.Element {
  return (
    <Picture label="Three cards in a hand. The 10 of Diamonds is raised with a gold edge, because it can be played.">
      <div class="picture-cards apart">
        <span class="unplayable">
          <CardFace card={{ suit: 'spades', rank: 2 }} />
        </span>
        <span class="playable">
          <CardFace card={{ suit: 'diamonds', rank: 10 }} />
        </span>
        <span class="unplayable">
          <CardFace card={{ suit: 'clubs', rank: 12 }} />
        </span>
      </div>
    </Picture>
  );
}

function LastCardPicture(): JSX.Element {
  return (
    <Picture label="A last card being played.">
      <div class="picture-cards">
        <span class="last-card">
          <CardFace card={{ suit: 'hearts', rank: 13 }} />
        </span>
      </div>
    </Picture>
  );
}

type Rule = Readonly<{ title: string; detail: string }>;
type Panel = Readonly<{ Picture: () => JSX.Element; rules: readonly Rule[] }>;

const FIRST_PANEL: Panel = {
  Picture: RunPicture,
  rules: [
    { title: 'Start with the 7 of Diamonds.', detail: 'Whoever holds it goes first.' },
    {
      title: 'Build each suit out from its 7.',
      detail: 'On your turn, play a 7, or the next card at either end of a suit.',
    },
  ],
};

const PANELS: readonly Panel[] = [
  FIRST_PANEL,
  {
    Picture: HandPicture,
    rules: [
      { title: 'If you can play, you must.', detail: 'Turn on "Show hints" if you want help spotting a card.' },
      { title: 'Nothing to play? Knock.', detail: 'Your turn passes to the next player.' },
    ],
  },
  {
    Picture: LastCardPicture,
    rules: [{ title: 'Empty your hand first to win.', detail: 'If a bot gets there first, you can play on for second.' }],
  },
];

type ButtonLabelProps = Readonly<{ isLastPanel: boolean }>;

function ForwardLabel({ isLastPanel }: ButtonLabelProps): JSX.Element {
  if (isLastPanel) {
    return <>Got it</>;
  }

  return <>Next</>;
}

function BackButton({ isShown, onClick }: Readonly<{ isShown: boolean; onClick: () => void }>): JSX.Element | null {
  if (!isShown) {
    return null;
  }

  return (
    <button type="button" class="link-button" onClick={onClick}>
      Back
    </button>
  );
}

export function HowToPlay({ onClose }: Readonly<{ onClose: () => void }>): JSX.Element {
  const [position, setPosition] = useState(0);
  const forwardButton = useRef<HTMLButtonElement>(null);
  const isLastPanel = position === PANELS.length - 1;
  const { Picture: PanelPicture, rules } = PANELS[position] ?? FIRST_PANEL;

  const goForward = (event: TargetedMouseEvent<HTMLButtonElement>): void => {
    if (isLastPanel) {
      closeDialog(event);
      return;
    }

    setPosition(position + 1);
  };

  const goBack = (): void => {
    // The Back button is about to disappear from the first panel, so the keyboard needs somewhere else to be.
    if (position === 1) {
      forwardButton.current?.focus();
    }

    setPosition(position - 1);
  };

  return (
    <Dialog title="How to play" onClose={onClose}>
      <button type="button" class="close-button" aria-label="Close" title="Close" onClick={closeDialog}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5 5 19" />
        </svg>
      </button>
      <div class="panel-content" aria-live="polite">
        <PanelPicture />
        <ul>
          {rules.map(({ title, detail }) => (
            <li key={title}>
              <strong>{title}</strong> {detail}
            </li>
          ))}
        </ul>
      </div>
      <div class="panel-controls">
        <BackButton isShown={position > 0} onClick={goBack} />
        <span class="panel-position">
          {position + 1} of {PANELS.length}
        </span>
        <button type="button" class="main-button" ref={forwardButton} onClick={goForward}>
          <ForwardLabel isLastPanel={isLastPanel} />
        </button>
      </div>
    </Dialog>
  );
}
