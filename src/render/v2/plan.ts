/**
 * Body plans: the anatomy of a Genesis creature for its family, body shape
 * and stage. Every family has its own silhouette and limb layout; every
 * stage changes proportions (babies are mostly head, adults gain limbs,
 * wings and full tails).
 */
import type { GenesisFamily } from '../../core/genesis/catalog';
import type { Stage } from '../../core/types';
import { polygonPath, smoothClosedPath, type Pt } from '../geometry';

export type ShapeKind =
  | 'round'
  | 'pear'
  | 'drop'
  | 'box'
  | 'gem'
  | 'prism'
  | 'ghost'
  | 'flame'
  | 'seal'
  | 'manta'
  | 'bean'
  | 'hump'
  | 'dome'
  | 'egg'
  | 'blob'
  | 'lantern';

export interface Ellipse {
  shape: ShapeKind;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  /** Small deterministic irregularity for organic shapes. */
  wobble?: number;
}

export type LimbKind = 'leg' | 'arm' | 'flipper' | 'mechleg' | 'pseudopod' | 'stump';

export interface Limb {
  kind: LimbKind;
  /** Attachment point. */
  x: number;
  y: number;
  len: number;
  width: number;
  /** Degrees; 90 = straight down. */
  angle: number;
  back: boolean;
}

export type Extra =
  | 'veil'
  | 'crescent'
  | 'moss'
  | 'leafmane'
  | 'flames'
  | 'crest'
  | 'fins'
  | 'fluke'
  | 'facets'
  | 'wisps'
  | 'antenna'
  | 'screen'
  | 'panels'
  | 'collar'
  | 'core'
  | 'brow'
  | 'snowcap'
  | 'fur'
  | 'neck'
  | 'shell'
  | 'plates'
  | 'dome'
  | 'antennae'
  | 'spots'
  | 'smoke';

export interface BodyPlan {
  family: GenesisFamily;
  body: string;
  stage: Stage;
  /** Scale of the whole creature (size gene, stage, mutations). */
  scale: number;
  torso: Ellipse;
  head: Ellipse | null;
  face: { cx: number; cy: number; r: number };
  limbs: Limb[];
  floating: boolean;
  ground: number;
  tail: { x: number; y: number; angle: number; len: number };
  wings: { x: number; y: number; span: number };
  ears: { left: Pt; right: Pt; angleL: number; angleR: number; size: number };
  horns: { left: Pt; right: Pt; center: Pt; size: number };
  crown: Pt;
  chest: Pt;
  extras: Extra[];
}

/* ------------------------------------------------------------------ */
/* Shape functions (unit radius, θ in radians, y down)                */
/* ------------------------------------------------------------------ */

function unit(shape: ShapeKind, t: number): Pt {
  const c = Math.cos(t);
  const s = Math.sin(t);
  const top = Math.max(0, -s);
  const bottom = Math.max(0, s);
  switch (shape) {
    case 'pear':
      return { x: c * (0.9 + 0.2 * s), y: s };
    case 'drop':
      return { x: c * (1 - 0.38 * top ** 1.4), y: s * (s < 0 ? 1.18 : 1) };
    case 'box': {
      const e = 2 / 4.2;
      return { x: Math.sign(c) * Math.abs(c) ** e, y: Math.sign(s) * Math.abs(s) ** e };
    }
    case 'ghost':
      return { x: c * (1 + 0.06 * bottom), y: s * (s > 0 ? 1.12 + 0.08 * Math.sin(t * 9) : 1) };
    case 'flame': {
      const tongue = top > 0.2 ? 0.16 * Math.sin(t * 7) * top : 0;
      return { x: c * (1 - 0.3 * top ** 1.2), y: s * (s < 0 ? 1.28 + tongue : 0.95) };
    }
    case 'seal':
      return { x: c * (c > 0 ? 1.25 : 1.05) * (1 - 0.12 * top), y: s * 0.78 * (c > 0.4 ? 0.85 : 1) };
    case 'manta':
      return { x: c * 1.45 * (1 - 0.35 * Math.abs(s)), y: s * 0.62 * (1 + 0.25 * Math.abs(c)) };
    case 'bean':
      return { x: c * 1.22, y: s * (s < 0 ? 0.82 : 0.7) };
    case 'hump':
      return { x: c * 1.18, y: s * (s < 0 ? 0.92 + 0.18 * Math.max(0, -c) : 0.68) };
    case 'dome':
      return { x: c * 1.2, y: s < 0 ? s * 0.95 : s * 0.42 };
    case 'egg':
      return { x: c * (1 - 0.12 * bottom), y: s * (s > 0 ? 0.92 : 1.05) };
    case 'blob':
      return { x: c * (1.08 + 0.07 * Math.sin(t * 3)), y: s * (0.88 + 0.06 * Math.cos(t * 4)) };
    case 'lantern':
      return { x: c * (0.95 - 0.15 * top ** 2), y: s * (s < 0 ? 1.08 : 1) };
    case 'round':
    default:
      return { x: c, y: s * 0.96 };
  }
}

const GEM_POINTS = (sides: number, stretch: number): Pt[] =>
  Array.from({ length: sides }, (_, i) => {
    const t = -Math.PI / 2 + (i * Math.PI * 2) / sides;
    return { x: Math.cos(t), y: Math.sin(t) * stretch };
  });

export function outline(e: Ellipse, t: number): Pt {
  if (e.shape === 'gem' || e.shape === 'prism') {
    const p = unit('round', t);
    const k = e.shape === 'prism' ? 1.25 : 1;
    return { x: e.cx + p.x * e.rx, y: e.cy + p.y * e.ry * k };
  }
  const p = unit(e.shape, t);
  const w = e.wobble ? 1 + e.wobble * Math.sin(t * 5 + e.cx) : 1;
  return { x: e.cx + p.x * e.rx * w, y: e.cy + p.y * e.ry * w };
}

/** Point on the outline by angle in degrees (0 = right, −90 = top). */
export function at(e: Ellipse, degrees: number): Pt {
  return outline(e, (degrees * Math.PI) / 180);
}

export function shapePath(e: Ellipse): string {
  if (e.shape === 'gem') return polygonPath(GEM_POINTS(8, 1.05).map((p) => ({ x: e.cx + p.x * e.rx, y: e.cy + p.y * e.ry })));
  if (e.shape === 'prism') return polygonPath(GEM_POINTS(6, 1.3).map((p) => ({ x: e.cx + p.x * e.rx * 0.9, y: e.cy + p.y * e.ry })));
  const n = e.shape === 'ghost' || e.shape === 'flame' ? 48 : 32;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) pts.push(outline(e, (i / n) * Math.PI * 2));
  return smoothClosedPath(pts);
}

/* ------------------------------------------------------------------ */
/* Plans                                                              */
/* ------------------------------------------------------------------ */

/** Stage proportions: [head share, limb growth, overall]. */
const STAGE_PROPS: Record<Stage, { head: number; limb: number; size: number }> = {
  0: { head: 1, limb: 0, size: 0.8 },
  1: { head: 1.28, limb: 0.25, size: 0.74 },
  2: { head: 1.12, limb: 0.65, size: 0.86 },
  3: { head: 1, limb: 1, size: 1 },
  4: { head: 0.96, limb: 1.08, size: 1.05 },
  5: { head: 0.94, limb: 1.12, size: 1.08 },
};

interface Raw {
  torso: Omit<Ellipse, 'cx' | 'cy'> & { dx?: number; dy?: number };
  head?: Omit<Ellipse, 'cx' | 'cy'> & { dx: number; dy: number };
  limbs?: Array<Omit<Limb, 'x' | 'y'> & { dx: number; dy: number }>;
  floating?: boolean;
  tail: { dx: number; dy: number; angle: number; len: number };
  wings: { dx: number; dy: number; span: number };
  earAngles?: [number, number];
  extras: Extra[];
}

/** Base anatomy in units of R (≈ adult body radius). */
const RAW: Record<string, Raw> = {
  // Lunar Spirit — floating orbs and wisps with crescent markings and a soft veil.
  orb: { torso: { shape: 'round', rx: 1, ry: 1 }, floating: true, tail: { dx: 0.2, dy: 0.85, angle: 110, len: 0.9 }, wings: { dx: 0.7, dy: -0.15, span: 1 }, extras: ['veil', 'crescent'] },
  wisp: { torso: { shape: 'drop', rx: 0.9, ry: 1.05, dy: -0.05 }, floating: true, tail: { dx: 0, dy: 0.95, angle: 95, len: 1.1 }, wings: { dx: 0.65, dy: -0.25, span: 1 }, extras: ['veil', 'crescent', 'wisps'] },
  // Forest Guardian — sturdy quadrupeds covered in moss and leaves.
  stout: {
    torso: { shape: 'bean', rx: 1, ry: 0.85, dy: 0.25 },
    head: { shape: 'round', rx: 0.72, ry: 0.68, dx: 0, dy: -0.55 },
    limbs: [
      { kind: 'leg', dx: -0.7, dy: 0.65, len: 0.42, width: 0.3, angle: 95, back: true },
      { kind: 'leg', dx: 0.7, dy: 0.65, len: 0.42, width: 0.3, angle: 85, back: true },
      { kind: 'leg', dx: -0.38, dy: 0.72, len: 0.42, width: 0.32, angle: 90, back: false },
      { kind: 'leg', dx: 0.38, dy: 0.72, len: 0.42, width: 0.32, angle: 90, back: false },
    ],
    tail: { dx: 1.1, dy: 0.15, angle: -20, len: 0.8 },
    wings: { dx: 0.75, dy: -0.1, span: 0.9 },
    extras: ['leafmane', 'fur'],
  },
  mossback: {
    torso: { shape: 'hump', rx: 1.05, ry: 0.9, dy: 0.2 },
    head: { shape: 'round', rx: 0.62, ry: 0.6, dx: 0.55, dy: -0.35 },
    limbs: [
      { kind: 'leg', dx: -0.75, dy: 0.6, len: 0.4, width: 0.3, angle: 95, back: true },
      { kind: 'leg', dx: 0.6, dy: 0.62, len: 0.4, width: 0.3, angle: 88, back: true },
      { kind: 'leg', dx: -0.45, dy: 0.66, len: 0.42, width: 0.32, angle: 92, back: false },
      { kind: 'leg', dx: 0.3, dy: 0.7, len: 0.42, width: 0.32, angle: 88, back: false },
    ],
    tail: { dx: -1.1, dy: 0.1, angle: 200, len: 0.7 },
    wings: { dx: 0.6, dy: -0.25, span: 0.9 },
    extras: ['moss', 'fur'],
  },
  // Ember Soul — living flames with tiny arms.
  flame: {
    torso: { shape: 'flame', rx: 0.95, ry: 0.95, dy: 0.1 },
    limbs: [
      { kind: 'arm', dx: -0.82, dy: 0.25, len: 0.4, width: 0.2, angle: 150, back: false },
      { kind: 'arm', dx: 0.82, dy: 0.25, len: 0.4, width: 0.2, angle: 30, back: false },
      { kind: 'stump', dx: -0.4, dy: 0.88, len: 0.22, width: 0.26, angle: 95, back: false },
      { kind: 'stump', dx: 0.4, dy: 0.88, len: 0.22, width: 0.26, angle: 85, back: false },
    ],
    tail: { dx: 0.85, dy: 0.55, angle: -30, len: 0.8 },
    wings: { dx: 0.7, dy: -0.1, span: 1 },
    extras: ['flames'],
  },
  kindle: {
    torso: { shape: 'pear', rx: 0.72, ry: 0.7, dy: 0.45 },
    head: { shape: 'round', rx: 0.8, ry: 0.74, dx: 0, dy: -0.4 },
    limbs: [
      { kind: 'arm', dx: -0.62, dy: 0.45, len: 0.38, width: 0.18, angle: 140, back: false },
      { kind: 'arm', dx: 0.62, dy: 0.45, len: 0.38, width: 0.18, angle: 40, back: false },
      { kind: 'leg', dx: -0.32, dy: 1.0, len: 0.3, width: 0.24, angle: 92, back: false },
      { kind: 'leg', dx: 0.32, dy: 1.0, len: 0.3, width: 0.24, angle: 88, back: false },
    ],
    tail: { dx: 0.65, dy: 0.75, angle: -30, len: 0.8 },
    wings: { dx: 0.55, dy: 0.1, span: 0.95 },
    extras: ['crest'],
  },
  // Ocean Wanderer — sleek swimmers with flippers and flukes.
  seal: {
    torso: { shape: 'seal', rx: 1.05, ry: 0.9, dy: 0.15 },
    limbs: [
      { kind: 'flipper', dx: -0.55, dy: 0.55, len: 0.5, width: 0.28, angle: 120, back: false },
      { kind: 'flipper', dx: 0.45, dy: 0.6, len: 0.5, width: 0.28, angle: 60, back: false },
    ],
    floating: true,
    tail: { dx: -1.15, dy: 0.25, angle: 190, len: 0.85 },
    wings: { dx: 0.7, dy: -0.2, span: 0.9 },
    extras: ['fins', 'fluke'],
  },
  manta: {
    torso: { shape: 'manta', rx: 0.95, ry: 0.95, dy: 0.05 },
    floating: true,
    tail: { dx: 0, dy: 0.7, angle: 95, len: 1.1 },
    wings: { dx: 0.9, dy: -0.05, span: 0.8 },
    extras: ['fins'],
  },
  // Crystal Being — faceted hovering gems.
  gem: { torso: { shape: 'gem', rx: 0.98, ry: 0.98 }, floating: true, tail: { dx: 0.8, dy: 0.5, angle: -20, len: 0.7 }, wings: { dx: 0.8, dy: -0.15, span: 1 }, extras: ['facets'] },
  shard: { torso: { shape: 'prism', rx: 0.85, ry: 0.98 }, floating: true, tail: { dx: 0.7, dy: 0.7, angle: -15, len: 0.7 }, wings: { dx: 0.75, dy: -0.25, span: 1 }, extras: ['facets'] },
  // Void Phantom — ghostly bodies trailing shadow wisps.
  wraith: { torso: { shape: 'ghost', rx: 0.88, ry: 1.05, dy: -0.05 }, floating: true, tail: { dx: 0.3, dy: 1.05, angle: 100, len: 1 }, wings: { dx: 0.7, dy: -0.25, span: 1.05 }, extras: ['wisps', 'smoke'] },
  shade: { torso: { shape: 'ghost', rx: 1.02, ry: 0.92 }, floating: true, tail: { dx: -0.3, dy: 0.95, angle: 110, len: 1.2 }, wings: { dx: 0.8, dy: -0.1, span: 1 }, extras: ['wisps', 'smoke'] },
  // Cyber Familiar — machines with screens, panels and mechanical legs.
  capsule: {
    torso: { shape: 'box', rx: 0.82, ry: 0.7, dy: 0.42 },
    head: { shape: 'box', rx: 0.82, ry: 0.62, dx: 0, dy: -0.48 },
    limbs: [
      { kind: 'mechleg', dx: -0.45, dy: 0.95, len: 0.38, width: 0.2, angle: 95, back: false },
      { kind: 'mechleg', dx: 0.45, dy: 0.95, len: 0.38, width: 0.2, angle: 85, back: false },
      { kind: 'arm', dx: -0.84, dy: 0.4, len: 0.38, width: 0.16, angle: 140, back: false },
      { kind: 'arm', dx: 0.84, dy: 0.4, len: 0.38, width: 0.16, angle: 40, back: false },
    ],
    tail: { dx: 0.8, dy: 0.7, angle: -10, len: 0.7 },
    wings: { dx: 0.75, dy: 0.1, span: 0.9 },
    extras: ['antenna', 'screen', 'panels'],
  },
  cube: {
    torso: { shape: 'box', rx: 0.95, ry: 0.92, dy: 0.05 },
    limbs: [
      { kind: 'mechleg', dx: -0.55, dy: 0.9, len: 0.28, width: 0.22, angle: 95, back: false },
      { kind: 'mechleg', dx: 0.55, dy: 0.9, len: 0.28, width: 0.22, angle: 85, back: false },
    ],
    tail: { dx: 0.95, dy: 0.5, angle: -10, len: 0.6 },
    wings: { dx: 0.85, dy: -0.1, span: 0.9 },
    extras: ['antenna', 'screen', 'panels'],
  },
  // Divine Spirit — tall radiant beings with feather collars and an inner light.
  seraph: {
    torso: { shape: 'pear', rx: 0.72, ry: 0.88, dy: 0.42 },
    head: { shape: 'round', rx: 0.66, ry: 0.64, dx: 0, dy: -0.6 },
    limbs: [
      { kind: 'arm', dx: -0.6, dy: 0.25, len: 0.42, width: 0.16, angle: 125, back: false },
      { kind: 'arm', dx: 0.6, dy: 0.25, len: 0.42, width: 0.16, angle: 55, back: false },
    ],
    floating: true,
    tail: { dx: 0, dy: 1.25, angle: 95, len: 0.8 },
    wings: { dx: 0.5, dy: -0.05, span: 1.2 },
    extras: ['collar', 'core'],
  },
  lantern: { torso: { shape: 'lantern', rx: 0.92, ry: 0.98 }, floating: true, tail: { dx: 0, dy: 1.05, angle: 92, len: 0.9 }, wings: { dx: 0.75, dy: -0.2, span: 1.1 }, extras: ['core', 'collar'] },
  // Infernal Beast — heavy horned brutes and impish devils.
  brute: {
    torso: { shape: 'bean', rx: 1.08, ry: 0.92, dy: 0.25 },
    head: { shape: 'round', rx: 0.7, ry: 0.62, dx: 0, dy: -0.5 },
    limbs: [
      { kind: 'leg', dx: -0.78, dy: 0.62, len: 0.44, width: 0.34, angle: 98, back: true },
      { kind: 'leg', dx: 0.78, dy: 0.62, len: 0.44, width: 0.34, angle: 82, back: true },
      { kind: 'leg', dx: -0.42, dy: 0.72, len: 0.46, width: 0.36, angle: 92, back: false },
      { kind: 'leg', dx: 0.42, dy: 0.72, len: 0.46, width: 0.36, angle: 88, back: false },
    ],
    tail: { dx: 1.1, dy: 0.2, angle: -25, len: 0.9 },
    wings: { dx: 0.8, dy: -0.15, span: 1 },
    extras: ['brow', 'smoke'],
  },
  imp: {
    torso: { shape: 'pear', rx: 0.66, ry: 0.7, dy: 0.5 },
    head: { shape: 'round', rx: 0.82, ry: 0.72, dx: 0, dy: -0.35 },
    limbs: [
      { kind: 'arm', dx: -0.58, dy: 0.5, len: 0.36, width: 0.16, angle: 140, back: false },
      { kind: 'arm', dx: 0.58, dy: 0.5, len: 0.36, width: 0.16, angle: 40, back: false },
      { kind: 'leg', dx: -0.3, dy: 1.05, len: 0.32, width: 0.2, angle: 95, back: false },
      { kind: 'leg', dx: 0.3, dy: 1.05, len: 0.32, width: 0.2, angle: 85, back: false },
    ],
    tail: { dx: 0.6, dy: 0.8, angle: -20, len: 1 },
    wings: { dx: 0.55, dy: 0.15, span: 1 },
    earAngles: [-160, -20],
    extras: ['brow'],
  },
  // Frost Soul — fluffy snow creatures with icy caps.
  snowball: {
    torso: { shape: 'round', rx: 0.95, ry: 0.88, dy: 0.38 },
    head: { shape: 'round', rx: 0.72, ry: 0.68, dx: 0, dy: -0.55 },
    limbs: [
      { kind: 'arm', dx: -0.88, dy: 0.2, len: 0.36, width: 0.22, angle: 150, back: false },
      { kind: 'arm', dx: 0.88, dy: 0.2, len: 0.36, width: 0.22, angle: 30, back: false },
    ],
    tail: { dx: 0.9, dy: 0.65, angle: -10, len: 0.6 },
    wings: { dx: 0.7, dy: 0.05, span: 0.9 },
    extras: ['snowcap', 'fur'],
  },
  yeti: {
    torso: { shape: 'egg', rx: 0.88, ry: 1, dy: 0.25 },
    head: { shape: 'round', rx: 0.6, ry: 0.58, dx: 0, dy: -0.78 },
    limbs: [
      { kind: 'arm', dx: -0.85, dy: 0.05, len: 0.6, width: 0.26, angle: 110, back: false },
      { kind: 'arm', dx: 0.85, dy: 0.05, len: 0.6, width: 0.26, angle: 70, back: false },
      { kind: 'leg', dx: -0.4, dy: 1.05, len: 0.3, width: 0.3, angle: 92, back: false },
      { kind: 'leg', dx: 0.4, dy: 1.05, len: 0.3, width: 0.3, angle: 88, back: false },
    ],
    tail: { dx: 0.85, dy: 0.7, angle: -15, len: 0.5 },
    wings: { dx: 0.7, dy: -0.2, span: 0.95 },
    extras: ['fur', 'snowcap'],
  },
  // Ancient Beast — prehistoric saurians and armoured shell-backs.
  saur: {
    torso: { shape: 'bean', rx: 1.05, ry: 0.78, dy: 0.35 },
    head: { shape: 'egg', rx: 0.58, ry: 0.5, dx: 0.75, dy: -0.55 },
    limbs: [
      { kind: 'leg', dx: -0.65, dy: 0.62, len: 0.45, width: 0.3, angle: 98, back: true },
      { kind: 'leg', dx: 0.55, dy: 0.65, len: 0.45, width: 0.3, angle: 85, back: true },
      { kind: 'leg', dx: -0.35, dy: 0.7, len: 0.45, width: 0.32, angle: 95, back: false },
      { kind: 'leg', dx: 0.32, dy: 0.72, len: 0.45, width: 0.32, angle: 86, back: false },
    ],
    tail: { dx: -1.0, dy: 0.25, angle: 195, len: 1.1 },
    wings: { dx: 0.5, dy: 0, span: 1 },
    extras: ['neck', 'plates'],
  },
  shell: {
    torso: { shape: 'dome', rx: 1.05, ry: 0.95, dy: 0.45 },
    head: { shape: 'round', rx: 0.5, ry: 0.46, dx: 0.95, dy: 0.05 },
    limbs: [
      { kind: 'leg', dx: -0.7, dy: 0.62, len: 0.32, width: 0.3, angle: 95, back: true },
      { kind: 'leg', dx: 0.55, dy: 0.62, len: 0.32, width: 0.3, angle: 85, back: true },
      { kind: 'leg', dx: -0.4, dy: 0.66, len: 0.32, width: 0.32, angle: 95, back: false },
      { kind: 'leg', dx: 0.3, dy: 0.66, len: 0.32, width: 0.32, angle: 86, back: false },
    ],
    tail: { dx: -1.15, dy: 0.45, angle: 190, len: 0.55 },
    wings: { dx: 0.7, dy: -0.1, span: 0.9 },
    extras: ['shell'],
  },
  // Alien Entity — big-domed visitors and shape-shifting blobs.
  grey: {
    torso: { shape: 'pear', rx: 0.55, ry: 0.62, dy: 0.65 },
    head: { shape: 'egg', rx: 0.95, ry: 0.85, dx: 0, dy: -0.3 },
    limbs: [
      { kind: 'arm', dx: -0.48, dy: 0.62, len: 0.42, width: 0.12, angle: 125, back: false },
      { kind: 'arm', dx: 0.48, dy: 0.62, len: 0.42, width: 0.12, angle: 55, back: false },
      { kind: 'leg', dx: -0.22, dy: 1.2, len: 0.28, width: 0.14, angle: 95, back: false },
      { kind: 'leg', dx: 0.22, dy: 1.2, len: 0.28, width: 0.14, angle: 85, back: false },
    ],
    tail: { dx: 0.5, dy: 0.95, angle: -20, len: 0.7 },
    wings: { dx: 0.45, dy: 0.3, span: 0.9 },
    earAngles: [-170, -10],
    extras: ['dome', 'antennae'],
  },
  blob: {
    torso: { shape: 'blob', rx: 1.02, ry: 0.92, dy: 0.1, wobble: 0.04 },
    limbs: [
      { kind: 'pseudopod', dx: -0.85, dy: 0.55, len: 0.45, width: 0.24, angle: 150, back: false },
      { kind: 'pseudopod', dx: 0.85, dy: 0.55, len: 0.45, width: 0.24, angle: 30, back: false },
    ],
    tail: { dx: 0.9, dy: 0.5, angle: -20, len: 0.7 },
    wings: { dx: 0.8, dy: -0.15, span: 0.95 },
    extras: ['antennae', 'spots'],
  },
};

export const BASE_R = 46;
export const CX = 100;
export const CY = 112;

export function buildPlan(family: GenesisFamily, body: string, stage: Stage, sizeGene: number, sizeMutation = 1): BodyPlan {
  const raw = RAW[body] ?? (RAW.orb as Raw);
  const props = STAGE_PROPS[stage];
  const scale = (0.86 + sizeGene * 0.22) * props.size * sizeMutation;
  const R = BASE_R * scale;
  const babyHead = raw.head ? props.head : 1;
  const torso: Ellipse = {
    shape: raw.torso.shape,
    rx: raw.torso.rx * R * (raw.head ? 1 / Math.sqrt(babyHead) : 1),
    ry: raw.torso.ry * R * (raw.head ? 1 / Math.sqrt(babyHead) : 1),
    cx: CX + (raw.torso.dx ?? 0) * R,
    cy: CY + (raw.torso.dy ?? 0) * R,
    wobble: raw.torso.wobble,
  };
  const head: Ellipse | null = raw.head
    ? {
        shape: raw.head.shape,
        rx: raw.head.rx * R * babyHead,
        ry: raw.head.ry * R * babyHead,
        cx: CX + raw.head.dx * R * (stage <= 1 ? 0.6 : 1),
        cy: CY + raw.head.dy * R * (stage <= 1 ? 0.92 : 1),
      }
    : null;
  const faceHost = head ?? torso;
  const faceR = Math.min(faceHost.rx, faceHost.ry);
  const face = {
    cx: faceHost.cx + (head && raw.head && raw.head.dx > 0.3 ? faceR * 0.15 : 0),
    cy: faceHost.cy + (head ? faceR * 0.08 : -faceR * 0.12) + (faceHost.shape === 'manta' ? faceR * 0.1 : 0),
    r: faceR,
  };
  const limbs: Limb[] = (raw.limbs ?? [])
    .filter((l) => props.limb > 0.3 || l.kind === 'stump' || l.kind === 'flipper')
    .map((l) => ({
      ...l,
      x: CX + l.dx * R,
      y: CY + l.dy * R + (stage <= 1 ? -R * 0.1 : 0),
      len: l.len * R * Math.max(0.35, props.limb),
      width: l.width * R * (stage <= 1 ? 0.85 : 1),
    }));
  const floating = raw.floating ?? limbs.every((l) => l.kind === 'arm' || l.kind === 'pseudopod');
  const lowest = Math.max(torso.cy + torso.ry * (torso.shape === 'ghost' ? 1.15 : 1), ...limbs.filter((l) => !l.back).map((l) => l.y + Math.sin((l.angle * Math.PI) / 180) * l.len + l.width * 0.4));
  const [ea, eb] = raw.earAngles ?? [-128, -52];
  const crownPt = at(faceHost, -90);
  return {
    family,
    body,
    stage,
    scale,
    torso,
    head,
    face,
    limbs,
    floating,
    ground: lowest + (floating ? R * 0.35 : R * 0.04),
    tail: { x: CX + raw.tail.dx * R, y: CY + raw.tail.dy * R, angle: raw.tail.angle, len: raw.tail.len * R * (stage <= 1 ? 0.55 : stage === 2 ? 0.8 : 1) },
    wings: { x: CX + raw.wings.dx * R * (raw.wings.dx < 0 ? -1 : 1), y: CY + raw.wings.dy * R, span: raw.wings.span * R * (stage <= 2 ? 0.55 : stage === 3 ? 1 : stage === 4 ? 1.12 : 1.22) },
    ears: { left: at(faceHost, ea), right: at(faceHost, eb), angleL: ea, angleR: eb, size: faceR * (stage <= 1 ? 0.62 : stage === 2 ? 0.82 : 0.95) },
    horns: { left: at(faceHost, -110), right: at(faceHost, -70), center: crownPt, size: faceR * (stage === 2 ? 0.6 : 1) },
    crown: crownPt,
    chest: { x: torso.cx, y: torso.cy + torso.ry * 0.25 },
    extras: raw.extras,
  };
}

export const BODY_PLAN_IDS = Object.keys(RAW);
