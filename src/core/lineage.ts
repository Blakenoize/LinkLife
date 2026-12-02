/**
 * Lineage & Parallel Timelines.
 *
 * A link is a copy. Without a central server nobody can guarantee that only
 * one person continues a creature — so LINKLIFE embraces it: every adoption
 * of a shared snapshot starts a new *branch* of the same *lineage*.
 *
 *  - lineageId        identity of the creature across all copies
 *  - branchId         identity of one timeline (new on every adoption)
 *  - parentSnapshotId the shared snapshot a branch was forked from
 *  - branchDepth      forks since the original egg
 *  - journeyCount     handoffs (adoptions) this timeline went through
 *  - generation       biological generation (breeding), unrelated to sharing
 */
import { randomId } from './ids';
import { addJourneyEntry, makeEntry, type Signature, EMPTY_SIGNATURE } from './journey';
import { LIMITS } from './limits';
import type { Creature } from './types';

/** XP a creature gains when it arrives somewhere new. */
export const TRAVEL_XP = 25;

export interface ShareSnapshot {
  /** The creature exactly as it will be encoded. */
  creature: Creature;
  /** Random id of this shared snapshot; recipients record it as parentSnapshotId. */
  snapshotId: string;
}

/**
 * Prepares a creature for sharing: optionally records a handoff note in the
 * journey and assigns a fresh snapshot id. The sender keeps the returned
 * creature as their own continuing timeline.
 */
export function prepareShare(
  creature: Creature,
  now: number,
  note?: { signature: Signature; message: string; event?: 'handoff' | 'milestone' | 'companion' | 'note' },
): ShareSnapshot {
  let next = creature;
  if (note) {
    next = addJourneyEntry(next, makeEntry(note.event ?? 'handoff', next, now, note.signature, note.message));
  }
  return { creature: next, snapshotId: randomId() };
}

/**
 * Adopts a received snapshot: starts a new branch of the same lineage.
 * The original sender's timeline is untouched (it lives on their device).
 */
export function adoptSnapshot(creature: Creature, snapshotId: string): Creature {
  return {
    ...creature,
    xp: creature.stage > 0 ? Math.min(LIMITS.XP_MAX, creature.xp + TRAVEL_XP) : creature.xp,
    lineage: {
      ...creature.lineage,
      branchId: randomId(),
      parentSnapshotId: snapshotId,
      branchDepth: Math.min(LIMITS.BRANCH_DEPTH_MAX, creature.lineage.branchDepth + 1),
      journeyCount: Math.min(LIMITS.JOURNEY_COUNT_MAX, creature.lineage.journeyCount + 1),
    },
  };
}

export type ArrivalRelation =
  | { kind: 'new' }
  /** The exact same timeline (same branch) is already stored locally. */
  | { kind: 'same-branch'; branchId: string }
  /** This very snapshot has been adopted here before. */
  | { kind: 'already-adopted'; branchId: string }
  /** Another timeline of the same lineage lives here → parallel timelines. */
  | { kind: 'parallel'; branchIds: string[] };

/** Compares an arriving creature with the local collection. */
export function relateArrival(
  arriving: Creature,
  snapshotId: string,
  local: ReadonlyArray<Pick<Creature, 'lineage'>>,
): ArrivalRelation {
  const same = local.find((c) => c.lineage.branchId === arriving.lineage.branchId);
  const adopted = local.find((c) => snapshotId !== '' && c.lineage.parentSnapshotId === snapshotId);
  if (adopted) return { kind: 'already-adopted', branchId: adopted.lineage.branchId };
  if (same) return { kind: 'same-branch', branchId: same.lineage.branchId };
  const parallel = local.filter((c) => c.lineage.lineageId === arriving.lineage.lineageId);
  if (parallel.length > 0) return { kind: 'parallel', branchIds: parallel.map((c) => c.lineage.branchId) };
  return { kind: 'new' };
}

/** Groups creatures into lineages; lineages with >1 branch are parallel timelines. */
export function groupTimelines<T extends Pick<Creature, 'lineage'>>(creatures: readonly T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const c of creatures) {
    const list = map.get(c.lineage.lineageId) ?? [];
    list.push(c);
    map.set(c.lineage.lineageId, list);
  }
  return map;
}

export { EMPTY_SIGNATURE };
