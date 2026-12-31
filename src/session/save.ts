import { DECK, hasCard, RANKS, SUITS } from '../engine/cards';
import type { Move } from '../engine/bots';
import type { Card } from '../engine/cards';
import type { Hands, Player, Table } from '../engine/game';
import { OPENING_CARD, PLAYERS } from '../engine/game';
import type { Result } from '../engine/result';
import type { LastMove, LatestMoves, Session, Settings } from './session';
import { isOver, NO_MOVES } from './session';

/** Increase this whenever a change to the game means older saves no longer make sense. The settings are still kept. */
const SAVE_VERSION = 3;

export type SaveError = 'damaged' | 'outdated';

/** Leaves out dialogs, mistakes and hints for one turn, so that none are showing when the player comes back. */
const withoutInterruptions = (session: Session): Session => {
  if (session.screen === 'playing') {
    return { ...session, dialog: null, mistake: null, turnHint: 'none' };
  }

  return { ...session, dialog: null };
};

/** The session as text. */
export const writeSave = (session: Session): string =>
  JSON.stringify({ version: SAVE_VERSION, session: withoutInterruptions(session) });

// Saves come from outside the code, so nothing about them is trusted until it has been checked.

export type Fields = Readonly<Record<string, unknown>>;

export const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isOneOf = <T>(options: readonly T[], value: unknown): value is T => options.some((option) => option === value);

const isPlayer = (value: unknown): value is Player => isOneOf(PLAYERS, value);

const isCard = (value: unknown): value is Card =>
  isFields(value) && isOneOf(SUITS, value['suit']) && isOneOf(RANKS, value['rank']);

const isHand = (value: unknown): value is readonly Card[] =>
  Array.isArray(value) && value.every((card) => isCard(card));

const isHands = (value: unknown): value is Hands =>
  isFields(value) && PLAYERS.every((player) => isHand(value[player]));

/** Every run includes its 7, because that is always the first card played. */
const isRun = (value: unknown): boolean => {
  if (value === null) {
    return true;
  }

  if (!isFields(value)) {
    return false;
  }

  const { low, high } = value;

  return isOneOf(RANKS, low) && isOneOf(RANKS, high) && low <= 7 && high >= 7;
};

const isTable = (value: unknown): value is Table => isFields(value) && SUITS.every((suit) => isRun(value[suit]));

const isOnTable = (table: Table, { suit, rank }: Card): boolean => {
  const run = table[suit];

  return run !== null && rank >= run.low && rank <= run.high;
};

/** Every card in the deck is either in one hand or on the table, and never both. */
const hasWholeDeck = (hands: Hands, table: Table): boolean => {
  const cardsInHands = PLAYERS.flatMap((player) => hands[player]);
  const cardsOnTable = DECK.filter((card) => isOnTable(table, card));
  const allCards = [...cardsInHands, ...cardsOnTable];

  return allCards.length === DECK.length && DECK.every((card) => hasCard(allCards, card));
};

const isListOfPlayers = (value: unknown): value is readonly Player[] =>
  Array.isArray(value) && value.every((player) => isPlayer(player));

/** Everyone who has finished is listed once, and nobody else is out of cards. */
const matchesHands = (finished: readonly Player[], hands: Hands): boolean => {
  const withoutCards = PLAYERS.filter((player) => hands[player].length === 0);

  return finished.length === withoutCards.length && withoutCards.every((player) => finished.includes(player));
};

/** The human can only play on for as long as a bot is still playing too. */
const isPlayingGame = (value: unknown, finished: unknown): boolean => {
  if (!isFields(value)) {
    return false;
  }

  const { status, hands, table, turn } = value;

  if (status !== 'playing' || !isHands(hands) || !isTable(table) || !isPlayer(turn) || !isListOfPlayers(finished)) {
    return false;
  }

  const canStillPlay = !finished.includes('human') && finished.length < PLAYERS.length - 1 && !finished.includes(turn);
  const isOpeningCardReady = isOnTable(table, OPENING_CARD) || hasCard(hands[turn], OPENING_CARD);

  return hasWholeDeck(hands, table) && matchesHands(finished, hands) && canStillPlay && isOpeningCardReady;
};

const isWonGame = (value: unknown, finished: unknown): boolean => {
  if (!isFields(value)) {
    return false;
  }

  const { status, hands, table, winner } = value;

  if (status !== 'won' || !isHands(hands) || !isTable(table) || !isPlayer(winner) || !isListOfPlayers(finished)) {
    return false;
  }

  const isHumanLast = !finished.slice(0, -1).includes('human');
  const isLastToFinish = finished.at(-1) === winner;

  return hasWholeDeck(hands, table) && matchesHands(finished, hands) && isLastToFinish && isHumanLast && isOver(finished);
};

const isMove = (value: unknown): value is Move => {
  if (!isFields(value)) {
    return false;
  }

  return value['type'] === 'knock' || (value['type'] === 'play' && isCard(value['card']));
};

const isLastMove = (value: unknown): value is LastMove =>
  isFields(value) && isPlayer(value['player']) && isMove(value['move']);

/** Every card that was played is still on the table. */
const isLatestMove = (value: unknown, table: Table): boolean =>
  value === null || (isMove(value) && (value.type === 'knock' || isOnTable(table, value.card)));

const areLatestMoves = (value: unknown, game: unknown): boolean => {
  if (!isFields(value) || !isFields(game)) {
    return false;
  }

  const { table } = game;

  return isTable(table) && PLAYERS.every((player) => isLatestMove(value[player], table));
};

const isSession = (value: unknown): value is Session => {
  if (!isFields(value)) {
    return false;
  }

  const { screen, dialog, hints, fasterBots, sound, animations, seed, mistake, turnHint } = value;
  const { game, lastMove, latestMoves, finished } = value;
  const hasSettings = [hints, fasterBots, sound, animations].every((setting) => typeof setting === 'boolean');

  if (!hasSettings || !Number.isInteger(seed) || dialog !== null) {
    return false;
  }

  switch (screen) {
    case 'start':
      return true;
    case 'playing':
      return (
        isPlayingGame(game, finished) &&
        (lastMove === null || isLastMove(lastMove)) &&
        areLatestMoves(latestMoves, game) &&
        mistake === null &&
        turnHint === 'none'
      );
    case 'results':
      return isWonGame(game, finished) && isLastMove(lastMove);
    default:
      return false;
  }
};

export const parseJson = (text: string): Result<unknown, 'damaged'> => {
  try {
    const value: unknown = JSON.parse(text);

    return { ok: true, value };
  } catch {
    return { ok: false, error: 'damaged' };
  }
};

/** Games saved before hints could be offered don't say whether one was. */
const addTurnHint = (session: unknown): unknown => {
  if (!isFields(session) || session['screen'] !== 'playing' || session['turnHint'] !== undefined) {
    return session;
  }

  return { ...session, turnHint: 'none' };
};

const latestMovesFrom = (knocked: readonly Player[], lastMove: unknown): LatestMoves => {
  const knocks: Partial<LatestMoves> = Object.fromEntries(knocked.map((player) => [player, { type: 'knock' }]));

  if (!isLastMove(lastMove)) {
    return { ...NO_MOVES, ...knocks };
  }

  return { ...NO_MOVES, ...knocks, [lastMove.player]: lastMove.move };
};

/** Games saved before each player's latest move was remembered only say who knocked, and what the very last move was. */
const addLatestMoves = (session: unknown): unknown => {
  if (!isFields(session) || session['latestMoves'] !== undefined) {
    return session;
  }

  const { knocked, ...others } = session;

  if (session['screen'] !== 'playing' || !isListOfPlayers(knocked)) {
    return session;
  }

  return { ...others, latestMoves: latestMovesFrom(knocked, session['lastMove']) };
};

/** Games saved before it was possible to play on don't say who has finished. Only the winner can have. */
const addFinished = (session: unknown): unknown => {
  if (!isFields(session) || session['finished'] !== undefined) {
    return session;
  }

  if (session['screen'] === 'playing') {
    return { ...session, finished: [] };
  }

  if (session['screen'] === 'results' && isFields(session['game'])) {
    return { ...session, finished: [session['game']['winner']] };
  }

  return session;
};

/** The session in a save, or why it can't be used. */
export const readSave = (text: string): Result<Session, SaveError> => {
  const save = parseJson(text);

  if (!save.ok) {
    return save;
  }

  if (!isFields(save.value)) {
    return { ok: false, error: 'damaged' };
  }

  const { version } = save.value;
  const session = addFinished(addLatestMoves(addTurnHint(save.value['session'])));

  if (version !== SAVE_VERSION) {
    return { ok: false, error: 'outdated' };
  }

  if (!isSession(session)) {
    return { ok: false, error: 'damaged' };
  }

  return { ok: true, value: session };
};

/** A setting on its own, or nothing if it isn't simply on or off. */
const keepSetting = (name: keyof Settings, value: unknown): Partial<Settings> => {
  if (typeof value !== 'boolean') {
    return {};
  }

  return { [name]: value };
};

/** Whichever settings a save still has. They can be kept even when its game is damaged or outdated. */
export const readSettings = (text: string): Partial<Settings> => {
  const save = parseJson(text);

  if (!save.ok || !isFields(save.value) || !isFields(save.value['session'])) {
    return {};
  }

  const { hints, fasterBots, sound, animations } = save.value['session'];

  return {
    ...keepSetting('hints', hints),
    ...keepSetting('fasterBots', fasterBots),
    ...keepSetting('sound', sound),
    ...keepSetting('animations', animations),
  };
};
