import { describe, expect, it } from 'vitest';
import { decodeBase64Url, encodeBase64Url } from '../../src/codec/base64url';
import { FORMAT_VERSION, MAX_BODY_BYTES, minimalVersion, pack, packSync, serializeBody, unpack, unpackSync } from '../../src/codec/binary';
import { deflateRaw } from '../../src/codec/compress';
import { CodecError } from '../../src/codec/errors';
import { LINK_INPUT_MAX_CHARS, LINK_TARGET_CHARS, buildLink, decodePayload, encodeLinkPayload, extractPayload, payloadFromHash } from '../../src/codec/link';
import { addJourneyEntry, makeEntry } from '../../src/core/journey';
import { LIMITS } from '../../src/core/limits';
import { createRng } from '../../src/core/random';
import { prepareShare } from '../../src/core/lineage';
import type { Creature } from '../../src/core/types';
import { grownTo, newborn } from './helpers';

const code = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
    return 'ok';
  } catch (e) {
    return e instanceof CodecError ? e.code : `other:${String(e)}`;
  }
};

function withLongJourney(c: Creature): Creature {
  let x = c;
  for (let i = 0; i < LIMITS.JOURNEY_MAX + 5; i++) {
    const rng = createRng(i + 1);
    const words = Array.from({ length: 14 }, () => Array.from({ length: 2 + rng.int(5) }, () => 'abcdefghijklmnopqrstuvwxyzäöü✨'[rng.int(30)]).join('')).join(' ');
    x = addJourneyEntry(x, makeEntry('note', x, x.updatedAt + i * 9973, { nickname: `Wanderer${rng.int(1e6)}`, country: 'JP' }, words));
  }
  return x;
}

describe('base64url', () => {
  it('round-trips arbitrary bytes', () => {
    for (let n = 0; n < 40; n++) {
      const bytes = new Uint8Array(n).map((_, i) => (i * 37 + n) & 0xff);
      expect(decodeBase64Url(encodeBase64Url(bytes), 1000)).toEqual(bytes);
    }
  });
  it('rejects invalid characters, lengths and trailing bits', () => {
    expect(() => decodeBase64Url('ab+c', 100)).toThrow(CodecError);
    expect(() => decodeBase64Url('abcde', 100)).toThrow(CodecError);
    expect(() => decodeBase64Url('AB', 100)).toThrow(CodecError); // 'B' leaves non-zero trailing bits
    expect(() => decodeBase64Url('AAAA', 2)).toThrow(CodecError);
  });
});

describe('binary format', () => {
  it('reconstructs a creature completely', async () => {
    const c = grownTo(4, 13);
    const decoded = await unpack(await pack(c, 'abcdef0123456789'));
    expect(decoded.creature).toEqual(c);
    expect(decoded.snapshotId).toBe('abcdef0123456789');
    expect(decoded.version).toBe(minimalVersion(c));
  });

  it('round-trips through the synchronous storage path', () => {
    const c = withLongJourney(newborn());
    expect(unpackSync(packSync(c)).creature).toEqual(c);
  });

  it('detects corruption via checksum', async () => {
    const bytes = packSync(newborn());
    bytes[10] = (bytes[10] as number) ^ 0xff;
    expect(await code(unpack(bytes))).toBe('bad-checksum');
  });

  it('rejects unknown future versions and flags', async () => {
    const bytes = packSync(newborn());
    expect(await code(unpack(Uint8Array.from([99, ...bytes.subarray(1)])))).toBe('unsupported-version');
    expect(await code(unpack(Uint8Array.from([bytes[0] as number, 0x80, ...bytes.subarray(2)])))).toBe('invalid-data');
    expect(await code(unpack(new Uint8Array([2])))).toBe('truncated');
  });

  it('migrates the older v1 format', async () => {
    const c = grownTo(3, 8);
    const v1 = await pack(c, '', { version: 1, compress: false });
    expect(v1[0]).toBe(1);
    const decoded = await unpack(v1);
    expect(decoded.version).toBe(1);
    expect(decoded.creature.name).toBe(c.name);
    expect(decoded.creature.genome).toEqual(c.genome);
    expect(decoded.creature.periodCounters).toEqual({ feed: 0, play: 0, sleep: 0, train: 0, pet: 0 });
    expect(decoded.creature.lineage.ancestors).toEqual([]);
    expect(decoded.creature.journey.every((e) => e.message === '')).toBe(true);
  });

  it('rejects manipulated but well-formed data', async () => {
    const c = newborn();
    const cases: Array<Partial<Creature>> = [
      { stage: 5 }, // xp too low for celestial
      { name: '' },
      { aspects: [0, 1, 2] },
      { mutations: [{ id: 200, stage: 1, at: 0 }] },
      { lineage: { ...c.lineage, generation: 0 } },
      { journeyTotal: 0 },
    ];
    for (const patch of cases) {
      const bad = { ...c, ...patch } as Creature;
      const body = serializeBody(bad, '');
      const bytes = Uint8Array.from([minimalVersion(bad), 0, ...body]);
      expect(await code(unpack(bytes))).toBe('invalid-data');
    }
  });

  it('rejects trailing garbage inside the body', async () => {
    const body = serializeBody(newborn(), '');
    const content = body.subarray(0, body.length - 4);
    const { crc32 } = await import('../../src/codec/crc32');
    const tampered = Uint8Array.from([...content, 1, 2, 3]);
    const crc = crc32(tampered);
    const bytes = Uint8Array.from([2, 0, ...tampered, crc & 255, (crc >>> 8) & 255, (crc >>> 16) & 255, crc >>> 24]);
    expect(await code(unpack(bytes))).toBe('invalid-data');
  });

  it('stops decompression bombs', async () => {
    const bomb = await deflateRaw(new Uint8Array(MAX_BODY_BYTES * 4));
    expect(await code(unpack(Uint8Array.from([FORMAT_VERSION, 1, ...bomb])))).toBe('too-large');
  });
});

describe('link codec', () => {
  it('encodes a full creature into a short link and back', async () => {
    const c = grownTo(3, 31);
    const { creature, snapshotId } = prepareShare(c, c.updatedAt, { signature: { nickname: 'Mo', country: 'FR' }, message: 'Bon voyage!' });
    const link = await encodeLinkPayload(creature, snapshotId);
    expect(link.payload.length).toBeLessThanOrEqual(LINK_TARGET_CHARS);
    expect(link.omittedEntries).toBe(0);
    const url = buildLink('https://example.github.io/linklife/#old', link.payload);
    expect(url.startsWith('https://example.github.io/linklife/#life=')).toBe(true);
    const decoded = await decodePayload(extractPayload(url));
    expect(decoded.creature).toEqual(creature);
    expect(decoded.snapshotId).toBe(snapshotId);
  });

  it('trims the journey to stay within the size budget, keeping the birth', async () => {
    const c = withLongJourney(grownTo(3, 4));
    const link = await encodeLinkPayload(c, '');
    expect(link.payload.length).toBeLessThanOrEqual(LINK_TARGET_CHARS);
    expect(link.shareable).toBe(true);
    const decoded = await decodePayload(link.payload);
    expect(decoded.creature.journey[0]).toEqual(c.journey[0]);
    expect(decoded.creature.journey.at(-1)).toEqual(c.journey.at(-1));
    expect(decoded.creature.journeyTotal).toBe(c.journeyTotal);
    expect(link.omittedEntries).toBeGreaterThan(0);
  });

  it('extracts payloads from various inputs', () => {
    expect(extractPayload('https://x.io/a/#life=AbC_-')).toBe('AbC_-');
    expect(extractPayload('  #foo=1&life=xyz ')).toBe('xyz');
    expect(extractPayload('AbCd')).toBe('AbCd');
    expect(payloadFromHash('#life=abc')).toBe('abc');
    expect(payloadFromHash('#other')).toBeNull();
    expect(() => extractPayload('https://x.io/#nothing')).toThrow(CodecError);
    expect(() => extractPayload('')).toThrow(CodecError);
  });

  it('never throws anything but CodecError for invalid links', async () => {
    const inputs = ['', 'a', '!!!!', 'AAAA', 'A'.repeat(LINK_INPUT_MAX_CHARS + 1), '_'.repeat(64), 'AgEAAA', 'AQA', '<script>alert(1)</script>'];
    for (let i = 0; i < 200; i++) {
      let s = '';
      for (let k = 0; k < (i % 60) + 1; k++) s += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[(i * 31 + k * 17) % 64];
      inputs.push(s);
    }
    for (const input of inputs) {
      const result = await code(decodePayload(input));
      expect(result).not.toMatch(/^other/);
      expect(result).not.toBe('ok');
    }
  });

  it('detects bit flips in real payloads', async () => {
    const payload = (await encodeLinkPayload(grownTo(3, 6), '')).payload;
    let rejected = 0;
    for (let i = 0; i < payload.length; i += 7) {
      const ch = payload[i] === 'A' ? 'B' : 'A';
      const r = await code(decodePayload(payload.slice(0, i) + ch + payload.slice(i + 1)));
      expect(r).not.toMatch(/^other/);
      if (r !== 'ok') rejected++;
    }
    expect(rejected).toBeGreaterThan(0);
  });
});
