import { useMemo, useState, type ReactElement } from 'react';
import { BREEDING_MIN_STAGE, breedingBlockers } from '../../core/breeding';
import type { Creature } from '../../core/types';
import { useI18n } from '../../i18n';
import { CreatureSvg } from '../../render/CreatureSvg';
import { computePhenotype } from '../../render/phenotype';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { familyLabel, stageLabel } from '../labels';
import { ImportPanel } from './ImportPanel';

function Mini({ creature }: { creature: Creature }): ReactElement {
  const ph = useMemo(() => computePhenotype(creature), [creature]);
  return <CreatureSvg phenotype={ph} mood="happy" animated={false} title={creature.name} />;
}

export function BreedSheet({ creature, onClose }: { creature: Creature; onClose: () => void }): ReactElement {
  const game = useGame();
  const { entries } = useGameState(game);
  const { t } = useI18n();
  const [partner, setPartner] = useState<{ creature: Creature; external: boolean } | null>(null);
  const [done, setDone] = useState<{ id: string; partnerName: string } | null>(null);

  const candidates = entries.filter((e) => e.id !== creature.lineage.branchId && e.creature.stage >= BREEDING_MIN_STAGE);
  const blockers = partner ? breedingBlockers(creature, partner.creature) : [];

  const create = (): void => {
    if (!partner || blockers.length > 0) return;
    const egg = game.breedWith(partner.creature);
    if (egg) setDone({ id: egg.id, partnerName: partner.creature.name });
  };

  return (
    <Dialog open onClose={onClose} title={t('breed.title', { name: creature.name })}>
      {done ? (
        <div className="center stack">
          <Icon name="egg" size={48} />
          <p className="lede">{t('breed.done', { a: creature.name, b: done.partnerName })}</p>
          <button
            type="button"
            className="primary wide"
            onClick={() => {
              game.select(done.id);
              onClose();
            }}
          >
            {t('breed.view')}
          </button>
        </div>
      ) : (
        <>
          <p className="lede">{t('breed.intro')}</p>
          <div className="pair">
            <div className="pair-slot">
              <Mini creature={creature} />
              <strong>{creature.name}</strong>
            </div>
            <Icon name="heart" size={28} />
            <div className="pair-slot">
              {partner ? (
                <>
                  <Mini creature={partner.creature} />
                  <strong>{partner.creature.name}</strong>
                </>
              ) : (
                <span className="pair-empty">?</span>
              )}
            </div>
          </div>

          <h3>{t('breed.fromSanctuary')}</h3>
          {candidates.length === 0 ? (
            <p className="hint">{t('breed.noPartners')}</p>
          ) : (
            <div className="choice-list" role="radiogroup" aria-label={t('breed.partner')}>
              {candidates.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  role="radio"
                  aria-checked={partner?.creature.lineage.branchId === e.id}
                  className="choice"
                  onClick={() => setPartner({ creature: e.creature, external: false })}
                >
                  <span className="mini-creature" aria-hidden="true">
                    <Mini creature={e.creature} />
                  </span>
                  <span>
                    <strong>{e.creature.name}</strong>
                    <small>
                      {familyLabel(t, e.creature)} · {stageLabel(t, e.creature.stage)}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}

          <h3>{t('breed.external')}</h3>
          <ImportPanel onCreature={(d) => setPartner({ creature: d.creature, external: true })} />
          {partner?.external && <p className="hint">{t('breed.externalStays')}</p>}

          {blockers.includes('parent-a-too-young') && <p className="field-error">{t('breed.tooYoung', { name: creature.name })}</p>}
          {blockers.includes('parent-b-too-young') && partner && <p className="field-error">{t('breed.tooYoung', { name: partner.creature.name })}</p>}
          {blockers.includes('same-timeline') && <p className="field-error">{t('breed.sameTimeline')}</p>}

          <button type="button" className="cta" disabled={!partner || blockers.length > 0} onClick={create}>
            <Icon name="egg" />
            {t('breed.create')}
          </button>
        </>
      )}
    </Dialog>
  );
}
