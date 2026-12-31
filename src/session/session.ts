import type { Bot, Move } from '../engine/bots';
import { applyMove, chooseMove, viewFor } from '../engine/bots';
import type { Card } from '../engine/cards';
import type { KnockError, PlayError, Player, PlayingGame, WonGame } from '../engine/game';
import { newGame, PLAYERS, playOn, whoseTurn } from '../engine/game';
import type { Seed } from '../engine/random';
import type { Result } from '../engine/result';
import { CARD_TRAVEL_TIME, thinkingTime } from './thinkingTime';

export type LastMove = Readonly<{ player: Player; move: Move }>;

/** What each player did on their latest turn, or null if they haven't had one. */
export type LatestMoves = Readonly<Record<Player, Move | null>>;

export const NO_MOVES: LatestMoves = { human: null, rusty: null, cog: null, vector: null };

/** A move the human tried that the rules don't allow. The attempts are counted, so that each one can be shown. */
export type Mistake = Readonly<{ move: Move; attempt: number }>;

/** Help for a player who seems stuck, for one turn only. It is offered first, and shown if they accept. */
export type TurnHint = 'none' | 'offered' | 'shown';

export type Settings = Readonly<{ hints: boolean; fasterBots: boolean; sound: boolean; animations: boolean }>;

type Shared = Settings & Readonly<{ seed: Seed }>;

/** The dialogs that can be opened from any screen. */
type InfoDialog = 'how-to-play' | 'your-results' | 'settings';

export type StartSession = Shared & Readonly<{ screen: 'start'; dialog: InfoDialog | null }>;

/** A game in progress. It is paused whenever a dialog is open. */
export type PlayingSession = Shared &
  Readonly<{
    screen: 'playing';
    game: PlayingGame;
    lastMove: LastMove | null;
    latestMoves: LatestMoves;
    /** The bots that have run out of cards, from first place. Empty unless the human is playing on. */
    finished: readonly Player[];
    /** Since the last valid move. */
    mistake: Mistake | null;
    turnHint: TurnHint;
    dialog: InfoDialog | 'confirm-new-game' | null;
  }>;

export type ResultsSession = Shared &
  Readonly<{
    screen: 'results';
    game: WonGame;
    lastMove: LastMove;
    /** Everyone who has run out of cards, from first place. */
    finished: readonly Player[];
    dialog: InfoDialog | null;
  }>;

/** Everything about what the player is currently seeing and doing. */
export type Session = StartSession | PlayingSession | ResultsSession;

export type Action =
  | Readonly<{ type: 'set-hints'; hints: boolean }>
  | Readonly<{ type: 'set-faster-bots'; fasterBots: boolean }>
  | Readonly<{ type: 'set-sound'; sound: boolean }>
  | Readonly<{ type: 'set-animations'; animations: boolean }>
  | Readonly<{ type: 'deal' }>
  | Readonly<{ type: 'play-on' }>
  | Readonly<{ type: 'play-card'; card: Card }>
  | Readonly<{ type: 'knock' }>
  | Readonly<{ type: 'offer-hint' }>
  | Readonly<{ type: 'show-hint' }>
  | Readonly<{ type: 'take-bot-turn'; bot: Bot }>
  | Readonly<{ type: 'open-how-to-play' }>
  | Readonly<{ type: 'open-your-results' }>
  | Readonly<{ type: 'open-settings' }>
  | Readonly<{ type: 'ask-for-new-game' }>
  | Readonly<{ type: 'confirm-new-game' }>
  | Readonly<{ type: 'close-dialog' }>;

/** "not-available" means the current screen doesn't offer that action. */
export type ActionError = PlayError | KnockError | 'not-available' | 'paused';

type Update = Result<Session, ActionError>;

const NOT_AVAILABLE: Update = { ok: false, error: 'not-available' };

const DEFAULT_SETTINGS: Settings = { hints: false, fasterBots: false, sound: true, animations: true };

/** The start screen, with any settings the player has already chosen. */
export const newSession = (seed: Seed, chosenSettings: Partial<Settings> = {}): StartSession => ({
  ...DEFAULT_SETTINGS,
  ...chosenSettings,
  screen: 'start',
  dialog: null,
  seed,
});

const settingsOf = ({ hints, fasterBots, sound, animations }: Session): Settings => ({
  hints,
  fasterBots,
  sound,
  animations,
});

const deal = (session: Session): Update => {
  if (session.screen === 'playing') {
    return NOT_AVAILABLE;
  }

  const { value: game, seed } = newGame(session.seed);

  return {
    ok: true,
    value: {
      ...settingsOf(session),
      screen: 'playing',
      game,
      lastMove: null,
      latestMoves: NO_MOVES,
      finished: [],
      mistake: null,
      turnHint: 'none',
      dialog: null,
      seed,
    },
  };
};

/** Remembers a move, and clears anything that only lasts for one turn. */
const afterMove = (session: PlayingSession, lastMove: LastMove): PlayingSession => ({
  ...session,
  lastMove,
  latestMoves: { ...session.latestMoves, [lastMove.player]: lastMove.move },
  mistake: null,
  turnHint: 'none',
});

/** The game stops for the first player to finish, and for good once the human finishes or is the only one left. */
export const isOver = (finished: readonly Player[]): boolean =>
  finished.length === 1 || finished.includes('human') || finished.length === PLAYERS.length - 1;

/** What happens when somebody plays their last card. */
const finishPlayer = (session: PlayingSession, game: WonGame, lastMove: LastMove): PlayingSession | ResultsSession => {
  const finished = [...session.finished, game.winner];

  if (isOver(finished)) {
    return { ...settingsOf(session), screen: 'results', game, lastMove, finished, dialog: null, seed: session.seed };
  }

  return { ...afterMove(session, lastMove), game: playOn(game), finished };
};

const makeMove = (session: Session, lastMove: LastMove): Update => {
  if (session.screen !== 'playing') {
    return NOT_AVAILABLE;
  }

  if (session.dialog !== null) {
    return { ok: false, error: 'paused' };
  }

  const result = applyMove(session.game, lastMove.player, lastMove.move);

  if (!result.ok) {
    return result;
  }

  const game = result.value;

  if (game.status === 'won') {
    return { ok: true, value: finishPlayer(session, game, lastMove) };
  }

  return { ok: true, value: { ...afterMove(session, lastMove), game } };
};

/** Whether a bot has just won, so the human can choose to play for the other places. */
export const canPlayOn = ({ finished }: ResultsSession): boolean => finished.length === 1 && finished[0] !== 'human';

const startPlayingOn = (session: Session): Update => {
  if (session.screen !== 'results' || !canPlayOn(session)) {
    return NOT_AVAILABLE;
  }

  return {
    ok: true,
    value: {
      ...settingsOf(session),
      screen: 'playing',
      game: playOn(session.game),
      lastMove: session.lastMove,
      latestMoves: NO_MOVES,
      finished: session.finished,
      mistake: null,
      turnHint: 'none',
      dialog: null,
      seed: session.seed,
    },
  };
};

/** Whether the cards that can be played are pointed out, either always or just for this turn. */
export const isHinting = (session: Session): boolean =>
  session.hints || (session.screen === 'playing' && session.turnHint === 'shown');

const offerHint = (session: Session): Update => {
  if (session.screen !== 'playing' || session.hints || session.turnHint !== 'none' || whoseTurn(session.game) !== 'human') {
    return NOT_AVAILABLE;
  }

  return { ok: true, value: { ...session, turnHint: 'offered' } };
};

const showHint = (session: Session): Update => {
  if (session.screen !== 'playing' || session.turnHint !== 'offered') {
    return NOT_AVAILABLE;
  }

  return { ok: true, value: { ...session, turnHint: 'shown', mistake: null } };
};

/** How many wrong moves in one turn suggest that the player is stuck. */
const MISTAKES_BEFORE_OFFER = 2;

/** Without hints the human can try any move, so one the rules don't allow is remembered instead of refused. */
const makeHumanMove = (session: Session, move: Move): Update => {
  const result = makeMove(session, { player: 'human', move });
  const isMistake = !result.ok && (result.error === 'card-not-valid' || result.error === 'has-valid-card');

  if (session.screen !== 'playing' || !isMistake) {
    return result;
  }

  const attempt = (session.mistake?.attempt ?? 0) + 1;

  const mistaken: PlayingSession = { ...session, mistake: { move, attempt } };
  const offered = offerHint(mistaken);

  if (attempt >= MISTAKES_BEFORE_OFFER && offered.ok) {
    return offered;
  }

  return { ok: true, value: mistaken };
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
    case 'set-hints':
      return { ok: true, value: { ...session, hints: action.hints } };
    case 'set-faster-bots':
      return { ok: true, value: { ...session, fasterBots: action.fasterBots } };
    case 'set-sound':
      return { ok: true, value: { ...session, sound: action.sound } };
    case 'set-animations':
      return { ok: true, value: { ...session, animations: action.animations } };
    case 'deal':
      return deal(session);
    case 'play-on':
      return startPlayingOn(session);
    case 'play-card':
      return makeHumanMove(session, { type: 'play', card: action.card });
    case 'knock':
      return makeHumanMove(session, { type: 'knock' });
    case 'offer-hint':
      return offerHint(session);
    case 'show-hint':
      return showHint(session);
    case 'take-bot-turn':
      return takeBotTurn(session, action.bot);
    case 'open-how-to-play':
      return { ok: true, value: { ...session, dialog: 'how-to-play' } };
    case 'open-your-results':
      return { ok: true, value: { ...session, dialog: 'your-results' } };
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

/** How long until the last card played lands on the table, in milliseconds. */
const landingTime = (lastMove: LastMove | null): number => {
  if (lastMove?.move.type === 'play') {
    return CARD_TRAVEL_TIME;
  }

  return 0;
};

/** The bot due to play and how long to wait for its move, in milliseconds. It starts thinking once the last card has landed. Null if no bot is due or the game is paused. */
export const nextBotTurn = (session: Session): Readonly<{ bot: Bot; delay: number }> | null => {
  if (session.screen !== 'playing' || session.dialog !== null || session.game.turn === 'human') {
    return null;
  }

  const bot = session.game.turn;
  const { value: thinking } = thinkingTime(bot, session.fasterBots, session.seed);

  return { bot, delay: landingTime(session.lastMove) + thinking };
};
