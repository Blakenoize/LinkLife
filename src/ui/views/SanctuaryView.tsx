import { useMemo, useState, type ReactElement } from 'react';
import { FILE_EXTENSION, FILE_MIME, exportBackupFile, exportCreatureFile, type ParsedFile } from '../../codec/file';
import { groupTimelines } from '../../core/lineage';
import { computeRarity } from '../../core/rarity';
import { useI18n } from '../../i18n';
import { CreatureArt } from '../../render/CreatureArt';
import { downloadText, fileSafe } from '../../share/download';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { familyLabel, stageLabel } from '../labels';
import { RarityBadge } from '../components/RarityBadge';
import { ImportPanel } from '../sheets/ImportPanel';
import type { StoredCreature } from '../../storage/db';

type SortKey = 'recent' | 'age' | 'rarity' | 'generation' | 'name';

function Card({ entry, active, timelines, onOpen, onDelete }: { entry: StoredCreature; active: boolean; timelines: number; onOpen: () => void; onDelete: () => void }): ReactElement {
  const game = useGame();
  const { t } = useI18n();
  const c = entry.creature;
  const rarity = useMemo(() => computeRarity(c), [c]);
  const name = c.name || t('sanctuary.unnamed');
  const exportOne = async (): Promise<void> => {
    downloadText(await exportCreatureFile(c, ''), `${fileSafe(c.name || 'egg')}${FILE_EXTENSION}`, FILE_MIME);
  };
  const tier = c.stage > 0 ? rarity.tier : 'common';
  return (
    <li className={`sanctuary-card rarity-${tier} ${active ? 'is-active' : ''} ${entry.favorite ? 'is-favorite' : ''}`}>
      <button type="button" className="card-main" onClick={onOpen} aria-label={t('sanctuary.select', { name })}>
        <span className="card-portrait" aria-hidden="true">
          <span className="card-creature">
            <CreatureArt creature={c} mood={c.sleeping ? 'sleeping' : 'content'} animated={false} title="" />
          </span>
          {active && <span className="badge badge-active">{t('sanctuary.activeBadge')}</span>}
          {timelines > 1 && <span className="badge">{t('sanctuary.timelines', { count: timelines })}</span>}
        </span>
        <span className="card-name">{name}</span>
        <span className="card-meta">{c.stage > 0 ? `${familyLabel(t, c)} · ${stageLabel(t, c.stage)}` : stageLabel(t, 0)}</span>
        <span className="card-meta">
          {/* An egg's rarity stays a secret until it hatches. */}
          {c.stage > 0 && <RarityBadge tier={rarity.tier} size="xs" />}
          <span className="card-gen">{`${t('card.generation')} ${c.lineage.generation}`}</span>
        </span>
      </button>
      <div className="card-tools">
        <button
          type="button"
          className={`icon-button ${entry.favorite ? 'is-fav' : ''}`}
          aria-pressed={entry.favorite}
          aria-label={entry.favorite ? t('sanctuary.unfavorite', { name }) : t('sanctuary.favorite', { name })}
          onClick={() => game.toggleFavorite(entry.id)}
        >
          <Icon name="star" size={18} filled={entry.favorite} />
        </button>
        <button type="button" className="icon-button" aria-label={`${t('sanctuary.export')}: ${name}`} onClick={() => void exportOne()}>
          <Icon name="download" size={18} />
        </button>
        <button type="button" className="icon-button danger" aria-label={`${t('sanctuary.delete')}: ${name}`} onClick={onDelete}>
          <Icon name="trash" size={18} />
        </button>
      </div>
    </li>
  );
}

export function SanctuaryView({ onOpen }: { onOpen: () => void }): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t, formatDate } = useI18n();
  const [sort, setSort] = useState<SortKey>('recent');
  const [favOnly, setFavOnly] = useState(false);
  const [dialog, setDialog] = useState<'import' | null>(null);
  const [toDelete, setToDelete] = useState<StoredCreature | null>(null);
  const [restore, setRestore] = useState<Extract<ParsedFile, { kind: 'backup' }> | null>(null);

  const timelines = useMemo(() => groupTimelines(state.entries.map((e) => e.creature)), [state.entries]);
  const rarityCache = useMemo(() => new Map(state.entries.map((e) => [e.id, computeRarity(e.creature).score])), [state.entries]);

  const list = useMemo(() => {
    const items = state.entries.filter((e) => !favOnly || e.favorite);
    const cmp: Record<SortKey, (a: StoredCreature, b: StoredCreature) => number> = {
      recent: (a, b) => b.addedAt - a.addedAt,
      age: (a, b) => b.creature.ageMinutes - a.creature.ageMinutes || a.creature.bornAt - b.creature.bornAt,
      rarity: (a, b) => (rarityCache.get(b.id) ?? 0) - (rarityCache.get(a.id) ?? 0),
      generation: (a, b) => b.creature.lineage.generation - a.creature.lineage.generation,
      name: (a, b) => a.creature.name.localeCompare(b.creature.name),
    };
    return [...items].sort(cmp[sort]);
  }, [state.entries, favOnly, sort, rarityCache]);

  const backup = async (): Promise<void> => {
    const text = await exportBackupFile(state.entries.map((e) => ({ creature: e.creature, favorite: e.favorite })), {
      activeId: state.activeId,
      achievements: state.achievements,
      settings: { language: state.settings.language, nickname: state.settings.nickname, country: state.settings.country },
      codex: state.codex,
    });
    downloadText(text, `linklife-backup-${new Date().toISOString().slice(0, 10)}${FILE_EXTENSION}`, FILE_MIME);
    game.toast('success', 'backup.done');
  };

  const conflicts = restore ? restore.creatures.filter((c) => state.entries.some((e) => e.id === c.decoded.creature.lineage.branchId)).length : 0;

  return (
    <section className="view sanctuary" aria-labelledby="sanctuary-title">
      <header className="view-header">
        <h1 id="sanctuary-title" className="title">
          {t('sanctuary.title')}
        </h1>
        <p className="lede">{t('sanctuary.subtitle')}</p>
      </header>
      {!state.persistent && <p className="notice warn">{t('sanctuary.storageWarning')}</p>}
      {state.corrupted > 0 && <p className="notice warn">{t('sanctuary.corrupted', { count: state.corrupted })}</p>}

      <div className="toolbar">
        <button type="button" className="primary" onClick={() => { game.newEgg(); onOpen(); }}>
          <Icon name="egg" size={18} />
          {t('sanctuary.newEgg')}
        </button>
        <button type="button" className="ghost" onClick={() => setDialog('import')}>
          <Icon name="upload" size={18} />
          {t('sanctuary.import')}
        </button>
        <button type="button" className="ghost" onClick={() => void backup()}>
          <Icon name="download" size={18} />
          {t('sanctuary.backup')}
        </button>
      </div>

      <div className="toolbar filters">
        <label className="field inline">
          <span>{t('sanctuary.sort')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            {(['recent', 'age', 'rarity', 'generation', 'name'] as const).map((k) => (
              <option key={k} value={k}>
                {t(`sanctuary.sort.${k}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />
          {t('sanctuary.favoritesOnly')}
        </label>
        <span className="hint">{t('sanctuary.count', { count: state.entries.length })}</span>
      </div>

      {list.length === 0 ? (
        <p className="hint center">{t('sanctuary.empty')}</p>
      ) : (
        <ul className="sanctuary-grid">
          {list.map((e) => (
            <Card
              key={e.id}
              entry={e}
              active={e.id === state.activeId}
              timelines={timelines.get(e.creature.lineage.lineageId)?.length ?? 1}
              onOpen={() => {
                game.select(e.id);
                onOpen();
              }}
              onDelete={() => setToDelete(e)}
            />
          ))}
        </ul>
      )}

      <Dialog open={dialog === 'import'} onClose={() => setDialog(null)} title={t('import.title')}>
        <ImportPanel
          allowBackup
          onCreature={(d) => {
            setDialog(null);
            game.showDecoded(d);
          }}
          onBackup={(parsed) => {
            setDialog(null);
            setRestore(parsed);
          }}
        />
        <p className="hint">{t('sanctuary.restore')}: {t('import.file')}</p>
      </Dialog>

      <Dialog open={restore !== null} onClose={() => setRestore(null)} title={t('restore.title')}>
        {restore && (
          <div className="stack">
            <p className="lede">{t('restore.summary', { count: restore.creatures.length, date: restore.exportedAt ? formatDate(restore.exportedAt) : '—' })}</p>
            {restore.rejected > 0 && <p className="notice warn">{t('restore.rejected', { count: restore.rejected })}</p>}
            {conflicts > 0 && <p className="hint">{t('restore.conflicts', { count: conflicts })}</p>}
            <button
              type="button"
              className="primary wide"
              onClick={async () => {
                const n = await game.restore(restore, false);
                setRestore(null);
                game.toast('success', 'restore.done', { count: n });
              }}
            >
              {t('restore.merge')}
            </button>
            {conflicts > 0 && (
              <button
                type="button"
                className="ghost wide"
                onClick={async () => {
                  const n = await game.restore(restore, true);
                  setRestore(null);
                  game.toast('success', 'restore.done', { count: n });
                }}
              >
                {t('restore.overwrite')}
              </button>
            )}
          </div>
        )}
      </Dialog>

      <Dialog open={toDelete !== null} onClose={() => setToDelete(null)} title={t('delete.title', { name: toDelete?.creature.name || t('sanctuary.unnamed') })}>
        <div className="stack">
          <p className="lede">{t('delete.body')}</p>
          <div className="row">
            <button type="button" className="ghost" onClick={() => setToDelete(null)}>
              {t('delete.cancel')}
            </button>
            <button
              type="button"
              className="danger-button"
              onClick={() => {
                if (toDelete) void game.remove(toDelete.id);
                setToDelete(null);
              }}
            >
              {t('delete.confirm')}
            </button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
