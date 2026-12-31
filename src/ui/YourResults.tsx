import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Tally } from '../session/tally';
import { gamesPlayed } from '../session/tally';
import { closeDialog, Dialog } from './Dialog';

const BARS: readonly Readonly<{ outcome: keyof Tally; name: string }>[] = [
  { outcome: 'first', name: 'First' },
  { outcome: 'second', name: 'Second' },
  { outcome: 'third', name: 'Third' },
  { outcome: 'fourth', name: 'Fourth' },
  { outcome: 'unfinished', name: "Didn't finish" },
];

type TallyProps = Readonly<{ tally: Tally }>;

/** The longest bar fills the width, and the rest are in proportion to it. */
function Chart({ tally }: TallyProps): JSX.Element {
  const longest = Math.max(...Object.values(tally));

  return (
    <ul class="chart">
      {BARS.map(({ outcome, name }) => (
        <li key={outcome}>
          <span class="bar-name">{name}</span>{' '}
          <span class={`bar ${outcome}`} style={{ '--share': tally[outcome] / longest }} />
          <span class="bar-count">{tally[outcome]}</span>
        </li>
      ))}
    </ul>
  );
}

type ResultsProps = TallyProps & Readonly<{ onClear: () => void }>;

function Results({ tally, onClear }: ResultsProps): JSX.Element {
  const played = gamesPlayed(tally);

  if (played === 0) {
    return (
      <>
        <p>Finish a game to see how often you come first, second, third and fourth.</p>
        <button type="button" class="main-button" onClick={closeDialog}>
          Done
        </button>
      </>
    );
  }

  return (
    <>
      <dl class="tally">
        <div>
          <dt>Played</dt>
          <dd>{played}</dd>
        </div>
        <div>
          <dt>Won</dt>
          <dd>{tally.first}</dd>
        </div>
      </dl>
      <Chart tally={tally} />
      <div class="your-results-buttons">
        <button type="button" class="main-button" onClick={closeDialog}>
          Done
        </button>
        <button type="button" class="link-button" onClick={onClear}>
          Clear results
        </button>
      </div>
    </>
  );
}

type Props = TallyProps & Readonly<{ clearResults: () => void; onClose: () => void }>;

/** Asks before clearing in the same dialog, so that closing it always returns the focus to whatever opened it. */
export function YourResults({ tally, clearResults, onClose }: Props): JSX.Element {
  const [isClearing, setIsClearing] = useState(false);

  const clear = (): void => {
    clearResults();
    setIsClearing(false);
  };

  if (isClearing) {
    return (
      <Dialog title="Clear your results?" onClose={onClose}>
        <p>This sets everything back to zero. It can't be undone.</p>
        <button type="button" class="main-button" onClick={() => setIsClearing(false)}>
          Keep them
        </button>
        <button type="button" class="link-button" onClick={clear}>
          Clear results
        </button>
      </Dialog>
    );
  }

  return (
    <Dialog title="Your results" onClose={onClose}>
      <Results tally={tally} onClear={() => setIsClearing(true)} />
    </Dialog>
  );
}
