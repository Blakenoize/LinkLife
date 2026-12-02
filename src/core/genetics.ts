/**
 * Procedural DNA.
 *
 * A genome is a list of loci, each carrying two alleles (bytes 0..255).
 * Categorical loci map each allele to a variant (`byte % variantCount`) and
 * express the more dominant one. Numeric loci are co-dominant: the expressed
 * value is the mean of both alleles.
 */
import { FAMILY_IDS, LEGACY_FAMILY_COUNT, type FamilyId } from './species';
import { LEGACY_PERSONALITY_COUNT, PERSONALITY_IDS, type PersonalityId } from './personality';
import { createRng, weightedIndex, type Rng } from './random';
import type { Genome } from './types';

export interface VariantDef<V extends string> {
  id: V;
  /** Wild allele frequency weight. */
  weight: number;
  /** Higher wins. Equal dominance: the larger allele byte wins. */
  dominance: number;
  /** Rarity points when expressed. */
  rarity: number;
}

interface CategoricalLocus<V extends string> {
  kind: 'categorical';
  key: string;
  variants: readonly VariantDef<V>[];
}
interface NumericLocus {
  kind: 'numeric';
  key: string;
}
type LocusDef = CategoricalLocus<string> | NumericLocus;

const v = <V extends string>(id: V, weight: number, dominance: number, rarity: number): VariantDef<V> => ({
  id,
  weight,
  dominance,
  rarity,
});

export const BODY_SHAPES = [
  v('round', 30, 3, 0),
  v('pear', 20, 3, 0),
  v('tall', 15, 2, 0),
  v('wide', 15, 2, 0),
  v('droplet', 12, 1, 1),
  v('soft-square', 8, 1, 1),
] as const;
export const EYE_SHAPES = [
  v('round', 30, 3, 0),
  v('oval', 20, 3, 0),
  v('sleepy', 15, 2, 0),
  v('button', 13, 2, 0),
  v('sparkle', 12, 1, 1),
  v('slit', 10, 1, 1),
] as const;
export const EARS = [
  v('none', 22, 2, 0),
  v('cat', 18, 3, 0),
  v('round', 18, 3, 0),
  v('long', 14, 2, 0),
  v('fin', 10, 1, 1),
  v('leaf', 10, 1, 1),
  v('feather', 8, 1, 2),
] as const;
export const HORNS = [
  v('none', 45, 3, 0),
  v('nub', 20, 2, 0),
  v('curved', 14, 1, 1),
  v('antler', 10, 1, 1),
  v('unicorn', 7, 0, 2),
  v('crystal', 4, 0, 3),
] as const;
export const WINGS = [
  v('none', 50, 3, 0),
  v('feathered', 14, 1, 1),
  v('bat', 12, 1, 1),
  v('fairy', 12, 1, 1),
  v('fin', 8, 1, 1),
  v('ethereal', 4, 0, 3),
] as const;
export const TAILS = [
  v('none', 20, 2, 0),
  v('curl', 22, 3, 0),
  v('fluffy', 20, 3, 0),
  v('flame', 14, 1, 1),
  v('fish', 14, 1, 1),
  v('wisp', 10, 0, 2),
] as const;
export const PATTERNS = [
  v('none', 30, 3, 0),
  v('spots', 18, 2, 0),
  v('stripes', 14, 2, 0),
  v('belly', 16, 3, 0),
  v('stars', 10, 1, 1),
  v('bands', 8, 1, 1),
  v('rings', 4, 0, 2),
] as const;
export const GLOWS = [
  v('none', 45, 3, 0),
  v('soft', 25, 2, 0),
  v('pulse', 14, 1, 1),
  v('aura', 10, 1, 1),
  v('neon', 6, 0, 2),
] as const;
const FAMILY_VARIANTS: readonly VariantDef<FamilyId>[] = [
  v('lunar', 16, 3, 0),
  v('forest', 16, 3, 0),
  v('ember', 16, 3, 0),
  v('ocean', 16, 3, 0),
  v('crystal', 18, 1, 2),
  v('void', 18, 1, 3),
];
// Frozen: the legacy locus only knows the first 9 personalities.
const PERSONALITY_VARIANTS: readonly VariantDef<PersonalityId>[] = PERSONALITY_IDS.slice(0, LEGACY_PERSONALITY_COUNT).map((id) => v(id, 1, 1, 0));

if (FAMILY_VARIANTS.map((f) => f.id).join() !== FAMILY_IDS.slice(0, LEGACY_FAMILY_COUNT).join() || PERSONALITY_VARIANTS.length !== 9) {
  throw new Error('Family variant order mismatch');
}

export type BodyShape = (typeof BODY_SHAPES)[number]['id'];
export type EyeShape = (typeof EYE_SHAPES)[number]['id'];
export type EarType = (typeof EARS)[number]['id'];
export type HornType = (typeof HORNS)[number]['id'];
export type WingType = (typeof WINGS)[number]['id'];
export type TailType = (typeof TAILS)[number]['id'];
export type PatternType = (typeof PATTERNS)[number]['id'];
export type GlowType = (typeof GLOWS)[number]['id'];

/** Locus order is part of the public data format. Append only. */
export const LOCI: readonly LocusDef[] = [
  { kind: 'categorical', key: 'family', variants: FAMILY_VARIANTS },
  { kind: 'categorical', key: 'bodyShape', variants: BODY_SHAPES },
  { kind: 'numeric', key: 'size' },
  { kind: 'numeric', key: 'primaryHue' },
  { kind: 'numeric', key: 'secondaryHue' },
  { kind: 'numeric', key: 'tone' },
  { kind: 'categorical', key: 'eyeShape', variants: EYE_SHAPES },
  { kind: 'numeric', key: 'eyeHue' },
  { kind: 'categorical', key: 'ears', variants: EARS },
  { kind: 'categorical', key: 'horns', variants: HORNS },
  { kind: 'categorical', key: 'wings', variants: WINGS },
  { kind: 'categorical', key: 'tail', variants: TAILS },
  { kind: 'categorical', key: 'pattern', variants: PATTERNS },
  { kind: 'categorical', key: 'glow', variants: GLOWS },
  { kind: 'categorical', key: 'personality', variants: PERSONALITY_VARIANTS },
  { kind: 'numeric', key: 'temperament' },
  { kind: 'numeric', key: 'activity' },
  { kind: 'numeric', key: 'mutationRate' },
];

export const LOCUS_COUNT = LOCI.length;
export const ALLELE_COUNT = LOCUS_COUNT * 2;

export interface Traits {
  family: FamilyId;
  familyIndex: number;
  bodyShape: BodyShape;
  /** 0..1 */
  size: number;
  /** 0..1 position inside the family hue range. */
  primaryHue: number;
  secondaryHue: number;
  /** 0..1 saturation/lightness position inside the family range. */
  tone: number;
  eyeShape: EyeShape;
  /** 0..1 → full hue circle. */
  eyeHue: number;
  ears: EarType;
  horns: HornType;
  wings: WingType;
  tail: TailType;
  pattern: PatternType;
  glow: GlowType;
  personality: PersonalityId;
  personalityIndex: number;
  /** 0 gentle … 1 fiery */
  temperament: number;
  /** 0 sluggish … 1 hyperactive */
  activity: number;
  /** 0 stable … 1 volatile */
  mutationRate: number;
}

/** Index of the expressed variant for a categorical locus. */
export function expressVariant(variants: readonly VariantDef<string>[], a: number, b: number): number {
  const n = variants.length;
  const va = a % n;
  const vb = b % n;
  const da = variants[va]?.dominance ?? 0;
  const db = variants[vb]?.dominance ?? 0;
  if (da > db) return va;
  if (db > da) return vb;
  return a >= b ? va : vb;
}

function locusAlleles(genome: Genome, locus: number): [number, number] {
  return [genome.alleles[locus * 2] ?? 0, genome.alleles[locus * 2 + 1] ?? 0];
}

function locusIndex(key: string): number {
  const i = LOCI.findIndex((l) => l.key === key);
  if (i < 0) throw new Error(`Unknown locus ${key}`);
  return i;
}

function categorical(genome: Genome, key: string): number {
  const i = locusIndex(key);
  const def = LOCI[i];
  if (!def || def.kind !== 'categorical') throw new Error(`${key} is not categorical`);
  const [a, b] = locusAlleles(genome, i);
  return expressVariant(def.variants, a, b);
}

function numeric(genome: Genome, key: string): number {
  const [a, b] = locusAlleles(genome, locusIndex(key));
  return (a + b) / 510;
}

function idOf<V extends string>(variants: readonly VariantDef<V>[], index: number): V {
  return (variants[index] ?? (variants[0] as VariantDef<V>)).id;
}

/** Decodes a genome into its expressed traits. Pure and deterministic. */
export function expressTraits(genome: Genome): Traits {
  const familyIndex = categorical(genome, 'family');
  const personalityIndex = categorical(genome, 'personality');
  return {
    family: idOf(FAMILY_VARIANTS, familyIndex),
    familyIndex,
    bodyShape: idOf(BODY_SHAPES, categorical(genome, 'bodyShape')),
    size: numeric(genome, 'size'),
    primaryHue: numeric(genome, 'primaryHue'),
    secondaryHue: numeric(genome, 'secondaryHue'),
    tone: numeric(genome, 'tone'),
    eyeShape: idOf(EYE_SHAPES, categorical(genome, 'eyeShape')),
    eyeHue: numeric(genome, 'eyeHue'),
    ears: idOf(EARS, categorical(genome, 'ears')),
    horns: idOf(HORNS, categorical(genome, 'horns')),
    wings: idOf(WINGS, categorical(genome, 'wings')),
    tail: idOf(TAILS, categorical(genome, 'tail')),
    pattern: idOf(PATTERNS, categorical(genome, 'pattern')),
    glow: idOf(GLOWS, categorical(genome, 'glow')),
    personality: idOf(PERSONALITY_VARIANTS, personalityIndex),
    personalityIndex,
    temperament: numeric(genome, 'temperament'),
    activity: numeric(genome, 'activity'),
    mutationRate: numeric(genome, 'mutationRate'),
  };
}

/** Rarity points contributed by expressed categorical traits. */
export function traitRarityPoints(genome: Genome): Array<{ key: string; variant: string; points: number }> {
  const out: Array<{ key: string; variant: string; points: number }> = [];
  LOCI.forEach((def, i) => {
    if (def.kind !== 'categorical') return;
    const [a, b] = locusAlleles(genome, i);
    const variant = def.variants[expressVariant(def.variants, a, b)];
    if (variant && variant.rarity > 0) out.push({ key: def.key, variant: variant.id, points: variant.rarity });
  });
  return out;
}

/** Draws an allele byte that encodes a variant chosen by wild frequency weights. */
export function randomCategoricalAllele(rng: Rng, variants: readonly VariantDef<string>[]): number {
  const n = variants.length;
  const variant = weightedIndex(
    rng,
    variants.map((x) => x.weight),
  );
  const maxK = Math.floor((255 - variant) / n);
  return variant + n * rng.int(maxK + 1);
}

/** Generates a wild genome from a seed. Same seed → same genome. */
export function generateGenome(seed: number): Genome {
  const rng = createRng(seed ^ 0x9e3779b9);
  const alleles: number[] = [];
  for (const def of LOCI) {
    for (let k = 0; k < 2; k++) {
      alleles.push(def.kind === 'categorical' ? randomCategoricalAllele(rng, def.variants) : rng.int(256));
    }
  }
  return { version: 1, seed: seed >>> 0, alleles };
}

/** Returns the locus definition (for UI/genome explorers). */
export function locusDefs(): readonly LocusDef[] {
  return LOCI;
}

export function isCategoricalLocus(index: number): boolean {
  return LOCI[index]?.kind === 'categorical';
}

export function categoricalVariants(index: number): readonly VariantDef<string>[] | null {
  const def = LOCI[index];
  return def && def.kind === 'categorical' ? def.variants : null;
}
