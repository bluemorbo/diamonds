import type { Bot, Move } from '../engine/bots';
import { chooseMove, viewFor } from '../engine/bots';
import type { Card } from '../engine/cards';
import type { Game, KnockError, PlayError, Player, PlayingGame, WonGame } from '../engine/game';
import { knock, newGame, play } from '../engine/game';
import type { Seed } from '../engine/random';
import type { Result } from '../engine/result';
import { thinkingTime } from './thinkingTime';

export type LastMove = Readonly<{ player: Player; move: Move }>;

export type Settings = Readonly<{ fasterBots: boolean; sound: boolean; animations: boolean }>;

type Shared = Settings & Readonly<{ seed: Seed }>;

/** The dialogs that can be opened from any screen. */
type InfoDialog = 'how-to-play' | 'settings';

export type StartSession = Shared & Readonly<{ screen: 'start'; dialog: InfoDialog | null }>;

/** A game in progress. It is paused whenever a dialog is open. */
export type PlayingSession = Shared &
  Readonly<{
    screen: 'playing';
    game: PlayingGame;
    lastMove: LastMove | null;
    /** Everyone whose latest move was a knock. */
    knocked: readonly Player[];
    dialog: InfoDialog | 'confirm-new-game' | null;
  }>;

export type ResultsSession = Shared &
  Readonly<{ screen: 'results'; game: WonGame; lastMove: LastMove; dialog: InfoDialog | null }>;

/** Everything about what the player is currently seeing and doing. */
export type Session = StartSession | PlayingSession | ResultsSession;

export type Action =
  | Readonly<{ type: 'set-faster-bots'; fasterBots: boolean }>
  | Readonly<{ type: 'set-sound'; sound: boolean }>
  | Readonly<{ type: 'set-animations'; animations: boolean }>
  | Readonly<{ type: 'deal' }>
  | Readonly<{ type: 'play-card'; card: Card }>
  | Readonly<{ type: 'knock' }>
  | Readonly<{ type: 'take-bot-turn'; bot: Bot }>
  | Readonly<{ type: 'open-how-to-play' }>
  | Readonly<{ type: 'open-settings' }>
  | Readonly<{ type: 'ask-for-new-game' }>
  | Readonly<{ type: 'confirm-new-game' }>
  | Readonly<{ type: 'close-dialog' }>;

/** "not-available" means the current screen doesn't offer that action. */
export type ActionError = PlayError | KnockError | 'not-available' | 'paused';

type Update = Result<Session, ActionError>;

const NOT_AVAILABLE: Update = { ok: false, error: 'not-available' };

export const newSession = (seed: Seed): StartSession => ({
  screen: 'start',
  dialog: null,
  fasterBots: false,
  sound: true,
  animations: true,
  seed,
});

const settingsOf = ({ fasterBots, sound, animations }: Session): Settings => ({ fasterBots, sound, animations });

const deal = (session: Session): Update => {
  if (session.screen === 'playing') {
    return NOT_AVAILABLE;
  }

  const { value: game, seed } = newGame(session.seed);

  return {
    ok: true,
    value: { ...settingsOf(session), screen: 'playing', game, lastMove: null, knocked: [], dialog: null, seed },
  };
};

const applyMove = (game: Game, { player, move }: LastMove): Result<Game, PlayError | KnockError> => {
  if (move.type === 'play') {
    return play(game, player, move.card);
  }

  return knock(game, player);
};

const updateKnocked = (knocked: readonly Player[], { player, move }: LastMove): readonly Player[] => {
  const others = knocked.filter((other) => other !== player);

  if (move.type === 'knock') {
    return [...others, player];
  }

  return others;
};

const makeMove = (session: Session, lastMove: LastMove): Update => {
  if (session.screen !== 'playing') {
    return NOT_AVAILABLE;
  }

  if (session.dialog !== null) {
    return { ok: false, error: 'paused' };
  }

  const result = applyMove(session.game, lastMove);

  if (!result.ok) {
    return result;
  }

  const game = result.value;

  if (game.status === 'won') {
    return { ok: true, value: { ...settingsOf(session), screen: 'results', game, lastMove, dialog: null, seed: session.seed } };
  }

  return { ok: true, value: { ...session, game, lastMove, knocked: updateKnocked(session.knocked, lastMove) } };
};

const takeBotTurn = (session: Session, bot: Bot): Update => {
  if (session.screen !== 'playing') {
    return NOT_AVAILABLE;
  }

  // The first use of the seed was the bot's thinking time, so its choice uses the next one.
  const { seed: choiceSeed } = thinkingTime(bot, session.fasterBots, session.seed);
  const { value: move, seed } = chooseMove(bot, viewFor(session.game, bot), choiceSeed);

  return makeMove({ ...session, seed }, { player: bot, move });
};

const askForNewGame = (session: Session): Update => {
  if (session.screen !== 'playing') {
    return NOT_AVAILABLE;
  }

  return { ok: true, value: { ...session, dialog: 'confirm-new-game' } };
};

const confirmNewGame = (session: Session): Update => {
  if (session.dialog !== 'confirm-new-game') {
    return NOT_AVAILABLE;
  }

  return { ok: true, value: { ...settingsOf(session), screen: 'start', dialog: null, seed: session.seed } };
};

/** The session after an action, or the reason the action was refused. */
// oxlint-disable-next-line typescript/consistent-return -- the rule can't tell that every action is handled, but the compiler can
export const update = (session: Session, action: Action): Update => {
  switch (action.type) {
    case 'set-faster-bots':
      return { ok: true, value: { ...session, fasterBots: action.fasterBots } };
    case 'set-sound':
      return { ok: true, value: { ...session, sound: action.sound } };
    case 'set-animations':
      return { ok: true, value: { ...session, animations: action.animations } };
    case 'deal':
      return deal(session);
    case 'play-card':
      return makeMove(session, { player: 'human', move: { type: 'play', card: action.card } });
    case 'knock':
      return makeMove(session, { player: 'human', move: { type: 'knock' } });
    case 'take-bot-turn':
      return takeBotTurn(session, action.bot);
    case 'open-how-to-play':
      return { ok: true, value: { ...session, dialog: 'how-to-play' } };
    case 'open-settings':
      return { ok: true, value: { ...session, dialog: 'settings' } };
    case 'ask-for-new-game':
      return askForNewGame(session);
    case 'confirm-new-game':
      return confirmNewGame(session);
    case 'close-dialog':
      return { ok: true, value: { ...session, dialog: null } };
  }
};

/** The bot due to play and how long it should think first, in milliseconds. Null if no bot is due or the game is paused. */
export const nextBotTurn = (session: Session): Readonly<{ bot: Bot; delay: number }> | null => {
  if (session.screen !== 'playing' || session.dialog !== null || session.game.turn === 'human') {
    return null;
  }

  const bot = session.game.turn;
  const { value: delay } = thinkingTime(bot, session.fasterBots, session.seed);

  return { bot, delay };
};
