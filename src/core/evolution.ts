/**
 * Evolution: XP thresholds + wellbeing conditions decide *when*,
 * the care given since the last evolution decides *how* (the aspect).
 */
import { ASPECT_PATH_PULL } from './genesis/catalog';
import { expressGenesis } from './genesis/genome';
import { createRng, hashSeed, weightedIndex } from './random';
import { ACTIONS, ASPECTS, MAX_STAGE, type ActionId, type AspectId, type Counters, type Creature, type Stage } from './types';

/** Total XP required to reach each stage (index = stage). Egg → newborn happens by hatching. */
export const STAGE_XP = [0, 0, 60, 250, 700, 1600] as const;

export const EVOLUTION_REQUIREMENTS = { minHealth: 45, minHappiness: 45 } as const;

const ACTION_ASPECT: Record<ActionId, AspectId> = {
  feed: 'vigor',
  play: 'zephyr',
  sleep: 'dream',
  train: 'valor',
  pet: 'bond',
};

export type EvolutionBlocker = 'max-stage' | 'egg' | 'xp' | 'health' | 'happiness' | 'sleeping';

export interface EvolutionStatus {
  /** 0..1 progress towards the next stage. */
  progress: number;
  nextStage: Stage | null;
  xpIntoStage: number;
  xpNeeded: number;
  blockers: EvolutionBlocker[];
  ready: boolean;
}

export function evolutionStatus(creature: Creature): EvolutionStatus {
  const blockers: EvolutionBlocker[] = [];
  if (creature.stage === 0) {
    return { progress: 0, nextStage: 1, xpIntoStage: 0, xpNeeded: 0, blockers: ['egg'], ready: false };
  }
  if (creature.stage >= MAX_STAGE) {
    return { progress: 1, nextStage: null, xpIntoStage: 0, xpNeeded: 0, blockers: ['max-stage'], ready: false };
  }
  const next = (creature.stage + 1) as Stage;
  const from = STAGE_XP[creature.stage];
  const to = STAGE_XP[next];
  const xpIntoStage = Math.max(0, creature.xp - from);
  const xpNeeded = to - from;
  const progress = Math.min(1, xpIntoStage / xpNeeded);
  if (progress < 1) blockers.push('xp');
  if (creature.stats.health < EVOLUTION_REQUIREMENTS.minHealth) blockers.push('health');
  if (creature.stats.happiness < EVOLUTION_REQUIREMENTS.minHappiness) blockers.push('happiness');
  if (creature.sleeping) blockers.push('sleeping');
  return { progress, nextStage: next, xpIntoStage, xpNeeded, blockers, ready: blockers.length === 0 };
}

/**
 * Decides the aspect of the next evolution from the care given since the last one.
 * A clear favourite activity shapes the creature; balanced care yields Harmony.
 */
export function chooseAspect(period: Counters): AspectId {
  const entries = ACTIONS.map((a) => [a, period[a]] as const).sort((x, y) => y[1] - x[1]);
  const [first, second] = entries;
  if (!first || !second) return 'harmony';
  const total = entries.reduce((s, e) => s + e[1], 0);
  if (total < 3) return 'harmony';
  if (first[1] - second[1] <= Math.max(1, first[1] * 0.1)) return 'harmony';
  return ACTION_ASPECT[first[0]];
}

export function aspectId(index: number): AspectId {
  return ASPECTS[index] ?? 'harmony';
}

export function emptyCounters(): Counters {
  return { feed: 0, play: 0, sleep: 0, train: 0, pet: 0 };
}

/** Applies one evolution step if ready. Returns the new creature, or null when not ready. */
/** Stage at which a Genesis creature commits to one of its family's three evolution paths. */
export const PATH_STAGE = 3;

/**
 * Chooses the evolution path of a Genesis creature: a mix of genetic
 * predisposition (pathAffinity gene), behaviour (the aspect of this evolution)
 * and chance. Deterministic for the same timeline state; stored afterwards.
 */
export function choosePath(creature: Creature, aspect: AspectId): number {
  const t = expressGenesis(creature.genome);
  const weights = [2, 2, 1];
  weights[t.pathAffinity] = (weights[t.pathAffinity] ?? 0) + 5;
  const pull = ASPECT_PATH_PULL[aspect];
  if (pull !== undefined) weights[pull] = (weights[pull] ?? 0) + 4;
  const rng = createRng(hashSeed(creature.genome.seed, creature.lineage.branchId, creature.eventCounter, 'path'));
  return weightedIndex(rng, weights);
}

export function evolve(creature: Creature): { creature: Creature; aspect: AspectId } | null {
  const status = evolutionStatus(creature);
  if (!status.ready || status.nextStage === null) return null;
  const aspect = chooseAspect(creature.periodCounters);
  const evolutionPath =
    creature.genome.version === 2 && status.nextStage === PATH_STAGE && creature.evolutionPath < 0 ? choosePath(creature, aspect) : creature.evolutionPath;
  return {
    aspect,
    creature: {
      ...creature,
      evolutionPath,
      stage: status.nextStage,
      aspects: [...creature.aspects, ASPECTS.indexOf(aspect)],
      periodCounters: emptyCounters(),
      stats: {
        ...creature.stats,
        health: Math.min(100, creature.stats.health + 15),
        happiness: Math.min(100, creature.stats.happiness + 10),
      },
    },
  };
}
