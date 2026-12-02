/**
 * Deterministic pseudo random utilities.
 *
 * All gameplay randomness that must be reproducible (genome expression,
 * mutations, breeding) flows through `createRng` with an explicit seed.
 * Fresh entropy (new eggs, ids) comes from the Web Crypto API in `ids.ts`.
 */

export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [0, max). */
  int(max: number): number;
  /** True with probability p. */
  chance(p: number): boolean;
  /** Uniformly picks an element. Throws on empty arrays. */
  pick<T>(items: readonly T[]): T;
  /** Integer in [0, 2^32). */
  uint32(): number;
}

/** mulberry32 — tiny, fast, good enough for game randomness. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const uint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  const next = (): number => uint32() / 4294967296;
  return {
    next,
    uint32,
    int: (max) => Math.floor(next() * Math.max(0, Math.floor(max))),
    chance: (p) => next() < p,
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) throw new Error('pick() on empty list');
      return items[Math.floor(next() * items.length)] as T;
    },
  };
}

/** Mixes numbers and strings into a single 32-bit seed (FNV-1a + avalanche). */
export function hashSeed(...parts: ReadonlyArray<number | string>): number {
  let h = 0x811c9dc5;
  const mixByte = (b: number): void => {
    h ^= b & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  };
  for (const part of parts) {
    if (typeof part === 'number') {
      const v = part >>> 0;
      mixByte(v);
      mixByte(v >>> 8);
      mixByte(v >>> 16);
      mixByte(v >>> 24);
    } else {
      for (let i = 0; i < part.length; i++) {
        const c = part.charCodeAt(i);
        mixByte(c);
        mixByte(c >>> 8);
      }
    }
    mixByte(0x2c); // separator so ("ab","c") != ("a","bc")
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** Picks an index according to non-negative weights. */
export function weightedIndex(rng: Rng, weights: readonly number[]): number {
  let total = 0;
  for (const w of weights) total += Math.max(0, w);
  if (total <= 0) return 0;
  let roll = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= Math.max(0, weights[i] ?? 0);
    if (roll < 0) return i;
  }
  return weights.length - 1;
}
