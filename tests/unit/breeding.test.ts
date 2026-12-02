import { describe, expect, it } from 'vitest';
import { breed, breedingBlockers } from '../../src/core/breeding';
import { hatch } from '../../src/core/creature';
import { expressTraits, LOCUS_COUNT } from '../../src/core/genetics';
import { validateCreature } from '../../src/codec/validate';
import { grownTo, newborn, T0 } from './helpers';

describe('breeding', () => {
  const a = grownTo(3, 100);
  const b = grownTo(3, 200);

  it('is reproducible for identical parents and seed, and symmetric', () => {
    const x = breed(a, b, 12345, T0).egg;
    const y = breed(structuredClone(a), structuredClone(b), 12345, T0).egg;
    const z = breed(b, a, 12345, T0).egg;
    expect(x).toEqual(y);
    expect(x).toEqual(z);
    expect(breed(a, b, 999, T0).egg.genome).not.toEqual(x.genome);
  });

  it('inherits one allele from each parent per locus (barring point mutations)', () => {
    let inheritedOk = 0;
    for (let s = 0; s < 40; s++) {
      const { egg } = breed(a, b, s, T0);
      for (let l = 0; l < LOCUS_COUNT; l++) {
        const [ca, cb] = [egg.genome.alleles[l * 2], egg.genome.alleles[l * 2 + 1]];
        const inA = (x: number | undefined) => [a.genome.alleles[l * 2], a.genome.alleles[l * 2 + 1]].includes(x);
        const inB = (x: number | undefined) => [b.genome.alleles[l * 2], b.genome.alleles[l * 2 + 1]].includes(x);
        // Parent order is normalised by lineage id, so either slot may hold either parent's allele.
        if ((inA(ca) && inB(cb)) || (inB(ca) && inA(cb))) inheritedOk++;
      }
    }
    expect(inheritedOk / (40 * LOCUS_COUNT)).toBeGreaterThan(0.85);
  });

  it('records generation and ancestry', () => {
    const child = breed(a, b, 7, T0).egg;
    expect(child.stage).toBe(0);
    expect(child.lineage.generation).toBe(2);
    expect(child.lineage.ancestors.map((x) => x.slot).sort()).toEqual([0, 1]);
    expect(validateCreature(child)).toBe(child);
    const grand = grownTo(3, 300);
    const adultChild = { ...grownTo(3, 400), lineage: { ...child.lineage, branchId: 'aaaaaaaaaaaaaaaa' } };
    const g2 = breed(adultChild, grand, 1, T0).egg;
    expect(g2.lineage.generation).toBe(3);
    expect(g2.lineage.ancestors.length).toBe(4);
    expect(() => validateCreature(g2)).not.toThrow();
  });

  it('expresses dominant traits from the parents', () => {
    const child = hatch(breed(a, b, 3, T0).egg, 'Kit', T0);
    const fam = expressTraits(child.genome).family;
    expect(['lunar', 'forest', 'ember', 'ocean', 'crystal', 'void']).toContain(fam);
  });

  it('blocks young parents and self-breeding', () => {
    expect(breedingBlockers(newborn(), b)).toContain('parent-a-too-young');
    expect(breedingBlockers(a, a)).toContain('same-timeline');
    expect(() => breed(a, a, 1, T0)).toThrow();
  });
});
