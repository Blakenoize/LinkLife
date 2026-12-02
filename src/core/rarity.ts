/** Rarity is computed transparently from expressed genes and real mutations. */
import { traitRarityPoints } from './genetics';
import { MUTATIONS, RARITY_TIERS, TIER_POINTS, type RarityTier } from './mutation';
import type { Creature } from './types';

export interface RarityContribution {
  kind: 'trait' | 'mutation';
  /** Trait key or mutation key. */
  key: string;
  /** Variant id for traits. */
  variant?: string;
  points: number;
}

export interface RarityResult {
  tier: RarityTier;
  tierIndex: number;
  score: number;
  contributions: RarityContribution[];
}

/** Minimum score for each tier (index aligned with RARITY_TIERS). */
export const RARITY_THRESHOLDS = [0, 2, 5, 10, 18, 30] as const;

export function computeRarity(creature: Pick<Creature, 'genome' | 'mutations'>): RarityResult {
  const contributions: RarityContribution[] = [];
  for (const t of traitRarityPoints(creature.genome)) {
    contributions.push({ kind: 'trait', key: t.key, variant: t.variant, points: t.points });
  }
  for (const m of creature.mutations) {
    const def = MUTATIONS[m.id];
    if (!def) continue;
    contributions.push({ kind: 'mutation', key: def.key, points: TIER_POINTS[def.tier] });
  }
  const score = contributions.reduce((s, c) => s + c.points, 0);
  let tierIndex = 0;
  RARITY_THRESHOLDS.forEach((min, i) => {
    if (score >= min) tierIndex = i;
  });
  return { tier: RARITY_TIERS[tierIndex] as RarityTier, tierIndex, score, contributions };
}
