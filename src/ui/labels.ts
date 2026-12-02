/** Small helpers turning core ids into translated labels. */
import { expressTraits } from '../core/genetics';
import { MUTATIONS, type RarityTier } from '../core/mutation';
import { ASPECTS, STAGES, type Creature, type JourneyEventId, type Stage } from '../core/types';
import type { MessageKey, Translate } from '../i18n';

export const stageLabel = (t: Translate, stage: Stage): string => t(`stage.${STAGES[stage]}` as MessageKey);
export const familyLabel = (t: Translate, c: Pick<Creature, 'genome'>): string => t(`family.${expressTraits(c.genome).family}` as MessageKey);
export const rarityLabel = (t: Translate, tier: RarityTier): string => t(`rarity.${tier}` as MessageKey);
export const mutationLabel = (t: Translate, id: number): string => t(`mutation.${MUTATIONS[id]?.key ?? 'halo'}` as MessageKey);
export const aspectLabel = (t: Translate, index: number): string => t(`aspect.${ASPECTS[index] ?? 'harmony'}` as MessageKey);
export const eventLabel = (t: Translate, e: JourneyEventId): string => t(`journey.event.${e}` as MessageKey);

export const RARITY_COLORS: Record<RarityTier, string> = {
  common: '#b9b6d3',
  uncommon: '#7fe0b0',
  rare: '#6ec3ff',
  epic: '#c38bff',
  legendary: '#ffc861',
  mythic: '#ff7ad9',
};

export function formatAge(t: Translate, minutes: number): string {
  if (minutes < 1) return t('common.justNow');
  if (minutes < 60) return t('common.minutes', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return t('common.hours', { n: hours });
  return t('common.days', { n: Math.floor(hours / 24) });
}
