/** Generates docs/genesis-gallery.html: 72 random Genesis creatures across birth tiers and stages. */
import { test } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { GenesisSvg } from '../../src/render/v2/GenesisSvg';
import { computeLook } from '../../src/render/v2/look';
import { expressGenesis, generateGenomeV2 } from '../../src/core/genesis/genome';
import { createRng2 } from '../../src/core/genesis/rng';
import { MUTATIONS, eligibleMutations } from '../../src/core/mutation';
import type { Stage } from '../../src/core/types';

test('gallery', () => {
  const rng = createRng2(20261202);
  let cells = '';
  for (let i = 0; i < 72; i++) {
    const seed = rng.u32();
    const tier = [0, 0, 0, 1, 1, 2, 3, 4, 5][rng.int(9)] ?? 0;
    const stage = ([2, 3, 3, 4, 4, 5] as Stage[])[rng.int(6)] ?? 3;
    const genome = generateGenomeV2(seed, tier);
    const t = expressGenesis(genome);
    const pool = eligibleMutations([], stage, 2, t.family);
    const mutations = rng.int(3) === 0 && pool.length ? [{ id: pool[rng.int(pool.length)] as number, stage: 1 as Stage, at: 0 }] : [];
    const look = computeLook({ genome, stage, mutations, aspects: Array.from({ length: stage - 1 }, () => rng.int(6)), evolutionPath: stage >= 3 ? rng.int(3) : -1 });
    const label = `${t.family} · ${t.body} · T${tier} · S${stage}${mutations.length ? ` · ${MUTATIONS[mutations[0]!.id]!.key}` : ''}`;
    cells += `<figure><div class="c">${renderToStaticMarkup(createElement(GenesisSvg, { look, mood: 'happy', title: label, animated: false }))}</div><figcaption>${label}</figcaption></figure>`;
  }
  writeFileSync(
    'docs/genesis-gallery.html',
    `<!doctype html><meta charset="utf-8"><title>LINKLIFE Genesis gallery</title><style>body{background:#0b0d1f;color:#b9b6d3;font:11px system-ui;margin:12px;display:grid;grid-template-columns:repeat(8,1fr);gap:6px}figure{margin:0;text-align:center}.c{aspect-ratio:1}figcaption{min-height:2.6em}</style>${cells}`,
  );
});
