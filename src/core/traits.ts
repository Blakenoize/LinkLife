/**
 * Version-independent view of the traits the game rules need.
 * Legacy (v1) genomes keep their exact v1.0 behaviour.
 */
import { expressTraits } from './genetics';
import { GENESIS_FAMILIES, type Quirk } from './genesis/catalog';
import { expressGenesis } from './genesis/genome';
import { PERSONALITY_IDS, personalityDef, type PersonalityId } from './personality';
import { FAMILY_IDS, type FamilyId } from './species';
import type { ActionId, Genome } from './types';

if (GENESIS_FAMILIES.join() !== FAMILY_IDS.join()) throw new Error('family order mismatch');

export interface CommonTraits {
  genomeVersion: 1 | 2;
  family: FamilyId;
  familyIndex: number;
  personality: PersonalityId;
  personalityIndex: number;
  temperament: number;
  activity: number;
  mutationRate: number;
  /** Favourite care action (v1: from personality; v2: its own gene). */
  favorite: ActionId;
  /** Signature behaviour (v2 only). */
  quirk: Quirk | null;
}

const cache = new WeakMap<Genome, CommonTraits>();

export function traitsOf(genome: Genome): CommonTraits {
  const hit = cache.get(genome);
  if (hit) return hit;
  let out: CommonTraits;
  if (genome.version === 2) {
    const t = expressGenesis(genome);
    out = {
      genomeVersion: 2,
      family: t.family,
      familyIndex: t.familyIndex,
      personality: t.personality,
      personalityIndex: t.personalityIndex,
      temperament: t.temperament,
      activity: t.activity,
      mutationRate: t.mutationRate,
      favorite: t.favorite,
      quirk: t.quirk,
    };
  } else {
    const t = expressTraits(genome);
    out = {
      genomeVersion: 1,
      family: t.family,
      familyIndex: t.familyIndex,
      personality: t.personality,
      personalityIndex: t.personalityIndex,
      temperament: t.temperament,
      activity: t.activity,
      mutationRate: t.mutationRate,
      favorite: personalityDef(t.personalityIndex).favorite,
      quirk: null,
    };
  }
  cache.set(genome, out);
  return out;
}

export function personalityIndexOf(id: string): number {
  return Math.max(0, (PERSONALITY_IDS as readonly string[]).indexOf(id));
}
