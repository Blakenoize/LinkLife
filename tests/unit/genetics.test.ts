import { describe, expect, it } from 'vitest';
import { ALLELE_COUNT, BODY_SHAPES, expressTraits, expressVariant, generateGenome } from '../../src/core/genetics';
import { computeRarity } from '../../src/core/rarity';
import { createRng, hashSeed } from '../../src/core/random';

describe('genetics', () => {
  it('generates deterministic genomes from a seed', () => {
    expect(generateGenome(123)).toEqual(generateGenome(123));
    expect(generateGenome(123)).not.toEqual(generateGenome(124));
  });

  it('produces valid alleles for every locus', () => {
    for (let s = 0; s < 200; s++) {
      const g = generateGenome(s * 977);
      expect(g.alleles).toHaveLength(ALLELE_COUNT);
      for (const a of g.alleles) {
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(255);
      }
    }
  });

  it('expresses the more dominant variant, ties broken by allele value', () => {
    // round (index 0, dominance 3) vs droplet (index 4, dominance 1)
    expect(expressVariant(BODY_SHAPES, 0, 4)).toBe(0);
    expect(expressVariant(BODY_SHAPES, 4, 0)).toBe(0);
    // droplet vs soft-square: equal dominance → larger byte wins
    expect(expressVariant(BODY_SHAPES, 4, 5)).toBe(5);
    expect(expressVariant(BODY_SHAPES, 4 + 6 * 10, 5)).toBe(4);
  });

  it('keeps numeric traits within 0..1', () => {
    const t = expressTraits(generateGenome(9));
    for (const k of ['size', 'primaryHue', 'secondaryHue', 'tone', 'eyeHue', 'temperament', 'activity', 'mutationRate'] as const) {
      expect(t[k]).toBeGreaterThanOrEqual(0);
      expect(t[k]).toBeLessThanOrEqual(1);
    }
  });

  it('yields a believable rarity distribution for wild eggs', () => {
    const counts = new Map<string, number>();
    for (let s = 0; s < 3000; s++) {
      const tier = computeRarity({ genome: generateGenome(s * 7 + 1), mutations: [] }).tier;
      counts.set(tier, (counts.get(tier) ?? 0) + 1);
    }
    expect(counts.get('common') ?? 0).toBeGreaterThan(900);
    expect(counts.get('mythic') ?? 0).toBe(0);
    expect((counts.get('rare') ?? 0) + (counts.get('epic') ?? 0)).toBeGreaterThan(0);
  });

  it('hashSeed and rng are stable', () => {
    expect(hashSeed(1, 'a')).toBe(hashSeed(1, 'a'));
    expect(hashSeed('ab', 'c')).not.toBe(hashSeed('a', 'bc'));
    const a = createRng(5);
    const b = createRng(5);
    expect([a.next(), a.next(), a.int(10)]).toEqual([b.next(), b.next(), b.int(10)]);
  });
});
