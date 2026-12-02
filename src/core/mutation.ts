/**
 * Mutations: visible (or mechanical) changes discovered through genetic
 * predisposition, evolution, breeding or care.
 *
 * Legacy creatures (genome v1) only ever draw from the original 15 mutations
 * (ids 0–14) with the exact v1.0 rules, because renderer v1 can only draw those.
 * Genesis creatures (genome v2) use the whole catalogue of 100.
 *
 * Rolls are deterministic. Care rolls are tied to the creature's *hour of
 * life*, so repeating an action many times in one hour replays the same roll:
 * rare mutations cannot be forced by clicking.
 */
import { LIMITS } from './limits';
import { personalityDef } from './personality';
import { createRng, hashSeed, weightedIndex } from './random';
import { familyDef, type FamilyId } from './species';
import { traitsOf } from './traits';
import type { Creature, MutationRecord, Stage } from './types';

export const RARITY_TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as const;
export type RarityTier = (typeof RARITY_TIERS)[number];

export type MutationEffect =
  | { kind: 'eyes'; color?: string; style?: 'starlit' | 'spiral' | 'glow' | 'crystal' | 'void' | 'compound' | 'third' | 'cyclops' | 'hetero' }
  | { kind: 'skin'; finish: string }
  | { kind: 'part'; part: string }
  | { kind: 'aura'; particles: string }
  | { kind: 'size'; scale: number }
  | { kind: 'stat'; stat: 'hunger' | 'xp' | 'sleep' | 'happiness' | 'energy'; factor: number };

export interface MutationDef {
  /** Stable numeric id — index in MUTATIONS. Append only. */
  key: string;
  tier: Exclude<RarityTier, 'common'>;
  /** Minimum stage at which it can appear. */
  minStage: Stage;
  /** Keys that cannot coexist with this one (legacy rule, v1.0). */
  excludes?: readonly string[];
  /** Genesis exclusivity group: at most one mutation per group (genome v2). */
  group?: string;
  /** Only these families can develop it (genome v2). */
  families?: readonly FamilyId[];
  /** These families are three times as likely to develop it (genome v2). */
  affinity?: readonly FamilyId[];
  effect: MutationEffect;
}

const m = (
  key: string,
  tier: MutationDef['tier'],
  minStage: Stage,
  effect: MutationEffect,
  extra: Partial<Pick<MutationDef, 'group' | 'families' | 'affinity' | 'excludes'>> = {},
): MutationDef => ({ key, tier, minStage, effect, ...extra });

/** Number of mutations available to legacy (v1) genomes. Never change. */
export const LEGACY_MUTATION_COUNT = 15;

export const MUTATIONS: readonly MutationDef[] = [
  // ---- v1.0 (ids 0–14) ----
  m('starlit-eyes', 'uncommon', 1, { kind: 'eyes', style: 'starlit' }, { group: 'eye-style' }),
  m('twin-tail', 'uncommon', 2, { kind: 'part', part: 'twin-tail' }),
  m('crystal-growth', 'rare', 2, { kind: 'part', part: 'crystals' }),
  m('aurora-coat', 'rare', 1, { kind: 'skin', finish: 'aurora' }, { group: 'skin' }),
  m('third-eye', 'rare', 3, { kind: 'eyes', style: 'third' }),
  m('halo', 'epic', 3, { kind: 'part', part: 'halo' }, { group: 'halo' }),
  m('prismatic', 'epic', 3, { kind: 'skin', finish: 'prismatic' }, { group: 'skin' }),
  m('shadow-echo', 'epic', 3, { kind: 'part', part: 'shadow-echo' }),
  m('starform', 'legendary', 3, { kind: 'part', part: 'starform' }),
  m('cosmic-heart', 'legendary', 4, { kind: 'part', part: 'cosmic-heart' }, { group: 'chest' }),
  m('celestial-crown', 'mythic', 4, { kind: 'part', part: 'celestial-crown' }, { group: 'crown' }),
  m('inverted', 'rare', 1, { kind: 'skin', finish: 'inverted' }, { group: 'skin' }),
  m('giant', 'uncommon', 2, { kind: 'size', scale: 1.16 }, { excludes: ['tiny'], group: 'size' }),
  m('tiny', 'uncommon', 1, { kind: 'size', scale: 0.84 }, { excludes: ['giant'], group: 'size' }),
  m('stardust-freckles', 'uncommon', 1, { kind: 'part', part: 'freckles' }),
  // ---- v1.1 Genesis: eyes ----
  m('golden-eyes', 'uncommon', 1, { kind: 'eyes', color: 'gold' }, { group: 'eye-color' }),
  m('silver-eyes', 'uncommon', 1, { kind: 'eyes', color: 'silver' }, { group: 'eye-color' }),
  m('ruby-eyes', 'uncommon', 1, { kind: 'eyes', color: 'bloodmoon' }, { group: 'eye-color', affinity: ['infernal', 'ember'] }),
  m('emerald-eyes', 'uncommon', 1, { kind: 'eyes', color: 'leaf' }, { group: 'eye-color', affinity: ['forest', 'ancient'] }),
  m('sapphire-eyes', 'uncommon', 1, { kind: 'eyes', color: 'cobalt' }, { group: 'eye-color', affinity: ['ocean', 'frost'] }),
  m('heterochromia', 'rare', 1, { kind: 'eyes', style: 'hetero' }, { group: 'eye-color' }),
  m('spiral-eyes', 'rare', 2, { kind: 'eyes', style: 'spiral' }, { group: 'eye-style', affinity: ['alien', 'void'] }),
  m('void-eyes', 'epic', 3, { kind: 'eyes', style: 'void' }, { group: 'eye-style', affinity: ['void', 'infernal'] }),
  m('crystal-eyes', 'rare', 2, { kind: 'eyes', style: 'crystal' }, { group: 'eye-style', affinity: ['crystal', 'frost'] }),
  m('compound-eyes', 'epic', 2, { kind: 'eyes', style: 'compound' }, { group: 'eye-style', families: ['alien', 'cyber', 'ancient', 'void'] }),
  m('glowing-eyes', 'uncommon', 1, { kind: 'eyes', style: 'glow' }, { group: 'eye-style' }),
  m('cyclops', 'legendary', 3, { kind: 'eyes', style: 'cyclops' }, { group: 'eye-style', affinity: ['alien', 'ancient'] }),
  // ---- skins ----
  m('galaxy-skin', 'legendary', 3, { kind: 'skin', finish: 'galaxy' }, { group: 'skin', affinity: ['void', 'lunar', 'alien'] }),
  m('rainbow-scales', 'epic', 2, { kind: 'skin', finish: 'rainbow' }, { group: 'skin', affinity: ['ocean', 'ancient'] }),
  m('transparent-body', 'epic', 2, { kind: 'skin', finish: 'transparent' }, { group: 'skin', affinity: ['ocean', 'void', 'frost'] }),
  m('diamond-fur', 'legendary', 3, { kind: 'skin', finish: 'diamond' }, { group: 'skin', affinity: ['crystal', 'frost'] }),
  m('golden-coat', 'epic', 2, { kind: 'skin', finish: 'gold' }, { group: 'skin', affinity: ['divine'] }),
  m('silver-coat', 'rare', 2, { kind: 'skin', finish: 'silver' }, { group: 'skin', affinity: ['cyber', 'lunar'] }),
  m('obsidian-skin', 'epic', 2, { kind: 'skin', finish: 'obsidian' }, { group: 'skin', affinity: ['infernal', 'void'] }),
  m('pearl-sheen', 'rare', 1, { kind: 'skin', finish: 'pearl' }, { group: 'skin', affinity: ['ocean', 'divine'] }),
  m('albino', 'uncommon', 1, { kind: 'skin', finish: 'albino' }, { group: 'skin' }),
  m('melanistic', 'uncommon', 1, { kind: 'skin', finish: 'melanistic' }, { group: 'skin' }),
  m('holographic', 'epic', 2, { kind: 'skin', finish: 'holo' }, { group: 'skin', affinity: ['cyber', 'alien'] }),
  m('lava-cracks', 'epic', 2, { kind: 'skin', finish: 'lava' }, { group: 'skin', families: ['ember', 'infernal', 'ancient'] }),
  m('frost-rime', 'rare', 1, { kind: 'skin', finish: 'rime' }, { group: 'skin', families: ['frost', 'lunar', 'crystal', 'ocean'] }),
  m('marble', 'rare', 1, { kind: 'skin', finish: 'marble' }, { group: 'skin', affinity: ['divine', 'crystal'] }),
  m('copper-patina', 'rare', 2, { kind: 'skin', finish: 'copper' }, { group: 'skin', families: ['cyber', 'ancient', 'divine'] }),
  m('neon-outline', 'uncommon', 1, { kind: 'skin', finish: 'neon' }, { group: 'outline' }),
  m('moss-coat', 'uncommon', 1, { kind: 'skin', finish: 'moss' }, { group: 'skin', families: ['forest', 'ancient'] }),
  m('coral-skin', 'rare', 1, { kind: 'skin', finish: 'coral' }, { group: 'skin', families: ['ocean'] }),
  m('starry-night', 'epic', 2, { kind: 'skin', finish: 'starry' }, { group: 'skin', affinity: ['lunar', 'void'] }),
  m('sunburst-skin', 'legendary', 3, { kind: 'skin', finish: 'sunburst' }, { group: 'skin', affinity: ['divine', 'ember'] }),
  // ---- parts ----
  m('crystal-horns', 'rare', 2, { kind: 'part', part: 'crystal-horns' }, { group: 'horns', affinity: ['crystal', 'frost'] }),
  m('phoenix-wings', 'legendary', 3, { kind: 'part', part: 'phoenix-wings' }, { group: 'wings', affinity: ['ember', 'divine'] }),
  m('ghost-wings', 'epic', 3, { kind: 'part', part: 'ghost-wings' }, { group: 'wings', affinity: ['void', 'lunar'] }),
  m('flame-mane', 'epic', 2, { kind: 'part', part: 'flame-mane' }, { group: 'mane', affinity: ['ember', 'infernal'] }),
  m('extra-horns', 'uncommon', 2, { kind: 'part', part: 'extra-horns' }, { group: 'horns' }),
  m('cosmic-halo', 'legendary', 4, { kind: 'part', part: 'cosmic-halo' }, { group: 'halo' }),
  m('black-sun', 'mythic', 4, { kind: 'part', part: 'black-sun' }, { group: 'crown', affinity: ['void', 'infernal'] }),
  m('floating-crystals', 'epic', 3, { kind: 'part', part: 'floating-crystals' }, { group: 'orbit', affinity: ['crystal'] }),
  m('mechanical-heart', 'epic', 2, { kind: 'part', part: 'mech-heart' }, { group: 'chest', affinity: ['cyber'] }),
  m('glowing-bones', 'legendary', 3, { kind: 'part', part: 'bones' }, { group: 'inner', affinity: ['void', 'ancient'] }),
  m('glowing-veins', 'rare', 2, { kind: 'part', part: 'veins' }, { group: 'inner' }),
  m('petal-crown', 'uncommon', 1, { kind: 'part', part: 'petals' }, { group: 'crown', affinity: ['forest', 'divine'] }),
  m('mushroom-cap', 'uncommon', 1, { kind: 'part', part: 'mushroom' }, { group: 'crown', families: ['forest', 'alien', 'void', 'ancient'] }),
  m('coral-growth', 'rare', 2, { kind: 'part', part: 'coral' }, { group: 'back', families: ['ocean', 'crystal'] }),
  m('leaf-mane', 'uncommon', 1, { kind: 'part', part: 'leaf-mane' }, { group: 'mane', families: ['forest', 'ancient'] }),
  m('feather-collar', 'rare', 2, { kind: 'part', part: 'feather-collar' }, { group: 'collar', affinity: ['divine', 'lunar'] }),
  m('star-tiara', 'epic', 3, { kind: 'part', part: 'tiara' }, { group: 'crown', affinity: ['lunar', 'divine'] }),
  m('orbit-rings', 'epic', 3, { kind: 'part', part: 'rings' }, { group: 'orbit', affinity: ['alien', 'lunar'] }),
  m('moth-antennae', 'uncommon', 1, { kind: 'part', part: 'moth-antennae' }, { group: 'head-extra', affinity: ['lunar', 'forest'] }),
  m('butterfly-wings', 'rare', 2, { kind: 'part', part: 'butterfly-wings' }, { group: 'wings', affinity: ['forest', 'crystal'] }),
  m('fluffy-cheeks', 'uncommon', 1, { kind: 'part', part: 'cheek-fluff' }, { group: 'cheeks', affinity: ['frost', 'forest'] }),
  m('fangs', 'uncommon', 2, { kind: 'part', part: 'fangs' }, { group: 'mouth', affinity: ['infernal', 'ancient'] }),
  m('tusks', 'rare', 3, { kind: 'part', part: 'tusks' }, { group: 'mouth', affinity: ['ancient', 'frost'] }),
  m('lightning-scar', 'rare', 1, { kind: 'part', part: 'scar' }, { group: 'face-mark' }),
  m('heart-mark', 'uncommon', 1, { kind: 'part', part: 'heart-mark' }, { group: 'face-mark' }),
  m('moon-mark', 'uncommon', 1, { kind: 'part', part: 'moon-mark' }, { group: 'face-mark', affinity: ['lunar'] }),
  m('sun-mark', 'uncommon', 1, { kind: 'part', part: 'sun-mark' }, { group: 'face-mark', affinity: ['divine', 'ember'] }),
  m('back-spines', 'rare', 2, { kind: 'part', part: 'spines' }, { group: 'back', affinity: ['infernal', 'ancient', 'ember'] }),
  m('shell-plates', 'rare', 2, { kind: 'part', part: 'plates' }, { group: 'back', affinity: ['ancient', 'ocean'] }),
  m('tentacles', 'epic', 2, { kind: 'part', part: 'tentacles' }, { group: 'mouth', families: ['ocean', 'alien', 'void'] }),
  m('gill-frills', 'rare', 1, { kind: 'part', part: 'gills' }, { group: 'head-extra', families: ['ocean', 'alien', 'ancient'] }),
  m('icicle-crown', 'rare', 2, { kind: 'part', part: 'icicles' }, { group: 'crown', families: ['frost', 'crystal', 'lunar'] }),
  m('ember-crown', 'epic', 3, { kind: 'part', part: 'ember-crown' }, { group: 'crown', families: ['ember', 'infernal', 'divine'] }),
  m('rune-tattoos', 'rare', 2, { kind: 'part', part: 'runes' }, { group: 'tattoo', affinity: ['void', 'divine', 'alien'] }),
  m('cyber-visor', 'rare', 2, { kind: 'part', part: 'visor' }, { group: 'head-extra', families: ['cyber', 'alien'] }),
  m('crown-of-thorns', 'epic', 3, { kind: 'part', part: 'thorns' }, { group: 'crown', families: ['infernal', 'void', 'forest'] }),
  // ---- auras & particles ----
  m('electric-aura', 'epic', 2, { kind: 'aura', particles: 'electric' }, { group: 'aura', affinity: ['cyber', 'alien'] }),
  m('dark-matter', 'mythic', 4, { kind: 'aura', particles: 'dark-matter' }, { group: 'aura', affinity: ['void'] }),
  m('ember-sparks', 'uncommon', 1, { kind: 'aura', particles: 'embers' }, { group: 'aura', affinity: ['ember', 'infernal'] }),
  m('snowfall-aura', 'uncommon', 1, { kind: 'aura', particles: 'snow' }, { group: 'aura', affinity: ['frost'] }),
  m('bubble-trail', 'uncommon', 1, { kind: 'aura', particles: 'bubbles' }, { group: 'aura', affinity: ['ocean'] }),
  m('petal-storm', 'rare', 2, { kind: 'aura', particles: 'petals' }, { group: 'aura', affinity: ['forest', 'divine'] }),
  m('music-notes', 'uncommon', 1, { kind: 'aura', particles: 'notes' }, { group: 'aura' }),
  m('heart-aura', 'uncommon', 1, { kind: 'aura', particles: 'hearts' }, { group: 'aura' }),
  m('fireflies', 'rare', 1, { kind: 'aura', particles: 'fireflies' }, { group: 'aura', affinity: ['forest', 'lunar'] }),
  m('rune-circle', 'epic', 3, { kind: 'aura', particles: 'runes' }, { group: 'aura', affinity: ['divine', 'void', 'alien'] }),
  m('stardust', 'rare', 2, { kind: 'aura', particles: 'stardust' }, { group: 'aura', affinity: ['lunar', 'crystal'] }),
  // ---- traits that change the game, not the look ----
  m('iron-stomach', 'uncommon', 1, { kind: 'stat', stat: 'hunger', factor: 0.7 }),
  m('quick-learner', 'rare', 1, { kind: 'stat', stat: 'xp', factor: 1.15 }),
  m('deep-sleeper', 'uncommon', 1, { kind: 'stat', stat: 'sleep', factor: 1.5 }),
  m('sunny-disposition', 'uncommon', 1, { kind: 'stat', stat: 'happiness', factor: 0.7 }),
  m('tireless', 'rare', 2, { kind: 'stat', stat: 'energy', factor: 0.75 }),
  m('ice-blood', 'rare', 2, { kind: 'part', part: 'ice-blood' }, { group: 'inner', affinity: ['frost'] }),
];

if (MUTATIONS.length !== 100) throw new Error(`expected 100 mutations, got ${MUTATIONS.length}`);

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
  return creature.mutations.some((x) => MUTATIONS[x.id]?.key === key);
}

/** Mutations that are active (not dormant) at the creature's stage. */
export function activeMutations(creature: Pick<Creature, 'mutations' | 'stage'>): MutationDef[] {
  return creature.mutations.filter((x) => creature.stage >= x.stage).map((x) => MUTATIONS[x.id]).filter((d): d is MutationDef => !!d);
}

/** Product of all stat factors of active mutations for one stat. */
export function statFactor(creature: Pick<Creature, 'mutations' | 'stage'>, stat: 'hunger' | 'xp' | 'sleep' | 'happiness' | 'energy'): number {
  let f = 1;
  for (const def of activeMutations(creature)) if (def.effect.kind === 'stat' && def.effect.stat === stat) f *= def.effect.factor;
  return f;
}

/**
 * Mutation ids that may still appear. `genomeVersion` 1 reproduces the v1.0
 * rules exactly; version 2 adds the Genesis catalogue, groups and family rules.
 */
export function eligibleMutations(mutations: readonly MutationRecord[], stage: Stage, genomeVersion: 1 | 2 = 1, family?: FamilyId): number[] {
  const ownedKeys = new Set(mutations.map((x) => MUTATIONS[x.id]?.key));
  const ownedGroups = new Set(mutations.map((x) => MUTATIONS[x.id]?.group).filter(Boolean));
  const limit = genomeVersion === 1 ? LEGACY_MUTATION_COUNT : MUTATIONS.length;
  const out: number[] = [];
  for (let id = 0; id < limit; id++) {
    const def = MUTATIONS[id] as MutationDef;
    if (ownedKeys.has(def.key)) continue;
    if (stage < def.minStage) continue;
    if (def.excludes?.some((k) => ownedKeys.has(k))) continue;
    if (genomeVersion === 2) {
      if (def.group && ownedGroups.has(def.group)) continue;
      if (def.families && family && !def.families.includes(family)) continue;
    }
    out.push(id);
  }
  return out;
}

/** Chance multiplier from genes and personality (≈0.4 … 2.6). */
export function mutationAffinity(creature: Creature): number {
  const traits = traitsOf(creature.genome);
  const p = personalityDef(traits.personalityIndex);
  return (0.5 + traits.mutationRate * 1.1) * p.mutationChance;
}

export type MutationTrigger = 'care' | 'evolution' | 'breeding' | 'hatch';

const BASE_CHANCE: Record<MutationTrigger, number> = {
  care: 0.006,
  evolution: 0.4,
  breeding: 0.3,
  hatch: 0.08,
};

/** Probability of a care mutation within one hour of life (Genesis rule). */
export const CARE_CHANCE_PER_HOUR = 0.05;

/**
 * Deterministically rolls for a new mutation. Returns the mutation id or null.
 * `salt` distinguishes multiple rolls with the same event counter.
 */
export function rollMutation(creature: Creature, trigger: MutationTrigger, salt = 0): number | null {
  if (creature.stage === 0) return null;
  if (creature.mutations.length >= LIMITS.MUTATIONS_MAX) return null;
  const traits = traitsOf(creature.genome);
  const genesis = creature.genome.version === 2;
  // Care rolls are bound to the hour of life (anti-spam); other triggers to the event counter.
  const clock = trigger === 'care' ? `h${Math.floor(creature.ageMinutes / 60)}` : creature.eventCounter;
  const rng = createRng(hashSeed(creature.genome.seed, creature.lineage.branchId, clock, trigger, salt));
  const base = trigger === 'care' && genesis ? CARE_CHANCE_PER_HOUR : BASE_CHANCE[trigger];
  const chance = Math.min(0.95, base * mutationAffinity(creature));
  if (!rng.chance(chance)) return null;
  const eligible = eligibleMutations(creature.mutations, creature.stage, creature.genome.version, traits.family);
  if (eligible.length === 0) return null;
  const family = familyDef(traits.familyIndex);
  const exotic = personalityDef(traits.personalityIndex).exoticBias;
  const weights = eligible.map((id) => {
    const def = MUTATIONS[id] as MutationDef;
    let w = TIER_WEIGHT[def.tier];
    if (def.tier === 'epic' || def.tier === 'legendary' || def.tier === 'mythic') w *= exotic;
    if (family.affinity.includes(id)) w *= 2;
    if (genesis && def.affinity?.includes(traits.family)) w *= 3;
    // Mythic mutations only emerge during evolution.
    if (def.tier === 'mythic' && trigger !== 'evolution') w = 0;
    // Simple care never produces legendary mutations in Genesis creatures.
    if (genesis && trigger === 'care' && def.tier === 'legendary') w = 0;
    return w;
  });
  if (weights.every((w) => w <= 0)) return null;
  return eligible[weightedIndex(rng, weights)] ?? null;
}
