import type { JSX } from 'preact';
import { BOTS } from '../engine/bots';
import type { Rank } from '../engine/cards';
import type { StartSession } from '../session/session';
import { PLAYER_NAMES } from '../session/wording';
import { BotFace } from './BotFace';
import { CardFace } from './CardFace';
import { Logo } from './Logo';
import { Menu } from './Menu';
import { AnimationsSwitch, FasterBotsSwitch, SoundSwitch } from './Switches';
import type { Dispatch } from './useSession';

const TITLE_RANKS: readonly Rank[] = [6, 7, 8];

type Props = Readonly<{ session: StartSession; dispatch: Dispatch }>;

export function StartScreen({ session, dispatch }: Props): JSX.Element {
  return (
    <main class="panel-screen">
      <div class="corner">
        <Menu hasGameToLeave={false} dispatch={dispatch} />
      </div>
      <h1>
        <Logo />
      </h1>
      <div class="title-cards" aria-hidden="true">
        {TITLE_RANKS.map((rank) => (
          <CardFace key={rank} card={{ suit: 'diamonds', rank }} />
        ))}
      </div>
      <p>Be the first to play all your cards.</p>
      <ul class="opponents" aria-label="You will play against">
        {BOTS.map((bot) => (
          <li key={bot}>
            <BotFace bot={bot} />
            {PLAYER_NAMES[bot]}
          </li>
        ))}
      </ul>
      <div class="panel">
        <FasterBotsSwitch isOn={session.fasterBots} dispatch={dispatch} />
        <SoundSwitch isOn={session.sound} dispatch={dispatch} />
        <AnimationsSwitch isOn={session.animations} dispatch={dispatch} />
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
