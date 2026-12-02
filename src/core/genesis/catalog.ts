/**
 * Genesis (genome v2) variant catalogue.
 *
 * Every variant here has a dedicated rendering path in src/render/v2 — the
 * counts are real, not just names. Variants are composed from a *form* and a
 * *style* where that produces visibly different results (e.g. 8 horn forms ×
 * 4 styles = 32 horns). Tiers (0 common … 4 legendary) drive birth rarity,
 * dominance (rarer = more recessive) and genetic rarity points.
 *
 * ORDER IS PART OF THE DATA FORMAT. Append only.
 */

export const GENESIS_FAMILIES = [
  'lunar',
  'forest',
  'ember',
  'ocean',
  'crystal',
  'void',
  'cyber',
  'divine',
  'infernal',
  'frost',
  'ancient',
  'alien',
] as const;
export type GenesisFamily = (typeof GENESIS_FAMILIES)[number];

/** Family tier: common families appear in any egg, rare ones need a rarer birth. */
export const FAMILY_TIER: Record<GenesisFamily, number> = {
  lunar: 0,
  forest: 0,
  ember: 0,
  ocean: 0,
  frost: 0,
  ancient: 0,
  crystal: 1,
  cyber: 1,
  void: 2,
  infernal: 2,
  divine: 3,
  alien: 3,
};

export interface Variant<F extends string = string, S extends string = string> {
  id: string;
  form: F;
  style: S;
  tier: number;
}

function compose<F extends string, S extends string>(forms: readonly F[], styles: readonly S[], tierOf: (f: F, s: S, fi: number, si: number) => number): Variant<F, S>[] {
  const out: Variant<F, S>[] = [];
  forms.forEach((form, fi) =>
    styles.forEach((style, si) => {
      out.push({ id: `${form}-${style}`, form, style, tier: tierOf(form, style, fi, si) });
    }),
  );
  return out;
}

const NONE = <F extends string, S extends string>(form: F, style: S): Variant<F, S> => ({ id: 'none', form, style, tier: 0 });

/* ---------------- body shapes: 2 per family = 24 ---------------- */

export const BODY_SHAPES_V2: ReadonlyArray<{ id: string; family: GenesisFamily; tier: number }> = [
  { id: 'orb', family: 'lunar', tier: 0 },
  { id: 'wisp', family: 'lunar', tier: 1 },
  { id: 'stout', family: 'forest', tier: 0 },
  { id: 'mossback', family: 'forest', tier: 1 },
  { id: 'flame', family: 'ember', tier: 0 },
  { id: 'kindle', family: 'ember', tier: 1 },
  { id: 'seal', family: 'ocean', tier: 0 },
  { id: 'manta', family: 'ocean', tier: 1 },
  { id: 'gem', family: 'crystal', tier: 0 },
  { id: 'shard', family: 'crystal', tier: 1 },
  { id: 'wraith', family: 'void', tier: 0 },
  { id: 'shade', family: 'void', tier: 1 },
  { id: 'capsule', family: 'cyber', tier: 0 },
  { id: 'cube', family: 'cyber', tier: 1 },
  { id: 'seraph', family: 'divine', tier: 0 },
  { id: 'lantern', family: 'divine', tier: 1 },
  { id: 'brute', family: 'infernal', tier: 0 },
  { id: 'imp', family: 'infernal', tier: 1 },
  { id: 'snowball', family: 'frost', tier: 0 },
  { id: 'yeti', family: 'frost', tier: 1 },
  { id: 'saur', family: 'ancient', tier: 0 },
  { id: 'shell', family: 'ancient', tier: 1 },
  { id: 'grey', family: 'alien', tier: 0 },
  { id: 'blob', family: 'alien', tier: 1 },
];

/* ---------------- eyes: 8 forms × 4 pupils = 32 ---------------- */

export const EYE_FORMS = ['round', 'almond', 'droplet', 'crescent', 'wide', 'sleepy', 'star', 'visor'] as const;
export const PUPILS = ['round', 'slit', 'star', 'ring'] as const;
export type EyeForm = (typeof EYE_FORMS)[number];
export type Pupil = (typeof PUPILS)[number];
export const EYE_SHAPES_V2 = compose(EYE_FORMS, PUPILS, (f, p) => (f === 'star' || f === 'visor' ? 2 : 0) + (p === 'star' || p === 'ring' ? 1 : 0));

/* ---------------- eye colours: 32 ---------------- */

export interface EyeColor {
  id: string;
  hue: number;
  sat: number;
  light: number;
  tier: number;
}
export const EYE_COLORS: readonly EyeColor[] = [
  ['amber', 38, 90, 52, 0],
  ['honey', 45, 85, 58, 0],
  ['moss', 95, 55, 45, 0],
  ['leaf', 120, 60, 45, 0],
  ['teal', 172, 70, 42, 0],
  ['sky', 200, 80, 55, 0],
  ['ocean', 212, 75, 48, 0],
  ['cobalt', 225, 80, 52, 0],
  ['lilac', 265, 60, 65, 0],
  ['plum', 285, 55, 45, 0],
  ['rose', 340, 70, 60, 0],
  ['coral', 10, 80, 60, 0],
  ['hazel', 30, 50, 40, 0],
  ['slate', 215, 20, 50, 0],
  ['mint', 150, 60, 62, 1],
  ['lime', 80, 85, 55, 1],
  ['cyan', 185, 90, 55, 1],
  ['violet', 270, 80, 60, 1],
  ['magenta', 310, 80, 58, 1],
  ['crimson', 352, 85, 48, 1],
  ['tangerine', 24, 95, 55, 1],
  ['ice', 195, 70, 78, 1],
  ['ember', 15, 100, 52, 2],
  ['toxic', 100, 100, 50, 2],
  ['ultraviolet', 255, 100, 62, 2],
  ['bloodmoon', 0, 90, 38, 2],
  ['aurora', 160, 100, 60, 2],
  ['silver', 220, 10, 78, 3],
  ['gold', 46, 100, 55, 3],
  ['pearl', 300, 25, 88, 3],
  ['obsidian', 260, 30, 14, 4],
  ['starlight', 55, 100, 88, 4],
].map(([id, hue, sat, light, tier]) => ({ id: id as string, hue: hue as number, sat: sat as number, light: light as number, tier: tier as number }));

/* ---------------- ears: 8 forms × 3 styles = 24 (+ none) ---------------- */

export const EAR_FORMS = ['cat', 'round', 'long', 'fin', 'leaf', 'feather', 'antenna', 'frill'] as const;
export const EAR_STYLES = ['plain', 'tufted', 'notched'] as const;
export type EarForm = (typeof EAR_FORMS)[number];
export const EARS_V2: Variant[] = [NONE('none', 'plain'), ...compose(EAR_FORMS, EAR_STYLES, (f, s) => (f === 'feather' || f === 'frill' ? 1 : 0) + (s === 'plain' ? 0 : 1))];

/* ---------------- horns: 8 forms × 4 styles = 32 (+ none) ---------------- */

export const HORN_FORMS = ['nub', 'curved', 'ram', 'antler', 'unicorn', 'crystal', 'spike', 'crescent'] as const;
export const HORN_STYLES = ['smooth', 'ridged', 'twisted', 'glowtip'] as const;
export type HornForm = (typeof HORN_FORMS)[number];
export const HORNS_V2: Variant[] = [
  NONE('none', 'smooth'),
  ...compose(HORN_FORMS, HORN_STYLES, (f, s) => (f === 'nub' || f === 'curved' ? 0 : f === 'unicorn' || f === 'crystal' ? 2 : 1) + (s === 'glowtip' ? 2 : s === 'twisted' ? 1 : 0)),
];

/* ---------------- wings: 8 forms × 3 styles = 24 (+ none) ---------------- */

export const WING_FORMS = ['feather', 'bat', 'fairy', 'fin', 'mech', 'leaf', 'crystal', 'flame'] as const;
export const WING_STYLES = ['small', 'swept', 'layered'] as const;
export type WingForm = (typeof WING_FORMS)[number];
export const WINGS_V2: Variant[] = [
  NONE('none', 'small'),
  ...compose(WING_FORMS, WING_STYLES, (f, s) => 1 + (f === 'crystal' || f === 'flame' ? 1 : 0) + (s === 'layered' ? 2 : s === 'swept' ? 1 : 0)),
];

/* ---------------- tails: 8 forms × 3 styles = 24 (+ none) ---------------- */

export const TAIL_FORMS = ['curl', 'fluffy', 'flame', 'fish', 'wisp', 'spade', 'club', 'plume'] as const;
export const TAIL_STYLES = ['short', 'long', 'banded'] as const;
export type TailForm = (typeof TAIL_FORMS)[number];
export const TAILS_V2: Variant[] = [NONE('none', 'short'), ...compose(TAIL_FORMS, TAIL_STYLES, (f, s) => (f === 'wisp' || f === 'plume' ? 1 : 0) + (s === 'banded' ? 1 : 0))];

/* ---------------- patterns: 12 motifs × 4 placements = 48 (+ none) ---------------- */

export const PATTERN_MOTIFS = ['spots', 'stripes', 'belly', 'stars', 'bands', 'rings', 'scales', 'fur', 'feathers', 'circuits', 'veins', 'runes'] as const;
export const PATTERN_PLACEMENTS = ['back', 'sides', 'full', 'face'] as const;
export type PatternMotif = (typeof PATTERN_MOTIFS)[number];
export type PatternPlacement = (typeof PATTERN_PLACEMENTS)[number];
export const PATTERNS_V2: Variant[] = [
  NONE('none', 'back'),
  ...compose(PATTERN_MOTIFS, PATTERN_PLACEMENTS, (m, p) => (m === 'runes' || m === 'veins' || m === 'stars' ? 2 : m === 'rings' || m === 'circuits' ? 1 : 0) + (p === 'full' ? 1 : 0)),
];

/* ---------------- auras: 8 types × 3 colourings = 24 (+ none) ---------------- */

export const AURA_TYPES = ['soft', 'pulse', 'ring', 'flames', 'sparkles', 'mist', 'rays', 'orbit'] as const;
export const AURA_COLORS = ['accent', 'gold', 'inverse'] as const;
export type AuraType = (typeof AURA_TYPES)[number];
export const AURAS_V2: Variant[] = [
  NONE('none', 'accent'),
  ...compose(AURA_TYPES, AURA_COLORS, (a, c, ai) => Math.min(4, 1 + Math.floor(ai / 3) + (c === 'gold' ? 1 : 0) + (a === 'orbit' ? 1 : 0))),
];

/* ---------------- palettes: 12 × 8 family + 32 universal = 128 ---------------- */

export interface Palette2 {
  id: string;
  /** Family that owns the palette, or null for universal rare palettes. */
  family: GenesisFamily | null;
  tier: number;
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
  /** 'normal' | special surface finish used by the renderer. */
  finish: 'normal' | 'metallic' | 'pearl' | 'dark' | 'luminous';
}

/** [base hue, hue spread, sat, light, secondary offset, accent offset] per family. */
const FAMILY_PALETTE_BASE: Record<GenesisFamily, [number, number, number, number, number, number]> = {
  lunar: [215, 50, 38, 78, 50, 180],
  forest: [110, 60, 46, 48, -75, 160],
  ember: [12, 30, 82, 56, 30, 190],
  ocean: [190, 34, 64, 52, -30, 150],
  crystal: [300, 80, 58, 76, -120, 60],
  void: [265, 40, 38, 20, 40, 60],
  cyber: [200, 160, 18, 70, 0, 160],
  divine: [45, 30, 70, 86, 160, 200],
  infernal: [355, 20, 72, 34, 25, 60],
  frost: [195, 30, 50, 86, 30, 180],
  ancient: [80, 60, 34, 46, -50, 140],
  alien: [130, 140, 60, 62, 150, 90],
};

function familyPalettes(): Palette2[] {
  const out: Palette2[] = [];
  (Object.keys(FAMILY_PALETTE_BASE) as GenesisFamily[])
    .sort((a, b) => GENESIS_FAMILIES.indexOf(a) - GENESIS_FAMILIES.indexOf(b))
    .forEach((family) => {
      const [hue, spread, sat, light, sec, acc] = FAMILY_PALETTE_BASE[family];
      for (let i = 0; i < 8; i++) {
        const h = hue - spread / 2 + (spread * i) / 7;
        const l = light + (i % 2 === 0 ? 0 : light > 60 ? -6 : 6);
        out.push({
          id: `${family}-${i + 1}`,
          family,
          tier: i < 6 ? 0 : 1,
          primary: [h, sat, l],
          secondary: [h + sec + (i % 3) * 8, Math.min(95, sat + 12), Math.max(20, Math.min(85, l + (light > 60 ? -10 : 14)))],
          accent: [h + acc, 90, 65],
          finish: family === 'cyber' ? 'metallic' : family === 'void' ? 'dark' : family === 'divine' ? 'luminous' : 'normal',
        });
      }
    });
  return out;
}

const UNIVERSAL: ReadonlyArray<[string, [number, number, number], Palette2['finish'], number]> = [
  ['gold', [45, 90, 58], 'metallic', 3],
  ['silver', [220, 12, 76], 'metallic', 3],
  ['rose-gold', [12, 60, 72], 'metallic', 3],
  ['obsidian', [260, 25, 12], 'dark', 3],
  ['pearl', [300, 30, 90], 'pearl', 2],
  ['jade', [150, 55, 45], 'pearl', 2],
  ['ruby', [350, 85, 42], 'pearl', 2],
  ['abyss', [230, 70, 14], 'dark', 2],
];
const UNIVERSAL_ACCENTS: ReadonlyArray<[string, number, number]> = [
  ['dawn', 30, 0],
  ['dusk', 270, 0],
  ['tide', 185, 1],
  ['nova', 55, 1],
];

function universalPalettes(): Palette2[] {
  const out: Palette2[] = [];
  for (const [name, primary, finish, tier] of UNIVERSAL) {
    for (const [accentName, accentHue, bump] of UNIVERSAL_ACCENTS) {
      out.push({
        id: `${name}-${accentName}`,
        family: null,
        tier: Math.min(4, tier + bump),
        primary,
        secondary: [accentHue, 70, primary[2] > 50 ? 60 : 55],
        accent: [accentHue, 95, 66],
        finish,
      });
    }
  }
  return out;
}

export const PALETTES_V2: readonly Palette2[] = [...familyPalettes(), ...universalPalettes()];

/* ---------------- personalities (20) ---------------- */
// Defined in ../personality.ts (PERSONALITY_IDS); genome v2 uses all 20.

/* ---------------- quirks (8) ---------------- */

export const QUIRKS = ['hum', 'spin', 'tilt', 'sway', 'wiggle', 'hop', 'sparkle', 'nod'] as const;
export type Quirk = (typeof QUIRKS)[number];

/* ---------------- compatibility ---------------- */

type Allow<T extends string> = Partial<Record<GenesisFamily, readonly T[]>>;

/** Ear forms per family (others fall back). */
export const EAR_COMPAT: Allow<EarForm> = {
  lunar: ['cat', 'round', 'long', 'feather', 'frill'],
  forest: ['cat', 'round', 'long', 'leaf'],
  ember: ['cat', 'long', 'frill', 'feather'],
  ocean: ['fin', 'frill', 'round'],
  crystal: ['cat', 'long', 'frill'],
  void: ['cat', 'long', 'frill', 'antenna'],
  cyber: ['antenna', 'cat', 'round'],
  divine: ['feather', 'long', 'round'],
  infernal: ['cat', 'long', 'frill'],
  frost: ['round', 'cat', 'long', 'feather'],
  ancient: ['frill', 'round', 'fin'],
  alien: ['antenna', 'fin', 'frill'],
};

export const HORN_COMPAT: Allow<HornForm> = {
  lunar: ['nub', 'crescent', 'unicorn', 'antler', 'curved'],
  forest: ['nub', 'antler', 'curved', 'ram'],
  ember: ['nub', 'curved', 'spike', 'ram'],
  ocean: ['nub', 'curved', 'crystal'],
  crystal: ['crystal', 'unicorn', 'spike', 'nub'],
  void: ['crescent', 'curved', 'spike', 'nub'],
  cyber: ['spike', 'nub', 'unicorn'],
  divine: ['unicorn', 'crescent', 'crystal', 'nub'],
  infernal: ['ram', 'curved', 'spike', 'nub'],
  frost: ['antler', 'crystal', 'unicorn', 'nub'],
  ancient: ['ram', 'spike', 'antler', 'nub', 'curved'],
  alien: ['nub', 'spike', 'crescent'],
};

export const WING_COMPAT: Allow<WingForm> = {
  lunar: ['feather', 'fairy', 'crystal'],
  forest: ['leaf', 'fairy', 'feather'],
  ember: ['flame', 'feather', 'bat'],
  ocean: ['fin', 'fairy'],
  crystal: ['crystal', 'fairy'],
  void: ['bat', 'fairy', 'feather'],
  cyber: ['mech'],
  divine: ['feather', 'crystal', 'flame'],
  infernal: ['bat', 'flame'],
  frost: ['crystal', 'feather', 'fairy'],
  ancient: ['bat', 'leaf', 'feather'],
  alien: ['fin', 'fairy', 'mech'],
};

export const TAIL_COMPAT: Allow<TailForm> = {
  lunar: ['wisp', 'curl', 'fluffy', 'plume'],
  forest: ['fluffy', 'curl', 'plume', 'club'],
  ember: ['flame', 'curl', 'spade'],
  ocean: ['fish', 'curl', 'wisp'],
  crystal: ['spade', 'curl', 'club'],
  void: ['wisp', 'spade', 'curl'],
  cyber: ['curl', 'spade', 'club'],
  divine: ['plume', 'wisp', 'fluffy'],
  infernal: ['spade', 'flame', 'club'],
  frost: ['fluffy', 'curl', 'wisp'],
  ancient: ['club', 'spade', 'curl', 'plume'],
  alien: ['wisp', 'fish', 'curl'],
};

export const PATTERN_COMPAT: Allow<PatternMotif> = {
  lunar: ['spots', 'stars', 'bands', 'rings', 'runes', 'belly'],
  forest: ['spots', 'stripes', 'fur', 'belly', 'veins', 'bands'],
  ember: ['stripes', 'scales', 'veins', 'belly', 'bands', 'spots'],
  ocean: ['spots', 'scales', 'bands', 'rings', 'belly', 'stripes'],
  crystal: ['stars', 'rings', 'runes', 'bands', 'spots', 'veins'],
  void: ['stars', 'runes', 'veins', 'rings', 'bands', 'spots'],
  cyber: ['circuits', 'bands', 'rings', 'stripes', 'spots', 'belly'],
  divine: ['feathers', 'runes', 'stars', 'bands', 'belly', 'rings'],
  infernal: ['scales', 'veins', 'runes', 'stripes', 'spots', 'belly'],
  frost: ['fur', 'stars', 'spots', 'belly', 'bands', 'stripes'],
  ancient: ['scales', 'stripes', 'spots', 'feathers', 'belly', 'bands'],
  alien: ['spots', 'rings', 'veins', 'circuits', 'runes', 'stars'],
};

/** Families that never have limbs (floating or slithering anatomies). */
export const LIMBLESS: ReadonlySet<GenesisFamily> = new Set(['lunar', 'void', 'ocean']);

/** Personality tendencies: extra weight for these personality ids per family. */
export const PERSONALITY_TENDENCY: Record<GenesisFamily, readonly string[]> = {
  lunar: ['dreamy', 'calm', 'mysterious'],
  forest: ['loyal', 'calm', 'protective'],
  ember: ['brave', 'energetic', 'chaotic'],
  ocean: ['curious', 'adventurous', 'playful'],
  crystal: ['majestic', 'clever', 'shy'],
  void: ['mysterious', 'independent', 'mischievous'],
  cyber: ['clever', 'curious', 'energetic'],
  divine: ['majestic', 'affectionate', 'protective'],
  infernal: ['grumpy', 'brave', 'chaotic'],
  frost: ['sleepy', 'calm', 'shy'],
  ancient: ['protective', 'lazy', 'grumpy'],
  alien: ['curious', 'mischievous', 'clever'],
};

/* ---------------- evolution paths: 3 per family ---------------- */

export const EVOLUTION_PATHS: Record<GenesisFamily, readonly [string, string, string]> = {
  lunar: ['moon-guardian', 'eclipse', 'astral'],
  forest: ['ancient-tree', 'floral', 'wild-beast'],
  ember: ['inferno', 'phoenix', 'magma'],
  ocean: ['leviathan', 'coral', 'tide'],
  crystal: ['prism', 'geode', 'shard'],
  void: ['wraith', 'nebula', 'abyss'],
  cyber: ['mech', 'circuit', 'hologram'],
  divine: ['seraph', 'sun', 'guardian'],
  infernal: ['hellhound', 'demon', 'brimstone'],
  frost: ['glacier', 'snowfall', 'aurora'],
  ancient: ['titan', 'raptor', 'fossil'],
  alien: ['psion', 'hive', 'starborn'],
};

/** Rarity tier of each path index (0/1 common-ish, 2 rarer). */
export const PATH_TIER = [1, 1, 2] as const;

/** Which care aspect pulls towards which path index (behaviour influence). */
export const ASPECT_PATH_PULL: Record<string, number> = {
  valor: 0,
  vigor: 0,
  zephyr: 1,
  bond: 1,
  dream: 2,
  harmony: 2,
};
