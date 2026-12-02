/**
 * DNA fingerprint: SHA-256 over the canonically serialised DNA.
 *
 *   canonical = "LLDNA" (ASCII) ‖ u8 fingerprint version (1) ‖ u8 genome version
 *               ‖ u32le seed ‖ u8 allele count ‖ alleles
 *
 * Only the DNA is hashed — not name, stats, journey or lineage — so every copy
 * and every parallel timeline of a creature shares the same fingerprint, while
 * the branch id tells timelines apart. A fingerprint is NOT a proof of
 * authenticity and NOT a guarantee of global uniqueness: anyone can create
 * the same DNA.
 */
import type { Genome } from './types';

export const FINGERPRINT_VERSION = 1;

export function canonicalDna(genome: Genome): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(5 + 1 + 1 + 4 + 1 + genome.alleles.length));
  out.set([0x4c, 0x4c, 0x44, 0x4e, 0x41], 0); // "LLDNA"
  out[5] = FINGERPRINT_VERSION;
  out[6] = genome.version;
  const seed = genome.seed >>> 0;
  out[7] = seed & 0xff;
  out[8] = (seed >>> 8) & 0xff;
  out[9] = (seed >>> 16) & 0xff;
  out[10] = (seed >>> 24) & 0xff;
  out[11] = genome.alleles.length;
  genome.alleles.forEach((a, i) => {
    out[12 + i] = a & 0xff;
  });
  return out;
}

export async function dnaFingerprint(genome: Genome): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Web Crypto digest unavailable');
  const digest = await subtle.digest('SHA-256', canonicalDna(genome));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compact display form, e.g. "LL·3F9A·0C21·B77E". */
export function shortFingerprint(hex: string): string {
  const h = hex.slice(0, 12).toUpperCase();
  return `LL·${h.slice(0, 4)}·${h.slice(4, 8)}·${h.slice(8, 12)}`;
}
