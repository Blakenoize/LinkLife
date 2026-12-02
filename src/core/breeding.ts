/**
 * Breeding: two adult creatures produce an egg.
 * breed(a, b, seed, now) is pure and symmetric: identical inputs and seed
 * always give the identical offspring, regardless of parent order.
 */
import { ALLELE_COUNT, LOCI, LOCUS_COUNT, expressTraits } from './genetics';
import { bytesToHex } from './ids';
import { createEggFromGenome } from './creature';
import { EMPTY_SIGNATURE, type Signature } from './journey';
import { LIMITS } from './limits';
import { MUTATIONS, TIER_WEIGHT, mutationAffinity } from './mutation';
import { createRng, hashSeed, weightedIndex, type Rng } from './random';
import type { AncestorRef, Creature, MutationRecord } from './types';

export const BREEDING_MIN_STAGE = 3;

export type BreedingBlocker = 'parent-a-too-young' | 'parent-b-too-young' | 'same-timeline';

export function breedingBlockers(a: Creature, b: Creature): BreedingBlocker[] {
  const out: BreedingBlocker[] = [];
  if (a.stage < BREEDING_MIN_STAGE) out.push('parent-a-too-young');
  if (b.stage < BREEDING_MIN_STAGE) out.push('parent-b-too-young');
  if (a.lineage.branchId === b.lineage.branchId) out.push('same-timeline');
  return out;
}

function idFromRng(rng: Rng): string {
  const bytes = new Uint8Array(8);
  for (let i = 0; i < 8; i++) bytes[i] = rng.int(256);
  return bytesToHex(bytes);
}

function sortKey(c: Creature): string {
  return c.lineage.lineageId + c.lineage.branchId;
}

/** Point-mutation probability per allele (≈1–4 %). */
export function pointMutationRate(a: Creature, b: Creature): number {
  const rate = (expressTraits(a.genome).mutationRate + expressTraits(b.genome).mutationRate) / 2;
  return 0.01 + rate * 0.03;
}

function ancestorOf(c: Creature, slot: number): AncestorRef {
  return {
    slot,
    lineageId: c.lineage.lineageId,
    name: c.name,
    family: expressTraits(c.genome).familyIndex,
    generation: c.lineage.generation,
  };
}

export interface BreedingResult {
  egg: Creature;
  /** Number of alleles that mutated during recombination. */
  pointMutations: number;
  /** Mutations passed down from the parents (dormant until the required stage). */
  inherited: number[];
}

export function breed(
  first: Creature,
  second: Creature,
  seed: number,
  now: number,
  signature: Signature = EMPTY_SIGNATURE,
): BreedingResult {
  const blockers = breedingBlockers(first, second);
  if (blockers.length > 0) throw new Error(`Cannot breed: ${blockers.join(', ')}`);
  const [a, b] = sortKey(first) <= sortKey(second) ? [first, second] : [second, first];
  const rng = createRng(hashSeed(seed, a.lineage.lineageId, a.lineage.branchId, b.lineage.lineageId, b.lineage.branchId));

  // Recombination: one allele from each parent per locus (Mendelian segregation).
  const alleles: number[] = new Array<number>(ALLELE_COUNT);
  const pRate = pointMutationRate(a, b);
  let pointMutations = 0;
  for (let locus = 0; locus < LOCUS_COUNT; locus++) {
    const fromA = a.genome.alleles[locus * 2 + rng.int(2)] ?? 0;
    const fromB = b.genome.alleles[locus * 2 + rng.int(2)] ?? 0;
    const pair = [fromA, fromB];
    for (let k = 0; k < 2; k++) {
      if (rng.chance(pRate)) {
        const def = LOCI[locus];
        // Spontaneous allele: uniform over variants, so rare variants appear more often than in the wild.
        pair[k] = def && def.kind === 'categorical' ? rng.int(def.variants.length) + def.variants.length * rng.int(4) : rng.int(256);
        pair[k] = Math.min(255, pair[k] ?? 0);
        pointMutations++;
      }
    }
    alleles[locus * 2] = pair[0] ?? 0;
    alleles[locus * 2 + 1] = pair[1] ?? 0;
  }
  const genome = { seed: rng.uint32(), alleles };

  // Heritable mutations: lower tiers pass on more easily; mythic never.
  const inherited: number[] = [];
  const parentMutations = [...a.mutations, ...b.mutations]
    .map((m) => m.id)
    .filter((id, i, arr) => arr.indexOf(id) === i)
    .sort((x, y) => x - y);
  for (const id of parentMutations) {
    const def = MUTATIONS[id];
    if (!def || def.tier === 'mythic') continue;
    const chance = def.tier === 'uncommon' || def.tier === 'rare' ? 0.3 : 0.15;
    if (!rng.chance(chance)) continue;
    const keys = inherited.map((x) => MUTATIONS[x]?.key);
    if (def.excludes?.some((k) => keys.includes(k))) continue;
    inherited.push(id);
  }
  // A brand new mutation can surface in the offspring.
  const affinity = (mutationAffinity(a) + mutationAffinity(b)) / 2;
  if (rng.chance(Math.min(0.9, 0.25 * affinity))) {
    const pool = MUTATIONS.map((d, id) => ({ d, id })).filter(
      ({ d, id }) =>
        (d.tier === 'uncommon' || d.tier === 'rare' || d.tier === 'epic') &&
        !inherited.includes(id) &&
        !d.excludes?.some((k) => inherited.some((x) => MUTATIONS[x]?.key === k)),
    );
    const pick = pool[weightedIndex(rng, pool.map(({ d }) => TIER_WEIGHT[d.tier]))];
    if (pick) inherited.push(pick.id);
  }
  const mutations: MutationRecord[] = inherited
    .slice(0, LIMITS.MUTATIONS_MAX)
    .map((id) => ({ id, stage: MUTATIONS[id]?.minStage ?? 1, at: now }));

  const ancestors: AncestorRef[] = [ancestorOf(a, 0), ancestorOf(b, 1)];
  for (const [parent, offset] of [
    [a, 2],
    [b, 4],
  ] as const) {
    for (const anc of parent.lineage.ancestors) {
      if (anc.slot === 0 || anc.slot === 1) ancestors.push({ ...anc, slot: offset + anc.slot });
    }
  }

  const egg = createEggFromGenome(
    genome,
    now,
    {
      lineageId: idFromRng(rng),
      branchId: idFromRng(rng),
      parentSnapshotId: '',
      branchDepth: 0,
      generation: Math.min(LIMITS.GENERATION_MAX, Math.max(a.lineage.generation, b.lineage.generation) + 1),
      journeyCount: 0,
      ancestors,
    },
    signature,
  );
  return { egg: { ...egg, mutations }, pointMutations, inherited };
}
