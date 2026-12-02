/**
 * Renderer versions. Identical DNA → identical look within a renderer version.
 *  - 1: v1.0 renderer for legacy genomes (frozen, kept forever)
 *  - 2: v1.1 Genesis renderer for genome v2
 */
export const RENDERER_VERSION = 2;
export const LEGACY_RENDERER_VERSION = 1;

export function rendererFor(genomeVersion: 1 | 2): number {
  return genomeVersion === 2 ? 2 : 1;
}
