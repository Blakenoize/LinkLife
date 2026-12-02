/** Lineage screen: family tree, timeline and journey of the active creature. */
import { useMemo, useRef, useState, type ReactElement } from 'react';
import { computeRarity } from '../../core/rarity';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureArt } from '../../render/CreatureArt';
import { RarityBadge } from '../components/RarityBadge';
import { useGame } from '../context';
import { useGameState } from '../game';
import { familyLabel, stageLabel } from '../labels';
import { JourneyPanel } from './JourneyPanel';
import { LineagePanel } from './LineagePanel';

export function LineageView(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const [tab, setTab] = useState<'tree' | 'journey'>('tree');
  const svgRef = useRef<SVGSVGElement>(null);
  const creature = state.entries.find((e) => e.id === state.activeId)?.creature;
  const rarity = useMemo(() => (creature && creature.stage > 0 ? computeRarity(creature) : null), [creature]);
  if (!creature) return <p className="lede center">{t('app.loading')}</p>;
  const name = creature.name || t('egg.title');
  return (
    <section className="view lineage-view" aria-labelledby="lineage-title">
      <header className="lineage-head panel">
        <div className="lineage-portrait">
          <CreatureArt ref={svgRef} creature={creature} mood="content" animated={false} title={name} />
        </div>
        <div>
          <h1 id="lineage-title" className="title">
            {t('lineage.view.title')}
          </h1>
          <p className="lede">
            {name}
            {creature.stage > 0 && ` · ${familyLabel(t, creature)} · ${stageLabel(t, creature.stage)}`}
          </p>
          {rarity && <RarityBadge tier={rarity.tier} />}
          <p className="hint">{t('lineage.view.subtitle', { name })}</p>
        </div>
      </header>
      <div className="tabs tabs-2" role="tablist" aria-label={t('lineage.view.title')}>
        {(['tree', 'journey'] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className="tab" onClick={() => setTab(id)}>
            {t(`lineage.tab.${id}` as MessageKey)}
          </button>
        ))}
      </div>
      <div className="tabpanel" role="tabpanel">
        {tab === 'tree' ? <LineagePanel creature={creature} /> : <JourneyPanel creature={creature} svgRef={svgRef} />}
      </div>
    </section>
  );
}
