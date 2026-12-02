import { useMemo, type ReactElement } from 'react';
import { familyDef } from '../../core/species';
import type { AncestorRef, Creature } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureSvg } from '../../render/CreatureSvg';
import { computePhenotype } from '../../render/phenotype';
import { useGame } from '../context';
import { useGameState } from '../game';
import { stageLabel } from '../labels';

function AncestorNode({ a, label }: { a: AncestorRef | undefined; label: string }): ReactElement {
  const { t } = useI18n();
  if (!a) {
    return (
      <div className="tree-node tree-unknown">
        <span className="tree-label">{label}</span>
        <span>{t('lineage.unknown')}</span>
      </div>
    );
  }
  const fam = familyDef(a.family);
  return (
    <div className="tree-node">
      <span className="tree-dot" style={{ background: `hsl(${(fam.hue[0] + fam.hue[1]) / 2} ${fam.saturation[1]}% ${Math.max(45, fam.lightness[1])}%)` }} aria-hidden="true" />
      <span className="tree-label">{label}</span>
      <strong>{a.name || '—'}</strong>
      <span className="tree-meta">
        {t(`family.${fam.id}` as MessageKey)} · {t('stat.generation')} {a.generation}
      </span>
    </div>
  );
}

const short = (id: string): string => (id ? `${id.slice(0, 4)}…${id.slice(-4)}` : '—');

export function LineagePanel({ creature }: { creature: Creature }): ReactElement {
  const { t } = useI18n();
  const game = useGame();
  const { entries } = useGameState(game);
  const anc = (slot: number): AncestorRef | undefined => creature.lineage.ancestors.find((a) => a.slot === slot);
  const parallels = useMemo(
    () => entries.filter((e) => e.creature.lineage.lineageId === creature.lineage.lineageId && e.id !== creature.lineage.branchId),
    [entries, creature.lineage],
  );
  const l = creature.lineage;
  const hasParents = l.ancestors.length > 0;

  return (
    <div className="panel">
      <h3>{t('lineage.title')}</h3>
      {hasParents ? (
        <div className="tree" role="group" aria-label={t('lineage.title')}>
          {(anc(2) || anc(3) || anc(4) || anc(5)) && (
            <div className="tree-row">
              {[2, 3, 4, 5].map((s) => (
                <AncestorNode key={s} a={anc(s)} label={t('lineage.grandparent')} />
              ))}
            </div>
          )}
          <div className="tree-row">
            <AncestorNode a={anc(0)} label={t('lineage.parentA')} />
            <AncestorNode a={anc(1)} label={t('lineage.parentB')} />
          </div>
          <div className="tree-row">
            <div className="tree-node tree-self">
              <strong>{creature.name || t('sanctuary.unnamed')}</strong>
              <span className="tree-meta">
                {t('stat.generation')} {l.generation}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="hint">{t('lineage.wild')}</p>
      )}

      <h3>{t('lineage.timeline')}</h3>
      <dl className="kv">
        <div>
          <dt>{t('lineage.generation')}</dt>
          <dd>{l.generation}</dd>
        </div>
        <div>
          <dt>{t('lineage.journeyCount')}</dt>
          <dd>{l.journeyCount}</dd>
        </div>
        <div>
          <dt>{t('lineage.branchDepth')}</dt>
          <dd>{l.branchDepth}</dd>
        </div>
        <div>
          <dt>{t('lineage.lineageId')}</dt>
          <dd>
            <code title={l.lineageId}>{short(l.lineageId)}</code>
          </dd>
        </div>
        <div>
          <dt>{t('lineage.branchId')}</dt>
          <dd>
            <code title={l.branchId}>{short(l.branchId)}</code>
          </dd>
        </div>
        <div>
          <dt>{t('lineage.parentSnapshot')}</dt>
          <dd>{l.parentSnapshotId ? <code title={l.parentSnapshotId}>{short(l.parentSnapshotId)}</code> : t('lineage.original')}</dd>
        </div>
      </dl>

      <h3>{t('lineage.parallelTitle')}</h3>
      <p className="hint">{t('lineage.parallelExplain')}</p>
      {parallels.length === 0 ? (
        <p className="hint">{t('lineage.parallelNone')}</p>
      ) : (
        <ul className="parallel-list">
          {parallels.map((e) => (
            <li key={e.id}>
              <span className="mini-creature" aria-hidden="true">
                <CreatureSvg phenotype={computePhenotype(e.creature)} mood="content" animated={false} title="" />
              </span>
              <span>
                <strong>{e.creature.name || t('sanctuary.unnamed')}</strong>
                <small>
                  {stageLabel(t, e.creature.stage)} · <code>{short(e.id)}</code>
                </small>
              </span>
              <button type="button" className="ghost small" onClick={() => game.select(e.id)}>
                {t('lineage.open')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
