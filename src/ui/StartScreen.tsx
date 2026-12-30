import type { JSX } from 'preact';
import { BOTS } from '../engine/bots';
import type { StartSession } from '../session/session';
import { PLAYER_NAMES } from '../session/wording';
import { FasterBotsSwitch, SoundSwitch } from './Switches';
import type { Dispatch } from './useSession';

type Props = Readonly<{ session: StartSession; dispatch: Dispatch }>;

export function StartScreen({ session, dispatch }: Props): JSX.Element {
  return (
    <main class="panel-screen">
      <h1 class="title">Diamonds</h1>
      <p>Be the first to play all your cards.</p>
      <ul class="opponents" aria-label="You will play against">
        {BOTS.map((bot) => (
          <li key={bot}>{PLAYER_NAMES[bot]}</li>
        ))}
      </ul>
      <div class="panel">
        <FasterBotsSwitch isOn={session.fasterBots} dispatch={dispatch} />
        <SoundSwitch isOn={session.sound} dispatch={dispatch} />
        <button type="button" class="main-button" onClick={() => dispatch({ type: 'deal' })}>
          Deal the cards
        </button>
        <button type="button" class="link-button" onClick={() => dispatch({ type: 'open-how-to-play' })}>
          How to play
        </button>
      </div>
    </main>
  );
}
