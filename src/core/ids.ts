/** Fresh entropy from the Web Crypto API. Never used for reproducible logic. */

function cryptoObj(): Crypto {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('Web Crypto API is not available');
  }
  return c;
}

/** 64-bit random identifier as 16 lowercase hex characters. */
export function randomId(): string {
  const bytes = new Uint8Array(8);
  cryptoObj().getRandomValues(bytes);
  return bytesToHex(bytes);
}

/** Random unsigned 32-bit seed. */
export function randomSeed(): number {
  const arr = new Uint32Array(1);
  cryptoObj().getRandomValues(arr);
  return (arr[0] ?? 0) >>> 0;
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})*$/.test(hex)) throw new Error('Invalid hex string');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export const ID_PATTERN = /^[0-9a-f]{16}$/;
