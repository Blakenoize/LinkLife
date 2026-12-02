import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { exportBackupFile, exportCreatureFile, parseLinklifeFile } from '../../src/codec/file';
import { CodecError } from '../../src/codec/errors';
import { MemoryBackend, Store } from '../../src/storage/db';
import { grownTo, newborn } from './helpers';

let dbCounter = 0;
const freshStore = () => Store.open(`test-${dbCounter++}`);

describe('storage', () => {
  it('persists and reloads creatures through IndexedDB', async () => {
    const store = await freshStore();
    expect(store.persistent).toBe(true);
    const a = newborn(1);
    const b = grownTo(3, 2);
    await store.save(a, true, 10);
    await store.save(b, false, 20);
    const { creatures, corrupted } = await store.load();
    expect(corrupted).toBe(0);
    expect(creatures.map((c) => c.creature).sort((x, y) => x.lineage.branchId.localeCompare(y.lineage.branchId))).toEqual(
      [a, b].sort((x, y) => x.lineage.branchId.localeCompare(y.lineage.branchId)),
    );
    expect(creatures.find((c) => c.id === a.lineage.branchId)?.favorite).toBe(true);
    await store.remove(a.lineage.branchId);
    expect((await store.load()).creatures).toHaveLength(1);
  });

  it('skips corrupted records without throwing or deleting them', async () => {
    const backend = new MemoryBackend();
    const store = new Store(backend, false);
    await store.save(newborn(3));
    await backend.put({ id: 'aaaaaaaaaaaaaaaa', lineageId: 'x', payload: 'AgA_garbage', favorite: false, addedAt: 0 });
    const { creatures, corrupted } = await store.load();
    expect(creatures).toHaveLength(1);
    expect(corrupted).toBe(1);
    expect(await backend.getAll()).toHaveLength(2);
  });

  it('stores meta values with type guards', async () => {
    const store = await freshStore();
    await store.setMeta('activeId', 'abc');
    const isString = (v: unknown): v is string => typeof v === 'string';
    expect(await store.getMeta('activeId', isString)).toBe('abc');
    await store.setMeta('activeId', 42);
    expect(await store.getMeta('activeId', isString)).toBeUndefined();
  });
});

describe('import / export files', () => {
  it('round-trips a single creature file without trimming', async () => {
    const c = grownTo(3, 9);
    const text = await exportCreatureFile(c, 'abcdefabcdefabcd');
    const parsed = await parseLinklifeFile(text);
    expect(parsed.kind).toBe('creature');
    if (parsed.kind === 'creature') {
      expect(parsed.decoded.creature).toEqual(c);
      expect(parsed.decoded.snapshotId).toBe('abcdefabcdefabcd');
    }
  });

  it('backs up and restores a whole sanctuary', async () => {
    const entries = [
      { creature: newborn(1), favorite: true },
      { creature: grownTo(4, 2), favorite: false },
    ];
    const text = await exportBackupFile(entries, { activeId: entries[1]!.creature.lineage.branchId, achievements: { 'first-life': 1800000000 }, settings: { language: 'de', nickname: 'Ana', country: 'DE' } });
    const parsed = await parseLinklifeFile(text);
    expect(parsed.kind).toBe('backup');
    if (parsed.kind !== 'backup') return;
    expect(parsed.rejected).toBe(0);
    expect(parsed.creatures.map((c) => c.decoded.creature)).toEqual(entries.map((e) => e.creature));
    expect(parsed.creatures.map((c) => c.favorite)).toEqual([true, false]);
    expect(parsed.activeId).toBe(entries[1]!.creature.lineage.branchId);
    expect(parsed.achievements).toEqual({ 'first-life': 1800000000 });
    expect(parsed.settings).toEqual({ language: 'de', nickname: 'Ana', country: 'DE' });

    // Restore into a fresh store.
    const store = await freshStore();
    await store.saveMany(parsed.creatures.map((c) => ({ creature: c.decoded.creature, favorite: c.favorite, addedAt: 1 })));
    expect((await store.load()).creatures).toHaveLength(2);
  });

  it('skips broken backup entries and sanitises settings', async () => {
    const good = JSON.parse(await exportBackupFile([{ creature: newborn(4), favorite: false }], { activeId: null, achievements: {}, settings: {} }));
    good.creatures.push({ payload: 'broken' }, 7, null);
    good.achievements = { 'first-life': 5, '__proto__': 1, 'Bad Key': 2, 'first-evolution': 'x' };
    good.settings = { language: '<script>', nickname: 'x\u0000y', country: 'ZZ' };
    const parsed = await parseLinklifeFile(JSON.stringify(good));
    if (parsed.kind !== 'backup') throw new Error('expected backup');
    expect(parsed.creatures).toHaveLength(1);
    expect(parsed.rejected).toBe(3);
    expect(parsed.achievements).toEqual({ 'first-life': 5 });
    expect(parsed.settings).toEqual({ language: undefined, nickname: 'xy', country: '' });
  });

  it('rejects non-linklife and oversized files with CodecError', async () => {
    for (const text of ['', 'not json', '{"format":"other"}', '[]', '{"format":"linklife","version":99,"kind":"creature"}', 'x'.repeat(17 * 1024 * 1024)]) {
      await expect(parseLinklifeFile(text)).rejects.toBeInstanceOf(CodecError);
    }
  });
});
