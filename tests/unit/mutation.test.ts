import { describe, expect, it } from 'vitest';
import { MUTATIONS, eligibleMutations, rollMutation } from '../../src/core/mutation';
import { computeRarity } from '../../src/core/rarity';
import { applyMutation, performAction } from '../../src/core/simulation';
import { grownTo, newborn } from './helpers';

describe('mutations', () => {
  it('rolls deterministically for the same timeline state', () => {
    const c = grownTo(3, 9);
    for (let i = 0; i < 20; i++) {
      const x = { ...c, eventCounter: i };
      expect(rollMutation(x, 'evolution')).toBe(rollMutation(structuredClone(x), 'evolution'));
    }
  });

  it('respects stage gates and exclusivity', () => {
    const atNewborn = eligibleMutations([], 1).map((id) => MUTATIONS[id]!.key);
    expect(atNewborn).not.toContain('halo');
    const giant = MUTATIONS.findIndex((m) => m.key === 'giant');
    const remaining = eligibleMutations([{ id: giant, stage: 3, at: 0 }], 3).map((id) => MUTATIONS[id]!.key);
    expect(remaining).not.toContain('tiny');
    expect(remaining).not.toContain('giant');
  });

  it('eventually discovers mutations through evolution rolls', () => {
    const c = grownTo(4, 21);
    let found = 0;
    for (let i = 0; i < 200; i++) if (rollMutation({ ...c, eventCounter: i }, 'evolution') !== null) found++;
    expect(found).toBeGreaterThan(20);
    expect(found).toBeLessThan(200);
  });

  it('mythic mutations never appear from simple care', () => {
    const c = grownTo(5, 2);
    const mythic = MUTATIONS.findIndex((m) => m.tier === 'mythic');
    for (let i = 0; i < 3000; i++) expect(rollMutation({ ...c, eventCounter: i }, 'care')).not.toBe(mythic);
  });

  it('raises rarity when mutations are applied', () => {
    const c = grownTo(4, 5);
    const legendary = MUTATIONS.findIndex((m) => m.key === 'cosmic-heart');
    const mutated = applyMutation(c, legendary);
    expect(computeRarity(mutated).score).toBeGreaterThan(computeRarity(c).score);
    expect(mutated.journey.at(-1)?.event).toBe('mutation');
    expect(applyMutation(mutated, legendary)).toBe(mutated);
  });

  it('care actions can trigger discoveries over a long life', () => {
    let c = newborn(77);
    let mutated = 0;
    for (let i = 0; i < 1500; i++) {
      const r = performAction({ ...c, stats: { health: 100, hunger: 20, happiness: 80, energy: 100 } }, 'play', c.updatedAt);
      c = r.creature;
      mutated += r.events.filter((e) => e.type === 'mutated').length;
    }
    expect(mutated).toBeGreaterThan(0);
  });
});
