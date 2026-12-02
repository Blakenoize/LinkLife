import { describe, expect, it } from 'vitest';
import { decodeBase64Url, encodeBase64Url } from '../../src/codec/base64url';
import { FORMAT_VERSION, pack, serializeBody, unpack } from '../../src/codec/binary';
import { CodecError } from '../../src/codec/errors';
import { breed } from '../../src/core/breeding';
import { createGenesisEgg, hatch } from '../../src/core/creature';
import { STAGE_XP, choosePath } from '../../src/core/evolution';
import {
  AURAS_V2,
  BODY_SHAPES_V2,
  EARS_V2,
  EVOLUTION_PATHS,
  EYE_COLORS,
  EYE_SHAPES_V2,
  GENESIS_FAMILIES,
  HORN_COMPAT,
  HORNS_V2,
  PALETTES_V2,
  PATTERNS_V2,
  TAILS_V2,
  WING_COMPAT,
  WINGS_V2,
} from '../../src/core/genesis/catalog';
import { ALLELE_COUNT_V2, expressGenesis, generateGenomeV2 } from '../../src/core/genesis/genome';
import { BIRTH_OUTCOMES, BIRTH_RANGES, BIRTH_SPACE, BIRTH_TIERS, ORIGIN_ENABLED, rollBirthTier, tierForOutcome } from '../../src/core/genesis/rarity';
import { createRng2, cryptoUniformInt, uniformInt } from '../../src/core/genesis/rng';
import { ORIGIN_IDS, SPECIFIC_ORIGIN_ODDS } from '../../src/core/genesis/origin';
import { upgradeGenome } from '../../src/core/genesis/upgrade';
import { expressTraits, generateGenome } from '../../src/core/genetics';
import { LEGACY_MUTATION_COUNT, MUTATIONS, eligibleMutations, rollMutation } from '../../src/core/mutation';
import { PERSONALITY_IDS } from '../../src/core/personality';
import { computeRarity, rarityProfile } from '../../src/core/rarity';
import { performAction, tryEvolve } from '../../src/core/simulation';
import type { Creature, Stage } from '../../src/core/types';
import { T0, grownTo } from './helpers';

function genesisAt(stage: Stage, seed: number, tier = 0): Creature {
  let c = hatch(createGenesisEgg(T0, undefined, seed, tier), 'Nova', T0 + 60);
  while (c.stage < stage) {
    const next = (c.stage + 1) as Stage;
    c = { ...c, xp: STAGE_XP[next], stats: { health: 90, hunger: 20, happiness: 90, energy: 80 }, periodCounters: { ...c.periodCounters, play: c.periodCounters.play + 5 } };
    const r = tryEvolve(c);
    if (!r) throw new Error('could not evolve');
    c = r.creature;
  }
  return c;
}

describe('LL-PRNG-2 and unbiased sampling', () => {
  it('is deterministic and seed-sensitive', () => {
    const a = createRng2(42);
    const b = createRng2(42);
    const c = createRng2(43);
    const xs = [a.u32(), a.u32(), a.int(1000)];
    expect([b.u32(), b.u32(), b.int(1000)]).toEqual(xs);
    expect(c.u32()).not.toBe(xs[0]);
  });

  it('rejects words at and above the largest multiple of n (controlled inputs)', () => {
    const n = 100_000_000;
    const limit = Math.floor(2 ** 32 / n) * n; // 4 200 000 000
    // First word is the first rejected value, the second is accepted.
    const words = [limit, limit + 123, 2 ** 32 - 1, 7];
    let i = 0;
    expect(uniformInt(() => words[i++] as number, n)).toBe(7);
    expect(i).toBe(4);
    expect(uniformInt(() => limit - 1, n)).toBe((limit - 1) % n);
    expect(uniformInt(() => 0, n)).toBe(0);
    expect(() => uniformInt(() => 5, 0)).toThrow();
    expect(() => uniformInt(() => limit, n)).toThrow(/not uniform/);
  });

  it('crypto draws stay within range', () => {
    for (let i = 0; i < 2000; i++) {
      const x = cryptoUniformInt(BIRTH_SPACE);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(BIRTH_SPACE);
    }
  });
});

describe('birth rarity', () => {
  it('uses integer ranges that exactly cover 100 000 000 outcomes', () => {
    expect(Object.values(BIRTH_OUTCOMES).reduce((a, b) => a + b, 0)).toBe(100_000_000);
    expect(BIRTH_OUTCOMES).toEqual({ common: 65_000_000, uncommon: 25_000_000, rare: 8_000_000, epic: 1_800_000, legendary: 190_000, mythic: 9_999, origin: 1 });
    expect(BIRTH_RANGES[0]).toEqual({ tier: 'common', from: 0, to: 65_000_000 });
    expect(BIRTH_RANGES.at(-1)).toEqual({ tier: 'origin', from: 99_999_999, to: 100_000_000 });
  });

  it('maps every boundary correctly', () => {
    const cases: Array<[number, string]> = [
      [0, 'common'],
      [64_999_999, 'common'],
      [65_000_000, 'uncommon'],
      [89_999_999, 'uncommon'],
      [90_000_000, 'rare'],
      [97_999_999, 'rare'],
      [98_000_000, 'epic'],
      [99_799_999, 'epic'],
      [99_800_000, 'legendary'],
      [99_989_999, 'legendary'],
      [99_990_000, 'mythic'],
      [99_999_998, 'mythic'],
    ];
    for (const [r, tier] of cases) expect(BIRTH_TIERS[tierForOutcome(r)], String(r)).toBe(tier);
    expect(() => tierForOutcome(-1)).toThrow();
    expect(() => tierForOutcome(BIRTH_SPACE)).toThrow();
  });

  it('assigns the single Origin outcome to Mythic while Origin is disabled', () => {
    expect(ORIGIN_ENABLED).toBe(false);
    expect(BIRTH_TIERS[tierForOutcome(99_999_999)]).toBe('mythic');
    expect(BIRTH_TIERS[tierForOutcome(99_999_999, true)]).toBe('origin');
  });

  it('uses the crypto source through rejection sampling', () => {
    const words = [4_200_000_000, 99_999_999];
    let i = 0;
    expect(BIRTH_TIERS[rollBirthTier(() => words[i++] as number)]).toBe('mythic');
  });

  it('matches the common tiers statistically (sampling test)', () => {
    const N = 200_000;
    const counts = new Array<number>(7).fill(0);
    for (let i = 0; i < N; i++) counts[rollBirthTier()]!++;
    // 5-sigma tolerances for binomial proportions.
    const expectNear = (count: number, p: number) => {
      const sigma = Math.sqrt(N * p * (1 - p));
      expect(Math.abs(count - N * p)).toBeLessThan(5 * sigma);
    };
    expectNear(counts[0]!, 0.65);
    expectNear(counts[1]!, 0.25);
    expectNear(counts[2]!, 0.08);
    expectNear(counts[3]!, 0.018);
    expect(counts[6]).toBe(0);
  });

  it('reserves exactly 100 Origin ids and documents the odds', () => {
    expect(ORIGIN_IDS).toHaveLength(100);
    expect(ORIGIN_IDS[0]).toBe('ORIGIN-001');
    expect(ORIGIN_IDS[99]).toBe('ORIGIN-100');
    expect(SPECIFIC_ORIGIN_ODDS.denominator).toBe(10_000_000_000);
  });
});

describe('Genesis genome', () => {
  it('has the documented variant counts', () => {
    expect(GENESIS_FAMILIES).toHaveLength(12);
    expect(BODY_SHAPES_V2).toHaveLength(24);
    expect(EYE_SHAPES_V2).toHaveLength(32);
    expect(EYE_COLORS).toHaveLength(32);
    expect(EARS_V2.filter((v) => v.id !== 'none')).toHaveLength(24);
    expect(HORNS_V2.filter((v) => v.id !== 'none')).toHaveLength(32);
    expect(WINGS_V2.filter((v) => v.id !== 'none')).toHaveLength(24);
    expect(TAILS_V2.filter((v) => v.id !== 'none')).toHaveLength(24);
    expect(PATTERNS_V2.filter((v) => v.id !== 'none')).toHaveLength(48);
    expect(PALETTES_V2).toHaveLength(128);
    expect(AURAS_V2.filter((v) => v.id !== 'none')).toHaveLength(24);
    expect(PERSONALITY_IDS).toHaveLength(20);
    expect(MUTATIONS).toHaveLength(100);
    for (const list of [EYE_SHAPES_V2, EARS_V2, HORNS_V2, WINGS_V2, TAILS_V2, PATTERNS_V2, AURAS_V2, PALETTES_V2, BODY_SHAPES_V2, EYE_COLORS]) {
      expect(new Set(list.map((v) => v.id)).size).toBe(list.length);
    }
  });

  it('is deterministic per seed and birth tier', () => {
    expect(generateGenomeV2(7, 2)).toEqual(generateGenomeV2(7, 2));
    expect(generateGenomeV2(7, 2)).not.toEqual(generateGenomeV2(8, 2));
    const g = generateGenomeV2(99, 0);
    expect(g.version).toBe(2);
    expect(g.alleles).toHaveLength(ALLELE_COUNT_V2);
  });

  it('always respects family compatibility rules', () => {
    for (let s = 0; s < 600; s++) {
      const t = expressGenesis(generateGenomeV2(s * 7919 + 1, s % 6));
      expect(BODY_SHAPES_V2[t.bodyIndex]?.family).toBe(t.family);
      const p = PALETTES_V2[t.paletteIndex]!;
      expect(p.family === null || p.family === t.family).toBe(true);
      const wing = WINGS_V2[t.wingsIndex]!;
      if (wing.id !== 'none') expect(WING_COMPAT[t.family]).toContain(wing.form);
      const horn = HORNS_V2[t.hornsIndex]!;
      if (horn.id !== 'none') expect(HORN_COMPAT[t.family]).toContain(horn.form);
      if (EYE_SHAPES_V2[t.eyeShapeIndex]?.form === 'visor') expect(['cyber', 'alien']).toContain(t.family);
    }
  });

  it('keeps compatibility even for arbitrary (e.g. bred or point-mutated) alleles', () => {
    for (let s = 0; s < 400; s++) {
      const rng = createRng2(s);
      const alleles = Array.from({ length: ALLELE_COUNT_V2 }, () => rng.int(256));
      const t = expressGenesis({ version: 2, seed: s, alleles });
      expect(BODY_SHAPES_V2[t.bodyIndex]?.family).toBe(t.family);
      const wing = WINGS_V2[t.wingsIndex]!;
      if (wing.id !== 'none') expect(WING_COMPAT[t.family]).toContain(wing.form);
    }
  });

  it('ties family rarity to birth rarity', () => {
    const famTierCounts = (tier: number) => {
      const seen = new Set<string>();
      for (let s = 0; s < 400; s++) seen.add(expressGenesis(generateGenomeV2(s, tier)).family);
      return seen;
    };
    const common = famTierCounts(0);
    expect([...common].every((f) => ['lunar', 'forest', 'ember', 'ocean', 'frost', 'ancient'].includes(f))).toBe(true);
    expect(famTierCounts(3).has('divine') || famTierCounts(3).has('alien')).toBe(true);
  });

  it('produces all twelve families across many eggs', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 3000; s++) seen.add(expressGenesis(generateGenomeV2(s, [0, 1, 2, 3][s % 4]!)).family);
    expect(seen.size).toBe(12);
  });

  it('rarer births have higher genetic rarity on average', () => {
    const avg = (tier: number) => {
      let sum = 0;
      for (let s = 0; s < 300; s++) sum += computeRarity({ genome: generateGenomeV2(s, tier), mutations: [] }).score;
      return sum / 300;
    };
    expect(avg(3)).toBeGreaterThan(avg(1));
    expect(avg(1)).toBeGreaterThan(avg(0));
  });
});

describe('Genesis eggs', () => {
  it('stores seed, birth rarity and derived traits once', () => {
    const egg = createGenesisEgg(T0, undefined, 1234, 2);
    expect(egg.genome).toEqual(generateGenomeV2(1234, 2));
    expect(egg.birthRarity).toBe(2);
    expect(egg.evolutionPath).toBe(-1);
  });

  it('gives legendary and mythic eggs dormant mutations', () => {
    const egg = createGenesisEgg(T0, undefined, 55, 5);
    expect(egg.mutations.length).toBeGreaterThanOrEqual(1);
    for (const m of egg.mutations) expect(m.stage).toBe(MUTATIONS[m.id]!.minStage);
  });
});

describe('mutations (Genesis)', () => {
  it('every mutation has a distinct effect', () => {
    const sig = MUTATIONS.map((m) => JSON.stringify(m.effect));
    expect(new Set(sig).size).toBe(100);
  });

  it('legacy genomes only see the original 15', () => {
    expect(eligibleMutations([], 5, 1).every((id) => id < LEGACY_MUTATION_COUNT)).toBe(true);
    expect(eligibleMutations([], 5, 2, 'cyber').some((id) => id >= LEGACY_MUTATION_COUNT)).toBe(true);
  });

  it('respects exclusivity groups and family restrictions', () => {
    const golden = MUTATIONS.findIndex((m) => m.key === 'golden-eyes');
    const ids = eligibleMutations([{ id: golden, stage: 1, at: 0 }], 5, 2, 'forest').map((id) => MUTATIONS[id]!.key);
    expect(ids).not.toContain('silver-eyes');
    expect(ids).not.toContain('heterochromia');
    expect(ids).not.toContain('cyber-visor');
    expect(ids).toContain('moss-coat');
  });

  it('cannot be forced by clicking: one care roll per hour of life', () => {
    const c = genesisAt(3, 1);
    const sameHour = new Set<string>();
    for (let i = 0; i < 300; i++) sameHour.add(String(rollMutation({ ...c, eventCounter: i }, 'care')));
    expect(sameHour.size).toBe(1);
    const acrossHours = new Set<string>();
    for (let h = 0; h < 300; h++) acrossHours.add(String(rollMutation({ ...c, ageMinutes: h * 60 }, 'care')));
    expect(acrossHours.size).toBeGreaterThan(1);
  });

  it('gameplay mutations change the simulation', () => {
    const c = genesisAt(2, 3);
    const quick = MUTATIONS.findIndex((m) => m.key === 'quick-learner');
    const base = performAction({ ...c, stats: { ...c.stats, energy: 90, hunger: 20 } }, 'train', c.updatedAt).xpGained;
    const boosted = performAction({ ...c, stats: { ...c.stats, energy: 90, hunger: 20 }, mutations: [{ id: quick, stage: 1, at: 0 }] }, 'train', c.updatedAt).xpGained;
    expect(boosted).toBeGreaterThan(base);
  });
});

describe('evolution paths', () => {
  it('commits to one of three family paths at the adult evolution', () => {
    const juvenile = genesisAt(2, 77);
    expect(juvenile.evolutionPath).toBe(-1);
    const adult = genesisAt(3, 77);
    expect(adult.evolutionPath).toBeGreaterThanOrEqual(0);
    expect(adult.evolutionPath).toBeLessThan(3);
    let later = adult;
    for (const st of [4, 5] as const) {
      later = tryEvolve({ ...later, xp: STAGE_XP[st], stats: { health: 90, hunger: 20, happiness: 90, energy: 80 } })!.creature;
    }
    expect(later.stage).toBe(5);
    expect(later.evolutionPath).toBe(adult.evolutionPath);
    expect(EVOLUTION_PATHS[expressGenesis(adult.genome).family]).toHaveLength(3);
  });

  it('is reproducible and influenced by genes and behaviour', () => {
    const c = genesisAt(2, 5);
    expect(choosePath(c, 'valor')).toBe(choosePath(structuredClone(c), 'valor'));
    const results = new Set<number>();
    for (let s = 0; s < 60; s++) results.add(choosePath(genesisAt(2, s), s % 2 ? 'valor' : 'dream'));
    expect(results.size).toBe(3);
  });
});

describe('Genesis breeding', () => {
  it('produces Genesis offspring, deterministic and symmetric, including legacy × Genesis', () => {
    const a = genesisAt(3, 11);
    const b = grownTo(3, 12); // legacy parent
    const x = breed(a, b, 99, T0).egg;
    expect(x.genome.version).toBe(2);
    expect(breed(b, a, 99, T0).egg).toEqual(x);
    expect(x.birthRarity).toBeGreaterThanOrEqual(0);
    expect(x.lineage.generation).toBe(2);
  });

  it('translates legacy genomes allele by allele', () => {
    const legacy = generateGenome(5);
    const up = upgradeGenome(legacy);
    expect(up.version).toBe(2);
    expect(up.alleles).toHaveLength(ALLELE_COUNT_V2);
    // Family alleles map 1:1 (dominance order differs only between crystal and void).
    expect(expressGenesis(up).family).toBe(expressTraits(legacy).family);
  });

  it('legacy × legacy keeps the v1.0 algorithm (legacy offspring)', () => {
    expect(breed(grownTo(3, 1), grownTo(3, 2), 5, T0).egg.genome.version).toBe(1);
  });
});

describe('format v3', () => {
  it('round-trips Genesis creatures completely', async () => {
    for (const tier of [0, 3, 5]) {
      const c = genesisAt(4, 40 + tier, tier);
      const decoded = await unpack(await pack(c, 'abcdefabcdefabcd'));
      expect(decoded.version).toBe(3);
      expect(decoded.creature).toEqual(c);
    }
    expect(FORMAT_VERSION).toBe(3);
  });

  it('rejects Genesis creatures in older formats and invalid Genesis fields', async () => {
    const c = genesisAt(3, 9);
    await expect(pack(c, '', { version: 2 })).rejects.toBeInstanceOf(CodecError);
    for (const patch of [{ birthRarity: 6 }, { evolutionPath: -1 }, { evolutionPath: 3 }]) {
      const body = serializeBody({ ...c, ...patch } as Creature, '', 3);
      await expect(unpack(Uint8Array.from([3, 0, ...body]))).rejects.toBeInstanceOf(CodecError);
    }
  });

  it('keeps links short', async () => {
    const c = genesisAt(5, 3, 4);
    const payload = encodeBase64Url(await pack(c, 'abcdefabcdefabcd'));
    expect(payload.length).toBeLessThan(700);
    expect((await unpack(decodeBase64Url(payload, 10_000))).creature).toEqual(c);
  });

  it('exposes all rarity views', () => {
    const p = rarityProfile(genesisAt(5, 8, 3));
    expect(p.birth).toBe(3);
    expect(p.collector.score).toBeGreaterThanOrEqual(p.genetic.score);
    expect(rarityProfile(grownTo(3, 1)).birth).toBeNull();
  });
});
