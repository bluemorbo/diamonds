import type { Card } from './cards';
import type { Game, Player, Table } from './game';
import { notImplemented } from './notImplemented';
import type { Random, Seed } from './random';

export const BOTS = ['rusty', 'cog', 'vector'] as const;
export type Bot = (typeof BOTS)[number];

export type Move = Readonly<{ type: 'play'; card: Card }> | Readonly<{ type: 'knock' }>;

/** Everything a bot is allowed to know when choosing a move. */
export type BotView = Readonly<{
  hand: readonly Card[];
  table: Table;
  cardCounts: Readonly<Record<Player, number>>;
}>;

export const viewFor = (_game: Game, _player: Player): BotView => notImplemented('viewFor');

export const vectorScore = (_hand: readonly Card[], _card: Card): number => notImplemented('vectorScore');

export const chooseMove = (_bot: Bot, _view: BotView, _seed: Seed): Random<Move> => notImplemented('chooseMove');
