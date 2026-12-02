import { describe, expect, it } from 'vitest';
import { createEgg, hatch } from '../../src/core/creature';
import { STAGE_XP, chooseAspect, evolutionStatus } from '../../src/core/evolution';
import { HEALTH_FLOOR, NEGLECT_WINDOW, actionAvailability, advanceTime, moodOf, performAction } from '../../src/core/simulation';
import { T0, newborn } from './helpers';

describe('time-based simulation', () => {
  it('eggs do not change over time', () => {
    const egg = createEgg(T0, undefined, 1);
    const later = advanceTime(egg, T0 + 86400).creature;
    expect(later.stats).toEqual(egg.stats);
    expect(later.updatedAt).toBe(T0 + 86400);
  });

  it('applies hunger and tiredness over elapsed time', () => {
    const c = newborn();
    const after = advanceTime(c, c.updatedAt + 3 * 3600).creature;
    expect(after.stats.hunger).toBeGreaterThan(c.stats.hunger);
    expect(after.stats.energy).toBeLessThan(c.stats.energy);
    expect(after.ageMinutes).toBe(180);
    expect(after.updatedAt).toBe(c.updatedAt + 3 * 3600);
  });

  it('keeps leftover seconds so frequent ticks lose nothing', () => {
    const c = newborn();
    let stepped = c;
    for (let i = 1; i <= 60; i++) stepped = advanceTime(stepped, c.updatedAt + i * 30).creature;
    const direct = advanceTime(c, c.updatedAt + 1800).creature;
    expect(stepped.ageMinutes).toBe(direct.ageMinutes);
    expect(stepped.stats).toEqual(direct.stats);
  });

  it('never kills a creature, even after a year away', () => {
    const c = newborn();
    const after = advanceTime(c, c.updatedAt + 365 * 86400).creature;
    expect(after.stats.health).toBeGreaterThanOrEqual(HEALTH_FLOOR);
    expect(after.ageMinutes).toBe(365 * 1440);
  });

  it('stops neglect decay after the neglect window', () => {
    const c = newborn();
    const a = advanceTime(c, c.updatedAt + NEGLECT_WINDOW + 3600).creature;
    const b = advanceTime(c, c.updatedAt + NEGLECT_WINDOW + 20 * 86400).creature;
    expect(b.stats.hunger).toBe(a.stats.hunger);
    expect(b.stats.happiness).toBe(a.stats.happiness);
  });

  it('ignores clocks that go backwards', () => {
    const c = newborn();
    const back = advanceTime(c, c.updatedAt - 5000).creature;
    expect(back.stats).toEqual(c.stats);
    expect(back.updatedAt).toBe(c.updatedAt - 5000);
  });

  it('sleep restores energy and wakes up automatically', () => {
    let c = newborn();
    c = { ...c, stats: { ...c.stats, energy: 20 } };
    const slept = performAction(c, 'sleep', c.updatedAt).creature;
    expect(slept.sleeping).toBe(true);
    const r = advanceTime(slept, slept.updatedAt + 40 * 60);
    expect(r.creature.sleeping).toBe(false);
    expect(r.creature.stats.energy).toBeGreaterThan(95);
    expect(r.events.some((e) => e.type === 'woke')).toBe(true);
  });

  it('grows passively while thriving (offline growth)', () => {
    const c = newborn();
    const healthy = { ...c, stats: { health: 100, hunger: 0, happiness: 100, energy: 100 } };
    const after = advanceTime(healthy, c.updatedAt + 10 * 3600).creature;
    expect(after.xp).toBeGreaterThan(healthy.xp);
  });
});

describe('care actions', () => {
  it('feeding reduces hunger and refuses when full', () => {
    const c = newborn();
    const fed = performAction(c, 'feed', c.updatedAt);
    expect(fed.outcome === 'ok' || fed.outcome === 'favorite').toBe(true);
    expect(fed.creature.stats.hunger).toBeLessThan(c.stats.hunger);
    const full = { ...c, stats: { ...c.stats, hunger: 2 } };
    expect(performAction(full, 'feed', c.updatedAt).outcome).toBe('refused-full');
  });

  it('refuses play when exhausted and actions while asleep', () => {
    const c = newborn();
    expect(actionAvailability({ ...c, stats: { ...c.stats, energy: 5 } }, 'play')).toBe('refused-tired');
    expect(actionAvailability({ ...c, sleeping: true }, 'train')).toBe('refused-sleeping');
    expect(actionAvailability({ ...c, sleeping: true }, 'pet')).toBe('ok');
    expect(actionAvailability({ ...c, sleeping: true }, 'sleep')).toBe('woke-up');
  });

  it('counts actions and gains XP', () => {
    const c = newborn();
    const r = performAction(c, 'play', c.updatedAt);
    expect(r.creature.counters.play).toBe(1);
    expect(r.creature.periodCounters.play).toBe(1);
    expect(r.xpGained).toBeGreaterThan(0);
    expect(r.creature.eventCounter).toBe(c.eventCounter + 1);
  });

  it('derives moods from stats', () => {
    const c = newborn();
    expect(moodOf({ ...c, sleeping: true })).toBe('sleeping');
    expect(moodOf({ ...c, stats: { ...c.stats, hunger: 90 } })).toBe('hungry');
    expect(moodOf({ ...c, stats: { health: 100, hunger: 10, happiness: 95, energy: 90 } })).toBe('happy');
  });
});

describe('evolution', () => {
  it('evolves when XP and wellbeing allow, choosing an aspect from care', () => {
    let c = newborn();
    c = { ...c, stats: { health: 90, hunger: 20, happiness: 90, energy: 90 } };
    let events: string[] = [];
    // Train repeatedly: XP rises, and training dominates → valor aspect.
    for (let i = 0; i < 40 && c.stage === 1; i++) {
      const r = performAction({ ...c, stats: { ...c.stats, energy: 90, hunger: 20, happiness: 90 } }, 'train', c.updatedAt);
      c = r.creature;
      events = events.concat(r.events.map((e) => e.type));
    }
    expect(c.stage).toBe(2);
    expect(events).toContain('evolved');
    expect(c.aspects).toEqual([4]); // valor
    expect(c.journey.some((e) => e.event === 'evolution')).toBe(true);
    expect(c.periodCounters.train).toBe(0);
  });

  it('is blocked by poor wellbeing', () => {
    const c = { ...newborn(), xp: STAGE_XP[2] + 5, stats: { health: 90, hunger: 20, happiness: 10, energy: 90 } };
    const s = evolutionStatus(c);
    expect(s.ready).toBe(false);
    expect(s.blockers).toContain('happiness');
  });

  it('picks harmony for balanced care', () => {
    expect(chooseAspect({ feed: 4, play: 4, sleep: 4, train: 4, pet: 4 })).toBe('harmony');
    expect(chooseAspect({ feed: 0, play: 9, sleep: 1, train: 2, pet: 1 })).toBe('zephyr');
  });

  it('requires a name to hatch', () => {
    const egg = createEgg(T0, undefined, 3);
    expect(() => hatch(egg, '   ', T0)).toThrow();
    expect(hatch(egg, '  Nova‮ ', T0).name).toBe('Nova');
  });
});
