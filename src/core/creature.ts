/** Creating eggs and hatching them. */
import { generateGenome } from './genetics';
import { generateGenomeV2 } from './genesis/genome';
import { createRng2 } from './genesis/rng';
import { rollBirthTier } from './genesis/rarity';
import { eligibleMutations, MUTATIONS } from './mutation';
import { applyMutation, rollMutationOnHatch } from './simulation';
import { traitsOf } from './traits';
import { randomId, randomSeed } from './ids';
import { addJourneyEntry, makeEntry, type Signature, EMPTY_SIGNATURE } from './journey';
import { LIMITS, sanitizeText } from './limits';
import { emptyCounters } from './evolution';
import { createRng, hashSeed } from './random';
import type { Creature, Genome, Lineage } from './types';

export function newLineage(partial: Partial<Lineage> = {}): Lineage {
  return {
    lineageId: randomId(),
    branchId: randomId(),
    parentSnapshotId: '',
    branchDepth: 0,
    generation: 1,
    journeyCount: 0,
    ancestors: [],
    ...partial,
  };
}

/** A fresh, unhatched egg built around a genome. */
export function createEggFromGenome(genome: Genome, now: number, lineage: Lineage = newLineage(), signature: Signature = EMPTY_SIGNATURE): Creature {
  const egg: Creature = {
    name: '',
    genome,
    stage: 0,
    bornAt: now,
    hatchedAt: 0,
    updatedAt: now,
    ageMinutes: 0,
    stats: { health: 100, hunger: 20, happiness: 70, energy: 80 },
    xp: 0,
    sleeping: false,
    counters: emptyCounters(),
    periodCounters: emptyCounters(),
    eventCounter: 0,
    aspects: [],
    mutations: [],
    journey: [],
    journeyTotal: 0,
    lineage,
    birthRarity: -1,
    evolutionPath: -1,
  };
  return addJourneyEntry(egg, makeEntry('birth', egg, now, signature));
}

/** A legacy (v1.0) wild egg. Kept for compatibility and tests; new games use createGenesisEgg. */
export function createEgg(now: number, signature: Signature = EMPTY_SIGNATURE, seed: number = randomSeed()): Creature {
  return createEggFromGenome(generateGenome(seed), now, newLineage(), signature);
}

/** Latent (dormant) mutations granted at birth to legendary and mythic eggs. */
const LATENT_BY_TIER: Record<number, ReadonlyArray<ReadonlyArray<string>>> = {
  4: [['epic', 'legendary']],
  5: [['legendary'], ['epic', 'legendary']],
  6: [['legendary'], ['epic', 'legendary']],
};

/**
 * A mysterious Genesis egg. Seed and birth rarity are drawn once from
 * crypto.getRandomValues (rarity with rejection sampling over 10^8 equally
 * likely outcomes); everything else is derived deterministically from them
 * and stored immediately, so reloading never changes the egg.
 */
export function createGenesisEgg(
  now: number,
  signature: Signature = EMPTY_SIGNATURE,
  seed: number = randomSeed(),
  birthTier: number = rollBirthTier(),
): Creature {
  const genome = generateGenomeV2(seed, birthTier);
  const egg = { ...createEggFromGenome(genome, now, newLineage(), signature), birthRarity: birthTier };
  const rng = createRng2(seed ^ 0x5bd1e995);
  const family = traitsOf(genome).family;
  const mutations = [...egg.mutations];
  for (const tiers of LATENT_BY_TIER[birthTier] ?? []) {
    const options = eligibleMutations(mutations, 5, 2, family).filter((id) => tiers.includes(MUTATIONS[id]?.tier ?? ''));
    if (options.length === 0) continue;
    const id = options[rng.int(options.length)] as number;
    mutations.push({ id, stage: MUTATIONS[id]?.minStage ?? 1, at: now });
  }
  return { ...egg, mutations };
}

export function sanitizeName(name: string): string {
  return sanitizeText(name, LIMITS.NAME_MAX);
}

export function isValidName(name: string): boolean {
  return sanitizeName(name).length > 0;
}

/** Hatches an egg into a newborn. Throws for non-eggs or empty names. */
export function hatch(egg: Creature, name: string, now: number, signature: Signature = EMPTY_SIGNATURE): Creature {
  if (egg.stage !== 0) throw new Error('Only eggs can hatch');
  const clean = sanitizeName(name);
  if (!clean) throw new Error('A name is required');
  const born: Creature = {
    ...egg,
    name: clean,
    stage: 1,
    hatchedAt: now,
    updatedAt: now,
    stats: { health: 100, hunger: 35, happiness: 80, energy: 75 },
  };
  let out = addJourneyEntry(born, makeEntry('hatch', born, now, signature));
  // Genetic predisposition: Genesis creatures may hatch with a mutation.
  if (out.genome.version === 2) {
    const id = rollMutationOnHatch(out);
    if (id !== null) out = applyMutation(out, id, signature);
  }
  return out;
}

const SYLLABLES_A = ['lu', 'mi', 'no', 'ka', 'ri', 'su', 'ze', 'to', 'pi', 'ya', 'ne', 'fo', 'qui', 'sa', 've', 'lo'];
const SYLLABLES_B = ['mi', 'ra', 'no', 'li', 'ko', 'ri', 'sa', 'ne', 'xi', 'bu', 'la', 'ty', 'ma', 'ro', 'va', 'zu'];
const ENDINGS = ['', '', 'n', 'x', 'o', 'a', 'el', 'i', 'ra', 'sh'];

/** Suggests a soft, pronounceable name. Deterministic for a given seed. */
export function suggestName(seed: number): string {
  const rng = createRng(hashSeed(seed, 'name'));
  const name = rng.pick(SYLLABLES_A) + rng.pick(SYLLABLES_B) + rng.pick(ENDINGS);
  return name.charAt(0).toUpperCase() + name.slice(1);
}
