import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { generateGenome } from '../../src/core/genetics';
import { CreatureSvg } from '../../src/render/CreatureSvg';
import { computePhenotype, RENDERER_VERSION } from '../../src/render/phenotype';
import type { Stage } from '../../src/core/types';

const render = (seed: number, stage: Stage) =>
  renderToStaticMarkup(
    createElement(CreatureSvg, {
      phenotype: computePhenotype({ genome: generateGenome(seed), stage, mutations: [], aspects: [] }),
      mood: 'content',
      title: 't',
      animated: false,
    }),
  );

describe('procedural renderer', () => {
  it('derives an identical phenotype from identical DNA', () => {
    for (let s = 0; s < 50; s++) {
      const input = { genome: generateGenome(s), stage: 3 as Stage, mutations: [], aspects: [1, 2] };
      expect(computePhenotype(input)).toEqual(computePhenotype(structuredClone(input)));
    }
  });

  it('renders identical SVG markup for identical DNA', () => {
    expect(render(77, 3)).toBe(render(77, 3));
    expect(render(77, 3)).not.toBe(render(78, 3));
    expect(render(77, 3)).toContain(`data-renderer="${RENDERER_VERSION}"`);
  });

  it('changes visibly with evolution stage', () => {
    const a = computePhenotype({ genome: generateGenome(5), stage: 1, mutations: [], aspects: [] });
    const b = computePhenotype({ genome: generateGenome(5), stage: 5, mutations: [], aspects: [0, 0, 0, 0] });
    expect(b.r).toBeGreaterThan(a.r);
    expect(b.features.celestialRing).toBe(true);
    expect(b.eyes.glowing).toBe(true);
    expect(b.particles.length).toBeGreaterThan(0);
  });

  it('shows behaviour-driven evolution features', () => {
    const genome = generateGenome(11);
    const zephyr = computePhenotype({ genome, stage: 3, mutations: [], aspects: [2, 2] });
    expect(zephyr.wings.type).not.toBe('none');
    const valor = computePhenotype({ genome, stage: 3, mutations: [], aspects: [4, 4] });
    expect(valor.horns.type).not.toBe('none');
  });

  it('keeps dormant mutations hidden until their stage', () => {
    const genome = generateGenome(3);
    const halo = { id: 5, stage: 3 as Stage, at: 0 };
    expect(computePhenotype({ genome, stage: 1, mutations: [halo], aspects: [] }).features.halo).toBe(false);
    expect(computePhenotype({ genome, stage: 3, mutations: [halo], aspects: [0, 0] }).features.halo).toBe(true);
  });

  it('never renders user text as markup', () => {
    const html = renderToStaticMarkup(
      createElement(CreatureSvg, {
        phenotype: computePhenotype({ genome: generateGenome(1), stage: 2, mutations: [], aspects: [0] }),
        mood: 'happy',
        title: '<img src=x onerror=alert(1)>',
        animated: true,
      }),
    );
    expect(html).not.toContain('<img');
  });
});
