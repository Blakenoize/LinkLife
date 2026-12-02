import { describe, expect, it } from 'vitest';
import { newlyUnlocked } from '../../src/core/achievements';
import { addJourneyEntry, makeEntry, trimJourney } from '../../src/core/journey';
import { adoptSnapshot, groupTimelines, prepareShare, relateArrival, TRAVEL_XP } from '../../src/core/lineage';
import { LIMITS } from '../../src/core/limits';
import { grownTo, newborn } from './helpers';

describe('parallel timelines', () => {
  it('adopting a snapshot forks a new branch of the same lineage', () => {
    const original = newborn();
    const { creature, snapshotId } = prepareShare(original, original.updatedAt, { signature: { nickname: 'A', country: 'DE' }, message: 'hi' });
    const adopted = adoptSnapshot(creature, snapshotId);
    expect(adopted.lineage.lineageId).toBe(original.lineage.lineageId);
    expect(adopted.lineage.branchId).not.toBe(original.lineage.branchId);
    expect(adopted.lineage.parentSnapshotId).toBe(snapshotId);
    expect(adopted.lineage.branchDepth).toBe(1);
    expect(adopted.lineage.journeyCount).toBe(1);
    expect(adopted.lineage.generation).toBe(original.lineage.generation);
    expect(adopted.xp).toBe(creature.xp + TRAVEL_XP);
    expect(creature.journey.at(-1)).toMatchObject({ event: 'handoff', country: 'DE', message: 'hi' });
  });

  it('two people opening the same link create two parallel branches', () => {
    const { creature, snapshotId } = prepareShare(newborn(), 0);
    const x = adoptSnapshot(creature, snapshotId);
    const y = adoptSnapshot(creature, snapshotId);
    expect(x.lineage.branchId).not.toBe(y.lineage.branchId);
    const groups = groupTimelines([x, y, newborn(1)]);
    expect(groups.get(x.lineage.lineageId)).toHaveLength(2);
  });

  it('classifies arrivals against the local collection', () => {
    const mine = newborn();
    const shared = prepareShare(mine, 0);
    expect(relateArrival(shared.creature, shared.snapshotId, [mine]).kind).toBe('same-branch');
    const adopted = adoptSnapshot(shared.creature, shared.snapshotId);
    expect(relateArrival(shared.creature, shared.snapshotId, [adopted]).kind).toBe('already-adopted');
    const later = prepareShare(adopted, 0);
    expect(relateArrival(later.creature, later.snapshotId, [mine]).kind).toBe('parallel');
    expect(relateArrival(newborn(5), 'ffffffffffffffff', [mine]).kind).toBe('new');
  });

  it('keeps the birth entry when the journey overflows', () => {
    let c = newborn();
    const birth = c.journey[0];
    for (let i = 0; i < LIMITS.JOURNEY_MAX + 10; i++) c = addJourneyEntry(c, makeEntry('note', c, i));
    expect(c.journey).toHaveLength(LIMITS.JOURNEY_MAX);
    expect(c.journey[0]).toEqual(birth);
    expect(c.journeyTotal).toBe(LIMITS.JOURNEY_MAX + 12);
    expect(trimJourney(c.journey, 3)[0]).toEqual(birth);
  });

  it('sanitises journey text and ignores invalid countries', () => {
    const e = makeEntry('note', newborn(), 0, { nickname: ' <b>x</b>\u0000 ', country: 'XX' }, 'a'.repeat(200));
    expect(e.nickname).toBe('<b>x</b>');
    expect(e.country).toBe('');
    expect(e.message).toHaveLength(LIMITS.MESSAGE_MAX);
  });
});

describe('achievements', () => {
  it('unlock through real game state only', () => {
    expect(newlyUnlocked({ creatures: [], events: {} }, {})).toEqual([]);
    const ids = newlyUnlocked({ creatures: [grownTo(5, 3)], events: { adopted: true } }, {});
    expect(ids).toEqual(expect.arrayContaining(['first-life', 'first-evolution', 'celestial-ascent', 'digital-explorer']));
    expect(ids).not.toContain('first-offspring');
    expect(newlyUnlocked({ creatures: [grownTo(5, 3)], events: {} }, { 'first-life': 1 })).not.toContain('first-life');
  });

  it('detects parallel universes', () => {
    const shared = prepareShare(newborn(), 0);
    const ids = newlyUnlocked({ creatures: [adoptSnapshot(shared.creature, shared.snapshotId), adoptSnapshot(shared.creature, shared.snapshotId)], events: {} }, {});
    expect(ids).toContain('parallel-universe');
  });
});
