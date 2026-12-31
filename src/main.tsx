import { render } from 'preact';
import { App } from './App';
import { whenCourtArtIsReady } from './courtArt';
import type { Seed } from './engine/random';
import { createKnockSound } from './knockSound';
import { clearSession, loadSession, loadSettings, saveSession } from './savedSession';
import { loadTally, saveTally } from './savedTally';
import type { StartSession } from './session/session';
import { newSession } from './session/session';
import './styles.css';

const firstSeed = (): Seed => Math.floor(Math.random() * 2 ** 32);

const root = document.getElementById('app');

if (root === null) {
  throw new Error('Missing #app element');
}

/** The start screen, with the settings from the player's last visit. */
const freshSession = (): StartSession => newSession(firstSeed(), loadSettings());

/** After a crash, the settings are all that is kept, in case the game itself is what went wrong. */
const restart = (): void => {
  const session = freshSession();

  // Cleared first, so that the broken game is gone even if the new session can't be saved.
  clearSession();
  saveSession(session);
  location.reload();
};

render(
  <App
    initialSession={loadSession() ?? freshSession()}
    playKnock={createKnockSound()}
    saveSession={saveSession}
    initialTally={loadTally()}
    saveTally={saveTally}
    restart={restart}
    whenCourtArtIsReady={whenCourtArtIsReady}
  />,
  root,
);
