/**
 * Application state controller. Connects the pure core to storage and to
 * React (via useSyncExternalStore). Holds no game rules itself.
 */
import { useSyncExternalStore } from 'react';
import type { Decoded } from '../codec/binary';
import { CodecError, type CodecErrorCode } from '../codec/errors';
import type { ParsedFile } from '../codec/file';
import { decodePayload } from '../codec/link';
import { newlyUnlocked, type AchievementId } from '../core/achievements';
import { breed } from '../core/breeding';
import { createGenesisEgg, hatch } from '../core/creature';
import { EMPTY_CODEX, discover, isCodexState, sanitizeCodex, type CodexState } from '../core/codex';
import { isCountryCode } from '../core/countries';
import { randomSeed } from '../core/ids';
import { addJourneyEntry, makeEntry, type Signature } from '../core/journey';
import { LIMITS, nowSeconds, sanitizeText } from '../core/limits';
import { adoptSnapshot, prepareShare, relateArrival, type ArrivalRelation, type ShareSnapshot } from '../core/lineage';
import { advanceTime, performAction, type ActionResult, type GameEvent } from '../core/simulation';
import type { ActionId, AspectId, Creature, JourneyEventId, Stage } from '../core/types';
import { DEFAULT_LANGUAGE, isLanguage, type Language } from '../i18n';
import { Store, type StoredCreature } from '../storage/db';

export type MotionSetting = 'system' | 'reduced' | 'full';

export interface Settings {
  language: Language;
  nickname: string;
  country: string;
  motion: MotionSetting;
  /** Optional synthesised sound effects and habitat ambience (off by default). */
  sound: boolean;
}

export type Moment =
  | { id: number; kind: 'evolved'; creatureId: string; from: Stage; to: Stage; aspect: AspectId; mutationId: number | null }
  | { id: number; kind: 'mutated'; creatureId: string; mutationId: number };

export interface Toast {
  id: number;
  text: string;
  /** Translation key + vars, resolved by the UI. */
  key?: string;
  vars?: Record<string, string | number>;
  tone: 'info' | 'success' | 'error';
}

export type Arrival =
  | { status: 'loading' }
  | { status: 'error'; code: CodecErrorCode }
  | { status: 'ready'; decoded: Decoded; relation: ArrivalRelation };

export interface GameState {
  ready: boolean;
  persistent: boolean;
  corrupted: number;
  entries: StoredCreature[];
  activeId: string | null;
  settings: Settings;
  achievements: Record<string, number>;
  moments: Moment[];
  toasts: Toast[];
  arrival: Arrival | null;
  /** Set when a creature caught up on time passed while the app was closed. */
  awayNotice: string | null;
  codex: CodexState;
}

const DEFAULT_SETTINGS: Settings = { language: DEFAULT_LANGUAGE, nickname: '', country: '', motion: 'system', sound: false };

function isSettings(v: unknown): v is Partial<Settings> {
  return typeof v === 'object' && v !== null;
}
const isString = (v: unknown): v is string => typeof v === 'string';
const isRecord = (v: unknown): v is Record<string, number> =>
  typeof v === 'object' && v !== null && Object.values(v).every((x) => typeof x === 'number');

function cleanSettings(raw: Partial<Settings> | undefined): Settings {
  const r = raw ?? {};
  return {
    language: isLanguage(r.language) ? r.language : DEFAULT_SETTINGS.language,
    nickname: sanitizeText(r.nickname, LIMITS.NICKNAME_MAX),
    country: isCountryCode(r.country) ? r.country : '',
    motion: r.motion === 'reduced' || r.motion === 'full' ? r.motion : 'system',
    sound: r.sound === true,
  };
}

let nextId = 1;

export class Game {
  private state: GameState = {
    ready: false,
    persistent: true,
    corrupted: 0,
    entries: [],
    activeId: null,
    settings: DEFAULT_SETTINGS,
    achievements: {},
    moments: [],
    toasts: [],
    arrival: null,
    awayNotice: null,
    codex: EMPTY_CODEX,
  };
  private listeners = new Set<() => void>();
  private store: Store | null = null;
  private lastSavedMinute = new Map<string, number>();

  constructor(private readonly clock: () => number = nowSeconds) {}

  /* ---------------- subscription ---------------- */

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getState = (): GameState => this.state;

  private set(patch: Partial<GameState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  /* ---------------- helpers ---------------- */

  get signature(): Signature {
    return { nickname: this.state.settings.nickname, country: this.state.settings.country };
  }

  get active(): StoredCreature | null {
    return this.state.entries.find((e) => e.id === this.state.activeId) ?? null;
  }

  entry(id: string): StoredCreature | null {
    return this.state.entries.find((e) => e.id === id) ?? null;
  }

  toast(tone: Toast['tone'], key: string, vars?: Record<string, string | number>): void {
    const toast: Toast = { id: nextId++, text: '', key, vars, tone };
    this.set({ toasts: [...this.state.toasts, toast].slice(-2) });
    setTimeout(() => this.dismissToast(toast.id), tone === 'error' ? 7000 : 4500);
  }

  dismissToast(id: number): void {
    this.set({ toasts: this.state.toasts.filter((t) => t.id !== id) });
  }

  dismissMoment(id: number): void {
    this.set({ moments: this.state.moments.filter((m) => m.id !== id) });
  }

  dismissAwayNotice(): void {
    this.set({ awayNotice: null });
  }

  private async persist(entry: StoredCreature): Promise<void> {
    if (!this.store) return;
    try {
      await this.store.save(entry.creature, entry.favorite, entry.addedAt);
      this.lastSavedMinute.set(entry.id, Math.floor(entry.creature.updatedAt / 60));
    } catch {
      this.toast('error', 'error.storage');
    }
  }

  private async persistMeta(key: string, value: unknown): Promise<void> {
    try {
      await this.store?.setMeta(key, value);
    } catch {
      this.toast('error', 'error.storage');
    }
  }

  /** Replaces (or inserts) a creature in state and storage. */
  private upsert(creature: Creature, opts: { favorite?: boolean; addedAt?: number; save?: boolean } = {}): StoredCreature {
    const id = creature.lineage.branchId;
    const existing = this.entry(id);
    const entry: StoredCreature = {
      id,
      creature,
      favorite: opts.favorite ?? existing?.favorite ?? false,
      addedAt: opts.addedAt ?? existing?.addedAt ?? Date.now(),
    };
    const entries = existing ? this.state.entries.map((e) => (e.id === id ? entry : e)) : [...this.state.entries, entry];
    this.set({ entries });
    if (opts.save !== false) void this.persist(entry);
    return entry;
  }

  private momentsFrom(creatureId: string, events: GameEvent[]): Moment[] {
    const out: Moment[] = [];
    for (const e of events) {
      if (e.type === 'evolved') {
        out.push({ id: nextId++, kind: 'evolved', creatureId, from: e.from, to: e.to, aspect: e.aspect, mutationId: null });
      } else if (e.type === 'mutated') {
        const last = out.at(-1);
        if (last && last.kind === 'evolved' && last.mutationId === null) last.mutationId = e.mutationId;
        else out.push({ id: nextId++, kind: 'mutated', creatureId, mutationId: e.mutationId });
      }
    }
    return out;
  }

  private pushMoments(creatureId: string, events: GameEvent[]): void {
    const moments = this.momentsFrom(creatureId, events);
    if (moments.length > 0) this.set({ moments: [...this.state.moments, ...moments] });
  }

  private updateCodex(): void {
    const codex = discover(this.state.codex, this.state.entries.map((e) => e.creature), this.clock());
    if (codex === this.state.codex) return;
    this.set({ codex });
    void this.persistMeta('codex', codex);
  }

  private checkAchievements(events: { bred?: boolean; adopted?: boolean } = {}): void {
    this.updateCodex();
    const ids: AchievementId[] = newlyUnlocked({ creatures: this.state.entries.map((e) => e.creature), events }, this.state.achievements);
    if (ids.length === 0) return;
    const now = this.clock();
    const achievements = { ...this.state.achievements };
    for (const id of ids) achievements[id] = now;
    this.set({ achievements });
    void this.persistMeta('achievements', achievements);
    // One toast per unlock burst, so several achievements never bury the controls.
    this.toast('success', 'achievements.toast', { achievement: ids.join(',') });
  }

  /* ---------------- lifecycle ---------------- */

  async init(store?: Store): Promise<void> {
    this.store = store ?? (await Store.open());
    const [{ creatures, corrupted }, settings, achievements, activeId, codex] = await Promise.all([
      this.store.load(),
      this.store.getMeta('settings', isSettings),
      this.store.getMeta('achievements', isRecord),
      this.store.getMeta('activeId', isString),
      this.store.getMeta('codex', isCodexState),
    ]);
    const now = this.clock();
    let awayNotice: string | null = null;
    const moments: Moment[] = [];
    const entries = creatures.map((e) => {
      const before = e.creature;
      const { creature, events } = advanceTime(before, now, cleanSettings(settings));
      if (e.id === activeId && creature.stage > 0 && creature.ageMinutes - before.ageMinutes >= 60) awayNotice = creature.name;
      moments.push(...this.momentsFrom(e.id, events));
      return { ...e, creature };
    });
    entries.sort((a, b) => a.addedAt - b.addedAt);
    this.set({
      ready: true,
      persistent: this.store.persistent,
      corrupted,
      entries,
      settings: cleanSettings(settings),
      achievements: achievements ?? {},
      activeId: activeId && entries.some((e) => e.id === activeId) ? activeId : (entries.at(-1)?.id ?? null),
      moments,
      awayNotice,
      codex: sanitizeCodex(codex),
    });
    for (const e of entries) void this.persist(e);
    if (entries.length === 0) this.newEgg();
    this.checkAchievements();
  }

  /** Advances the active creature to now. Called on a timer while visible. */
  tick(): void {
    const active = this.active;
    if (!active) return;
    const { creature, events } = advanceTime(active.creature, this.clock(), this.signature);
    if (creature === active.creature) return;
    const minute = Math.floor(creature.updatedAt / 60);
    const save = events.length > 0 || (this.lastSavedMinute.get(active.id) ?? 0) !== minute;
    this.upsert(creature, { save });
    this.pushMoments(active.id, events);
    if (events.some((e) => e.type === 'woke')) this.toast('info', 'evo.awake', { name: creature.name });
    if (events.length) this.checkAchievements();
  }

  /** Persists the active creature immediately (e.g. when the page is hidden). */
  flush(): void {
    const active = this.active;
    if (active) void this.persist(active);
  }

  /* ---------------- creature actions ---------------- */

  newEgg(): StoredCreature {
    const entry = this.upsert(createGenesisEgg(this.clock(), this.signature));
    this.select(entry.id);
    return entry;
  }

  select(id: string): void {
    if (!this.entry(id)) return;
    this.set({ activeId: id, awayNotice: null });
    void this.persistMeta('activeId', id);
    this.tick();
  }

  hatchActive(name: string): Creature | null {
    const active = this.active;
    if (!active || active.creature.stage !== 0) return null;
    const born = hatch(active.creature, name, this.clock(), this.signature);
    this.upsert(born);
    this.checkAchievements();
    return born;
  }

  act(action: ActionId): ActionResult | null {
    const active = this.active;
    if (!active) return null;
    const result = performAction(active.creature, action, this.clock(), this.signature);
    this.upsert(result.creature);
    this.pushMoments(active.id, result.events);
    this.checkAchievements();
    return result;
  }

  toggleFavorite(id: string): void {
    const e = this.entry(id);
    if (e) this.upsert(e.creature, { favorite: !e.favorite });
  }

  async remove(id: string): Promise<void> {
    const e = this.entry(id);
    if (!e) return;
    const entries = this.state.entries.filter((x) => x.id !== id);
    let activeId = this.state.activeId;
    if (activeId === id) activeId = entries.at(-1)?.id ?? null;
    this.set({ entries, activeId });
    try {
      await this.store?.remove(id);
    } catch {
      this.toast('error', 'error.storage');
    }
    if (activeId) void this.persistMeta('activeId', activeId);
    this.toast('info', 'delete.done', { name: e.creature.name || '—' });
    if (entries.length === 0) this.newEgg();
  }

  addNote(message: string, event: JourneyEventId = 'note'): void {
    const active = this.active;
    if (!active) return;
    const c = active.creature;
    this.upsert(addJourneyEntry(c, makeEntry(event, c, this.clock(), this.signature, message)));
    this.checkAchievements();
  }

  /** Records the handoff in the local timeline and returns the snapshot to encode. */
  share(note: { signature: Signature; message: string; event: 'handoff' | 'milestone' | 'companion' | 'note' }): ShareSnapshot | null {
    const active = this.active;
    if (!active) return null;
    const stepped = advanceTime(active.creature, this.clock(), this.signature).creature;
    const snapshot = prepareShare(stepped, this.clock(), note);
    this.upsert(snapshot.creature);
    this.checkAchievements();
    return snapshot;
  }

  /* ---------------- arrivals (links & files) ---------------- */

  async openPayload(payload: string): Promise<void> {
    this.set({ arrival: { status: 'loading' } });
    try {
      const decoded = await decodePayload(payload);
      this.showDecoded(decoded);
    } catch (e) {
      this.set({ arrival: { status: 'error', code: e instanceof CodecError ? e.code : 'invalid-data' } });
    }
  }

  showDecoded(decoded: Decoded): void {
    const relation = relateArrival(decoded.creature, decoded.snapshotId, this.state.entries.map((e) => e.creature));
    this.set({ arrival: { status: 'ready', decoded, relation } });
  }

  showArrivalError(code: CodecErrorCode): void {
    this.set({ arrival: { status: 'error', code } });
  }

  dismissArrival(): void {
    this.set({ arrival: null });
  }

  /** Adopts the arrived creature as a new branch. Never overwrites anything. */
  adoptArrival(): StoredCreature | null {
    const arrival = this.state.arrival;
    if (!arrival || arrival.status !== 'ready') return null;
    const { creature, snapshotId } = arrival.decoded;
    const stepped = advanceTime(creature, this.clock(), this.signature).creature;
    const adopted = adoptSnapshot(stepped, snapshotId);
    const entry = this.upsert(adopted, { addedAt: Date.now(), favorite: false });
    this.set({ arrival: null });
    this.select(entry.id);
    this.checkAchievements({ adopted: true });
    return entry;
  }

  /* ---------------- breeding ---------------- */

  breedWith(partner: Creature): StoredCreature | null {
    const active = this.active;
    if (!active) return null;
    const now = this.clock();
    const { egg } = breed(active.creature, partner, randomSeed(), now, this.signature);
    const parents = [active.creature, partner];
    for (const p of parents) {
      const local = this.entry(p.lineage.branchId);
      if (local) {
        const msg = parents.filter((x) => x !== p).map((x) => x.name).join('');
        this.upsert(addJourneyEntry(local.creature, makeEntry('offspring', local.creature, now, this.signature, msg)));
      }
    }
    const entry = this.upsert(egg);
    this.checkAchievements({ bred: true });
    return entry;
  }

  /* ---------------- backup ---------------- */

  async restore(parsed: Extract<ParsedFile, { kind: 'backup' }>, overwrite: boolean): Promise<number> {
    let count = 0;
    const toSave: StoredCreature[] = [];
    for (const { decoded, favorite } of parsed.creatures) {
      const id = decoded.creature.lineage.branchId;
      if (this.entry(id) && !overwrite) continue;
      toSave.push({ id, creature: decoded.creature, favorite, addedAt: Date.now() + count });
      count++;
    }
    const byId = new Map(this.state.entries.map((e) => [e.id, e]));
    for (const e of toSave) byId.set(e.id, e);
    const achievements = { ...parsed.achievements, ...this.state.achievements };
    const seen = { ...parsed.codex.seen, ...this.state.codex.seen };
    this.set({ entries: [...byId.values()], achievements, codex: { seen } });
    void this.persistMeta('codex', { seen });
    try {
      await this.store?.saveMany(toSave);
    } catch {
      this.toast('error', 'error.storage');
    }
    void this.persistMeta('achievements', achievements);
    if (parsed.activeId && byId.has(parsed.activeId) && overwrite) this.select(parsed.activeId);
    this.checkAchievements();
    return count;
  }

  /* ---------------- settings ---------------- */

  updateSettings(patch: Partial<Settings>): void {
    const settings = cleanSettings({ ...this.state.settings, ...patch });
    this.set({ settings });
    void this.persistMeta('settings', settings);
  }
}

export function useGameState(game: Game): GameState {
  return useSyncExternalStore(game.subscribe, game.getState, game.getState);
}
