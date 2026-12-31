import type { ComponentChildren, JSX } from 'preact';
import { useErrorBoundary } from 'preact/hooks';
import { focusOnArrival } from './focusOnArrival';

const reportCrash = (error: unknown): void => {
  console.error('The game crashed', error);
};

type Props = Readonly<{ restart: () => void; children: ComponentChildren }>;

/** Shows a message instead of a blank page if anything inside it crashes. */
export function CrashGuard({ restart, children }: Props): JSX.Element {
  const boundary: readonly unknown[] = useErrorBoundary(reportCrash);
  const crash = boundary[0];

  if (crash === undefined) {
    return <>{children}</>;
  }

  return (
    <main class="panel-screen crash">
      <h1 class="title" tabIndex={-1} ref={focusOnArrival}>
        Something went wrong
      </h1>
      <p>Sorry, the game has stopped working. Starting a new game should fix it.</p>
      <button type="button" class="main-button" onClick={restart}>
        Start a new game
      </button>
    </main>
  );
}
