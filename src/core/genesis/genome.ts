/**
 * Genesis genome (version 2): 20 loci × 2 alleles = 40 bytes.
 *
 * Expression rules
 *  - Categorical loci: each allele selects variant `byte mod n`. The rarer
 *    variant is recessive: dominance = 4 − tier. Ties go to the larger byte.
 *  - Compatibility: if the dominant variant is not allowed for the expressed
 *    family (e.g. feather wings on a Cyber Familiar), the other allele is used
 *    if it is allowed; otherwise a deterministic compatible fallback is chosen.
 *  - Numeric loci are co-dominant: (a + b) / 510.
 *
 * Generation: generateGenomeV2(seed, birthTier) is deterministic (LL-PRNG-2).
 * The birth tier decides which variant tiers may appear and how many
 * highlight traits are guaranteed.
 */
import { PERSONALITY_IDS, type PersonalityId } from '../personality';
import type { ActionId, Genome } from '../types';
import { ACTIONS } from '../types';
import {
  AURAS_V2,
  BODY_SHAPES_V2,
  EAR_COMPAT,
  EARS_V2,
  EYE_COLORS,
  EYE_SHAPES_V2,
  FAMILY_TIER,
  GENESIS_FAMILIES,
  HORN_COMPAT,
  HORNS_V2,
  PALETTES_V2,
  PATTERN_COMPAT,
  PATTERNS_V2,
  PERSONALITY_TENDENCY,
  QUIRKS,
  TAIL_COMPAT,
  TAILS_V2,
  WING_COMPAT,
  WINGS_V2,
  type GenesisFamily,
  type Quirk,
  type Variant,
} from './catalog';
import { createRng2, type Rng2 } from './rng';

export interface LocusV2 {
  key: string;
  /** Number of variants, or 0 for numeric loci. */
  size: number;
  tierOf?: (index: number) => number;
}

const tiers = (list: ReadonlyArray<{ tier: number }>) => (i: number) => list[i]?.tier ?? 0;

/** Locus order is part of the data format. Append only. */
export const LOCI_V2: readonly LocusV2[] = [
  { key: 'family', size: GENESIS_FAMILIES.length, tierOf: (i) => FAMILY_TIER[GENESIS_FAMILIES[i] ?? 'lunar'] },
  { key: 'body', size: BODY_SHAPES_V2.length, tierOf: tiers(BODY_SHAPES_V2) },
  { key: 'size', size: 0 },
  { key: 'palette', size: PALETTES_V2.length, tierOf: tiers(PALETTES_V2) },
  { key: 'tone', size: 0 },
  { key: 'eyeShape', size: EYE_SHAPES_V2.length, tierOf: tiers(EYE_SHAPES_V2) },
  { key: 'eyeColor', size: EYE_COLORS.length, tierOf: tiers(EYE_COLORS) },
  { key: 'ears', size: EARS_V2.length, tierOf: tiers(EARS_V2) },
  { key: 'horns', size: HORNS_V2.length, tierOf: tiers(HORNS_V2) },
  { key: 'wings', size: WINGS_V2.length, tierOf: tiers(WINGS_V2) },
  { key: 'tail', size: TAILS_V2.length, tierOf: tiers(TAILS_V2) },
  { key: 'pattern', size: PATTERNS_V2.length, tierOf: tiers(PATTERNS_V2) },
  { key: 'aura', size: AURAS_V2.length, tierOf: tiers(AURAS_V2) },
  { key: 'personality', size: PERSONALITY_IDS.length, tierOf: () => 0 },
  { key: 'temperament', size: 0 },
  { key: 'activity', size: 0 },
  { key: 'mutationRate', size: 0 },
  { key: 'pathAffinity', size: 3, tierOf: () => 0 },
  { key: 'quirk', size: QUIRKS.length, tierOf: () => 0 },
  { key: 'favorite', size: ACTIONS.length, tierOf: () => 0 },
];

export const LOCUS_COUNT_V2 = LOCI_V2.length;
export const ALLELE_COUNT_V2 = LOCUS_COUNT_V2 * 2;

const locusIndex = (key: string): number => {
  const i = LOCI_V2.findIndex((l) => l.key === key);
  if (i < 0) throw new Error(`unknown locus ${key}`);
  return i;
};

export interface GenesisTraits {
  family: GenesisFamily;
  familyIndex: number;
  body: string;
  bodyIndex: number;
  /** 0..1 */
  size: number;
  paletteIndex: number;
  tone: number;
  eyeShapeIndex: number;
  eyeColorIndex: number;
  earsIndex: number;
  hornsIndex: number;
  wingsIndex: number;
  tailIndex: number;
  patternIndex: number;
  auraIndex: number;
  personality: PersonalityId;
  personalityIndex: number;
  temperament: number;
  activity: number;
  mutationRate: number;
  pathAffinity: number;
  quirk: Quirk;
  favorite: ActionId;
}

function dominance(locus: LocusV2, variant: number): number {
  return 4 - (locus.tierOf?.(variant) ?? 0);
}

/** Expressed variant of a categorical locus, ignoring compatibility. */
export function dominantVariant(locus: LocusV2, a: number, b: number): number {
  const va = a % locus.size;
  const vb = b % locus.size;
  const da = dominance(locus, va);
  const db = dominance(locus, vb);
  if (da > db) return va;
  if (db > da) return vb;
  return a >= b ? va : vb;
}

/** Expression with compatibility fallback (see module doc). */
function expressCompatible(locus: LocusV2, a: number, b: number, allowed: (variant: number) => boolean): number {
  const first = dominantVariant(locus, a, b);
  if (allowed(first)) return first;
  const va = a % locus.size;
  const vb = b % locus.size;
  const other = first === va ? vb : va;
  if (allowed(other)) return other;
  const options: number[] = [];
  for (let i = 0; i < locus.size; i++) if (allowed(i)) options.push(i);
  if (options.length === 0) return first;
  return options[(a ^ b) % options.length] as number;
}

/** Compatibility predicates for each part locus, given the expressed family. */
export function compatibility(family: GenesisFamily): Record<string, (variant: number) => boolean> {
  const byForm = <T extends string>(list: readonly Variant[], allow: Partial<Record<GenesisFamily, readonly T[]>>) => (i: number) => {
    const v = list[i];
    if (!v) return false;
    if (v.id === 'none') return true;
    const allowed = allow[family];
    return !allowed || (allowed as readonly string[]).includes(v.form);
  };
  return {
    body: (i) => BODY_SHAPES_V2[i]?.family === family,
    palette: (i) => {
      const p = PALETTES_V2[i];
      return !!p && (p.family === null || p.family === family);
    },
    eyeShape: (i) => {
      const form = EYE_SHAPES_V2[i]?.form;
      return form !== 'visor' || family === 'cyber' || family === 'alien';
    },
    ears: byForm(EARS_V2, EAR_COMPAT),
    horns: byForm(HORNS_V2, HORN_COMPAT),
    wings: byForm(WINGS_V2, WING_COMPAT),
    tail: byForm(TAILS_V2, TAIL_COMPAT),
    pattern: byForm(PATTERNS_V2, PATTERN_COMPAT),
  };
}

function alleles(genome: Genome, key: string): [number, number] {
  const i = locusIndex(key);
  return [genome.alleles[i * 2] ?? 0, genome.alleles[i * 2 + 1] ?? 0];
}

export function expressGenesis(genome: Genome): GenesisTraits {
  const cat = (key: string, allowed?: (v: number) => boolean): number => {
    const [a, b] = alleles(genome, key);
    const locus = LOCI_V2[locusIndex(key)] as LocusV2;
    return allowed ? expressCompatible(locus, a, b, allowed) : dominantVariant(locus, a, b);
  };
  const num = (key: string): number => {
    const [a, b] = alleles(genome, key);
    return (a + b) / 510;
  };
  const familyIndex = cat('family');
  const family = GENESIS_FAMILIES[familyIndex] ?? 'lunar';
  const compat = compatibility(family);
  const bodyIndex = cat('body', compat.body);
  const personalityIndex = cat('personality');
  return {
    family,
    familyIndex,
    body: BODY_SHAPES_V2[bodyIndex]?.id ?? 'orb',
    bodyIndex,
    size: num('size'),
    paletteIndex: cat('palette', compat.palette),
    tone: num('tone'),
    eyeShapeIndex: cat('eyeShape', compat.eyeShape),
    eyeColorIndex: cat('eyeColor'),
    earsIndex: cat('ears', compat.ears),
    hornsIndex: cat('horns', compat.horns),
    wingsIndex: cat('wings', compat.wings),
    tailIndex: cat('tail', compat.tail),
    patternIndex: cat('pattern', compat.pattern),
    auraIndex: cat('aura'),
    personality: PERSONALITY_IDS[personalityIndex] ?? 'curious',
    personalityIndex,
    temperament: num('temperament'),
    activity: num('activity'),
    mutationRate: num('mutationRate'),
    pathAffinity: cat('pathAffinity'),
    quirk: QUIRKS[cat('quirk')] ?? 'hum',
    favorite: ACTIONS[cat('favorite')] ?? 'play',
  };
}

/* ------------------------------------------------------------------ */
/* Generation                                                          */
/* ------------------------------------------------------------------ */

/** Highest variant tier allowed for ordinary traits, per birth tier. */
const BASE_TIER_CAP = [0, 1, 1, 2, 2, 3, 3] as const;
/** Guaranteed highlight traits: [count, tier] per birth tier. */
const HIGHLIGHTS: ReadonlyArray<ReadonlyArray<number>> = [[], [1], [2], [3], [3, 3], [4, 3], [4, 3]];
/** Highest family tier per birth tier. */
const FAMILY_TIER_CAP = [0, 1, 2, 3, 3, 3, 3] as const;
const HIGHLIGHT_LOCI = ['palette', 'eyeColor', 'eyeShape', 'horns', 'wings', 'tail', 'pattern', 'aura', 'ears'] as const;

function encodeVariant(rng: Rng2, size: number, variant: number): number {
  const maxK = Math.floor((255 - variant) / size);
  return variant + size * rng.int(maxK + 1);
}

/** Two alleles that are guaranteed to express `variant` (with a hidden partner when possible). */
function pairFor(rng: Rng2, locus: LocusV2, variant: number, carrier: number): [number, number] {
  const a = encodeVariant(rng, locus.size, variant);
  const b = encodeVariant(rng, locus.size, carrier);
  return dominantVariant(locus, a, b) === variant ? (rng.int(2) === 0 ? [a, b] : [b, a]) : [a, encodeVariant(rng, locus.size, variant)];
}

function pickVariant(rng: Rng2, locus: LocusV2, allowed: (v: number) => boolean, maxTier: number, exactTier?: number): number | null {
  const options: number[] = [];
  const weights: number[] = [];
  for (let i = 0; i < locus.size; i++) {
    if (!allowed(i)) continue;
    const tier = locus.tierOf?.(i) ?? 0;
    if (exactTier !== undefined ? tier !== exactTier : tier > maxTier) continue;
    options.push(i);
    weights.push(exactTier !== undefined ? 1 : [60, 25, 10, 4, 1][tier] ?? 1);
  }
  if (options.length === 0) return null;
  return options[rng.weighted(weights)] as number;
}

/** Deterministic Genesis genome for an egg of the given birth tier (0..6). */
export function generateGenomeV2(seed: number, birthTier: number): Genome {
  const rng = createRng2(seed);
  const tierIndex = Math.max(0, Math.min(6, Math.floor(birthTier)));
  const out = new Array<number>(ALLELE_COUNT_V2).fill(0);
  const set = (key: string, pair: [number, number]): void => {
    const i = locusIndex(key);
    out[i * 2] = pair[0];
    out[i * 2 + 1] = pair[1];
  };
  const any = (): boolean => true;

  // Family — rarer families need a rarer birth; rarer eggs lean towards rarer families.
  const famLocus = LOCI_V2[locusIndex('family')] as LocusV2;
  const famCap = FAMILY_TIER_CAP[tierIndex] ?? 0;
  const famWeights = GENESIS_FAMILIES.map((f) => {
    const t = FAMILY_TIER[f];
    if (t > famCap) return 0;
    return t === famCap && tierIndex >= 2 ? 6 : 4;
  });
  const familyIndex = rng.weighted(famWeights);
  const family = GENESIS_FAMILIES[familyIndex] ?? 'lunar';
  set('family', pairFor(rng, famLocus, familyIndex, rng.int(GENESIS_FAMILIES.length)));
  const compat = compatibility(family);

  // Highlights: rare traits guaranteed by the birth tier.
  const highlightTiers = [...(HIGHLIGHTS[tierIndex] ?? [])];
  const chosen = new Map<string, number>();
  const lociOrder = [...HIGHLIGHT_LOCI];
  for (const tier of highlightTiers) {
    for (let attempt = 0; attempt < lociOrder.length; attempt++) {
      const key = lociOrder.splice(rng.int(lociOrder.length), 1)[0];
      if (!key) break;
      const locus = LOCI_V2[locusIndex(key)] as LocusV2;
      const v = pickVariant(rng, locus, compat[key] ?? any, 4, tier);
      if (v !== null) {
        chosen.set(key, v);
        break;
      }
    }
  }

  const cap = BASE_TIER_CAP[tierIndex] ?? 0;
  for (const locus of LOCI_V2) {
    if (locus.key === 'family') continue;
    if (locus.size === 0) {
      set(locus.key, [rng.int(256), rng.int(256)]);
      continue;
    }
    if (locus.key === 'personality') {
      const tendency = PERSONALITY_TENDENCY[family];
      const w = PERSONALITY_IDS.map((id) => (tendency.includes(id) ? 4 : 1));
      const p = rng.weighted(w);
      set('personality', pairFor(rng, locus, p, rng.int(locus.size)));
      continue;
    }
    const allowed = compat[locus.key] ?? any;
    const v = chosen.get(locus.key) ?? pickVariant(rng, locus, allowed, cap) ?? 0;
    // A hidden (recessive) partner allele, drawn from the whole catalogue: this is
    // what breeding can bring to light later.
    const carrier = pickVariant(rng, locus, any, 4) ?? v;
    set(locus.key, pairFor(rng, locus, v, carrier));
  }
  return { version: 2, seed: seed >>> 0, alleles: out };
}

/* ------------------------------------------------------------------ */
/* Genetic rarity                                                      */
/* ------------------------------------------------------------------ */

const TIER_POINTS = [0, 1, 3, 6, 10] as const;

/** Points from expressed traits (family + parts), used for genetic rarity. */
export function geneticPoints(genome: Genome): Array<{ key: string; index: number; points: number }> {
  const t = expressGenesis(genome);
  const entries: Array<[string, number]> = [
    ['family', t.familyIndex],
    ['body', t.bodyIndex],
    ['palette', t.paletteIndex],
    ['eyeShape', t.eyeShapeIndex],
    ['eyeColor', t.eyeColorIndex],
    ['ears', t.earsIndex],
    ['horns', t.hornsIndex],
    ['wings', t.wingsIndex],
    ['tail', t.tailIndex],
    ['pattern', t.patternIndex],
    ['aura', t.auraIndex],
  ];
  const out: Array<{ key: string; index: number; points: number }> = [];
  for (const [key, index] of entries) {
    const locus = LOCI_V2[locusIndex(key)] as LocusV2;
    const points = TIER_POINTS[locus.tierOf?.(index) ?? 0] ?? 0;
    if (points > 0) out.push({ key, index, points });
  }
  return out;
}

/** Number of variants per categorical locus (for docs and tests). */
export function variantCounts(): Record<string, number> {
  return Object.fromEntries(LOCI_V2.filter((l) => l.size > 0).map((l) => [l.key, l.size]));
}

export { locusIndex as locusIndexV2 };
