/**
 * THE ORIGIN 100 — reserved for a future official update.
 *
 * This module only reserves the identifiers and documents the contract.
 * There is no Origin content, no Origin creature can be created and no
 * Origin discovery is ever simulated. Activation requires:
 *   1. hand-designed anatomy, lore, aura, hatch animation, evolution and sound
 *      for each entry,
 *   2. a new format/renderer version that stores the Origin id,
 *   3. flipping ORIGIN_ENABLED in rarity.ts.
 *
 * Probability once active: any Origin = 1 / 100 000 000 per ordinary egg;
 * a specific Origin with uniform selection = 1 / 10 000 000 000.
 * Local random draws in a public browser game are not tamper-proof and cannot
 * guarantee global scarcity of any individual creature.
 */
export const ORIGIN_COUNT = 100;

export const ORIGIN_IDS: readonly string[] = Array.from({ length: ORIGIN_COUNT }, (_, i) => `ORIGIN-${String(i + 1).padStart(3, '0')}`);

export function isOriginId(value: string): boolean {
  return ORIGIN_IDS.includes(value);
}

/** Probability of one specific Origin creature per ordinary egg, once active. */
export const SPECIFIC_ORIGIN_ODDS = { numerator: 1, denominator: 100_000_000 * ORIGIN_COUNT } as const;
