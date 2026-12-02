/**
 * LINKLIFE binary format (see PROTOCOL.md).
 *
 *   byte 0     format version
 *   byte 1     flags (bit 0: body is deflate-raw compressed)
 *   byte 2..   body
 *
 * The body ends with a CRC-32 of everything before it (inside the body).
 */
import { ALLELE_COUNT } from '../core/genetics';
import { ALLELE_COUNT_V2 } from '../core/genesis/genome';
import { bytesToHex, hexToBytes } from '../core/ids';
import { LIMITS } from '../core/limits';
import { ACTIONS, JOURNEY_EVENTS, type AncestorRef, type Counters, type Creature, type JourneyEntry, type MutationRecord, type Stage } from '../core/types';
import { rendererFor } from '../core/version';
import { ByteReader, ByteWriter } from './bytes';
import { deflateRaw, inflateRaw, compressionSupported } from './compress';
import { crc32 } from './crc32';
import { CodecError } from './errors';
import { validateCreature } from './validate';

/** Current format version written by this implementation. */
export const FORMAT_VERSION = 3;
/** Oldest version this implementation can still read (and migrate). */
export const MIN_FORMAT_VERSION = 1;
export const FLAG_DEFLATE = 1;
/** Decompressed bodies larger than this are rejected. */
export const MAX_BODY_BYTES = 64 * 1024;

const ZERO_ID = '0000000000000000';

export interface Decoded {
  creature: Creature;
  /** '' when the payload is not a shared snapshot. */
  snapshotId: string;
  /** Format version found in the data (before migration). */
  version: number;
  rendererVersion: number;
}

function writeId(w: ByteWriter, id: string): void {
  w.bytes(hexToBytes(id || ZERO_ID));
}

function readId(r: ByteReader): string {
  return bytesToHex(r.bytes(8));
}

function writeCounters(w: ByteWriter, c: Counters): void {
  for (const a of ACTIONS) w.varint(c[a]);
}

function readCounters(r: ByteReader): Counters {
  const out = {} as Counters;
  for (const a of ACTIONS) out[a] = r.varint(LIMITS.COUNTER_MAX);
  return out;
}

const STR_BYTES = (chars: number): number => chars * 4;

/** Serialises the body (uncompressed, with trailing CRC). */
/**
 * Smallest format version able to represent the creature. Legacy creatures stay
 * on v2 so that apps older than v1.1 can still open their links.
 */
export function minimalVersion(creature: Creature): number {
  return creature.genome.version === 1 && creature.birthRarity < 0 && creature.evolutionPath < 0 ? 2 : 3;
}

export function serializeBody(creature: Creature, snapshotId: string, version: number = minimalVersion(creature)): Uint8Array {
  if (version < MIN_FORMAT_VERSION || version > FORMAT_VERSION) throw new CodecError('unsupported-version');
  if (version < 3 && minimalVersion(creature) === 3) throw new CodecError('unsupported-version', 'creature needs a newer format');
  const c = creature;
  const w = new ByteWriter();
  w.u8(rendererFor(c.genome.version));
  writeId(w, snapshotId);
  w.str(c.name);
  w.u32(c.genome.seed >>> 0);
  w.u8(c.genome.alleles.length);
  for (const a of c.genome.alleles) w.u8(a);
  w.u8(c.stage);
  w.varint(c.bornAt).varint(c.hatchedAt).varint(c.updatedAt).varint(c.ageMinutes);
  for (const k of ['health', 'hunger', 'happiness', 'energy'] as const) w.u16(Math.round(c.stats[k] * 100));
  w.varint(c.xp);
  w.u8(c.sleeping ? 1 : 0);
  writeCounters(w, c.counters);
  if (version >= 2) writeCounters(w, c.periodCounters);
  w.varint(c.eventCounter);
  w.u8(c.aspects.length);
  for (const a of c.aspects) w.u8(a);
  w.u8(c.mutations.length);
  for (const m of c.mutations) w.u8(m.id).u8(m.stage).varint(m.at);
  const l = c.lineage;
  writeId(w, l.lineageId);
  writeId(w, l.branchId);
  writeId(w, l.parentSnapshotId);
  w.varint(l.branchDepth).varint(l.generation).varint(l.journeyCount);
  if (version >= 2) {
    w.u8(l.ancestors.length);
    for (const a of l.ancestors) {
      w.u8(a.slot);
      writeId(w, a.lineageId);
      w.str(a.name);
      w.u8(a.family);
      w.varint(a.generation);
    }
  }
  w.varint(c.journeyTotal);
  w.u8(c.journey.length);
  for (const e of c.journey) {
    w.varint(e.at);
    w.u8(JOURNEY_EVENTS.indexOf(e.event));
    w.u8(e.stage);
    w.str(e.nickname);
    w.str(e.country);
    if (version >= 2) w.str(e.message);
  }
  if (version >= 3) {
    // Genesis extension: genome version, birth rarity + 1, evolution path + 1 (0 = none).
    w.u8(c.genome.version).u8(c.birthRarity + 1).u8(c.evolutionPath + 1);
  }
  const body = w.finish();
  return new ByteWriter().bytes(body).u32(crc32(body)).finish();
}

/** Parses an uncompressed body. Throws CodecError on any problem. */
export function parseBody(body: Uint8Array, version: number): Decoded {
  if (version < MIN_FORMAT_VERSION || version > FORMAT_VERSION) throw new CodecError('unsupported-version');
  if (body.length < 5) throw new CodecError('truncated');
  const content = body.subarray(0, body.length - 4);
  const stored = new ByteReader(body.subarray(body.length - 4)).u32();
  if (crc32(content) !== stored) throw new CodecError('bad-checksum');

  const r = new ByteReader(content);
  const rendererVersion = r.u8();
  const snapshotRaw = readId(r);
  const name = r.str(STR_BYTES(LIMITS.NAME_MAX));
  const seed = r.u32();
  const alleleCount = r.u8();
  if (alleleCount !== ALLELE_COUNT && !(version >= 3 && alleleCount === ALLELE_COUNT_V2)) throw new CodecError('invalid-data', 'allele count');
  const alleles = Array.from(r.bytes(alleleCount));
  const stage = r.u8();
  if (stage > 5) throw new CodecError('invalid-data', 'stage');
  const bornAt = r.varint(LIMITS.TIME_MAX);
  const hatchedAt = r.varint(LIMITS.TIME_MAX);
  const updatedAt = r.varint(LIMITS.TIME_MAX);
  const ageMinutes = r.varint(LIMITS.AGE_MINUTES_MAX);
  const stat = (): number => {
    const v = r.u16();
    if (v > 10000) throw new CodecError('invalid-data', 'stat');
    return v / 100;
  };
  const stats = { health: stat(), hunger: stat(), happiness: stat(), energy: stat() };
  const xp = r.varint(LIMITS.XP_MAX);
  const flags = r.u8();
  if (flags > 1) throw new CodecError('invalid-data', 'flags');
  const counters = readCounters(r);
  const periodCounters = version >= 2 ? readCounters(r) : { feed: 0, play: 0, sleep: 0, train: 0, pet: 0 };
  const eventCounter = r.varint(LIMITS.EVENT_COUNTER_MAX);
  const aspectCount = r.u8();
  if (aspectCount > LIMITS.ASPECTS_MAX) throw new CodecError('invalid-data', 'aspects');
  const aspects = Array.from(r.bytes(aspectCount));
  const mutationCount = r.u8();
  if (mutationCount > LIMITS.MUTATIONS_MAX) throw new CodecError('invalid-data', 'mutations');
  const mutations: MutationRecord[] = [];
  for (let i = 0; i < mutationCount; i++) {
    const id = r.u8();
    const mStage = r.u8();
    if (mStage > 5) throw new CodecError('invalid-data', 'mutation stage');
    mutations.push({ id, stage: mStage as Stage, at: r.varint(LIMITS.TIME_MAX) });
  }
  const lineageId = readId(r);
  const branchId = readId(r);
  const parentRaw = readId(r);
  const branchDepth = r.varint(LIMITS.BRANCH_DEPTH_MAX);
  const generation = r.varint(LIMITS.GENERATION_MAX);
  const journeyCount = r.varint(LIMITS.JOURNEY_COUNT_MAX);
  const ancestors: AncestorRef[] = [];
  if (version >= 2) {
    const count = r.u8();
    if (count > LIMITS.ANCESTORS_MAX) throw new CodecError('invalid-data', 'ancestors');
    for (let i = 0; i < count; i++) {
      ancestors.push({
        slot: r.u8(),
        lineageId: readId(r),
        name: r.str(STR_BYTES(LIMITS.NAME_MAX)),
        family: r.u8(),
        generation: r.varint(LIMITS.GENERATION_MAX),
      });
    }
  }
  const journeyTotal = r.varint(LIMITS.JOURNEY_COUNT_MAX);
  const journeyLength = r.u8();
  if (journeyLength > LIMITS.JOURNEY_MAX) throw new CodecError('invalid-data', 'journey');
  const journey: JourneyEntry[] = [];
  for (let i = 0; i < journeyLength; i++) {
    const at = r.varint(LIMITS.TIME_MAX);
    const event = JOURNEY_EVENTS[r.u8()];
    if (!event) throw new CodecError('invalid-data', 'journey event');
    const eStage = r.u8();
    if (eStage > 5) throw new CodecError('invalid-data', 'journey stage');
    journey.push({
      at,
      event,
      stage: eStage as Stage,
      nickname: r.str(STR_BYTES(LIMITS.NICKNAME_MAX)),
      country: r.str(2),
      message: version >= 2 ? r.str(STR_BYTES(LIMITS.MESSAGE_MAX)) : '',
    });
  }
  let genomeVersion: 1 | 2 = 1;
  let birthRarity = -1;
  let evolutionPath = -1;
  if (version >= 3) {
    const gv = r.u8();
    if (gv !== 1 && gv !== 2) throw new CodecError('invalid-data', 'genome version');
    genomeVersion = gv;
    birthRarity = r.u8() - 1;
    evolutionPath = r.u8() - 1;
  }
  if (alleleCount !== (genomeVersion === 2 ? ALLELE_COUNT_V2 : ALLELE_COUNT)) throw new CodecError('invalid-data', 'allele count for genome');
  if (r.remaining !== 0) throw new CodecError('invalid-data', 'trailing bytes');

  const creature: Creature = {
    name,
    genome: { version: genomeVersion, seed, alleles },
    stage: stage as Stage,
    bornAt,
    hatchedAt,
    updatedAt,
    ageMinutes,
    stats,
    xp,
    sleeping: flags === 1,
    counters,
    periodCounters,
    eventCounter,
    aspects,
    mutations,
    journey,
    journeyTotal,
    lineage: {
      lineageId,
      branchId,
      parentSnapshotId: parentRaw === ZERO_ID ? '' : parentRaw,
      branchDepth,
      generation,
      journeyCount,
      ancestors,
    },
    birthRarity,
    evolutionPath,
  };
  return { creature: validateCreature(creature), snapshotId: snapshotRaw === ZERO_ID ? '' : snapshotRaw, version, rendererVersion };
}

export interface PackOptions {
  /** Try deflate-raw and keep it when smaller (default true). */
  compress?: boolean;
  version?: number;
}

/** Full packed form: header + (optionally compressed) body. */
export async function pack(creature: Creature, snapshotId: string, options: PackOptions = {}): Promise<Uint8Array> {
  validateCreature(creature);
  const version = options.version ?? minimalVersion(creature);
  const body = serializeBody(creature, snapshotId, version);
  let flags = 0;
  let payload = body;
  if ((options.compress ?? true) && compressionSupported()) {
    const compressed = await deflateRaw(body);
    if (compressed.length < body.length) {
      payload = compressed;
      flags = FLAG_DEFLATE;
    }
  }
  return new ByteWriter().u8(version).u8(flags).bytes(payload).finish();
}

/** Synchronous variant without compression (used for local storage). */
export function packSync(creature: Creature, snapshotId = ''): Uint8Array {
  validateCreature(creature);
  return new ByteWriter().u8(minimalVersion(creature)).u8(0).bytes(serializeBody(creature, snapshotId)).finish();
}

function header(bytes: Uint8Array): { version: number; flags: number; body: Uint8Array } {
  if (bytes.length < 2) throw new CodecError('truncated');
  const version = bytes[0] as number;
  const flags = bytes[1] as number;
  if (version < MIN_FORMAT_VERSION || version > FORMAT_VERSION) throw new CodecError('unsupported-version', String(version));
  if ((flags & ~FLAG_DEFLATE) !== 0) throw new CodecError('invalid-data', 'unknown flags');
  return { version, flags, body: bytes.subarray(2) };
}

export async function unpack(bytes: Uint8Array): Promise<Decoded> {
  const { version, flags, body } = header(bytes);
  const raw = flags & FLAG_DEFLATE ? await inflateRaw(body, MAX_BODY_BYTES) : body;
  if (raw.length > MAX_BODY_BYTES) throw new CodecError('too-large');
  return parseBody(raw, version);
}

export function unpackSync(bytes: Uint8Array): Decoded {
  const { version, flags, body } = header(bytes);
  if (flags & FLAG_DEFLATE) throw new CodecError('invalid-data', 'compressed payload in sync path');
  if (body.length > MAX_BODY_BYTES) throw new CodecError('too-large');
  return parseBody(body, version);
}
