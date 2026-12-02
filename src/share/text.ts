/** Short, deterministic share captions (no automation, no spam: the user decides). */
import { expressTraits } from '../core/genetics';
import { hashSeed } from '../core/random';
import { STAGES, type Creature } from '../core/types';
import type { MessageKey, Translate } from '../i18n';

const CAPTIONS: MessageKey[] = ['caption.0', 'caption.1', 'caption.2', 'caption.3'];

export function shareCaption(creature: Creature, t: Translate, variant?: number): string {
  const family = t(`family.${expressTraits(creature.genome).family}` as MessageKey);
  const stage = t(`stage.${STAGES[creature.stage]}` as MessageKey);
  let options = CAPTIONS;
  if (creature.lineage.journeyCount < 2) options = options.filter((k) => k !== 'caption.2');
  if (creature.stage < 3) options = options.filter((k) => k !== 'caption.3');
  const pick = variant ?? hashSeed(creature.lineage.branchId, creature.journeyTotal) % options.length;
  const key = options[pick % options.length] ?? 'caption.0';
  return t(key, { name: creature.name || '?', family, stage, journeys: creature.lineage.journeyCount });
}
