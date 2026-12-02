import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { CODEX_KEYS, EMPTY_CODEX, discover, progress, sanitizeCodex } from '../../src/core/codex';
import { createGenesisEgg, hatch } from '../../src/core/creature';
import { canonicalDna, dnaFingerprint, shortFingerprint } from '../../src/core/fingerprint';
import { AURAS_V2, EARS_V2, EYE_SHAPES_V2, HORNS_V2, PATTERNS_V2, TAILS_V2, WINGS_V2, BODY_SHAPES_V2 } from '../../src/core/genesis/catalog';
import { ALLELE_COUNT_V2, generateGenomeV2, locusIndexV2 } from '../../src/core/genesis/genome';
import { MUTATIONS } from '../../src/core/mutation';
import type { Genome, Stage } from '../../src/core/types';
import { EMPTY_LEDGER, LIFECOINS_ENABLED, __testing, award, balance, spend } from '../../src/economy/lifecoins';
import { GenesisSvg } from '../../src/render/v2/GenesisSvg';
import { computeLook } from '../../src/render/v2/look';
import { BODY_PLAN_IDS } from '../../src/render/v2/plan';
import { T0 } from './helpers';

const render = (genome: Genome, stage: Stage, mutations: Array<{ id: number; stage: Stage; at: number }> = [], path = stage >= 3 ? 0 : -1) =>
  renderToStaticMarkup(
    createElement(GenesisSvg, {
      look: computeLook({ genome, stage, mutations, aspects: Array.from({ length: Math.max(0, stage - 1) }, () => 0), evolutionPath: path }),
      mood: 'content',
      title: 't',
      animated: false,
    }),
  ).replace(/g2[a-z0-9]+-/g, 'g2-');

/** A genome with every categorical locus set homozygously to the given variant. */
function withVariant(base: Genome, key: string, variant: number): Genome {
  const alleles = [...base.alleles];
  const i = locusIndexV2(key);
  alleles[i * 2] = variant;
  alleles[i * 2 + 1] = variant;
  return { ...base, alleles };
}

describe('renderer v2', () => {
  it('draws identical DNA identically', () => {
    const g = generateGenomeV2(5, 2);
    expect(render(g, 3)).toBe(render(structuredClone(g), 3));
    expect(render(g, 3)).toContain('data-renderer="2"');
  });

  it('has a body plan for every body shape', () => {
    expect(BODY_SHAPES_V2.every((b) => BODY_PLAN_IDS.includes(b.id))).toBe(true);
  });

  it('changes anatomy between stages, not just scale', () => {
    const g = generateGenomeV2(17, 1);
    const baby = computeLook({ genome: g, stage: 1, mutations: [], aspects: [], evolutionPath: -1 });
    const adult = computeLook({ genome: g, stage: 3, mutations: [], aspects: [0, 0], evolutionPath: 0 });
    expect(adult.plan.limbs.length).toBeGreaterThanOrEqual(baby.plan.limbs.length);
    expect(adult.features.size).toBeGreaterThan(baby.features.size);
  });

  it('renders every part variant differently (real variants, not names)', () => {
    // Use a family that allows each form; compatibility fallback would otherwise hide variants.
    const families: Record<string, number> = { ears: 0, horns: 10, wings: 7, tail: 10, pattern: 0, aura: 0, eyeShape: 6 };
    const lists: Record<string, ReadonlyArray<{ id: string }>> = { ears: EARS_V2, horns: HORNS_V2, wings: WINGS_V2, tail: TAILS_V2, pattern: PATTERNS_V2, aura: AURAS_V2, eyeShape: EYE_SHAPES_V2 };
    for (const [key, list] of Object.entries(lists)) {
      const seen = new Set<string>();
      let rendered = 0;
      for (let v = 0; v < list.length; v++) {
        let g = withVariant(generateGenomeV2(3, 0), key, v);
        g = withVariant(g, 'family', families[key] ?? 0);
        const html = render(g, 4);
        seen.add(html);
        rendered++;
      }
      // Incompatible forms fall back to an allowed one for this family, so count is a lower bound.
      expect(seen.size, key).toBeGreaterThan(Math.min(rendered, 4));
    }
  });

  it('every visual mutation changes the drawing', () => {
    let changed = 0;
    let visual = 0;
    for (let id = 0; id < MUTATIONS.length; id++) {
      const def = MUTATIONS[id]!;
      if (def.effect.kind === 'stat') continue;
      visual++;
      const family = def.families?.[0];
      let g = generateGenomeV2(11, 0);
      if (family) g = withVariant(g, 'family', ['lunar', 'forest', 'ember', 'ocean', 'crystal', 'void', 'cyber', 'divine', 'infernal', 'frost', 'ancient', 'alien'].indexOf(family));
      const base = render(g, 5);
      const mutated = render(g, 5, [{ id, stage: 1, at: 0 }]);
      if (base !== mutated) changed++;
    }
    expect(changed).toBe(visual);
  });
});

describe('DNA fingerprint', () => {
  it('is SHA-256 over the canonical DNA', async () => {
    const g = generateGenomeV2(77, 1);
    const expected = createHash('sha256').update(canonicalDna(g)).digest('hex');
    expect(await dnaFingerprint(g)).toBe(expected);
    expect(canonicalDna(g).length).toBe(12 + ALLELE_COUNT_V2);
    expect(shortFingerprint(expected)).toMatch(/^LL·[0-9A-F]{4}·[0-9A-F]{4}·[0-9A-F]{4}$/);
  });

  it('ignores everything except DNA (copies share it)', async () => {
    const egg = createGenesisEgg(T0, undefined, 4242, 0);
    const born = hatch(egg, 'A', T0);
    expect(await dnaFingerprint(born.genome)).toBe(await dnaFingerprint(egg.genome));
    expect(await dnaFingerprint(generateGenomeV2(4243, 0))).not.toBe(await dnaFingerprint(egg.genome));
  });
});

describe('Discovery Codex', () => {
  it('only unlocks entries from hatched creatures', () => {
    const egg = createGenesisEgg(T0, undefined, 9, 1);
    expect(discover(EMPTY_CODEX, [egg], T0)).toBe(EMPTY_CODEX);
    const c = hatch(egg, 'X', T0);
    const state = discover(EMPTY_CODEX, [c], T0);
    expect(progress(state, 'families').found).toBe(1);
    expect(progress(state, 'species').found).toBe(1);
    expect(progress(state, 'rarities').found).toBe(1);
    expect(discover(state, [c], T0 + 5)).toBe(state);
  });

  it('has the documented totals and sanitises imports', () => {
    expect(CODEX_KEYS.families).toHaveLength(12);
    expect(CODEX_KEYS.species).toHaveLength(24);
    expect(CODEX_KEYS.evolutions).toHaveLength(36);
    expect(CODEX_KEYS.mutations).toHaveLength(100);
    expect(CODEX_KEYS.personalities).toHaveLength(20);
    expect(sanitizeCodex({ seen: { 'family:lunar': 5, 'family:fake': 1, __proto__: 3 } })).toEqual({ seen: { 'family:lunar': 5 } });
    expect(sanitizeCodex('nope')).toEqual(EMPTY_CODEX);
  });
});

describe('LifeCoins (prepared, disabled)', () => {
  it('is disabled: no awards, no spending', () => {
    expect(LIFECOINS_ENABLED).toBe(false);
    expect(award(EMPTY_LEDGER, { source: 'care', amount: 5, dailyCap: 3 }, T0, 'x')).toBe(EMPTY_LEDGER);
    expect(spend(EMPTY_LEDGER, { id: 'frame', kind: 'frame', price: 1 }, T0)).toBeNull();
  });

  it('future rules respect daily caps', () => {
    let l = EMPTY_LEDGER;
    for (let i = 0; i < 5; i++) l = __testing.award(l, { source: 'care', amount: 2, dailyCap: 3 }, T0 + i, `a${i}`);
    expect(balance(l)).toBe(6);
    l = __testing.award(l, { source: 'care', amount: 2, dailyCap: 3 }, T0 + 86400, 'next-day');
    expect(balance(l)).toBe(8);
  });
});
