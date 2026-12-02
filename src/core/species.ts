/** The six creature families and their visual identity constraints. */

export const FAMILY_IDS = ['lunar', 'forest', 'ember', 'ocean', 'crystal', 'void', 'cyber', 'divine', 'infernal', 'frost', 'ancient', 'alien'] as const;
/** Legacy (genome v1) family locus has exactly the first 6 families. Never change. */
export const LEGACY_FAMILY_COUNT = 6;
export type FamilyId = (typeof FAMILY_IDS)[number];

export type FamilyMark = 'crescent' | 'sprout' | 'flame' | 'wave' | 'gem' | 'veil' | 'antenna' | 'halo' | 'horns' | 'snowflake' | 'plates' | 'antennae';
export type ParticleKind = 'mote' | 'leaf' | 'ember' | 'bubble' | 'shard' | 'star' | 'spark' | 'feather' | 'ash' | 'snow' | 'spore' | 'glyph';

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
  // v1.1 Genesis families (genome v2 only)
  { id: 'cyber', hue: [185, 215], saturation: [15, 30], lightness: [62, 74], secondaryHue: [175, 200], secondarySaturation: 95, secondaryLightness: 60, mark: 'antenna', particle: 'spark', affinity: [] },
  { id: 'divine', hue: [38, 52], saturation: [60, 80], lightness: [82, 90], secondaryHue: [195, 215], secondarySaturation: 70, secondaryLightness: 75, mark: 'halo', particle: 'feather', affinity: [5] },
  { id: 'infernal', hue: [350, 365], saturation: [65, 80], lightness: [28, 38], secondaryHue: [20, 40], secondarySaturation: 100, secondaryLightness: 58, mark: 'horns', particle: 'ash', affinity: [] },
  { id: 'frost', hue: [185, 210], saturation: [40, 60], lightness: [82, 90], secondaryHue: [200, 230], secondarySaturation: 70, secondaryLightness: 70, mark: 'snowflake', particle: 'snow', affinity: [] },
  { id: 'ancient', hue: [60, 110], saturation: [28, 40], lightness: [40, 52], secondaryHue: [25, 40], secondarySaturation: 45, secondaryLightness: 58, mark: 'plates', particle: 'spore', affinity: [] },
  { id: 'alien', hue: [100, 160], saturation: [55, 70], lightness: [55, 66], secondaryHue: [270, 300], secondarySaturation: 80, secondaryLightness: 66, mark: 'antennae', particle: 'glyph', affinity: [] },
];

export function familyDef(index: number): FamilyDef {
  return FAMILIES[index] ?? (FAMILIES[0] as FamilyDef);
}

export function familyIndex(id: FamilyId): number {
  return FAMILY_IDS.indexOf(id);
}
