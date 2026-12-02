import { describe, expect, it } from 'vitest';
import { LOCI } from '../../src/core/genetics';
import { ACHIEVEMENT_IDS } from '../../src/core/achievements';
import { MUTATIONS } from '../../src/core/mutation';
import { PERSONALITY_IDS } from '../../src/core/personality';
import { FAMILY_IDS } from '../../src/core/species';
import { JOURNEY_EVENTS } from '../../src/core/types';
import { de } from '../../src/i18n/de';
import { en } from '../../src/i18n/en';
import { translate } from '../../src/i18n';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('i18n', () => {
  it('German defines every key with the same placeholders', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(de[key], key).toBeTruthy();
      expect(placeholders(de[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('covers every game id', () => {
    const keys = new Set(Object.keys(en));
    for (const id of FAMILY_IDS) expect(keys.has(`family.${id}`)).toBe(true);
    for (const id of PERSONALITY_IDS) expect(keys.has(`personality.${id}`)).toBe(true);
    for (const m of MUTATIONS) expect(keys.has(`mutation.${m.key}`)).toBe(true);
    for (const e of JOURNEY_EVENTS) expect(keys.has(`journey.event.${e}`)).toBe(true);
    for (const l of LOCI) {
      if (l.kind !== 'categorical' || l.key === 'family' || l.key === 'personality') continue;
      for (const v of l.variants) expect(keys.has(`variant.${v.id}`), v.id).toBe(true);
    }
    for (const a of ACHIEVEMENT_IDS) expect(keys.has(`achievement.${a}.title`) && keys.has(`achievement.${a}.desc`)).toBe(true);
  });

  it('interpolates variables', () => {
    expect(translate('en', 'mood.happy', { name: 'Lumi' })).toBe('Lumi is glowing with joy.');
    expect(translate('de', 'mood.happy', { name: 'Lumi' })).toBe('Lumi strahlt vor Freude.');
  });
});
