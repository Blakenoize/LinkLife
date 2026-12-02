/**
 * Local achievements. They are unlocked by real game logic on this device
 * and are *not* globally verified — the UI says so.
 */
import { journeyCountries } from './journey';
import { groupTimelines } from './lineage';
import { MUTATIONS } from './mutation';
import { computeRarity } from './rarity';
import { ACTIONS, type Creature } from './types';

export const ACHIEVEMENT_IDS = [
  'first-life',
  'first-evolution',
  'across-the-world',
  'ancient-bloodline',
  'rare-discovery',
  'legendary-mutation',
  'parallel-universe',
  'first-offspring',
  'digital-explorer',
  'celestial-ascent',
  'seasoned-traveler',
  'devoted-caretaker',
] as const;
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

export interface AchievementContext {
  creatures: readonly Creature[];
  /** Things that happened in this session that are not derivable from creatures. */
  events: { bred?: boolean; adopted?: boolean };
}

type Rule = (ctx: AchievementContext) => boolean;

const any = (ctx: AchievementContext, pred: (c: Creature) => boolean): boolean => ctx.creatures.some(pred);

export const ACHIEVEMENT_RULES: Record<AchievementId, Rule> = {
  'first-life': (ctx) => any(ctx, (c) => c.stage >= 1),
  'first-evolution': (ctx) => any(ctx, (c) => c.stage >= 2),
  'across-the-world': (ctx) => any(ctx, (c) => journeyCountries(c.journey).length >= 3),
  'ancient-bloodline': (ctx) => any(ctx, (c) => c.lineage.generation >= 3),
  'rare-discovery': (ctx) => any(ctx, (c) => computeRarity(c).tierIndex >= 2),
  'legendary-mutation': (ctx) =>
    any(ctx, (c) => c.mutations.some((m) => MUTATIONS[m.id]?.tier === 'legendary' || MUTATIONS[m.id]?.tier === 'mythic')),
  'parallel-universe': (ctx) => [...groupTimelines(ctx.creatures).values()].some((list) => list.length >= 2),
  'first-offspring': (ctx) => ctx.events.bred === true,
  'digital-explorer': (ctx) => ctx.events.adopted === true,
  'celestial-ascent': (ctx) => any(ctx, (c) => c.stage >= 5),
  'seasoned-traveler': (ctx) => any(ctx, (c) => c.lineage.journeyCount >= 5),
  'devoted-caretaker': (ctx) => any(ctx, (c) => ACTIONS.reduce((s, a) => s + c.counters[a], 0) >= 200),
};

/** Returns achievements that are satisfied now but not yet unlocked. */
export function newlyUnlocked(ctx: AchievementContext, unlocked: Readonly<Record<string, number>>): AchievementId[] {
  return ACHIEVEMENT_IDS.filter((id) => unlocked[id] === undefined && ACHIEVEMENT_RULES[id](ctx));
}
