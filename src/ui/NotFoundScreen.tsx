import type { JSX } from 'preact';
import type { Card } from '../engine/cards';
import { BotFace } from './BotFace';
import { CardFace } from './CardFace';
import { Logo } from './Logo';

const FOUR: Card = { suit: 'diamonds', rank: 4 };

/** For addresses that don't exist. The cards spell out 404, with Rusty as the zero. */
export function NotFoundScreen(): JSX.Element {
  return (
    <main class="panel-screen not-found still">
      <div>
        <Logo />
      </div>
      <div class="title-cards" aria-hidden="true">
        <CardFace card={FOUR} />
        <span class="card">
          <BotFace bot="rusty" mood="unhappy" />
        </span>
        <CardFace card={FOUR} />
      </div>
      <div class="explanation">
        <h1 class="title">Page not found</h1>
        <p>There's nothing at this address.</p>
      </div>
      <div class="panel">
        <a class="main-button" href="/">
          Go to the game
        </a>
      </div>
    </main>
  );
}
