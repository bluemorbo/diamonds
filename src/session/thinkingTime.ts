import type { Bot } from '../engine/bots';
import type { Random, Seed } from '../engine/random';
import { randomInt } from '../engine/random';

const USUAL_MILLISECONDS: Readonly<Record<Bot, number>> = { rusty: 500, cog: 1000, vector: 1500 };
const FASTER_MILLISECONDS = 500;

/** How long a card takes to reach the table, in milliseconds. The same as --arrive-time in the styles. */
export const CARD_TRAVEL_TIME = 625;

/** How much shorter or longer than usual a pause can be, as a share of the usual time. */
const VARIATION = 0.25;

const averageTime = (bot: Bot, fasterBots: boolean): number => {
  if (fasterBots) {
    return FASTER_MILLISECONDS;
  }

  return USUAL_MILLISECONDS[bot];
};

/** How long a bot appears to think before its turn, in milliseconds. */
export const thinkingTime = (bot: Bot, fasterBots: boolean, seed: Seed): Random<number> => {
  const average = averageTime(bot, fasterBots);
  const shortest = average * (1 - VARIATION);
  const longest = average * (1 + VARIATION);
  const { value: extra, seed: nextSeed } = randomInt(seed, longest - shortest + 1);

  return { value: shortest + extra, seed: nextSeed };
};
