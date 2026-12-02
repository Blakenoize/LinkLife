/**
 * The link system: a whole creature inside a URL fragment.
 *
 *   https://example.github.io/linklife/#life=<base64url(pack(creature))>
 *
 * The fragment never reaches any server — browsers do not send it.
 */
import { trimJourney } from '../core/journey';
import type { Creature } from '../core/types';
import { decodeBase64Url, encodeBase64Url } from './base64url';
import { pack, unpack, type Decoded } from './binary';
import { CodecError } from './errors';

export const LINK_PARAM = 'life';
/** Payload length we aim for: comfortably shareable in chats and QR codes. */
export const LINK_TARGET_CHARS = 1500;
/** Hard ceiling for links we generate. Above this, offer a .linklife file. */
export const LINK_MAX_CHARS = 4000;
/** Hard ceiling for links we accept (defence against oversized input). */
export const LINK_INPUT_MAX_CHARS = 12000;
/** Journey sizes tried, largest first, when a link exceeds the target. */
const JOURNEY_STEPS = [32, 24, 16, 12, 8, 6, 4, 3, 2] as const;

export interface EncodedLink {
  payload: string;
  /** Journey entries left out of the link (oldest after the birth entry). */
  omittedEntries: number;
  /** Payload is within LINK_MAX_CHARS. */
  shareable: boolean;
}

export async function encodePayload(creature: Creature, snapshotId: string): Promise<string> {
  return encodeBase64Url(await pack(creature, snapshotId));
}

/**
 * Encodes a creature for a link, trimming the oldest journey entries when the
 * link would be longer than LINK_TARGET_CHARS. The full journey always stays
 * in local storage and in .linklife files.
 */
export async function encodeLinkPayload(creature: Creature, snapshotId: string): Promise<EncodedLink> {
  let best = await encodePayload(creature, snapshotId);
  let omitted = 0;
  if (best.length > LINK_TARGET_CHARS) {
    for (const size of JOURNEY_STEPS) {
      if (size >= creature.journey.length) continue;
      const journey = trimJourney(creature.journey, size);
      best = await encodePayload({ ...creature, journey }, snapshotId);
      omitted = creature.journey.length - journey.length;
      if (best.length <= LINK_TARGET_CHARS) break;
    }
  }
  return { payload: best, omittedEntries: omitted, shareable: best.length <= LINK_MAX_CHARS };
}

export function buildLink(baseUrl: string, payload: string): string {
  const base = baseUrl.split('#')[0] ?? baseUrl;
  return `${base}#${LINK_PARAM}=${payload}`;
}

/**
 * Extracts a payload from user input: a full URL, a bare fragment
 * ("#life=…" / "life=…") or the raw payload.
 */
export function extractPayload(input: string): string {
  if (typeof input !== 'string') throw new CodecError('empty');
  if (input.length > LINK_INPUT_MAX_CHARS + 2048) throw new CodecError('too-large');
  const text = input.trim();
  if (!text) throw new CodecError('empty');
  const hashIndex = text.indexOf('#');
  const fragment = hashIndex >= 0 ? text.slice(hashIndex + 1) : text;
  const params = fragment.split('&');
  for (const p of params) {
    if (p.startsWith(`${LINK_PARAM}=`)) return checkPayload(p.slice(LINK_PARAM.length + 1));
  }
  if (hashIndex >= 0 || /^[a-z]+:\/\//i.test(text)) throw new CodecError('not-linklife');
  return checkPayload(fragment);
}

function checkPayload(payload: string): string {
  if (!payload) throw new CodecError('empty');
  if (payload.length > LINK_INPUT_MAX_CHARS) throw new CodecError('too-large');
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) throw new CodecError('bad-encoding');
  return payload;
}

/** Decodes a payload string. Never throws anything but CodecError. */
export async function decodePayload(payload: string): Promise<Decoded> {
  try {
    const clean = checkPayload(payload);
    const bytes = decodeBase64Url(clean, Math.ceil((LINK_INPUT_MAX_CHARS * 3) / 4));
    return await unpack(bytes);
  } catch (e) {
    if (e instanceof CodecError) throw e;
    throw new CodecError('invalid-data');
  }
}

/** Reads `#life=…` from a location hash, or null when absent. */
export function payloadFromHash(hash: string): string | null {
  const fragment = hash.startsWith('#') ? hash.slice(1) : hash;
  for (const p of fragment.split('&')) {
    if (p.startsWith(`${LINK_PARAM}=`)) return p.slice(LINK_PARAM.length + 1);
  }
  return null;
}
