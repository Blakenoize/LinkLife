/**
 * LL-PRNG-2 — the documented, versioned random algorithm for Genesis (v1.1+)
 * genomes. It never replaces the legacy mulberry32 generator, so creatures
 * created before v1.1 replay exactly as before.
 *
 *   seeding   splitmix32(seed, i) for i = 0..3  → four 32-bit words
 *   generator sfc32 (Small Fast Counter, Chris Doty-Humphrey)
 *   integers  rejection sampling → unbiased integers in [0, n)
 *
 * Fresh entropy for new eggs comes from crypto.getRandomValues (see
 * `cryptoUniformInt`), also with rejection sampling.
 */

export const PRNG_ID = 'LL-PRNG-2';

export interface Rng2 {
  /** Raw unsigned 32-bit output. */
  u32(): number;
  /** Unbiased integer in [0, n), 1 ≤ n ≤ 2^32. */
  int(n: number): number;
  /** Float in [0, 1) with 32 bits of resolution. */
  float(): number;
  /** True with probability numerator / denominator (exact, integer based). */
  chance(numerator: number, denominator: number): boolean;
  /** Picks an index by non-negative integer weights (exact, integer based). */
  weighted(weights: readonly number[]): number;
}

export function splitmix32(seed: number, index: number): number {
  let z = (seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return (z ^ (z >>> 16)) >>> 0;
}

/**
 * Unbiased integer in [0, n) from a source of uniform 32-bit words.
 * Words ≥ the largest multiple of n below 2^32 are rejected and redrawn.
 */
export function uniformInt(next32: () => number, n: number): number {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError(`invalid range ${n}`);
  if (n === 1) return 0;
  const limit = Math.floor(2 ** 32 / n) * n;
  for (let guard = 0; guard < 1000; guard++) {
    const x = next32() >>> 0;
    if (x < limit) return x % n;
  }
  throw new Error('random source is not uniform');
}

export function createRng2(seed: number): Rng2 {
  let a = splitmix32(seed, 0);
  let b = splitmix32(seed, 1);
  let c = splitmix32(seed, 2);
  let d = splitmix32(seed, 3);
  const u32 = (): number => {
    const t = (((a + b) >>> 0) + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    c = (c + t) >>> 0;
    return t >>> 0;
  };
  // Warm up so that similar seeds diverge quickly.
  for (let i = 0; i < 12; i++) u32();
  const int = (n: number): number => uniformInt(u32, n);
  return {
    u32,
    int,
    float: () => u32() / 2 ** 32,
    chance: (num, den) => int(den) < num,
    weighted: (weights) => {
      let total = 0;
      for (const w of weights) total += Math.max(0, Math.floor(w));
      if (total <= 0) return 0;
      let roll = int(total);
      for (let i = 0; i < weights.length; i++) {
        roll -= Math.max(0, Math.floor(weights[i] ?? 0));
        if (roll < 0) return i;
      }
      return weights.length - 1;
    },
  };
}

/** Uniform 32-bit words from the Web Crypto API. */
export function cryptoWord(): number {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') throw new Error('Web Crypto API is not available');
  const arr = new Uint32Array(1);
  c.getRandomValues(arr);
  return (arr[0] ?? 0) >>> 0;
}

/** Unbiased integer in [0, n) from crypto.getRandomValues. */
export function cryptoUniformInt(n: number, source: () => number = cryptoWord): number {
  return uniformInt(source, n);
}
