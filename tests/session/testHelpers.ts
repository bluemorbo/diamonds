import type { Move } from '../../src/engine/bots';
import { chooseMove, viewFor } from '../../src/engine/bots';
import type { Action, PlayingSession, Session } from '../../src/session/session';
import { nextBotTurn, NO_MOVES, update } from '../../src/session/session';
import { deepFreeze, diamonds, gameWith, spades, unwrap } from '../engine/testHelpers';

/** The session after each action in turn. Fails the test if any are refused. */
export const act = (session: Session, ...actions: readonly Action[]): Session =>
  actions.reduce((current, action) => deepFreeze(unwrap(update(current, action))), session);

/** A session on the human's turn with hints on, holding the 8 of Diamonds, which is valid, and the 2 of Spades, which isn't. */
export const playingWith = (changes: Partial<PlayingSession> = {}): PlayingSession =>
  deepFreeze({
    screen: 'playing',
    game: gameWith({ hands: { human: [diamonds(8), spades(2)] } }),
    lastMove: null,
    latestMoves: NO_MOVES,
    finished: [],
    mistake: null,
    turnHint: 'none',
    dialog: null,
    hints: true,
    fasterBots: false,
    sound: true,
    animations: true,
    seed: 1,
    ...changes,
  });

const humanAction = (move: Move): Action => {
  if (move.type === 'play') {
    return { type: 'play-card', card: move.card };
  }

  return { type: 'knock' };
};

/** Every session from this one to the results, using Rusty's logic for the human. See simulation.test.ts for the limit. */
export const playThrough = (session: Session, turnsLeft = 208): readonly Session[] => {
  if (session.screen !== 'playing' || turnsLeft === 0) {
    return [session];
  }

  const botTurn = nextBotTurn(session);

  if (botTurn !== null) {
    return [session, ...playThrough(act(session, { type: 'take-bot-turn', bot: botTurn.bot }), turnsLeft - 1)];
  }

  const { value: move } = chooseMove('rusty', viewFor(session.game, 'human'), session.seed);

  return [session, ...playThrough(act(session, humanAction(move)), turnsLeft - 1)];
};

export const playToResults = (session: Session): Session => playThrough(session).at(-1) ?? session;
