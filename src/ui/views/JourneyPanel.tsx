import { useState, type ReactElement, type RefObject } from 'react';
import type { Creature } from '../../core/types';
import { useI18n } from '../../i18n';
import { renderJourneyCard } from '../../share/card';
import { downloadBlob, fileSafe } from '../../share/download';
import { Icon, type IconName } from '../components/Icon';
import { eventLabel, familyLabel, stageLabel } from '../labels';
import { computePhenotype } from '../../render/phenotype';

const EVENT_ICONS: Record<string, IconName> = {
  birth: 'egg',
  hatch: 'sparkle',
  evolution: 'star',
  mutation: 'dna',
  handoff: 'share',
  offspring: 'heart',
  companion: 'heart',
  milestone: 'trophy',
  note: 'pencil',
};

export function JourneyPanel({ creature, svgRef }: { creature: Creature; svgRef?: RefObject<SVGSVGElement | null> }): ReactElement {
  const { t, formatDate, countryName } = useI18n();
  const [busy, setBusy] = useState(false);
  const entries = [...creature.journey].reverse();

  const exportImage = async (): Promise<void> => {
    const svg = svgRef?.current;
    if (!svg) return;
    setBusy(true);
    try {
      const rows = creature.journey.map((e) => ({
        title: `${eventLabel(t, e.event)}${e.country ? ` · ${countryName(e.country)}` : ''}`,
        detail: `${formatDate(e.at)} · ${e.nickname || t('journey.anonymous')} · ${t('journey.atStage', { stage: stageLabel(t, e.stage) })}`,
        quote: e.message || undefined,
      }));
      const blob = await renderJourneyCard(
        svg,
        creature.name,
        `${familyLabel(t, creature)} · ${t('journey.total', { shown: creature.journey.length, total: creature.journeyTotal })}`,
        rows,
        `LINKLIFE · ${t('app.tagline')}`,
        computePhenotype(creature).palette.glow,
        creature.genome.seed,
      );
      downloadBlob(blob, `${fileSafe(creature.name)}-journey.png`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <p className="hint">{t('journey.total', { shown: creature.journey.length, total: creature.journeyTotal })}</p>
        {svgRef && (
          <button type="button" className="ghost small" onClick={() => void exportImage()} disabled={busy}>
            <Icon name="image" size={18} />
            {t('journey.export')}
          </button>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="hint">{t('journey.empty')}</p>
      ) : (
        <ol className="timeline">
          {entries.map((e, i) => (
            <li key={`${e.at}-${i}`} className={`timeline-item event-${e.event}`}>
              <span className="timeline-dot" aria-hidden="true">
                <Icon name={EVENT_ICONS[e.event] ?? 'journey'} size={16} />
              </span>
              <div className="timeline-content">
                <p className="timeline-title">
                  {e.country ? <strong>{countryName(e.country)}</strong> : null}
                  {e.country ? ' — ' : null}
                  {eventLabel(t, e.event)}
                </p>
                <p className="timeline-meta">
                  {formatDate(e.at)} · {e.nickname || t('journey.anonymous')} · {t('journey.atStage', { stage: stageLabel(t, e.stage) })}
                </p>
                {e.message && <blockquote>{e.message}</blockquote>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
