/**
 * Rarity, computed transparently.
 *
 *  - Birth rarity      rolled once for Genesis eggs (genesis/rarity.ts), stored.
 *  - Genetic rarity    from expressed traits.
 *  - Mutation rarity   the rarest mutation carried.
 *  - Evolution rarity  stage reached and evolution path.
 *  - Collector rating  the overall score shown on cards.
 *
 * Legacy (v1.0) creatures keep the exact v1.0 collector rating
 * (traits + mutations), and have no birth rarity.
 */
import { traitRarityPoints } from './genetics';
import { LOCI_V2, geneticPoints } from './genesis/genome';
import { PATH_TIER } from './genesis/catalog';
import { MUTATIONS, RARITY_TIERS, TIER_POINTS, type RarityTier } from './mutation';
import type { Creature } from './types';

export interface RarityContribution {
  kind: 'trait' | 'mutation' | 'birth' | 'evolution';
  /** Trait key, mutation key, birth tier or path/stage marker. */
  key: string;
  /** Variant id (legacy) or variant index as string (Genesis) for traits. */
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

/** Points a birth tier adds to the collector rating (common … mythic, origin). */
export const BIRTH_POINTS = [0, 2, 5, 10, 18, 30, 30] as const;

export function tierForScore(score: number): number {
  let tierIndex = 0;
  RARITY_THRESHOLDS.forEach((min, i) => {
    if (score >= min) tierIndex = i;
  });
  return tierIndex;
}

function result(contributions: RarityContribution[]): RarityResult {
  const score = contributions.reduce((s, c) => s + c.points, 0);
  const tierIndex = tierForScore(score);
  return { tier: RARITY_TIERS[tierIndex] as RarityTier, tierIndex, score, contributions };
}

function traitContributions(creature: Pick<Creature, 'genome'>): RarityContribution[] {
  if (creature.genome.version === 2) {
    return geneticPoints(creature.genome).map((g) => ({ kind: 'trait', key: g.key, variant: String(g.index), points: g.points }));
  }
  return traitRarityPoints(creature.genome).map((t) => ({ kind: 'trait', key: t.key, variant: t.variant, points: t.points }));
}

function mutationContributions(creature: Pick<Creature, 'mutations'>): RarityContribution[] {
  const out: RarityContribution[] = [];
  for (const m of creature.mutations) {
    const def = MUTATIONS[m.id];
    if (def) out.push({ kind: 'mutation', key: def.key, points: TIER_POINTS[def.tier] });
  }
  return out;
}

function evolutionContributions(creature: Pick<Creature, 'stage' | 'evolutionPath'>): RarityContribution[] {
  const out: RarityContribution[] = [];
  if (creature.stage >= 4) out.push({ kind: 'evolution', key: `stage-${creature.stage}`, points: creature.stage === 5 ? 4 : 2 });
  if (creature.evolutionPath >= 0) {
    const t = PATH_TIER[creature.evolutionPath] ?? 1;
    if (t >= 2) out.push({ kind: 'evolution', key: `path-${creature.evolutionPath}`, points: 3 });
  }
  return out;
}

/** The collector rating (backwards compatible name). */
export function computeRarity(creature: Pick<Creature, 'genome' | 'mutations'> & Partial<Pick<Creature, 'stage' | 'evolutionPath' | 'birthRarity'>>): RarityResult {
  const contributions = [...traitContributions(creature), ...mutationContributions(creature)];
  if (creature.genome.version === 2) {
    const birth = creature.birthRarity ?? -1;
    if (birth > 0) contributions.push({ kind: 'birth', key: String(birth), points: BIRTH_POINTS[birth] ?? 0 });
    contributions.push(...evolutionContributions({ stage: creature.stage ?? 0, evolutionPath: creature.evolutionPath ?? -1 }));
  }
  return result(contributions);
}

export interface RarityProfile {
  /** Birth tier index (0..6) or null for creatures without one. */
  birth: number | null;
  genetic: RarityResult;
  /** Index into RARITY_TIERS of the rarest mutation, 0 when none. */
  mutation: number;
  evolution: RarityResult;
  collector: RarityResult;
}

export function rarityProfile(creature: Creature): RarityProfile {
  const mutationTier = creature.mutations.reduce((max, m) => {
    const def = MUTATIONS[m.id];
    return def ? Math.max(max, RARITY_TIERS.indexOf(def.tier)) : max;
  }, 0);
  return {
    birth: creature.birthRarity >= 0 ? creature.birthRarity : null,
    genetic: result(traitContributions(creature)),
    mutation: mutationTier,
    evolution: result(evolutionContributions(creature)),
    collector: computeRarity(creature),
  };
}

/** Variant tier lookup for Genesis traits (UI helper). */
export function genesisVariantTier(key: string, index: number): number {
  const locus = LOCI_V2.find((l) => l.key === key);
  return locus?.tierOf?.(index) ?? 0;
}
