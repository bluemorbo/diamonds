import { render } from 'preact';
import { App } from './App';
import type { Seed } from './engine/random';
import { createKnockSound } from './knockSound';
import { clearSession, loadSession, saveSession } from './savedSession';
import { newSession } from './session/session';
import './styles.css';

const firstSeed = (): Seed => Math.floor(Math.random() * 2 ** 32);

const root = document.getElementById('app');

if (root === null) {
  throw new Error('Missing #app element');
}

const restart = (): void => {
  clearSession();
  location.reload();
};

render(
  <App
    initialSession={loadSession() ?? newSession(firstSeed())}
    playKnock={createKnockSound()}
    saveSession={saveSession}
    restart={restart}
  />,
  root,
);
