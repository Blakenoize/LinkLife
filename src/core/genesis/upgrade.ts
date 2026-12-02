/**
 * Translates a legacy (v1) genome into Genesis (v2) alleles, allele by allele,
 * so hidden recessive traits survive. Used when a legacy creature breeds with
 * a Genesis creature. The legacy creature itself is never changed.
 */
import { BODY_SHAPES, EARS, EYE_SHAPES, GLOWS, HORNS, LOCI, PATTERNS, TAILS, WINGS } from '../genetics';
import { hashSeed } from '../random';
import type { Genome } from '../types';
import { ACTIONS } from '../types';
import { personalityDef } from '../personality';
import { AURAS_V2, EARS_V2, EYE_COLORS, EYE_SHAPES_V2, HORNS_V2, PATTERNS_V2, TAILS_V2, WINGS_V2 } from './catalog';
import { ALLELE_COUNT_V2, LOCI_V2, locusIndexV2 } from './genome';

const idx = (list: ReadonlyArray<{ id: string }>, id: string): number => Math.max(0, list.findIndex((v) => v.id === id));

const EYE_MAP: Record<string, string> = {
  round: 'round-round',
  oval: 'almond-round',
  sleepy: 'sleepy-round',
  button: 'round-ring',
  sparkle: 'star-round',
  slit: 'almond-slit',
};
const WING_MAP: Record<string, string> = { none: 'none', feathered: 'feather-small', bat: 'bat-small', fairy: 'fairy-small', fin: 'fin-small', ethereal: 'fairy-layered' };
const GLOW_MAP: Record<string, string> = { none: 'none', soft: 'soft-accent', pulse: 'pulse-accent', aura: 'ring-accent', neon: 'soft-inverse' };

function v1Index(key: string): number {
  return LOCI.findIndex((l) => l.key === key);
}

function reencode(original: number, variant: number, size: number): number {
  const k = Math.floor(original / 7) % Math.max(1, Math.floor((256 - variant) / size));
  return Math.min(255, variant + size * k);
}

export function upgradeGenome(g: Genome): Genome {
  if (g.version === 2) return g;
  const out = new Array<number>(ALLELE_COUNT_V2).fill(0);
  const a = (key: string, k: number): number => g.alleles[v1Index(key) * 2 + k] ?? 0;
  const put = (key: string, k: number, variant: number, original: number): void => {
    const size = LOCI_V2[locusIndexV2(key)]?.size ?? 1;
    out[locusIndexV2(key) * 2 + k] = reencode(original, variant, size);
  };
  for (let k = 0; k < 2; k++) {
    const family = a('family', k) % 6;
    put('family', k, family, a('family', k));
    put('body', k, family * 2 + (a('bodyShape', k) % BODY_SHAPES.length) % 2, a('bodyShape', k));
    out[locusIndexV2('size') * 2 + k] = a('size', k);
    put('palette', k, family * 8 + Math.floor(a('primaryHue', k) / 32), a('primaryHue', k));
    out[locusIndexV2('tone') * 2 + k] = a('tone', k);
    put('eyeShape', k, idx(EYE_SHAPES_V2, EYE_MAP[EYE_SHAPES[a('eyeShape', k) % EYE_SHAPES.length]?.id ?? 'round'] ?? 'round-round'), a('eyeShape', k));
    const hue = (a('eyeHue', k) / 255) * 360;
    let best = 0;
    EYE_COLORS.forEach((c, i) => {
      if (c.tier === 0 && Math.abs(((c.hue - hue + 540) % 360) - 180) < Math.abs((((EYE_COLORS[best]?.hue ?? 0) - hue + 540) % 360) - 180)) best = i;
    });
    put('eyeColor', k, best, a('eyeHue', k));
    const ear = EARS[a('ears', k) % EARS.length]?.id ?? 'none';
    put('ears', k, ear === 'none' ? 0 : idx(EARS_V2, `${ear}-plain`), a('ears', k));
    const horn = HORNS[a('horns', k) % HORNS.length]?.id ?? 'none';
    put('horns', k, horn === 'none' ? 0 : idx(HORNS_V2, `${horn}-smooth`), a('horns', k));
    put('wings', k, idx(WINGS_V2, WING_MAP[WINGS[a('wings', k) % WINGS.length]?.id ?? 'none'] ?? 'none'), a('wings', k));
    const tail = TAILS[a('tail', k) % TAILS.length]?.id ?? 'none';
    put('tail', k, tail === 'none' ? 0 : idx(TAILS_V2, `${tail}-short`), a('tail', k));
    const pat = PATTERNS[a('pattern', k) % PATTERNS.length]?.id ?? 'none';
    put('pattern', k, pat === 'none' ? 0 : idx(PATTERNS_V2, `${pat}-back`), a('pattern', k));
    put('aura', k, idx(AURAS_V2, GLOW_MAP[GLOWS[a('glow', k) % GLOWS.length]?.id ?? 'none'] ?? 'none'), a('glow', k));
    const personality = a('personality', k) % 9;
    put('personality', k, personality, a('personality', k));
    for (const key of ['temperament', 'activity', 'mutationRate'] as const) out[locusIndexV2(key) * 2 + k] = a(key, k);
    const h = hashSeed(g.seed, 'upgrade', k);
    put('pathAffinity', k, h % 3, h & 0xff);
    put('quirk', k, (h >>> 8) % 8, (h >>> 8) & 0xff);
    put('favorite', k, ACTIONS.indexOf(personalityDef(personality).favorite), (h >>> 16) & 0xff);
  }
  return { version: 2, seed: g.seed, alleles: out };
}
