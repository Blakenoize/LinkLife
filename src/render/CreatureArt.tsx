/**
 * The one component the UI uses to draw any creature. Legacy genomes use the
 * frozen v1 renderer; Genesis genomes use renderer v2.
 */
import { useMemo, type ReactElement, type Ref } from 'react';
import type { Mood } from '../core/simulation';
import type { Creature } from '../core/types';
import { CreatureSvg, type Reaction } from './CreatureSvg';
import { computePhenotype } from './phenotype';
import { GenesisEgg, type HatchPhase } from './v2/egg';
import { GenesisSvg } from './v2/GenesisSvg';
import { computeLook } from './v2/look';

export type ArtInput = Pick<Creature, 'genome' | 'stage' | 'mutations' | 'aspects' | 'evolutionPath'>;

export interface CreatureArtProps {
  creature: ArtInput;
  mood: Mood;
  reaction?: Reaction | null;
  reactionKey?: number;
  animated?: boolean;
  hatching?: boolean;
  hatchPhase?: HatchPhase;
  eggGlow?: string;
  silhouette?: boolean;
  title: string;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

export function CreatureArt({ creature, mood, reaction, reactionKey, animated = true, hatching = false, hatchPhase, eggGlow = '#cdb8ff', silhouette, title, className, ref }: CreatureArtProps): ReactElement {
  const genesis = creature.genome.version === 2;
  const phenotype = useMemo(() => (genesis ? null : computePhenotype(creature)), [genesis, creature]);
  const look = useMemo(() => (genesis && creature.stage > 0 ? computeLook(creature) : null), [genesis, creature]);
  if (phenotype) {
    return <CreatureSvg ref={ref} phenotype={phenotype} mood={mood} reaction={reaction} reactionKey={reactionKey} animated={animated} hatching={hatching} title={title} className={`${className ?? ''}${silhouette ? ' g2-silhouette' : ''}`} />;
  }
  if (!look) return <GenesisEgg ref={ref} genome={creature.genome} phase={hatchPhase ?? (hatching ? 'crack' : 'idle')} glow={eggGlow} title={title} />;
  return <GenesisSvg ref={ref} look={look} mood={mood} reaction={reaction} reactionKey={reactionKey} animated={animated} silhouette={silhouette} title={title} className={className} />;
}

/** Accent colour of a creature (for card glows). */
export function creatureGlow(creature: ArtInput): string {
  if (creature.genome.version === 2 && creature.stage > 0) return computeLook(creature).colors.glow;
  return computePhenotype(creature).palette.glow;
}
