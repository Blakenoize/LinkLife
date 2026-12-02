/** Shown when a creature arrives through a link or file. Never overwrites anything. */
import type { ReactElement } from 'react';
import { FORMAT_VERSION } from '../../codec/binary';
import { traitsOf } from '../../core/traits';
import { computeRarity } from '../../core/rarity';
import { moodOf } from '../../core/simulation';
import { rendererFor } from '../../core/version';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureArt } from '../../render/CreatureArt';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { playSfx } from '../audio';
import { useEffect } from 'react';
import { useGame } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS, eventLabel, familyLabel, rarityLabel, stageLabel } from '../labels';

export function ArrivalSheet({ onDone }: { onDone: () => void }): ReactElement | null {
  const game = useGame();
  const { arrival } = useGameState(game);
  const { t, countryName } = useI18n();
  const decoded = arrival?.status === 'ready' ? arrival.decoded : null;
  useEffect(() => {
    if (arrival?.status === 'ready') playSfx('arrive');
  }, [arrival?.status]);
  if (!arrival) return null;

  const close = (): void => {
    game.dismissArrival();
    onDone();
  };

  if (arrival.status === 'loading') {
    return (
      <Dialog open onClose={close} title={t('arrival.loading')}>
        <div className="center stack">
          <div className="loader" aria-hidden="true" />
        </div>
      </Dialog>
    );
  }

  if (arrival.status === 'error') {
    return (
      <Dialog open onClose={close} title={t('arrival.errorTitle')}>
        <div className="stack" data-testid="arrival-error">
          <p className="lede">{t(`error.${arrival.code}` as MessageKey)}</p>
          <p className="notice">
            <Icon name="info" size={18} />
            {t('arrival.errorSafe')}
          </p>
          <button type="button" className="primary wide" onClick={close}>
            {t('arrival.back')}
          </button>
        </div>
      </Dialog>
    );
  }

  const c = arrival.decoded.creature;
  const rarity = computeRarity(c);
  const last = [...c.journey].reverse().find((e) => e.message);
  const relation = arrival.relation;
  const adopt = (): void => {
    game.adoptArrival();
    onDone();
  };

  return (
    <Dialog open onClose={close} title={t('arrival.title')} className="arrival-sheet">
      <div className="stack center" data-testid="arrival">
        {decoded && (
          <div className="arrival-creature arrival-portal">
            <div className="portal-ring" aria-hidden="true" />
            <CreatureArt creature={c} mood={moodOf(c)} title={c.name || t('egg.title')} />
          </div>
        )}
        <h3 className="title">{c.name || t('egg.title')}</h3>
        <p className="subtitle">
          {familyLabel(t, c)} · {stageLabel(t, c.stage)} · {t(`personality.${traitsOf(c.genome).personality}` as MessageKey)}
        </p>
        {c.stage > 0 && (
          <span className="rarity-chip" style={{ color: RARITY_COLORS[rarity.tier], borderColor: RARITY_COLORS[rarity.tier] }}>
            {rarityLabel(t, rarity.tier)}
          </span>
        )}
        <p className="lede">{t('arrival.subtitle', { name: c.name || t('egg.title') })}</p>
        <dl className="facts">
          <div>
            <dt>{t('stat.journeys')}</dt>
            <dd>{c.lineage.journeyCount}</dd>
          </div>
          <div>
            <dt>{t('stat.generation')}</dt>
            <dd>{c.lineage.generation}</dd>
          </div>
          <div>
            <dt>{t('arrival.entries')}</dt>
            <dd>{c.journeyTotal}</dd>
          </div>
        </dl>
        {last && (
          <figure className="last-words">
            <figcaption>{t('arrival.lastWords')}</figcaption>
            <blockquote>{last.message}</blockquote>
            <p className="timeline-meta">
              — {last.nickname || t('journey.anonymous')}
              {last.country ? `, ${countryName(last.country)}` : ''} · {eventLabel(t, last.event)}
            </p>
          </figure>
        )}
        {arrival.decoded.version < FORMAT_VERSION && <p className="hint">{t('arrival.oldFormat', { version: arrival.decoded.version })}</p>}
        {arrival.decoded.rendererVersion > rendererFor(arrival.decoded.creature.genome.version) && <p className="hint">{t('arrival.newRenderer')}</p>}
        <p className="notice">
          <Icon name="info" size={18} />
          {relation.kind === 'parallel'
            ? t('arrival.parallel')
            : relation.kind === 'already-adopted'
              ? t('arrival.alreadyAdopted')
              : relation.kind === 'same-branch'
                ? t('arrival.sameBranch')
                : t('arrival.newSafe')}
        </p>
        {relation.kind === 'already-adopted' ? (
          <div className="stack wide">
            <button
              type="button"
              className="primary wide"
              onClick={() => {
                game.select(relation.branchId);
                close();
              }}
            >
              {t('arrival.openExisting')}
            </button>
            <button type="button" className="ghost wide" onClick={adopt}>
              {t('arrival.adoptAnother')}
            </button>
          </div>
        ) : (
          <button type="button" className="cta wide" onClick={adopt}>
            <Icon name="heart" />
            {t('arrival.adopt')}
          </button>
        )}
        <button type="button" className="ghost wide" onClick={close}>
          {t('arrival.visit')}
        </button>
      </div>
    </Dialog>
  );
}
