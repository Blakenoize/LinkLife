/**
 * Genesis appearance: genome + stage + path + aspects + mutations → Look.
 * Pure and deterministic (renderer v2). GenesisSvg only draws the Look.
 */
import { aspectId } from '../../core/evolution';
import {
  AURAS_V2,
  EARS_V2,
  EVOLUTION_PATHS,
  EYE_COLORS,
  EYE_SHAPES_V2,
  HORNS_V2,
  PALETTES_V2,
  PATTERNS_V2,
  TAILS_V2,
  WING_COMPAT,
  WINGS_V2,
  HORN_COMPAT,
  type AuraType,
  type EarForm,
  type EyeForm,
  type GenesisFamily,
  type HornForm,
  type PatternMotif,
  type PatternPlacement,
  type Pupil,
  type Quirk,
  type TailForm,
  type WingForm,
} from '../../core/genesis/catalog';
import { expressGenesis } from '../../core/genesis/genome';
import { createRng2 } from '../../core/genesis/rng';
import { MUTATIONS, type MutationDef } from '../../core/mutation';
import { personalityDef } from '../../core/personality';
import type { Creature, Stage } from '../../core/types';
import { buildPlan, type BodyPlan } from './plan';

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export const css = (c: Hsl, a = 1): string => {
  const h = Math.round(((c.h % 360) + 360) % 360);
  const s = Math.round(Math.max(0, Math.min(100, c.s)));
  const l = Math.round(Math.max(0, Math.min(100, c.l)));
  return a >= 1 ? `hsl(${h} ${s}% ${l}%)` : `hsl(${h} ${s}% ${l}% / ${Math.round(a * 100) / 100})`;
};
const shift = (c: Hsl, dh: number, ds: number, dl: number): Hsl => ({ h: c.h + dh, s: c.s + ds, l: c.l + dl });

export interface Colors {
  body: string;
  bodyLight: string;
  bodyShade: string;
  bodyDeep: string;
  rim: string;
  outline: string;
  secondary: string;
  secondaryLight: string;
  secondaryShade: string;
  accent: string;
  accentGlow: string;
  belly: string;
  iris: string;
  irisLight: string;
  iris2: string;
  iris2Light: string;
  pupil: string;
  sclera: string;
  cheek: string;
  mouth: string;
  glow: string;
}

export interface Dot {
  x: number;
  y: number;
  r: number;
  delay: number;
  rot: number;
}

export interface Look {
  rendererVersion: 2;
  uid: string;
  family: GenesisFamily;
  plan: BodyPlan;
  colors: Colors;
  finish: string;
  bodyOpacity: number;
  eyes: { form: EyeForm; pupil: Pupil; style: string; size: number; spacing: number; count: 1 | 2 | 3 };
  ears: { form: EarForm | null; style: string };
  horns: { form: HornForm | null; style: string; pairs: 1 | 2 };
  wings: { form: WingForm | null; style: string };
  tail: { form: TailForm | null; style: string; twin: boolean };
  pattern: { motif: PatternMotif | null; placement: PatternPlacement; dots: Dot[] };
  aura: { type: AuraType | null; color: string };
  features: Set<string>;
  particles: { kind: string; dots: Dot[] };
  path: string | null;
  pathLevel: number;
  quirk: Quirk;
  anim: { breathe: number; float: number; bounce: number; blink: number; grumpy: boolean };
}

const pathFeatures: Record<string, string[]> = {
  'moon-guardian': ['crescent-armor', 'moon-ring'],
  eclipse: ['eclipse', 'dark-rim'],
  astral: ['starmap', 'nebula'],
  'ancient-tree': ['bark', 'branches'],
  floral: ['flowers', 'petal-collar'],
  'wild-beast': ['mane', 'claws'],
  inferno: ['big-flames', 'ember-horns'],
  phoenix: ['phoenix-plume', 'gold-tint'],
  magma: ['rock-plates', 'lava-veins'],
  leviathan: ['big-fins', 'scales'],
  coral: ['coral', 'pearls'],
  tide: ['wave-crest', 'translucent'],
  prism: ['rainbow-facets'],
  geode: ['rough-shell', 'inner-crystals'],
  shard: ['spikes', 'floating-shards'],
  wraith: ['long-wisps', 'hood'],
  nebula: ['galaxy'],
  abyss: ['tendrils', 'extra-eyes'],
  mech: ['armor', 'jets'],
  circuit: ['circuits-glow'],
  hologram: ['holo', 'scanlines'],
  seraph: ['extra-wings'],
  sun: ['sun-rays', 'gold-tint'],
  guardian: ['gold-armor', 'halo'],
  hellhound: ['mane-fire', 'spikes'],
  demon: ['big-horns', 'bat-wings'],
  brimstone: ['rock-plates', 'lava-veins'],
  glacier: ['ice-armor'],
  snowfall: ['fluffy', 'snowflakes'],
  aurora: ['aurora-streaks'],
  titan: ['back-spines', 'bone-plates'],
  raptor: ['crest-feathers'],
  fossil: ['bone-marks'],
  psion: ['brain-glow', 'third-eye'],
  hive: ['compound', 'carapace'],
  starborn: ['orbit-rings'],
};

const PARTICLES: Record<GenesisFamily, string> = {
  lunar: 'motes',
  forest: 'leaves',
  ember: 'embers',
  ocean: 'bubbles',
  crystal: 'shards',
  void: 'stars',
  cyber: 'sparks',
  divine: 'feathers',
  infernal: 'ash',
  frost: 'snow',
  ancient: 'spores',
  alien: 'glyphs',
};

export type LookInput = Pick<Creature, 'genome' | 'stage' | 'mutations' | 'aspects' | 'evolutionPath'>;

function firstAllowed<T extends string>(forms: readonly T[] | undefined, fallback: T): T {
  return forms?.[0] ?? fallback;
}

export function computeLook(input: LookInput): Look {
  const t = expressGenesis(input.genome);
  const stage = input.stage as Stage;
  const active: MutationDef[] = input.mutations
    .filter((m) => stage >= m.stage)
    .map((m) => MUTATIONS[m.id])
    .filter((d): d is MutationDef => !!d);
  const keys = new Set(active.map((d) => d.key));
  const features = new Set<string>();
  for (const d of active) if (d.effect.kind === 'part') features.add(`m:${d.effect.part}`);
  const aspectCount = (id: string): number => input.aspects.filter((a) => aspectId(a) === id).length;
  const pathId = input.evolutionPath >= 0 && stage >= 3 ? (EVOLUTION_PATHS[t.family][input.evolutionPath] ?? null) : null;
  const pathLevel = pathId ? stage - 2 : 0; // 1 adult, 2 ascended, 3 celestial
  if (pathId) for (const f of pathFeatures[pathId] ?? []) features.add(`p:${f}`);

  // Size.
  let sizeMut = 1;
  for (const d of active) if (d.effect.kind === 'size') sizeMut *= d.effect.scale;
  sizeMut *= 1 + aspectCount('vigor') * 0.04;
  const plan = buildPlan(t.family, t.body, stage, t.size, sizeMut);
  if (keys.has('starform')) features.add('m:starform');

  // Colours.
  const pal = PALETTES_V2[t.paletteIndex] ?? (PALETTES_V2[0] as (typeof PALETTES_V2)[number]);
  let base: Hsl = { h: pal.primary[0] + (t.tone - 0.5) * 12, s: pal.primary[1], l: pal.primary[2] + (t.tone - 0.5) * 8 };
  let sec: Hsl = { h: pal.secondary[0], s: pal.secondary[1], l: pal.secondary[2] };
  let acc: Hsl = { h: pal.accent[0], s: pal.accent[1], l: pal.accent[2] };
  let finish: string = pal.finish;
  const skin = active.find((d) => d.effect.kind === 'skin');
  if (skin && skin.effect.kind === 'skin') finish = skin.effect.finish;
  if (pathId && (features.has('p:gold-tint') || features.has('p:gold-armor'))) {
    sec = { h: 44, s: 90, l: 62 };
    acc = { h: 48, s: 100, l: 66 };
  }
  if (pathId === 'eclipse') base = shift(base, 20, -10, -25);
  if (pathId === 'magma' || pathId === 'brimstone') base = shift(base, 0, -20, -14);
  switch (finish) {
    case 'albino':
      base = { h: base.h, s: 8, l: 92 };
      sec = { h: 350, s: 60, l: 82 };
      break;
    case 'melanistic':
      base = { h: base.h, s: 18, l: 16 };
      break;
    case 'gold':
      base = { h: 44, s: 85, l: 55 };
      sec = { h: 36, s: 90, l: 45 };
      break;
    case 'silver':
      base = { h: 215, s: 10, l: 74 };
      sec = { h: 215, s: 15, l: 58 };
      break;
    case 'copper':
      base = { h: 22, s: 60, l: 48 };
      sec = { h: 168, s: 45, l: 48 };
      break;
    case 'obsidian':
      base = { h: 265, s: 20, l: 10 };
      acc = { h: 280, s: 90, l: 65 };
      break;
    case 'pearl':
      base = { h: base.h, s: 25, l: 90 };
      break;
    case 'galaxy':
    case 'starry':
      base = { h: 250, s: 55, l: 18 };
      acc = { h: 300, s: 90, l: 70 };
      break;
    case 'lava':
      base = { h: 10, s: 20, l: 18 };
      acc = { h: 22, s: 100, l: 58 };
      break;
    case 'rime':
      base = shift(base, 0, -25, 18);
      break;
    case 'moss':
      sec = { h: 105, s: 45, l: 40 };
      break;
    case 'coral':
      base = { h: 8, s: 70, l: 68 };
      break;
    case 'marble':
      base = { h: base.h, s: 8, l: 88 };
      sec = { h: base.h, s: 10, l: 60 };
      break;
    case 'sunburst':
      base = { h: 40, s: 95, l: 62 };
      acc = { h: 10, s: 100, l: 60 };
      break;
    case 'inverted':
      base = { h: base.h + 180, s: base.s, l: 100 - base.l };
      sec = { h: sec.h + 180, s: sec.s, l: Math.max(30, 100 - sec.l) };
      break;
    case 'diamond':
      base = { h: 195, s: 30, l: 90 };
      break;
  }
  const dark = base.l < 32;
  const ec = EYE_COLORS[t.eyeColorIndex] ?? (EYE_COLORS[0] as (typeof EYE_COLORS)[number]);
  const eyeMut = active.find((d) => d.effect.kind === 'eyes' && d.effect.color);
  const mutColor = eyeMut && eyeMut.effect.kind === 'eyes' ? eyeMut.effect.color : undefined;
  const eyeColor = (mutColor && EYE_COLORS.find((c) => c.id === mutColor)) || ec;
  const iris: Hsl = { h: eyeColor.hue, s: eyeColor.sat, l: eyeColor.light };
  const iris2: Hsl = keys.has('heterochromia') ? { h: iris.h + 150, s: 80, l: 55 } : iris;
  const colors: Colors = {
    body: css(base),
    bodyLight: css(shift(base, -6, -6, dark ? 14 : 13)),
    bodyShade: css(shift(base, 10, 6, dark ? -6 : -16)),
    bodyDeep: css(shift(base, 16, 8, dark ? -10 : -28)),
    rim: css(shift(acc, 0, 0, 10), 0.9),
    outline: dark ? css(shift(acc, 0, -10, 0), 0.8) : css(shift(base, 14, 12, -34), 0.55),
    secondary: css(sec),
    secondaryLight: css(shift(sec, -4, -10, 14)),
    secondaryShade: css(shift(sec, 8, 4, -16)),
    accent: css(acc),
    accentGlow: css(shift(acc, 0, 0, 12), 0.7),
    belly: dark ? css(shift(base, 0, -5, 12)) : css(shift(base, -4, -30, 16)),
    iris: css({ ...iris, l: Math.max(20, iris.l - 10) }),
    irisLight: css({ ...iris, l: Math.min(92, iris.l + 18) }),
    iris2: css({ ...iris2, l: Math.max(20, iris2.l - 10) }),
    iris2Light: css({ ...iris2, l: Math.min(92, iris2.l + 18) }),
    pupil: css({ h: base.h + 200, s: 35, l: 8 }),
    sclera: '#fbfaff',
    cheek: css({ h: t.family === 'ember' || t.family === 'infernal' ? 18 : 345, s: 85, l: dark ? 62 : 74 }, 0.55),
    mouth: css({ h: base.h + 200, s: 30, l: 12 }),
    glow: css(shift(acc, 0, 0, 6)),
  };

  // Parts, gated by stage and shaped by care (aspects).
  const ear = EARS_V2[t.earsIndex];
  const horn = HORNS_V2[t.hornsIndex];
  const wing = WINGS_V2[t.wingsIndex];
  const tail = TAILS_V2[t.tailIndex];
  const pattern = PATTERNS_V2[t.patternIndex];
  const aura = AURAS_V2[t.auraIndex];
  const eye = EYE_SHAPES_V2[t.eyeShapeIndex] ?? (EYE_SHAPES_V2[0] as (typeof EYE_SHAPES_V2)[number]);

  let hornForm: HornForm | null = horn && horn.id !== 'none' ? (horn.form as HornForm) : null;
  let hornStyle = horn?.style ?? 'smooth';
  let pairs: 1 | 2 = 1;
  const valor = aspectCount('valor');
  if (valor > 0) {
    if (!hornForm) hornForm = firstAllowed(HORN_COMPAT[t.family], 'nub');
    else if (stage >= 3 && hornForm !== 'unicorn') pairs = 2;
  }
  if (keys.has('extra-horns') && hornForm && hornForm !== 'unicorn') pairs = 2;
  if (keys.has('crystal-horns')) {
    hornForm = 'crystal';
    hornStyle = 'glowtip';
  }
  if (features.has('p:big-horns')) {
    hornForm = 'ram';
    hornStyle = 'ridged';
  }
  if (features.has('p:ember-horns') && !hornForm) hornForm = 'spike';
  if (features.has('p:branches')) hornForm = 'antler';
  if (stage < 2) hornForm = null;
  else if (stage === 2 && hornForm) hornForm = hornForm === 'unicorn' || hornForm === 'crystal' ? hornForm : 'nub';

  let wingForm: WingForm | null = wing && wing.id !== 'none' ? (wing.form as WingForm) : null;
  let wingStyle = wing?.style ?? 'small';
  if (aspectCount('zephyr') > 0 && !wingForm) wingForm = firstAllowed(WING_COMPAT[t.family], 'fairy');
  if (keys.has('phoenix-wings') || features.has('p:phoenix-plume')) {
    wingForm = 'flame';
    wingStyle = 'layered';
  }
  if (keys.has('ghost-wings')) wingForm = 'fairy';
  if (keys.has('butterfly-wings')) {
    wingForm = 'fairy';
    wingStyle = 'swept';
  }
  if (features.has('p:bat-wings')) wingForm = 'bat';
  if (features.has('p:extra-wings') && !wingForm) wingForm = 'feather';
  if (stage < 2) wingForm = null;
  else if (stage === 2 && wingForm) wingStyle = 'small';

  let motif: PatternMotif | null = pattern && pattern.id !== 'none' ? (pattern.form as PatternMotif) : null;
  if (!motif && aspectCount('dream') > 0) motif = 'stars';
  if (!motif && aspectCount('harmony') > 0) motif = 'bands';
  let auraType: AuraType | null = aura && aura.id !== 'none' ? (aura.form as AuraType) : null;
  if (!auraType && aspectCount('bond') > 0) auraType = 'soft';
  if (stage >= 4 && !auraType) auraType = 'soft';
  if (stage >= 5 && auraType === 'soft') auraType = 'ring';
  const auraColor = aura?.style === 'gold' ? '#ffd36b' : aura?.style === 'inverse' ? css({ h: acc.h + 180, s: 80, l: 65 }) : colors.accent;

  // Deterministic decorative detail.
  const rng = createRng2(input.genome.seed ^ 0x2545f491);
  const R = Math.max(plan.torso.rx, plan.torso.ry);
  const dots: Dot[] = [];
  for (let i = 0; i < 9; i++) {
    const a = rng.float() * Math.PI * 2;
    const d = 0.25 + rng.float() * 0.6;
    dots.push({ x: plan.torso.cx + Math.cos(a) * d * plan.torso.rx, y: plan.torso.cy + Math.sin(a) * d * plan.torso.ry * 0.85, r: R * (0.05 + rng.float() * 0.06), delay: rng.float() * 3, rot: rng.float() * 360 });
  }
  const particleCount = stage >= 5 ? 12 : stage >= 4 ? 8 : stage >= 3 ? 4 : 2;
  const pdots: Dot[] = [];
  for (let i = 0; i < particleCount; i++) {
    const a = (i / particleCount) * Math.PI * 2 + rng.float() * 0.7;
    const d = R * (1.35 + rng.float() * 0.55);
    pdots.push({ x: plan.torso.cx + Math.cos(a) * d, y: plan.torso.cy - R * 0.1 + Math.sin(a) * d * 0.8, r: 1 + rng.float() * 2.2, delay: rng.float() * 5, rot: rng.float() * 360 });
  }
  const particleMut = active.find((d) => d.effect.kind === 'aura');
  const particleKind = particleMut && particleMut.effect.kind === 'aura' ? particleMut.effect.particles : PARTICLES[t.family];

  const eyeStyleMut = active.find((d) => d.effect.kind === 'eyes' && d.effect.style);
  const eyeStyle = eyeStyleMut && eyeStyleMut.effect.kind === 'eyes' ? (eyeStyleMut.effect.style ?? 'normal') : 'normal';
  const p = personalityDef(t.personalityIndex);
  const faceR = plan.face.r;
  const eyeSize = faceR * (stage <= 1 ? 0.3 : stage === 2 ? 0.26 : 0.23) * (eye.form === 'wide' ? 1.15 : eye.form === 'sleepy' ? 0.95 : 1);

  const opacity = finish === 'transparent' || features.has('p:translucent') || features.has('p:holo') ? 0.62 : 1;

  return {
    rendererVersion: 2,
    uid: `${input.genome.seed.toString(36)}${stage}${input.evolutionPath + 1}${input.mutations.map((m) => m.id).join('')}`.slice(0, 24),
    family: t.family,
    plan,
    colors,
    finish,
    bodyOpacity: opacity,
    eyes: {
      form: eye.form as EyeForm,
      pupil: eye.style as Pupil,
      style: eyeStyle,
      size: eyeSize,
      spacing: faceR * (plan.head ? 0.4 : 0.38) * (eyeStyle === 'cyclops' ? 0 : 1),
      count: eyeStyle === 'cyclops' ? 1 : features.has('p:extra-eyes') || eyeStyle === 'third' || features.has('p:third-eye') ? 3 : 2,
    },
    ears: { form: ear && ear.id !== 'none' ? (ear.form as EarForm) : null, style: ear?.style ?? 'plain' },
    horns: { form: hornForm, style: hornStyle, pairs },
    wings: { form: wingForm, style: wingStyle },
    tail: { form: stage === 1 && tail?.form !== 'curl' && tail?.form !== 'fluffy' ? null : tail && tail.id !== 'none' ? (tail.form as TailForm) : null, style: tail?.style ?? 'short', twin: keys.has('twin-tail') },
    pattern: { motif, placement: (pattern?.style as PatternPlacement) ?? 'back', dots },
    aura: { type: auraType, color: auraColor },
    features,
    particles: { kind: particleKind, dots: pdots },
    path: pathId,
    pathLevel,
    quirk: t.quirk,
    anim: {
      breathe: (3.6 / p.animSpeed) * (1.15 - t.activity * 0.3),
      float: 3 + 3 * p.animBounce,
      bounce: p.animBounce,
      blink: 3 + (1 - t.activity) * 3,
      grumpy: t.personality === 'grumpy',
    },
  };
}
