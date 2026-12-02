/** The six creature families and their visual identity constraints. */

export const FAMILY_IDS = ['lunar', 'forest', 'ember', 'ocean', 'crystal', 'void'] as const;
export type FamilyId = (typeof FAMILY_IDS)[number];

export type FamilyMark = 'crescent' | 'sprout' | 'flame' | 'wave' | 'gem' | 'veil';
export type ParticleKind = 'mote' | 'leaf' | 'ember' | 'bubble' | 'shard' | 'star';

export interface FamilyDef {
  id: FamilyId;
  /** Primary hue range (degrees). The primary hue gene picks a value inside it. */
  hue: readonly [number, number];
  saturation: readonly [number, number];
  lightness: readonly [number, number];
  /** Secondary hue range (degrees, may wrap past 360). */
  secondaryHue: readonly [number, number];
  secondarySaturation: number;
  secondaryLightness: number;
  mark: FamilyMark;
  particle: ParticleKind;
  /** Mutation ids (see mutation.ts) this family is drawn to. */
  affinity: readonly number[];
}

export const FAMILIES: readonly FamilyDef[] = [
  {
    id: 'lunar',
    hue: [200, 245],
    saturation: [30, 50],
    lightness: [74, 84],
    secondaryHue: [250, 290],
    secondarySaturation: 55,
    secondaryLightness: 72,
    mark: 'crescent',
    particle: 'mote',
    affinity: [0, 5],
  },
  {
    id: 'forest',
    hue: [85, 150],
    saturation: [38, 56],
    lightness: [44, 56],
    secondaryHue: [28, 52],
    secondarySaturation: 55,
    secondaryLightness: 60,
    mark: 'sprout',
    particle: 'leaf',
    affinity: [14, 3],
  },
  {
    id: 'ember',
    hue: [2, 32],
    saturation: [72, 88],
    lightness: [54, 62],
    secondaryHue: [36, 54],
    secondarySaturation: 95,
    secondaryLightness: 64,
    mark: 'flame',
    particle: 'ember',
    affinity: [9, 1],
  },
  {
    id: 'ocean',
    hue: [176, 205],
    saturation: [55, 72],
    lightness: [48, 58],
    secondaryHue: [150, 175],
    secondarySaturation: 60,
    secondaryLightness: 70,
    mark: 'wave',
    particle: 'bubble',
    affinity: [1, 12],
  },
  {
    id: 'crystal',
    hue: [290, 350],
    saturation: [48, 68],
    lightness: [72, 82],
    secondaryHue: [170, 200],
    secondarySaturation: 70,
    secondaryLightness: 74,
    mark: 'gem',
    particle: 'shard',
    affinity: [2, 6],
  },
  {
    id: 'void',
    hue: [250, 285],
    saturation: [30, 46],
    lightness: [16, 24],
    secondaryHue: [275, 320],
    secondarySaturation: 90,
    secondaryLightness: 68,
    mark: 'veil',
    particle: 'star',
    affinity: [7, 4],
  },
];

export function familyDef(index: number): FamilyDef {
  return FAMILIES[index] ?? (FAMILIES[0] as FamilyDef);
}

export function familyIndex(id: FamilyId): number {
  return FAMILY_IDS.indexOf(id);
}
