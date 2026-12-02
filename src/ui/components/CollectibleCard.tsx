/** In-app preview of the collectible creature card (mirrors the PNG export). */
import { useMemo, type ReactElement, type Ref } from 'react';
import { computeRarity } from '../../core/rarity';
import { traitsOf } from '../../core/traits';
import type { Creature } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureArt } from '../../render/CreatureArt';
import { Habitat } from '../../render/Habitat';
import { familyLabel, stageLabel } from '../labels';
import { RarityBadge } from './RarityBadge';

export function CollectibleCard({ creature, fingerprint, svgRef, habitatRef }: { creature: Creature; fingerprint: string; svgRef?: Ref<SVGSVGElement>; habitatRef?: Ref<HTMLDivElement> }): ReactElement {
  const { t } = useI18n();
  const traits = traitsOf(creature.genome);
  const rarity = useMemo(() => computeRarity(creature), [creature]);
  const hatched = creature.stage > 0;
  return (
    <article className={`ccard rarity-${hatched ? rarity.tier : 'common'}`} aria-label={t('share.preview')}>
      <div className="ccard-inner">
        <header className="ccard-head">
          <div>
            <h3 className="ccard-name">{hatched ? creature.name : t('egg.title')}</h3>
            <p className="ccard-sub">
              {hatched ? `${familyLabel(t, creature)} · ${stageLabel(t, creature.stage)}` : stageLabel(t, 0)}
            </p>
          </div>
          {hatched && <RarityBadge tier={rarity.tier} />}
        </header>
        <div className="ccard-portrait">
          <div ref={habitatRef} className="ccard-habitat">
            <Habitat family={traits.family} hour={12} sleeping={false} sad={false} happy />
          </div>
          <div className="ccard-creature">
            <CreatureArt ref={svgRef} creature={creature} mood="happy" title={creature.name || t('egg.title')} />
          </div>
        </div>
        <dl className="ccard-stats">
          <div>
            <dt>{t('card.personality')}</dt>
            <dd>{hatched ? t(`personality.${traits.personality}` as MessageKey) : '?'}</dd>
          </div>
          <div>
            <dt>{t('card.generation')}</dt>
            <dd>{creature.lineage.generation}</dd>
          </div>
          <div>
            <dt>{t('card.journeys')}</dt>
            <dd>{creature.lineage.journeyCount}</dd>
          </div>
        </dl>
        <footer className="ccard-foot">
          <code>{fingerprint ? `${t('card.dna')} ${fingerprint}` : '…'}</code>
          <span className="ccard-brand">LINKLIFE</span>
        </footer>
      </div>
    </article>
  );
}
