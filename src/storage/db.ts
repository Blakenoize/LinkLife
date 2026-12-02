/**
 * Local persistence (IndexedDB). Creatures are stored as the same validated
 * binary payload used for links, so every load goes through the codec's
 * validation and corrupted records can never crash the app.
 */
import { decodeBase64Url, encodeBase64Url } from '../codec/base64url';
import { MAX_BODY_BYTES, packSync, unpackSync } from '../codec/binary';
import type { Creature } from '../core/types';

export interface StoredCreature {
  id: string;
  creature: Creature;
  favorite: boolean;
  /** Unix ms when added to this device. */
  addedAt: number;
}

interface CreatureRecord {
  id: string;
  lineageId: string;
  payload: string;
  favorite: boolean;
  addedAt: number;
}

interface MetaRecord {
  key: string;
  value: unknown;
}

export interface LoadResult {
  creatures: StoredCreature[];
  /** Records that failed validation and were skipped (left untouched). */
  corrupted: number;
}

export interface Backend {
  getAll(): Promise<CreatureRecord[]>;
  put(record: CreatureRecord): Promise<void>;
  putMany(records: CreatureRecord[]): Promise<void>;
  remove(id: string): Promise<void>;
  getMeta(key: string): Promise<unknown>;
  setMeta(key: string, value: unknown): Promise<void>;
}

const DB_NAME = 'linklife';
const DB_VERSION = 1;

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

class IdbBackend implements Backend {
  constructor(private readonly db: IDBDatabase) {}

  static open(name = DB_NAME): Promise<IdbBackend> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('creatures')) db.createObjectStore('creatures', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(new IdbBackend(req.result));
      req.onerror = () => reject(req.error ?? new Error('Cannot open IndexedDB'));
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
  }

  async getAll(): Promise<CreatureRecord[]> {
    const tx = this.db.transaction('creatures', 'readonly');
    return (await promisify(tx.objectStore('creatures').getAll())) as CreatureRecord[];
  }

  async put(record: CreatureRecord): Promise<void> {
    const tx = this.db.transaction('creatures', 'readwrite');
    tx.objectStore('creatures').put(record);
    await txDone(tx);
  }

  async putMany(records: CreatureRecord[]): Promise<void> {
    const tx = this.db.transaction('creatures', 'readwrite');
    const store = tx.objectStore('creatures');
    for (const r of records) store.put(r);
    await txDone(tx);
  }

  async remove(id: string): Promise<void> {
    const tx = this.db.transaction('creatures', 'readwrite');
    tx.objectStore('creatures').delete(id);
    await txDone(tx);
  }

  async getMeta(key: string): Promise<unknown> {
    const tx = this.db.transaction('meta', 'readonly');
    const rec = (await promisify(tx.objectStore('meta').get(key))) as MetaRecord | undefined;
    return rec?.value;
  }

  async setMeta(key: string, value: unknown): Promise<void> {
    const tx = this.db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ key, value } satisfies MetaRecord);
    await txDone(tx);
  }
}

/** Used when IndexedDB is unavailable (some private browsing modes). Data lasts for the session only. */
export class MemoryBackend implements Backend {
  private creatures = new Map<string, CreatureRecord>();
  private meta = new Map<string, unknown>();
  async getAll(): Promise<CreatureRecord[]> {
    return [...this.creatures.values()].map((r) => ({ ...r }));
  }
  async put(record: CreatureRecord): Promise<void> {
    this.creatures.set(record.id, { ...record });
  }
  async putMany(records: CreatureRecord[]): Promise<void> {
    for (const r of records) this.creatures.set(r.id, { ...r });
  }
  async remove(id: string): Promise<void> {
    this.creatures.delete(id);
  }
  async getMeta(key: string): Promise<unknown> {
    return structuredClone(this.meta.get(key));
  }
  async setMeta(key: string, value: unknown): Promise<void> {
    this.meta.set(key, structuredClone(value));
  }
}

function toRecord(creature: Creature, favorite: boolean, addedAt: number): CreatureRecord {
  return {
    id: creature.lineage.branchId,
    lineageId: creature.lineage.lineageId,
    payload: encodeBase64Url(packSync(creature)),
    favorite,
    addedAt,
  };
}

function fromRecord(r: unknown): StoredCreature | null {
  if (typeof r !== 'object' || r === null) return null;
  const rec = r as Partial<CreatureRecord>;
  if (typeof rec.payload !== 'string' || typeof rec.id !== 'string') return null;
  try {
    const { creature } = unpackSync(decodeBase64Url(rec.payload, MAX_BODY_BYTES + 16));
    if (creature.lineage.branchId !== rec.id) return null;
    return { id: rec.id, creature, favorite: rec.favorite === true, addedAt: typeof rec.addedAt === 'number' ? rec.addedAt : 0 };
  } catch {
    return null;
  }
}

export class Store {
  constructor(
    private readonly backend: Backend,
    /** False when running on the in-memory fallback. */
    readonly persistent: boolean,
  ) {}

  static async open(name = DB_NAME): Promise<Store> {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no indexedDB');
      return new Store(await IdbBackend.open(name), true);
    } catch {
      return new Store(new MemoryBackend(), false);
    }
  }

  async load(): Promise<LoadResult> {
    const records = await this.backend.getAll();
    const creatures: StoredCreature[] = [];
    let corrupted = 0;
    for (const r of records) {
      const s = fromRecord(r);
      if (s) creatures.push(s);
      else corrupted++;
    }
    return { creatures, corrupted };
  }

  async save(creature: Creature, favorite = false, addedAt = Date.now()): Promise<void> {
    await this.backend.put(toRecord(creature, favorite, addedAt));
  }

  async saveMany(entries: ReadonlyArray<{ creature: Creature; favorite: boolean; addedAt: number }>): Promise<void> {
    await this.backend.putMany(entries.map((e) => toRecord(e.creature, e.favorite, e.addedAt)));
  }

  async remove(id: string): Promise<void> {
    await this.backend.remove(id);
  }

  async getMeta<T>(key: string, guard: (v: unknown) => v is T): Promise<T | undefined> {
    const value = await this.backend.getMeta(key);
    return guard(value) ? value : undefined;
  }

  async setMeta(key: string, value: unknown): Promise<void> {
    await this.backend.setMeta(key, value);
  }
}
