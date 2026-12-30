import type { Action, PlayingSession, Session } from '../../src/session/session';
import { update } from '../../src/session/session';
import { deepFreeze, diamonds, gameWith, spades, unwrap } from '../engine/testHelpers';

/** The session after each action in turn. Fails the test if any are refused. */
export const act = (session: Session, ...actions: readonly Action[]): Session =>
  actions.reduce((current, action) => deepFreeze(unwrap(update(current, action))), session);

/** A session on the human's turn, holding the 8 of Diamonds, which is valid, and the 2 of Spades, which isn't. */
export const playingWith = (changes: Partial<PlayingSession> = {}): PlayingSession =>
  deepFreeze({
    screen: 'playing',
    game: gameWith({ hands: { human: [diamonds(8), spades(2)] } }),
    lastMove: null,
    knocked: [],
    dialog: null,
    fasterBots: false,
    sound: true,
    seed: 1,
    ...changes,
  });
