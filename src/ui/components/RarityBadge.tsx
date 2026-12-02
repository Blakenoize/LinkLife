import type { ReactElement } from 'react';
import type { RarityTier } from '../../core/mutation';
import { useI18n } from '../../i18n';
import { rarityLabel } from '../labels';

/** Rarity gem badge; colours come from CSS (`.rarity-<tier>`). */
export function RarityBadge({ tier, size = 'md', label }: { tier: RarityTier; size?: 'xs' | 'md' | 'lg'; label?: string }): ReactElement {
  const { t } = useI18n();
  return (
    <span className={`rarity-badge rarity-${tier} rb-${size}`}>
      <span className="rarity-gem" aria-hidden="true" />
      {label ?? rarityLabel(t, tier)}
    </span>
  );
}
