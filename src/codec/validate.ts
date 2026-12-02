/**
 * Semantic validation of decoded creatures. The binary decoder already
 * enforces types and ranges; this layer enforces consistency rules so that
 * manipulated or corrupted data is rejected instead of half-loaded.
 */
import { isCountryCode } from '../core/countries';
import { STAGE_XP } from '../core/evolution';
import { ALLELE_COUNT } from '../core/genetics';
import { ALLELE_COUNT_V2 } from '../core/genesis/genome';
import { ORIGIN_ENABLED } from '../core/genesis/rarity';
import { PATH_STAGE } from '../core/evolution';
import { traitsOf } from '../core/traits';
import { ID_PATTERN } from '../core/ids';
import { LIMITS, sanitizeText } from '../core/limits';
import { LEGACY_MUTATION_COUNT, MUTATIONS } from '../core/mutation';
import { FAMILIES } from '../core/species';
import { ACTIONS, ASPECTS, JOURNEY_EVENTS, type Creature } from '../core/types';
import { CodecError } from './errors';

function fail(reason: string): never {
  throw new CodecError('invalid-data', reason);
}

function check(condition: boolean, reason: string): void {
  if (!condition) fail(reason);
}

const isInt = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isNum = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const cleanText = (v: unknown, max: number): boolean => typeof v === 'string' && sanitizeText(v, max) === v;

export function validateCreature(c: Creature): Creature {
  check(isInt(c.stage, 0, 5), 'stage');
  check(cleanText(c.name, LIMITS.NAME_MAX), 'name');
  check(c.stage === 0 || c.name.length > 0, 'name required after hatching');

  check(isInt(c.genome.seed, 0, 0xffffffff), 'genome seed');
  check(c.genome.version === 1 || c.genome.version === 2, 'genome version');
  check(Array.isArray(c.genome.alleles) && c.genome.alleles.length === (c.genome.version === 2 ? ALLELE_COUNT_V2 : ALLELE_COUNT), 'allele count');
  check(c.genome.alleles.every((a) => isInt(a, 0, 255)), 'allele range');

  check(isInt(c.bornAt, 0, LIMITS.TIME_MAX), 'bornAt');
  check(isInt(c.hatchedAt, 0, LIMITS.TIME_MAX), 'hatchedAt');
  check(isInt(c.updatedAt, 0, LIMITS.TIME_MAX), 'updatedAt');
  check((c.stage === 0) === (c.hatchedAt === 0), 'hatch time vs stage');
  check(c.stage === 0 || c.hatchedAt >= c.bornAt, 'hatched before birth');
  check(isInt(c.ageMinutes, 0, LIMITS.AGE_MINUTES_MAX), 'age');

  for (const key of ['health', 'hunger', 'happiness', 'energy'] as const) {
    check(isNum(c.stats[key], 0, 100), `stat ${key}`);
  }
  check(isInt(c.xp, 0, LIMITS.XP_MAX), 'xp');
  check(c.xp >= STAGE_XP[c.stage], 'xp below stage threshold');
  check(typeof c.sleeping === 'boolean', 'sleeping');
  check(!(c.stage === 0 && c.sleeping), 'sleeping egg');
  for (const a of ACTIONS) {
    check(isInt(c.counters[a], 0, LIMITS.COUNTER_MAX), `counter ${a}`);
    check(isInt(c.periodCounters[a], 0, c.counters[a]), `period counter ${a}`);
  }
  check(isInt(c.eventCounter, 0, LIMITS.EVENT_COUNTER_MAX), 'event counter');

  check(c.aspects.length === Math.max(0, c.stage - 1), 'aspect count');
  check(c.aspects.every((a) => isInt(a, 0, ASPECTS.length - 1)), 'aspect id');

  check(c.mutations.length <= LIMITS.MUTATIONS_MAX, 'mutation count');
  const keys = new Set<string>();
  const genesis = c.genome.version === 2;
  const groups = new Set<string>();
  const family = traitsOf(c.genome).family;
  for (const m of c.mutations) {
    const def = MUTATIONS[m.id];
    check(def !== undefined, 'mutation id');
    check(genesis || m.id < LEGACY_MUTATION_COUNT, 'mutation not available to legacy genomes');
    if (genesis && def?.group) {
      check(!groups.has(def.group), 'mutation group conflict');
      groups.add(def.group);
    }
    if (genesis && def?.families) check(def.families.includes(family), 'mutation not available to family');
    check(isInt(m.stage, 0, 5) && isInt(m.at, 0, LIMITS.TIME_MAX), 'mutation fields');
    check(!keys.has(def!.key), 'duplicate mutation');
    keys.add(def!.key);
  }
  for (const m of c.mutations) {
    const def = MUTATIONS[m.id]!;
    check(!def.excludes?.some((k) => keys.has(k)), 'exclusive mutations');
  }

  const l = c.lineage;
  check(ID_PATTERN.test(l.lineageId) && ID_PATTERN.test(l.branchId), 'lineage ids');
  check(l.parentSnapshotId === '' || ID_PATTERN.test(l.parentSnapshotId), 'parent snapshot id');
  check(isInt(l.branchDepth, 0, LIMITS.BRANCH_DEPTH_MAX), 'branch depth');
  check(isInt(l.generation, 1, LIMITS.GENERATION_MAX), 'generation');
  check(isInt(l.journeyCount, 0, LIMITS.JOURNEY_COUNT_MAX), 'journey count');
  check(l.ancestors.length <= LIMITS.ANCESTORS_MAX, 'ancestor count');
  const slots = new Set<number>();
  for (const a of l.ancestors) {
    check(isInt(a.slot, 0, 5) && !slots.has(a.slot), 'ancestor slot');
    slots.add(a.slot);
    check(ID_PATTERN.test(a.lineageId), 'ancestor lineage');
    check(cleanText(a.name, LIMITS.NAME_MAX), 'ancestor name');
    check(isInt(a.family, 0, FAMILIES.length - 1), 'ancestor family');
    check(isInt(a.generation, 1, LIMITS.GENERATION_MAX), 'ancestor generation');
  }
  check(l.ancestors.length === 0 || l.generation > 1, 'ancestors on a wild creature');

  // Genesis fields.
  check(isInt(c.birthRarity, -1, ORIGIN_ENABLED ? 6 : 5), 'birth rarity');
  check(isInt(c.evolutionPath, -1, 2), 'evolution path');
  check(genesis || (c.birthRarity === -1 && c.evolutionPath === -1), 'genesis fields on a legacy genome');
  check(!genesis || (c.stage >= PATH_STAGE) === (c.evolutionPath >= 0), 'evolution path vs stage');

  check(c.journey.length <= LIMITS.JOURNEY_MAX, 'journey length');
  check(isInt(c.journeyTotal, c.journey.length, LIMITS.JOURNEY_COUNT_MAX), 'journey total');
  for (const e of c.journey) {
    check(isInt(e.at, 0, LIMITS.TIME_MAX), 'journey time');
    check((JOURNEY_EVENTS as readonly string[]).includes(e.event), 'journey event');
    check(isInt(e.stage, 0, 5), 'journey stage');
    check(cleanText(e.nickname, LIMITS.NICKNAME_MAX), 'journey nickname');
    check(cleanText(e.message, LIMITS.MESSAGE_MAX), 'journey message');
    check(e.country === '' || isCountryCode(e.country), 'journey country');
  }
  return c;
}
