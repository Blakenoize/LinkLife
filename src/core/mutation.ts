/**
 * Mutations: rare visible changes discovered through care, evolution or breeding.
 * Rolls are deterministic: they depend only on the creature's seed, branch id
 * and event counter, so the same timeline replays identically.
 */
import { expressTraits } from './genetics';
import { personalityDef } from './personality';
import { createRng, hashSeed, weightedIndex } from './random';
import { familyDef } from './species';
import { LIMITS } from './limits';
import type { Creature, MutationRecord, Stage } from './types';

export const RARITY_TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as const;
export type RarityTier = (typeof RARITY_TIERS)[number];

export interface MutationDef {
  /** Stable numeric id — index in MUTATIONS. Append only. */
  key: string;
  tier: Exclude<RarityTier, 'common'>;
  /** Minimum stage at which it can appear. */
  minStage: Stage;
  /** Keys that cannot coexist with this one. */
  excludes?: readonly string[];
}

export const MUTATIONS: readonly MutationDef[] = [
  { key: 'starlit-eyes', tier: 'uncommon', minStage: 1 },
  { key: 'twin-tail', tier: 'uncommon', minStage: 2 },
  { key: 'crystal-growth', tier: 'rare', minStage: 2 },
  { key: 'aurora-coat', tier: 'rare', minStage: 1 },
  { key: 'third-eye', tier: 'rare', minStage: 3 },
  { key: 'halo', tier: 'epic', minStage: 3 },
  { key: 'prismatic', tier: 'epic', minStage: 3 },
  { key: 'shadow-echo', tier: 'epic', minStage: 3 },
  { key: 'starform', tier: 'legendary', minStage: 3 },
  { key: 'cosmic-heart', tier: 'legendary', minStage: 4 },
  { key: 'celestial-crown', tier: 'mythic', minStage: 4 },
  { key: 'inverted', tier: 'rare', minStage: 1 },
  { key: 'giant', tier: 'uncommon', minStage: 2, excludes: ['tiny'] },
  { key: 'tiny', tier: 'uncommon', minStage: 1, excludes: ['giant'] },
  { key: 'stardust-freckles', tier: 'uncommon', minStage: 1 },
];

export const TIER_WEIGHT: Record<MutationDef['tier'], number> = {
  uncommon: 50,
  rare: 28,
  epic: 14,
  legendary: 6,
  mythic: 2,
};

export const TIER_POINTS: Record<RarityTier, number> = {
  common: 0,
  uncommon: 2,
  rare: 4,
  epic: 7,
  legendary: 12,
  mythic: 22,
};

export function mutationDef(id: number): MutationDef | undefined {
  return MUTATIONS[id];
}

export function hasMutation(creature: Pick<Creature, 'mutations'>, key: string): boolean {
  return creature.mutations.some((m) => MUTATIONS[m.id]?.key === key);
}

/** Mutation ids that may still appear on this creature at the given stage. */
export function eligibleMutations(mutations: readonly MutationRecord[], stage: Stage): number[] {
  const ownedKeys = new Set(mutations.map((m) => MUTATIONS[m.id]?.key));
  const out: number[] = [];
  MUTATIONS.forEach((def, id) => {
    if (ownedKeys.has(def.key)) return;
    if (stage < def.minStage) return;
    if (def.excludes?.some((k) => ownedKeys.has(k))) return;
    out.push(id);
  });
  return out;
}

/** Chance multiplier from genes and personality (≈0.4 … 2.6). */
export function mutationAffinity(creature: Creature): number {
  const traits = expressTraits(creature.genome);
  const p = personalityDef(traits.personalityIndex);
  return (0.5 + traits.mutationRate * 1.1) * p.mutationChance;
}

export type MutationTrigger = 'care' | 'evolution' | 'breeding';

const BASE_CHANCE: Record<MutationTrigger, number> = {
  care: 0.006,
  evolution: 0.4,
  breeding: 0.3,
};

/**
 * Deterministically rolls for a new mutation. Returns the mutation id or null.
 * `salt` distinguishes multiple rolls with the same event counter.
 */
export function rollMutation(creature: Creature, trigger: MutationTrigger, salt = 0): number | null {
  if (creature.stage === 0) return null;
  if (creature.mutations.length >= LIMITS.MUTATIONS_MAX) return null;
  const rng = createRng(
    hashSeed(creature.genome.seed, creature.lineage.branchId, creature.eventCounter, trigger, salt),
  );
  const chance = Math.min(0.95, BASE_CHANCE[trigger] * mutationAffinity(creature));
  if (!rng.chance(chance)) return null;
  const eligible = eligibleMutations(creature.mutations, creature.stage);
  if (eligible.length === 0) return null;
  const traits = expressTraits(creature.genome);
  const family = familyDef(traits.familyIndex);
  const exotic = personalityDef(traits.personalityIndex).exoticBias;
  const weights = eligible.map((id) => {
    const def = MUTATIONS[id] as MutationDef;
    let w = TIER_WEIGHT[def.tier];
    if (def.tier === 'epic' || def.tier === 'legendary' || def.tier === 'mythic') w *= exotic;
    if (family.affinity.includes(id)) w *= 2;
    // Mythic mutations only emerge during evolution.
    if (def.tier === 'mythic' && trigger !== 'evolution') w = 0;
    return w;
  });
  if (weights.every((w) => w <= 0)) return null;
  return eligible[weightedIndex(rng, weights)] ?? null;
}
