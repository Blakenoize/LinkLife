/**
 * Time and care. Everything here is a pure function of (creature, input, now).
 *
 * Design rules:
 *  - Creatures never die. Health has a floor and neglect stops worsening
 *    after NEGLECT_WINDOW of absence ("it curls up and waits for you").
 *  - Time is the device clock. It is trusted only locally; going back in
 *    time simply does nothing.
 */
import { evolve, type EvolutionStatus, evolutionStatus } from './evolution';
import { traitsOf } from './traits';
import { addJourneyEntry, makeEntry, type Signature, EMPTY_SIGNATURE } from './journey';
import { LIMITS, clamp } from './limits';
import { MUTATIONS, rollMutation, statFactor } from './mutation';
import { personalityDef } from './personality';
import type { ActionId, AspectId, Creature, Stage, Stats } from './types';

export const HEALTH_FLOOR = 10;
export const HAPPINESS_FLOOR = 5;
/** Decay is only simulated for this long during an absence (seconds). */
export const NEGLECT_WINDOW = 24 * 3600;
/** Passive growth is simulated for this long during an absence (seconds). */
export const GROWTH_WINDOW = 72 * 3600;
/** Detailed simulation is capped; beyond this only age advances. */
export const SIMULATION_WINDOW = 30 * 24 * 3600;
/** Energy regained per minute of sleep. */
export const SLEEP_REGEN_PER_MIN = 4;

export type GameEvent =
  | { type: 'evolved'; from: Stage; to: Stage; aspect: AspectId }
  | { type: 'mutated'; mutationId: number }
  | { type: 'woke' }
  | { type: 'travel-bonus'; xp: number };

export type ActionOutcome =
  | 'ok'
  | 'favorite'
  | 'refused-sleeping'
  | 'refused-tired'
  | 'refused-hungry'
  | 'refused-full'
  | 'refused-rested'
  | 'woke-up'
  | 'egg';

export interface StepResult {
  creature: Creature;
  events: GameEvent[];
}

export interface ActionResult extends StepResult {
  outcome: ActionOutcome;
  xpGained: number;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export function normalizeStats(stats: Stats): Stats {
  return {
    health: round2(clamp(stats.health, HEALTH_FLOOR, 100)),
    hunger: round2(clamp(stats.hunger, 0, 100)),
    happiness: round2(clamp(stats.happiness, HAPPINESS_FLOOR, 100)),
    energy: round2(clamp(stats.energy, 0, 100)),
  };
}

function rates(creature: Creature) {
  const traits = traitsOf(creature.genome);
  const p = personalityDef(traits.personalityIndex);
  const activity = 0.8 + traits.activity * 0.4;
  return { traits, p, activity };
}

/**
 * Advances the simulation to `now` (unix seconds) in whole minutes.
 * Leftover seconds are kept for the next call so frequent ticks lose nothing.
 */
export function advanceTime(creature: Creature, now: number, signature: Signature = EMPTY_SIGNATURE): StepResult {
  if (!Number.isFinite(now)) return { creature, events: [] };
  if (now < creature.updatedAt) {
    // Clock moved backwards: never punish, never reward. Re-anchor.
    return { creature: { ...creature, updatedAt: Math.floor(now) }, events: [] };
  }
  if (creature.stage === 0) {
    return { creature: { ...creature, updatedAt: Math.floor(now) }, events: [] };
  }
  const elapsed = Math.floor(now) - creature.updatedAt;
  const totalMinutes = Math.floor(elapsed / 60);
  if (totalMinutes <= 0) return { creature, events: [] };

  const { p, activity } = rates(creature);
  // Gameplay mutations (Genesis). All factors are exactly 1 for legacy creatures.
  const hungerF = statFactor(creature, 'hunger');
  const sleepF = statFactor(creature, 'sleep');
  const happyF = statFactor(creature, 'happiness');
  const energyF = statFactor(creature, 'energy');
  const events: GameEvent[] = [];
  const s = { ...creature.stats };
  let sleeping = creature.sleeping;
  let xp = creature.xp;
  let age = creature.ageMinutes;
  const simMinutes = Math.min(totalMinutes, SIMULATION_WINDOW / 60);

  for (let m = 0; m < simMinutes; m++) {
    const t = m * 60;
    const decay = t < NEGLECT_WINDOW;
    if (sleeping) {
      s.energy += SLEEP_REGEN_PER_MIN * sleepF;
      if (decay) s.hunger += 2 / 60;
      if (s.energy >= 100) {
        s.energy = 100;
        sleeping = false;
        events.push({ type: 'woke' });
      }
    } else if (decay) {
      s.hunger += ((5 * activity) / 60) * hungerF;
      s.energy -= ((3 * p.energyDrain * activity) / 60) * energyF;
      let sad = 1.5 * p.happinessDecay;
      if (s.hunger > 75 || s.energy < 10) sad += 3;
      s.happiness -= (sad / 60) * happyF;
    }
    if (decay) {
      if (s.hunger >= 85) s.health -= 2 / 60;
      else if (s.happiness < 15) s.health -= 1 / 60;
      else if (s.hunger < 60 && s.happiness >= 35) s.health += 2 / 60;
    } else if (s.hunger < 60) {
      s.health += 0.5 / 60;
    }
    // Quantise every minute so that many small ticks equal one large catch-up.
    const q = normalizeStats(s);
    s.hunger = q.hunger;
    s.energy = q.energy;
    s.happiness = q.happiness;
    s.health = q.health;

    age += 1;
    // One passive XP every full hour of age while thriving (two while dreaming).
    if (t < GROWTH_WINDOW && age % 60 === 0 && s.health >= 50 && s.happiness >= 40) {
      xp += sleeping ? 2 : 1;
    }
  }
  age += totalMinutes - simMinutes;

  let next: Creature = {
    ...creature,
    stats: normalizeStats(s),
    sleeping,
    xp: Math.min(LIMITS.XP_MAX, xp),
    ageMinutes: Math.min(LIMITS.AGE_MINUTES_MAX, age),
    updatedAt: creature.updatedAt + totalMinutes * 60,
  };
  const evolved = tryEvolve(next, signature);
  if (evolved) {
    next = evolved.creature;
    events.push(...evolved.events);
  }
  return { creature: next, events };
}

/** Evolves (and rolls an evolution mutation) when ready. */
export function tryEvolve(creature: Creature, signature: Signature = EMPTY_SIGNATURE): StepResult | null {
  const result = evolve(creature);
  if (!result) return null;
  const events: GameEvent[] = [{ type: 'evolved', from: creature.stage, to: result.creature.stage, aspect: result.aspect }];
  let next: Creature = { ...result.creature, eventCounter: (result.creature.eventCounter + 1) >>> 0 };
  next = addJourneyEntry(next, makeEntry('evolution', next, next.updatedAt, signature));
  const mutation = rollMutation(next, 'evolution');
  if (mutation !== null) {
    next = applyMutation(next, mutation, signature);
    events.push({ type: 'mutated', mutationId: mutation });
  }
  return { creature: next, events };
}

/** Mutation roll at hatching (genetic predisposition). Genesis creatures only. */
export function rollMutationOnHatch(creature: Creature): number | null {
  return creature.genome.version === 2 ? rollMutation(creature, 'hatch') : null;
}

export function applyMutation(creature: Creature, mutationId: number, signature: Signature = EMPTY_SIGNATURE): Creature {
  const def = MUTATIONS[mutationId];
  if (!def || creature.mutations.some((m) => m.id === mutationId)) return creature;
  if (creature.mutations.length >= LIMITS.MUTATIONS_MAX) return creature;
  const next: Creature = {
    ...creature,
    mutations: [...creature.mutations, { id: mutationId, stage: creature.stage, at: creature.updatedAt }],
  };
  // Only noteworthy discoveries are written into the journey.
  if (def.tier === 'uncommon') return next;
  return addJourneyEntry(next, makeEntry('mutation', next, next.updatedAt, signature));
}

interface ActionEffect {
  hunger?: number;
  happiness?: number;
  energy?: number;
  health?: number;
  xp: number;
}

const BASE_EFFECTS: Record<ActionId, ActionEffect> = {
  feed: { hunger: -30, happiness: 4, energy: 3, health: 2, xp: 4 },
  play: { hunger: 6, happiness: 14, energy: -10, xp: 8 },
  train: { hunger: 8, happiness: -2, energy: -15, health: 1, xp: 14 },
  pet: { happiness: 6, xp: 2 },
  sleep: { xp: 3 },
};

/** Checks whether an action would be refused, without changing anything. */
export function actionAvailability(creature: Creature, action: ActionId): ActionOutcome {
  if (creature.stage === 0) return 'egg';
  const s = creature.stats;
  if (creature.sleeping) {
    if (action === 'sleep') return 'woke-up';
    if (action !== 'pet') return 'refused-sleeping';
  }
  switch (action) {
    case 'feed':
      return s.hunger < 8 ? 'refused-full' : 'ok';
    case 'play':
      if (s.energy < 12) return 'refused-tired';
      return s.hunger > 90 ? 'refused-hungry' : 'ok';
    case 'train':
      if (s.energy < 18) return 'refused-tired';
      return s.hunger > 85 ? 'refused-hungry' : 'ok';
    case 'sleep':
      return s.energy > 90 ? 'refused-rested' : 'ok';
    case 'pet':
      return 'ok';
  }
}

/** Performs a care action at time `now`. */
export function performAction(
  input: Creature,
  action: ActionId,
  now: number,
  signature: Signature = EMPTY_SIGNATURE,
): ActionResult {
  const stepped = advanceTime(input, now, signature);
  let creature = stepped.creature;
  const events = [...stepped.events];
  const availability = actionAvailability(creature, action);

  if (availability === 'woke-up') {
    return { creature: { ...creature, sleeping: false }, events, outcome: 'woke-up', xpGained: 0 };
  }
  if (availability !== 'ok') {
    return { creature, events, outcome: availability, xpGained: 0 };
  }

  const { traits, p } = rates(creature);
  const favorite = traits.favorite === action;
  const effect = BASE_EFFECTS[action];
  const drain = action === 'play' || action === 'train' ? p.energyDrain * statFactor(creature, 'energy') : 1;
  let happiness = effect.happiness ?? 0;
  if (action === 'play' || action === 'train') happiness += 3 * traits.temperament;
  if (action === 'pet') happiness += 3 * (1 - traits.temperament);
  // Petting a sleeping creature is gentle: less joy, no XP.
  const sleepingPet = creature.sleeping && action === 'pet';
  if (favorite) happiness += 6;
  if (sleepingPet) happiness = 2;
  const xpGained = sleepingPet ? 0 : Math.round(effect.xp * p.xpGain * (favorite ? 1.5 : 1) * statFactor(creature, 'xp'));

  const s = creature.stats;
  creature = {
    ...creature,
    sleeping: action === 'sleep' ? true : creature.sleeping,
    stats: normalizeStats({
      health: s.health + (effect.health ?? 0),
      hunger: s.hunger + (effect.hunger ?? 0),
      happiness: s.happiness + happiness,
      energy: s.energy + (effect.energy ?? 0) * drain,
    }),
    xp: Math.min(LIMITS.XP_MAX, creature.xp + xpGained),
    counters: { ...creature.counters, [action]: Math.min(LIMITS.COUNTER_MAX, creature.counters[action] + 1) },
    periodCounters: {
      ...creature.periodCounters,
      [action]: Math.min(LIMITS.COUNTER_MAX, creature.periodCounters[action] + 1),
    },
    eventCounter: (creature.eventCounter + 1) >>> 0,
  };

  if (!sleepingPet && (action === 'play' || action === 'train' || action === 'pet')) {
    const mutation = rollMutation(creature, 'care');
    if (mutation !== null) {
      creature = applyMutation(creature, mutation, signature);
      events.push({ type: 'mutated', mutationId: mutation });
    }
  }
  const evolved = tryEvolve(creature, signature);
  if (evolved) {
    creature = evolved.creature;
    events.push(...evolved.events);
  }
  return { creature, events, outcome: favorite ? 'favorite' : 'ok', xpGained };
}

export type Mood = 'egg' | 'sleeping' | 'unwell' | 'hungry' | 'tired' | 'sad' | 'happy' | 'content';

export function moodOf(creature: Creature): Mood {
  if (creature.stage === 0) return 'egg';
  if (creature.sleeping) return 'sleeping';
  const s = creature.stats;
  if (s.health < 35) return 'unwell';
  if (s.hunger > 75) return 'hungry';
  if (s.energy < 20) return 'tired';
  if (s.happiness < 30) return 'sad';
  if (s.happiness >= 70) return 'happy';
  return 'content';
}

export function evolutionOf(creature: Creature): EvolutionStatus {
  return evolutionStatus(creature);
}
