/**
 * Birth rarity of new ordinary eggs (v1.1 Genesis).
 *
 * One unbiased integer r is drawn from [0, 100 000 000) with
 * crypto.getRandomValues + rejection sampling and mapped to a tier by
 * integer ranges. Every one of the 10^8 outcomes is equally likely.
 */
import { cryptoUniformInt } from './rng';

export const BIRTH_TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'origin'] as const;
export type BirthTier = (typeof BIRTH_TIERS)[number];

export const BIRTH_SPACE = 100_000_000;

/** Number of outcomes per tier. Sums to BIRTH_SPACE. */
export const BIRTH_OUTCOMES: Readonly<Record<BirthTier, number>> = {
  common: 65_000_000,
  uncommon: 25_000_000,
  rare: 8_000_000,
  epic: 1_800_000,
  legendary: 190_000,
  mythic: 9_999,
  origin: 1,
};

/**
 * Origin creatures are reserved for a future official update. Until then the
 * single Origin outcome is assigned to Mythic. Changing this flag requires the
 * Origin content (see origin.ts) — never flip it alone.
 */
export const ORIGIN_ENABLED = false;

export interface BirthRange {
  tier: BirthTier;
  /** Inclusive start. */
  from: number;
  /** Exclusive end. */
  to: number;
}

export const BIRTH_RANGES: readonly BirthRange[] = (() => {
  const out: BirthRange[] = [];
  let from = 0;
  for (const tier of BIRTH_TIERS) {
    const to = from + BIRTH_OUTCOMES[tier];
    out.push({ tier, from, to });
    from = to;
  }
  if (from !== BIRTH_SPACE) throw new Error('birth ranges do not cover the outcome space');
  return out;
})();

/** Maps an outcome r ∈ [0, 10^8) to a tier index (0 = common … 6 = origin). */
export function tierForOutcome(r: number, originEnabled = ORIGIN_ENABLED): number {
  if (!Number.isInteger(r) || r < 0 || r >= BIRTH_SPACE) throw new RangeError(`outcome out of range: ${r}`);
  const index = BIRTH_RANGES.findIndex((range) => r >= range.from && r < range.to);
  const originIndex = BIRTH_TIERS.indexOf('origin');
  if (index === originIndex && !originEnabled) return BIRTH_TIERS.indexOf('mythic');
  return index;
}

/** Draws a birth rarity with fresh entropy. */
export function rollBirthTier(source?: () => number): number {
  return tierForOutcome(cryptoUniformInt(BIRTH_SPACE, source));
}
