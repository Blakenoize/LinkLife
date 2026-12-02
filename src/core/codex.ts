/**
 * Discovery Codex: what *this device* has discovered. Entries unlock only
 * from creatures that were hatched, adopted, bred or restored here. Nothing is
 * global and nothing is invented.
 */
import { BODY_SHAPES_V2, EVOLUTION_PATHS, GENESIS_FAMILIES } from './genesis/catalog';
import { expressGenesis } from './genesis/genome';
import { MUTATIONS } from './mutation';
import { PERSONALITY_IDS } from './personality';
import { traitsOf } from './traits';
import type { Creature } from './types';

export interface CodexState {
  /** Entry key → unix seconds of first discovery. */
  seen: Record<string, number>;
}

export const EMPTY_CODEX: CodexState = { seen: {} };

/** All codex keys, grouped. */
export const CODEX_KEYS = {
  families: GENESIS_FAMILIES.map((f) => `family:${f}`),
  species: BODY_SHAPES_V2.map((b) => `species:${b.id}`),
  evolutions: GENESIS_FAMILIES.flatMap((f) => EVOLUTION_PATHS[f].map((p) => `path:${f}:${p}`)),
  mutations: MUTATIONS.map((m) => `mutation:${m.key}`),
  personalities: PERSONALITY_IDS.map((p) => `personality:${p}`),
  rarities: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'].map((r) => `birth:${r}`),
} as const;

const BIRTH = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'origin'];

/** Codex keys revealed by one creature (eggs reveal nothing). */
export function keysOf(c: Creature): string[] {
  if (c.stage === 0) return [];
  const t = traitsOf(c.genome);
  const out = [`family:${t.family}`, `personality:${t.personality}`];
  if (c.genome.version === 2) {
    const g = expressGenesis(c.genome);
    out.push(`species:${g.body}`);
    if (c.evolutionPath >= 0) out.push(`path:${g.family}:${EVOLUTION_PATHS[g.family][c.evolutionPath]}`);
  }
  if (c.birthRarity >= 0) out.push(`birth:${BIRTH[c.birthRarity]}`);
  for (const m of c.mutations) {
    const def = MUTATIONS[m.id];
    if (def && c.stage >= m.stage) out.push(`mutation:${def.key}`);
  }
  return out;
}

/** Returns a new state if anything new was discovered, otherwise the same object. */
export function discover(state: CodexState, creatures: readonly Creature[], now: number): CodexState {
  let next: Record<string, number> | null = null;
  for (const c of creatures) {
    for (const k of keysOf(c)) {
      if (state.seen[k] === undefined && (next === null || next[k] === undefined)) {
        next ??= { ...state.seen };
        next[k] = now;
      }
    }
  }
  return next ? { seen: next } : state;
}

export function progress(state: CodexState, group: keyof typeof CODEX_KEYS): { found: number; total: number } {
  const keys = CODEX_KEYS[group];
  return { found: keys.filter((k) => state.seen[k] !== undefined).length, total: keys.length };
}

export function isCodexState(v: unknown): v is CodexState {
  if (typeof v !== 'object' || v === null) return false;
  const seen = (v as { seen?: unknown }).seen;
  return typeof seen === 'object' && seen !== null && Object.values(seen).every((x) => typeof x === 'number');
}

const ALL_KEYS = new Set(Object.values(CODEX_KEYS).flat());

/** Drops unknown keys and invalid timestamps (for imported backups). */
export function sanitizeCodex(v: unknown): CodexState {
  if (!isCodexState(v)) return EMPTY_CODEX;
  const seen: Record<string, number> = {};
  for (const [k, t] of Object.entries(v.seen)) if (ALL_KEYS.has(k) && Number.isInteger(t) && t >= 0 && t <= 0xffffffff) seen[k] = t;
  return { seen };
}
