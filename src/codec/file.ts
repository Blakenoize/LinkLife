/**
 * .linklife files — JSON envelopes around the same binary payload used in
 * links, but without journey trimming. Backups hold many creatures.
 */
import { isCountryCode } from '../core/countries';
import { LIMITS, sanitizeText } from '../core/limits';
import type { Creature } from '../core/types';
import { EMPTY_CODEX, sanitizeCodex, type CodexState } from '../core/codex';
import { encodeBase64Url } from './base64url';
import { pack, type Decoded } from './binary';
import { CodecError } from './errors';
import { decodePayload } from './link';

export const FILE_EXTENSION = '.linklife';
export const FILE_MIME = 'application/x-linklife+json';
export const FILE_FORMAT = 'linklife';
export const FILE_VERSION = 1;
export const MAX_CREATURE_FILE_BYTES = 256 * 1024;
export const MAX_BACKUP_FILE_BYTES = 16 * 1024 * 1024;
export const MAX_BACKUP_CREATURES = 2000;

export interface CreatureFile {
  format: typeof FILE_FORMAT;
  kind: 'creature';
  version: number;
  exportedAt: string;
  payload: string;
}

export interface BackupSettings {
  language?: string;
  nickname?: string;
  country?: string;
}

export interface BackupEntry {
  payload: string;
  favorite: boolean;
}

export interface BackupFile {
  format: typeof FILE_FORMAT;
  kind: 'backup';
  version: number;
  exportedAt: string;
  activeId: string | null;
  creatures: BackupEntry[];
  achievements: Record<string, number>;
  settings: BackupSettings;
  /** v1.1+: local Discovery Codex (optional; ignored by older versions). */
  codex?: CodexState;
}

export async function exportCreatureFile(creature: Creature, snapshotId: string, now = new Date()): Promise<string> {
  const file: CreatureFile = {
    format: FILE_FORMAT,
    kind: 'creature',
    version: FILE_VERSION,
    exportedAt: now.toISOString(),
    payload: encodeBase64Url(await pack(creature, snapshotId)),
  };
  return JSON.stringify(file, null, 2);
}

export async function exportBackupFile(
  entries: ReadonlyArray<{ creature: Creature; favorite: boolean }>,
  extra: { activeId: string | null; achievements: Record<string, number>; settings: BackupSettings; codex?: CodexState },
  now = new Date(),
): Promise<string> {
  const creatures: BackupEntry[] = [];
  for (const e of entries) creatures.push({ payload: encodeBase64Url(await pack(e.creature, '')), favorite: e.favorite });
  const file: BackupFile = {
    format: FILE_FORMAT,
    kind: 'backup',
    version: FILE_VERSION,
    exportedAt: now.toISOString(),
    activeId: extra.activeId,
    creatures,
    achievements: extra.achievements,
    settings: extra.settings,
    ...(extra.codex ? { codex: extra.codex } : {}),
  };
  return JSON.stringify(file);
}

function parseJson(text: string, maxBytes: number): unknown {
  if (typeof text !== 'string' || text.length === 0) throw new CodecError('empty');
  if (text.length > maxBytes) throw new CodecError('too-large');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new CodecError('not-linklife');
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export type ParsedFile =
  | { kind: 'creature'; decoded: Decoded }
  | {
      kind: 'backup';
      creatures: Array<{ decoded: Decoded; favorite: boolean }>;
      /** Entries that failed to decode (skipped, never half-loaded). */
      rejected: number;
      activeId: string | null;
      achievements: Record<string, number>;
      settings: BackupSettings;
      /** Unix seconds from the file, or null when missing/invalid. */
      exportedAt: number | null;
      codex: CodexState;
    };

/** Parses either kind of .linklife file. All content is treated as untrusted. */
export async function parseLinklifeFile(text: string): Promise<ParsedFile> {
  const data = parseJson(text, MAX_BACKUP_FILE_BYTES);
  if (!isRecord(data) || data.format !== FILE_FORMAT) throw new CodecError('not-linklife');
  if (typeof data.version !== 'number' || data.version < 1 || data.version > FILE_VERSION) throw new CodecError('unsupported-version');
  if (data.kind === 'creature') {
    if (text.length > MAX_CREATURE_FILE_BYTES) throw new CodecError('too-large');
    if (typeof data.payload !== 'string') throw new CodecError('invalid-data');
    return { kind: 'creature', decoded: await decodePayload(data.payload) };
  }
  if (data.kind === 'backup') {
    if (!Array.isArray(data.creatures)) throw new CodecError('invalid-data');
    if (data.creatures.length > MAX_BACKUP_CREATURES) throw new CodecError('too-large');
    const creatures: Array<{ decoded: Decoded; favorite: boolean }> = [];
    let rejected = 0;
    for (const entry of data.creatures as unknown[]) {
      if (!isRecord(entry) || typeof entry.payload !== 'string') {
        rejected++;
        continue;
      }
      try {
        creatures.push({ decoded: await decodePayload(entry.payload), favorite: entry.favorite === true });
      } catch {
        rejected++;
      }
    }
    const achievements: Record<string, number> = {};
    if (isRecord(data.achievements)) {
      for (const [k, v] of Object.entries(data.achievements)) {
        if (/^[a-z-]{1,40}$/.test(k) && typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= LIMITS.TIME_MAX) achievements[k] = v;
      }
    }
    const s = isRecord(data.settings) ? data.settings : {};
    const settings: BackupSettings = {
      language: typeof s.language === 'string' && /^[a-z]{2}$/.test(s.language) ? s.language : undefined,
      nickname: sanitizeText(s.nickname, LIMITS.NICKNAME_MAX),
      country: isCountryCode(s.country) ? s.country : '',
    };
    const activeId = typeof data.activeId === 'string' && /^[0-9a-f]{16}$/.test(data.activeId) ? data.activeId : null;
    const parsedDate = typeof data.exportedAt === 'string' && data.exportedAt.length < 40 ? Date.parse(data.exportedAt) : NaN;
    const exportedAt = Number.isFinite(parsedDate) ? Math.floor(parsedDate / 1000) : null;
    const codex = data.codex === undefined ? EMPTY_CODEX : sanitizeCodex(data.codex);
    return { kind: 'backup', creatures, rejected, activeId, achievements, settings, exportedAt, codex };
  }
  throw new CodecError('not-linklife');
}
