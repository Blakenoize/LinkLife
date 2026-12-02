/** The journey: a voluntary travel log carried inside the creature. */
import { LIMITS, sanitizeText } from './limits';
import { JOURNEY_EVENTS, type Creature, type JourneyEntry, type JourneyEventId } from './types';
import { isCountryCode } from './countries';

/** Optional signature the local player attaches to journey entries. Never detected automatically. */
export interface Signature {
  nickname: string;
  country: string;
}

export const EMPTY_SIGNATURE: Signature = { nickname: '', country: '' };

export function makeEntry(
  event: JourneyEventId,
  creature: Pick<Creature, 'stage'>,
  at: number,
  signature: Signature = EMPTY_SIGNATURE,
  message = '',
): JourneyEntry {
  return {
    at,
    event: JOURNEY_EVENTS.includes(event) ? event : 'note',
    stage: creature.stage,
    nickname: sanitizeText(signature.nickname, LIMITS.NICKNAME_MAX),
    country: isCountryCode(signature.country) ? signature.country : '',
    message: sanitizeText(message, LIMITS.MESSAGE_MAX),
  };
}

/**
 * Appends an entry. When full, the oldest entries after the very first one
 * (the birth) are dropped, so a journey always remembers where it began.
 */
export function addJourneyEntry(creature: Creature, entry: JourneyEntry): Creature {
  const journey = [...creature.journey, entry];
  while (journey.length > LIMITS.JOURNEY_MAX) journey.splice(1, 1);
  return { ...creature, journey, journeyTotal: Math.min(LIMITS.JOURNEY_COUNT_MAX, creature.journeyTotal + 1) };
}

/** Keeps the first entry and the most recent `max - 1` entries. */
export function trimJourney(journey: readonly JourneyEntry[], max: number): JourneyEntry[] {
  if (journey.length <= max) return [...journey];
  if (max <= 0) return [];
  if (max === 1) return journey.slice(0, 1);
  return [journey[0] as JourneyEntry, ...journey.slice(journey.length - (max - 1))];
}

/** Distinct countries recorded in the journey. */
export function journeyCountries(journey: readonly JourneyEntry[]): string[] {
  return [...new Set(journey.map((e) => e.country).filter((c) => c !== ''))];
}
