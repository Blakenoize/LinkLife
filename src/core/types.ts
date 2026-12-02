/**
 * LINKLIFE data model. Pure data, no behaviour, no framework dependencies.
 * Every field here is either serialised into links/files (see PROTOCOL.md)
 * or explicitly marked as local-only.
 */

export const STAGES = ['egg', 'newborn', 'juvenile', 'adult', 'ascended', 'celestial'] as const;
export type StageId = (typeof STAGES)[number];
/** Index into STAGES. 0 = egg, 5 = celestial. */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5;
export const MAX_STAGE: Stage = 5;

export const ACTIONS = ['feed', 'play', 'sleep', 'train', 'pet'] as const;
export type ActionId = (typeof ACTIONS)[number];

export type Counters = Record<ActionId, number>;

export interface Genome {
  /**
   * 1 = legacy genome (v1.0, 18 loci, renderer v1, kept forever unchanged).
   * 2 = Genesis genome (v1.1+, 20 loci, renderer v2).
   */
  version: 1 | 2;
  /** Unsigned 32-bit seed used for deterministic visual details (spot placement…). */
  seed: number;
  /** Two alleles per locus, flattened: [locus0a, locus0b, locus1a, …]. Each 0..255. */
  alleles: number[];
}

export interface Stats {
  /** 0..100 — never reaches 0; creatures cannot die. */
  health: number;
  /** 0..100 — 0 is full, 100 is very hungry. */
  hunger: number;
  /** 0..100 */
  happiness: number;
  /** 0..100 */
  energy: number;
}

export const ASPECTS = ['harmony', 'vigor', 'zephyr', 'dream', 'valor', 'bond'] as const;
export type AspectId = (typeof ASPECTS)[number];

export interface MutationRecord {
  /** Index into MUTATIONS. */
  id: number;
  /** Stage at which the mutation appeared. */
  stage: Stage;
  /** Unix seconds (device clock — not verified). */
  at: number;
}

export const JOURNEY_EVENTS = [
  'birth',
  'hatch',
  'evolution',
  'mutation',
  'handoff',
  'offspring',
  'companion',
  'milestone',
  'note',
] as const;
export type JourneyEventId = (typeof JOURNEY_EVENTS)[number];

export interface JourneyEntry {
  /** Unix seconds (device clock — not verified). */
  at: number;
  event: JourneyEventId;
  stage: Stage;
  /** Optional, user supplied, max NICKNAME_MAX chars. */
  nickname: string;
  /** Optional ISO 3166-1 alpha-2 code chosen by the user, or ''. Never detected automatically. */
  country: string;
  /** Optional, user supplied, max MESSAGE_MAX chars. */
  message: string;
}

export interface AncestorRef {
  /** 0 = parent A, 1 = parent B, 2/3 = parents of A, 4/5 = parents of B. */
  slot: number;
  lineageId: string;
  name: string;
  /** Index into FAMILIES. */
  family: number;
  generation: number;
}

export interface Lineage {
  /** Identity of the creature across every copy and timeline (16 hex chars). */
  lineageId: string;
  /** Identity of this particular timeline (16 hex chars). Changes when a copy is adopted. */
  branchId: string;
  /** Snapshot this branch was forked from ('' for the original timeline). */
  parentSnapshotId: string;
  /** Number of forks between the original egg and this branch. */
  branchDepth: number;
  /** Biological generation. Wild eggs are generation 1. */
  generation: number;
  /** Number of times this timeline has been handed to someone else via link/file. */
  journeyCount: number;
  ancestors: AncestorRef[];
}

export interface Creature {
  name: string;
  genome: Genome;
  stage: Stage;
  /** Unix seconds when the egg was created. */
  bornAt: number;
  /** Unix seconds when hatched, 0 while an egg. */
  hatchedAt: number;
  /** Unix seconds of the last simulation step. */
  updatedAt: number;
  /** Accumulated age in minutes since hatching. */
  ageMinutes: number;
  stats: Stats;
  /** Total experience. */
  xp: number;
  sleeping: boolean;
  /** Lifetime action counters. */
  counters: Counters;
  /** Action counters since the last evolution (decide the next aspect). */
  periodCounters: Counters;
  /** Deterministic event counter, advances the gameplay RNG. */
  eventCounter: number;
  /** Aspect chosen at each evolution (index into ASPECTS), in order. */
  aspects: number[];
  mutations: MutationRecord[];
  journey: JourneyEntry[];
  /** Total journey entries ever written (including ones trimmed from links). */
  journeyTotal: number;
  lineage: Lineage;
  /**
   * Birth rarity tier (0 common … 5 mythic, 6 origin) rolled once when the egg
   * was created, or -1 for creatures without one (all v1.0 creatures).
   */
  birthRarity: number;
  /** Evolution path index (0..2) chosen at the adult evolution, or -1. Genome v2 only. */
  evolutionPath: number;
}
