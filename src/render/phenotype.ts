/**
 * DNA → visual parameters. Pure and deterministic: identical genome, stage,
 * mutations and aspects always produce an identical Phenotype for a given
 * RENDERER_VERSION. The SVG component only draws what is described here.
 */
import { aspectId } from '../core/evolution';
import {
  expressTraits,
  type BodyShape,
  type EarType,
  type EyeShape,
  type GlowType,
  type HornType,
  type PatternType,
  type TailType,
  type WingType,
} from '../core/genetics';
import { MUTATIONS } from '../core/mutation';
import { personalityDef } from '../core/personality';
import { createRng, hashSeed } from '../core/random';
import { familyDef, type FamilyId, type FamilyMark, type ParticleKind } from '../core/species';
import type { Creature, Stage } from '../core/types';
import { smoothClosedPath, type Pt } from './geometry';

// The legacy renderer is frozen at version 1: its seeds must never change.
import { LEGACY_RENDERER_VERSION as RENDERER_VERSION } from '../core/version';
export { RENDERER_VERSION };

export interface Palette {
  body: string;
  bodyLight: string;
  bodyShade: string;
  outline: string;
  secondary: string;
  secondaryLight: string;
  accent: string;
  belly: string;
  iris: string;
  irisLight: string;
  pupil: string;
  cheek: string;
  glow: string;
  aurora: [string, string, string];
}

export interface Dot {
  x: number;
  y: number;
  r: number;
  /** Seconds, for staggered animation. */
  delay: number;
}

export interface Phenotype {
  rendererVersion: number;
  /** Short deterministic hash, used to keep SVG ids unique across documents. */
  uid: string;
  stage: Stage;
  family: FamilyId;
  mark: FamilyMark;
  particle: ParticleKind;
  palette: Palette;
  cx: number;
  cy: number;
  /** Mean body radius. */
  r: number;
  rx: number;
  ry: number;
  shape: BodyShape | 'star';
  bodyPath: string;
  /** Wavy ghost-like lower edge (void family). */
  veil: boolean;
  eyes: { shape: EyeShape; size: number; spacing: number; y: number; glowing: boolean; starlit: boolean };
  ears: { type: EarType; scale: number };
  horns: { type: HornType; scale: number; pairs: 1 | 2 };
  wings: { type: WingType; scale: number };
  tail: { type: TailType; scale: number; twin: boolean };
  pattern: { type: PatternType; opacity: number; dots: Dot[] };
  glow: GlowType;
  features: {
    halo: boolean;
    crown: boolean;
    thirdEye: boolean;
    crystals: number;
    cosmicHeart: boolean;
    bondHeart: boolean;
    shadowEcho: boolean;
    prismatic: boolean;
    aurora: boolean;
    freckles: boolean;
    celestialRing: boolean;
  };
  particles: Dot[];
  /** Animation feel derived from personality, temperament and activity. */
  anim: { breathe: number; float: number; bounce: number; blink: number; wobble: number };
}

const hsl = (h: number, s: number, l: number, a = 1): string => {
  const hh = Math.round(((h % 360) + 360) % 360);
  const ss = Math.round(Math.min(100, Math.max(0, s)));
  const ll = Math.round(Math.min(100, Math.max(0, l)));
  return a >= 1 ? `hsl(${hh} ${ss}% ${ll}%)` : `hsl(${hh} ${ss}% ${ll}% / ${Math.round(a * 100) / 100})`;
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const STAGE_SCALE: Record<Stage, number> = { 0: 0.8, 1: 0.82, 2: 0.9, 3: 1, 4: 1.04, 5: 1.07 };

/** Normalised (unit radius) body outline point for angle θ. */
function shapePoint(shape: BodyShape | 'star', theta: number): Pt {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  switch (shape) {
    case 'pear':
      return { x: c * (1 + 0.16 * s), y: s * 0.96 };
    case 'tall':
      return { x: c * 0.84, y: s * 1.1 };
    case 'wide':
      return { x: c * 1.16, y: s * 0.86 };
    case 'droplet': {
      const top = Math.max(0, -s);
      return { x: c * (1 - 0.32 * top ** 1.6), y: s * (s < 0 ? 1.16 : 0.96) };
    }
    case 'soft-square': {
      const e = 2 / 3.4;
      return { x: Math.sign(c) * Math.abs(c) ** e * 0.98, y: Math.sign(s) * Math.abs(s) ** e * 0.92 };
    }
    case 'star': {
      const k = 1 + 0.13 * Math.cos(5 * (theta + Math.PI / 2));
      return { x: c * k, y: s * k * 0.97 };
    }
    case 'round':
    default:
      return { x: c, y: s * 0.94 };
  }
}

function bodyOutline(shape: BodyShape | 'star', cx: number, cy: number, r: number, veil: boolean): string {
  const n = shape === 'star' ? 40 : 28;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const theta = (i / n) * Math.PI * 2;
    const p = shapePoint(shape, theta);
    let y = p.y;
    if (veil && Math.sin(theta) > 0.35) y += 0.07 * Math.sin(theta * 7) * Math.sin(theta);
    pts.push({ x: cx + p.x * r, y: cy + y * r });
  }
  return smoothClosedPath(pts);
}

/** Point on the body outline at angle θ (degrees; 0 = right, -90 = top). */
export function outlinePoint(ph: Pick<Phenotype, 'shape' | 'cx' | 'cy' | 'r'>, degrees: number): Pt {
  const p = shapePoint(ph.shape, (degrees * Math.PI) / 180);
  return { x: ph.cx + p.x * ph.r, y: ph.cy + p.y * ph.r };
}

export type PhenotypeInput = Pick<Creature, 'genome' | 'stage' | 'mutations' | 'aspects'>;

export function computePhenotype(input: PhenotypeInput): Phenotype {
  const traits = expressTraits(input.genome);
  const family = familyDef(traits.familyIndex);
  const personality = personalityDef(traits.personalityIndex);
  const stage = input.stage;
  const active = new Set(
    input.mutations.filter((m) => stage >= m.stage).map((m) => MUTATIONS[m.id]?.key ?? ''),
  );
  const aspectCount = (id: string): number => input.aspects.filter((a) => aspectId(a) === id).length;

  // Palette — constrained by family so every combination stays harmonious.
  let hue = lerp(family.hue[0], family.hue[1], traits.primaryHue);
  let sat = lerp(family.saturation[0], family.saturation[1], traits.tone);
  let light = lerp(family.lightness[0], family.lightness[1], 1 - traits.tone);
  let hue2 = lerp(family.secondaryHue[0], family.secondaryHue[1], traits.secondaryHue);
  let sat2 = family.secondarySaturation;
  let light2 = family.secondaryLightness;
  if (active.has('inverted')) {
    [hue, hue2] = [hue2, hue];
    [sat, sat2] = [sat2 * 0.8, sat];
    light = 100 - light;
    light2 = Math.min(80, Math.max(30, 100 - light2));
  }
  const darkBody = light < 35;
  const eyeHue = traits.eyeHue * 360;
  const palette: Palette = {
    body: hsl(hue, sat, light),
    bodyLight: hsl(hue - 6, sat * 0.9, Math.min(94, light + 14)),
    bodyShade: hsl(hue + 10, Math.min(100, sat + 8), Math.max(8, light - 16)),
    outline: darkBody ? hsl(hue2, sat2, Math.min(80, light2 + 4), 0.85) : hsl(hue + 12, Math.min(100, sat + 10), Math.max(10, light - 30), 0.55),
    secondary: hsl(hue2, sat2, light2),
    secondaryLight: hsl(hue2, sat2 * 0.8, Math.min(92, light2 + 14)),
    accent: hsl(hue2, Math.min(100, sat2 + 15), Math.min(75, Math.max(55, light2))),
    belly: darkBody ? hsl(hue, sat * 0.8, light + 10) : hsl(hue - 4, sat * 0.55, Math.min(95, light + 18)),
    iris: hsl(eyeHue, 70, darkBody ? 62 : 42),
    irisLight: hsl(eyeHue + 20, 85, darkBody ? 78 : 64),
    pupil: hsl(hue + 200, 35, 9),
    cheek: hsl(family.id === 'ember' ? 20 : 345, 85, darkBody ? 66 : 72, 0.55),
    glow: hsl(hue2, Math.min(100, sat2 + 10), Math.min(80, light2 + 4)),
    aurora: [hsl(hue2 + 40, 80, 70), hsl(hue2 + 140, 80, 68), hsl(hue2 + 240, 80, 70)],
  };

  // Size.
  let sizeFactor = 0.88 + traits.size * 0.24 + aspectCount('vigor') * 0.04;
  if (active.has('giant')) sizeFactor += 0.16;
  if (active.has('tiny')) sizeFactor -= 0.16;
  const r = 41 * sizeFactor * STAGE_SCALE[stage];
  const cx = 100;
  const cy = 120 - (stage === 1 ? -6 : 0);
  const shape: BodyShape | 'star' = active.has('starform') && stage >= 3 ? 'star' : traits.bodyShape;
  const veil = family.mark === 'veil' && stage > 0;
  const rx = r * (shape === 'wide' ? 1.16 : shape === 'tall' ? 0.84 : 1);
  const ry = r * (shape === 'tall' ? 1.1 : shape === 'wide' ? 0.86 : 0.95);

  // Stage gating of genetic features.
  const earsScale = stage === 1 ? 0.62 : stage === 2 ? 0.85 : 1;
  let horns: HornType = stage < 2 ? 'none' : stage === 2 && traits.horns !== 'none' ? 'nub' : traits.horns;
  let hornPairs: 1 | 2 = 1;
  let wings: WingType = stage < 2 ? 'none' : traits.wings;
  let wingScale = stage === 2 ? 0.55 : stage === 3 ? 1 : stage === 4 ? 1.08 : 1.16;
  const tailScale = stage === 1 ? 0.6 : stage === 2 ? 0.85 : 1;
  let pattern: PatternType = traits.pattern;
  let patternOpacity = stage === 1 ? 0.55 : 0.85;
  let glow: GlowType = traits.glow;

  // Aspects — behaviour shapes evolution.
  const zephyr = aspectCount('zephyr');
  if (zephyr > 0) {
    if (wings === 'none') wings = 'fairy';
    wingScale += 0.12 * (zephyr - 1);
    if (stage === 2) wingScale = Math.max(wingScale, 0.6);
  }
  const valor = aspectCount('valor');
  if (valor > 0) {
    if (horns === 'none') horns = valor >= 2 && stage >= 3 ? 'curved' : 'nub';
    else if (stage >= 3 && horns !== 'unicorn') hornPairs = 2;
  }
  if (aspectCount('bond') > 0 && glow === 'none') glow = 'soft';
  if (aspectCount('dream') > 0 && pattern === 'none') pattern = 'stars';
  if (aspectCount('harmony') > 0) {
    if (pattern === 'none') pattern = 'bands';
    else patternOpacity = Math.min(1, patternOpacity + 0.1);
  }
  if (stage >= 4 && glow === 'none') glow = 'soft';
  if (stage >= 5 && (glow === 'soft' || glow === 'pulse')) glow = 'aura';

  // Deterministic decorative detail from the genome seed.
  const rng = createRng(hashSeed(input.genome.seed, 'pattern', RENDERER_VERSION));
  const dots: Dot[] = [];
  const dotCount = pattern === 'spots' || pattern === 'stars' || stage === 0 ? 7 : 0;
  for (let i = 0; i < dotCount; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = 0.35 + rng.next() * 0.55;
    dots.push({ x: cx + Math.cos(a) * d * rx, y: cy + Math.sin(a) * d * ry * 0.9 - r * 0.05, r: r * (0.07 + rng.next() * 0.07), delay: rng.next() * 3 });
  }

  const particles: Dot[] = [];
  const particleCount = stage >= 5 ? 10 : stage >= 4 ? 6 : glow === 'aura' || glow === 'neon' ? 4 : 0;
  const prng = createRng(hashSeed(input.genome.seed, 'particles', RENDERER_VERSION));
  for (let i = 0; i < particleCount; i++) {
    const a = (i / particleCount) * Math.PI * 2 + prng.next() * 0.6;
    const d = r * (1.35 + prng.next() * 0.45);
    particles.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.85, r: 1 + prng.next() * 2, delay: prng.next() * 4 });
  }

  const eyeSize = r * (stage === 1 ? 0.23 : stage === 2 ? 0.2 : 0.18);
  return {
    rendererVersion: RENDERER_VERSION,
    uid: hashSeed(input.genome.seed, stage, input.genome.alleles.join(','), [...active].join(','), input.aspects.join(',')).toString(36),
    stage,
    family: family.id,
    mark: family.mark,
    particle: family.particle,
    palette,
    cx,
    cy,
    r,
    rx,
    ry,
    shape,
    bodyPath: bodyOutline(shape, cx, cy, r, veil),
    veil,
    eyes: {
      shape: traits.eyeShape,
      size: eyeSize,
      spacing: rx * (stage === 1 ? 0.4 : 0.38),
      y: cy - ry * (shape === 'droplet' ? 0.02 : 0.12),
      glowing: stage >= 4,
      starlit: active.has('starlit-eyes'),
    },
    ears: { type: traits.ears, scale: earsScale },
    horns: { type: horns, scale: stage === 2 ? 0.7 : 1, pairs: hornPairs },
    wings: { type: wings, scale: wingScale },
    tail: { type: stage === 1 && traits.tail !== 'curl' && traits.tail !== 'fluffy' ? 'none' : traits.tail, scale: tailScale, twin: active.has('twin-tail') },
    pattern: { type: pattern, opacity: patternOpacity, dots },
    glow,
    features: {
      halo: active.has('halo'),
      crown: active.has('celestial-crown'),
      thirdEye: active.has('third-eye'),
      crystals: active.has('crystal-growth') ? 3 : family.id === 'crystal' && stage >= 4 ? 2 : 0,
      cosmicHeart: active.has('cosmic-heart'),
      bondHeart: aspectCount('bond') >= 2,
      shadowEcho: active.has('shadow-echo'),
      prismatic: active.has('prismatic'),
      aurora: active.has('aurora-coat'),
      freckles: active.has('stardust-freckles'),
      celestialRing: stage >= 5,
    },
    particles,
    anim: {
      breathe: (3.6 / personality.animSpeed) * (1.15 - traits.activity * 0.3),
      float: 3 + 3 * personality.animBounce,
      bounce: personality.animBounce,
      blink: 3 + (1 - traits.activity) * 3,
      wobble: 0.5 + traits.temperament,
    },
  };
}
