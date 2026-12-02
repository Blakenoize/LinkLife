import { createEgg, hatch } from '../../src/core/creature';
import { STAGE_XP } from '../../src/core/evolution';
import { tryEvolve } from '../../src/core/simulation';
import type { Creature, Stage } from '../../src/core/types';

export const T0 = 1_800_000_000; // fixed unix seconds for deterministic tests

export function newborn(seed = 42, name = 'Lumi'): Creature {
  return hatch(createEgg(T0, { nickname: 'Ana', country: 'DE' }, seed), name, T0 + 60);
}

/** Grows a creature to a stage through the real evolution path. */
export function grownTo(stage: Stage, seed = 42): Creature {
  let c = newborn(seed);
  while (c.stage < stage) {
    const next = (c.stage + 1) as Stage;
    c = { ...c, xp: STAGE_XP[next], stats: { health: 90, hunger: 20, happiness: 90, energy: 80 }, periodCounters: { ...c.periodCounters, play: c.periodCounters.play + 5 } };
    const r = tryEvolve(c);
    if (!r) throw new Error('could not evolve');
    c = r.creature;
  }
  return c;
}
