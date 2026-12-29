import type { Card, Rank, Suit } from './cards';
import { notImplemented } from './notImplemented';
import type { Random, Seed } from './random';
import type { Result } from './result';

/** In clockwise order. */
export const PLAYERS = ['human', 'rusty', 'cog', 'vector'] as const;
export type Player = (typeof PLAYERS)[number];

export type Hands = Readonly<Record<Player, readonly Card[]>>;

/** The lowest and highest cards played in a suit, or null before its 7 is played. */
export type Run = Readonly<{ low: Rank; high: Rank }> | null;
export type Table = Readonly<Record<Suit, Run>>;

export type PlayingGame = Readonly<{ status: 'playing'; hands: Hands; table: Table; turn: Player }>;
export type WonGame = Readonly<{ status: 'won'; hands: Hands; table: Table; winner: Player }>;
export type Game = PlayingGame | WonGame;

export type PlayError = 'game-over' | 'not-your-turn' | 'card-not-in-hand' | 'card-not-valid';
export type KnockError = 'game-over' | 'not-your-turn' | 'has-valid-card';

export const newGame = (_seed: Seed): Random<PlayingGame> => notImplemented('newGame');

export const validCards = (_game: Game): readonly Card[] => notImplemented('validCards');

export const canKnock = (_game: Game): boolean => notImplemented('canKnock');

export const play = (_game: Game, _player: Player, _card: Card): Result<Game, PlayError> => notImplemented('play');

export const knock = (_game: Game, _player: Player): Result<Game, KnockError> => notImplemented('knock');
