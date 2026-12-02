/** Personality: shapes behaviour, preferences, animation and mutation tendency. */
import type { ActionId } from './types';

export const PERSONALITY_IDS = [
  'curious',
  'shy',
  'playful',
  'loyal',
  'brave',
  'lazy',
  'chaotic',
  'calm',
  'mysterious',
  // v1.1 Genesis (only genome v2 can express these; legacy genomes use the first 9)
  'energetic',
  'dreamy',
  'clever',
  'grumpy',
  'affectionate',
  'adventurous',
  'protective',
  'sleepy',
  'independent',
  'majestic',
  'mischievous',
] as const;

/** Legacy (genome v1) personality locus has exactly these 9 variants. Never change. */
export const LEGACY_PERSONALITY_COUNT = 9;
export type PersonalityId = (typeof PERSONALITY_IDS)[number];

export interface PersonalityDef {
  id: PersonalityId;
  /** Action this personality enjoys most (bonus happiness + XP). */
  favorite: ActionId;
  /** Multiplier for energy spent by actions and passive drain. */
  energyDrain: number;
  /** Multiplier for passive happiness decay. */
  happinessDecay: number;
  /** Multiplier for XP gains. */
  xpGain: number;
  /** Multiplier for mutation chance. */
  mutationChance: number;
  /** Multiplier for weights of epic+ mutations. */
  exoticBias: number;
  /** Animation feel. 1 = baseline. */
  animSpeed: number;
  animBounce: number;
}

export const PERSONALITIES: readonly PersonalityDef[] = [
  { id: 'curious', favorite: 'train', energyDrain: 1.05, happinessDecay: 1, xpGain: 1.15, mutationChance: 1.15, exoticBias: 1, animSpeed: 1.1, animBounce: 1.1 },
  { id: 'shy', favorite: 'pet', energyDrain: 0.9, happinessDecay: 1.15, xpGain: 1, mutationChance: 1, exoticBias: 1, animSpeed: 0.85, animBounce: 0.6 },
  { id: 'playful', favorite: 'play', energyDrain: 1.2, happinessDecay: 1, xpGain: 1, mutationChance: 1.05, exoticBias: 1, animSpeed: 1.3, animBounce: 1.5 },
  { id: 'loyal', favorite: 'feed', energyDrain: 1, happinessDecay: 0.7, xpGain: 1.05, mutationChance: 0.95, exoticBias: 1, animSpeed: 1, animBounce: 1 },
  { id: 'brave', favorite: 'train', energyDrain: 1.1, happinessDecay: 0.9, xpGain: 1.1, mutationChance: 1, exoticBias: 1.1, animSpeed: 1.1, animBounce: 1.2 },
  { id: 'lazy', favorite: 'sleep', energyDrain: 0.75, happinessDecay: 0.9, xpGain: 0.9, mutationChance: 0.9, exoticBias: 1, animSpeed: 0.7, animBounce: 0.5 },
  { id: 'chaotic', favorite: 'play', energyDrain: 1.15, happinessDecay: 1.1, xpGain: 1, mutationChance: 1.6, exoticBias: 1.2, animSpeed: 1.4, animBounce: 1.4 },
  { id: 'calm', favorite: 'pet', energyDrain: 0.85, happinessDecay: 0.75, xpGain: 1, mutationChance: 0.8, exoticBias: 1, animSpeed: 0.75, animBounce: 0.7 },
  { id: 'mysterious', favorite: 'sleep', energyDrain: 1, happinessDecay: 1, xpGain: 1, mutationChance: 1.3, exoticBias: 1.5, animSpeed: 0.9, animBounce: 0.8 },
  { id: 'energetic', favorite: 'play', energyDrain: 1.3, happinessDecay: 1, xpGain: 1.1, mutationChance: 1.05, exoticBias: 1, animSpeed: 1.5, animBounce: 1.6 },
  { id: 'dreamy', favorite: 'sleep', energyDrain: 0.9, happinessDecay: 0.9, xpGain: 1, mutationChance: 1.2, exoticBias: 1.3, animSpeed: 0.7, animBounce: 0.7 },
  { id: 'clever', favorite: 'train', energyDrain: 1, happinessDecay: 1, xpGain: 1.2, mutationChance: 1, exoticBias: 1, animSpeed: 1, animBounce: 0.9 },
  { id: 'grumpy', favorite: 'feed', energyDrain: 0.95, happinessDecay: 1.25, xpGain: 1, mutationChance: 1, exoticBias: 1, animSpeed: 0.8, animBounce: 0.5 },
  { id: 'affectionate', favorite: 'pet', energyDrain: 1, happinessDecay: 0.8, xpGain: 1, mutationChance: 0.95, exoticBias: 1, animSpeed: 1.1, animBounce: 1.2 },
  { id: 'adventurous', favorite: 'play', energyDrain: 1.15, happinessDecay: 1, xpGain: 1.1, mutationChance: 1.15, exoticBias: 1.1, animSpeed: 1.2, animBounce: 1.3 },
  { id: 'protective', favorite: 'train', energyDrain: 1, happinessDecay: 0.8, xpGain: 1.05, mutationChance: 0.9, exoticBias: 1, animSpeed: 0.9, animBounce: 0.8 },
  { id: 'sleepy', favorite: 'sleep', energyDrain: 0.7, happinessDecay: 0.9, xpGain: 0.9, mutationChance: 0.95, exoticBias: 1, animSpeed: 0.6, animBounce: 0.4 },
  { id: 'independent', favorite: 'train', energyDrain: 0.9, happinessDecay: 0.7, xpGain: 1.05, mutationChance: 1.05, exoticBias: 1.1, animSpeed: 0.9, animBounce: 0.8 },
  { id: 'majestic', favorite: 'pet', energyDrain: 0.9, happinessDecay: 0.85, xpGain: 1, mutationChance: 1.1, exoticBias: 1.4, animSpeed: 0.75, animBounce: 0.6 },
  { id: 'mischievous', favorite: 'play', energyDrain: 1.1, happinessDecay: 1.1, xpGain: 1, mutationChance: 1.35, exoticBias: 1.2, animSpeed: 1.35, animBounce: 1.4 },
];

export function personalityDef(index: number): PersonalityDef {
  return PERSONALITIES[index] ?? (PERSONALITIES[0] as PersonalityDef);
}
