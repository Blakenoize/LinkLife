/** Discovery Codex — the local bestiary. Unknown entries stay silhouettes. */
import { useMemo, useState, type ReactElement } from 'react';
import { CODEX_KEYS, progress } from '../../core/codex';
import { BODY_SHAPES_V2, EVOLUTION_PATHS, GENESIS_FAMILIES, PERSONALITY_TENDENCY, type GenesisFamily } from '../../core/genesis/catalog';
import { expressGenesis, generateGenomeV2 } from '../../core/genesis/genome';
import { BIRTH_OUTCOMES, BIRTH_SPACE, BIRTH_TIERS } from '../../core/genesis/rarity';
import { MUTATIONS } from '../../core/mutation';
import { PERSONALITY_IDS } from '../../core/personality';
import type { Stage } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureArt, type ArtInput } from '../../render/CreatureArt';
import { Habitat } from '../../render/Habitat';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS } from '../labels';

type Tab = keyof typeof CODEX_KEYS;
type Filter = 'all' | 'found' | 'unknown';

const seedCache = new Map<string, number>();

/** A deterministic reference genome that expresses the given body shape. */
function referenceSeed(body: string): number {
  const hit = seedCache.get(body);
  if (hit !== undefined) return hit;
  for (let s = 1; s < 50_000; s++) {
    if (expressGenesis(generateGenomeV2(s, 3)).body === body) {
      seedCache.set(body, s);
      return s;
    }
  }
  return 1;
}

function reference(body: string, stage: Stage, path: number): ArtInput {
  return { genome: generateGenomeV2(referenceSeed(body), 3), stage, mutations: [], aspects: Array.from({ length: Math.max(0, stage - 1) }, () => 0), evolutionPath: stage >= 3 ? path : -1 };
}

function Entry({ found, art, title, subtitle, onOpen, number }: { found: boolean; art?: ArtInput; title: string; subtitle?: string; onOpen?: () => void; number?: number }): ReactElement {
  const { t } = useI18n();
  const content = (
    <>
      {number !== undefined && <span className="codex-number">#{String(number).padStart(3, '0')}</span>}
      {art && (
        <span className="codex-art" aria-hidden="true">
          <CreatureArt creature={art} mood="content" animated={false} silhouette={!found} title="" />
        </span>
      )}
      <span className="codex-name">{found ? title : t('codex.unknown')}</span>
      {subtitle && <span className="codex-sub">{found ? subtitle : t('codex.locked')}</span>}
    </>
  );
  return (
    <li className={`codex-entry ${found ? 'is-found' : 'is-unknown'}`}>
      {onOpen ? (
        <button type="button" className="codex-button" onClick={onOpen} aria-label={found ? t('codex.openProfile', { name: title }) : t('codex.locked')}>
          {content}
        </button>
      ) : (
        <div className="codex-button">{content}</div>
      )}
    </li>
  );
}

function FamilyProfile({ family, seen, onClose }: { family: GenesisFamily; seen: Record<string, number>; onClose: () => void }): ReactElement {
  const { t, formatDate } = useI18n();
  const at = seen[`family:${family}`];
  const bodies = BODY_SHAPES_V2.filter((b) => b.family === family);
  return (
    <Dialog open onClose={onClose} title={t(`family.${family}` as MessageKey)}>
      <div className="codex-profile">
        <div className="codex-habitat">
          <Habitat family={family} hour={12} sleeping={false} sad={false} happy />
          <div className="codex-habitat-creature">
            <CreatureArt creature={reference(bodies[0]?.id ?? 'orb', 3, 0)} mood="happy" title={t(`family.${family}` as MessageKey)} />
          </div>
        </div>
        {at !== undefined && <p className="hint">{t('codex.firstSeen', { date: formatDate(at) })}</p>}
        <h3>{t('codex.lore')}</h3>
        <p className="lede">{t(`lore.${family}` as MessageKey)}</p>
        <h3>{t('codex.habitat')}</h3>
        <p className="lede">{t(`habitat.${family}` as MessageKey)}</p>
        <h3>{t('codex.tendency')}</h3>
        <p className="lede">{PERSONALITY_TENDENCY[family].map((p) => t(`personality.${p}` as MessageKey)).join(' · ')}</p>
        <h3>{t('codex.species')}</h3>
        <ul className="chips">
          {bodies.map((b) => (
            <li key={b.id} className={`chip ${seen[`species:${b.id}`] !== undefined ? '' : 'chip-dormant'}`}>
              {seen[`species:${b.id}`] !== undefined ? t(`body.${b.id}` as MessageKey) : t('codex.unknown')}
            </li>
          ))}
        </ul>
        <h3>{t('codex.paths')}</h3>
        <ul className="chips">
          {EVOLUTION_PATHS[family].map((p) => (
            <li key={p} className={`chip ${seen[`path:${family}:${p}`] !== undefined ? '' : 'chip-dormant'}`}>
              {seen[`path:${family}:${p}`] !== undefined ? t(`path.${p}` as MessageKey) : t('codex.unknown')}
            </li>
          ))}
        </ul>
      </div>
    </Dialog>
  );
}

export function CodexView(): ReactElement {
  const game = useGame();
  const { codex } = useGameState(game);
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('families');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [profile, setProfile] = useState<GenesisFamily | null>(null);
  const seen = codex.seen;
  const has = (k: string) => seen[k] !== undefined;
  const q = query.trim().toLocaleLowerCase();
  const keep = (found: boolean, label: string) => (filter === 'all' || (filter === 'found') === found) && (!q || (found && label.toLocaleLowerCase().includes(q)));

  const tabs: Tab[] = ['families', 'species', 'evolutions', 'mutations', 'personalities', 'rarities'];
  const totals = useMemo(() => Object.fromEntries(tabs.map((k) => [k, progress(codex, k)])) as Record<Tab, { found: number; total: number }>, [codex]); // eslint-disable-line react-hooks/exhaustive-deps

  let items: ReactElement[];
  if (tab === 'families') {
    items = GENESIS_FAMILIES.filter((f) => keep(has(`family:${f}`), t(`family.${f}` as MessageKey))).map((f) => (
      <Entry key={f} number={GENESIS_FAMILIES.indexOf(f) + 1} found={has(`family:${f}`)} art={reference(BODY_SHAPES_V2.find((b) => b.family === f)?.id ?? 'orb', 3, 0)} title={t(`family.${f}` as MessageKey)} subtitle={t(`familyDesc.${f}` as MessageKey)} onOpen={has(`family:${f}`) ? () => setProfile(f) : undefined} />
    ));
  } else if (tab === 'species') {
    items = BODY_SHAPES_V2.filter((b) => keep(has(`species:${b.id}`), t(`body.${b.id}` as MessageKey))).map((b) => (
      <Entry key={b.id} number={BODY_SHAPES_V2.indexOf(b) + 1} found={has(`species:${b.id}`)} art={reference(b.id, 3, 0)} title={t(`body.${b.id}` as MessageKey)} subtitle={t(`family.${b.family}` as MessageKey)} />
    ));
  } else if (tab === 'evolutions') {
    items = GENESIS_FAMILIES.flatMap((f) =>
      EVOLUTION_PATHS[f].map((p, i) => ({ f, p, i })),
    )
      .filter(({ f, p }) => keep(has(`path:${f}:${p}`), t(`path.${p}` as MessageKey)))
      .map(({ f, p, i }) => (
        <Entry key={`${f}${p}`} number={GENESIS_FAMILIES.indexOf(f) * 3 + i + 1} found={has(`path:${f}:${p}`)} art={reference(BODY_SHAPES_V2.find((b) => b.family === f)?.id ?? 'orb', 5, i)} title={t(`path.${p}` as MessageKey)} subtitle={t(`family.${f}` as MessageKey)} />
      ));
  } else if (tab === 'mutations') {
    items = MUTATIONS.filter((m) => keep(has(`mutation:${m.key}`), t(`mutation.${m.key}` as MessageKey))).map((m) => (
      <li key={m.key} className={`codex-row ${has(`mutation:${m.key}`) ? 'is-found' : 'is-unknown'}`}>
        <span className="codex-dot" style={{ background: has(`mutation:${m.key}`) ? RARITY_COLORS[m.tier] : undefined }} />
        <span>
          <strong>{has(`mutation:${m.key}`) ? t(`mutation.${m.key}` as MessageKey) : t('codex.unknown')}</strong>
          <small>
            {t(`rarity.${m.tier}` as MessageKey)}
            {has(`mutation:${m.key}`) && ` · ${m.effect.kind === 'stat' ? t(`mutationStat.${m.effect.stat}` as MessageKey) : t(`mutationKind.${m.effect.kind}` as MessageKey)}`}
          </small>
        </span>
      </li>
    ));
  } else if (tab === 'personalities') {
    items = PERSONALITY_IDS.filter((p) => keep(has(`personality:${p}`), t(`personality.${p}` as MessageKey))).map((p) => (
      <li key={p} className={`codex-row ${has(`personality:${p}`) ? 'is-found' : 'is-unknown'}`}>
        <span className="codex-dot" />
        <span>
          <strong>{has(`personality:${p}`) ? t(`personality.${p}` as MessageKey) : t('codex.unknown')}</strong>
          <small>{has(`personality:${p}`) ? t(`personalityDesc.${p}` as MessageKey) : t('codex.locked')}</small>
        </span>
      </li>
    ));
  } else {
    items = BIRTH_TIERS.filter((r) => r !== 'origin')
      .filter((r) => keep(has(`birth:${r}`), t(`birth.${r}` as MessageKey)))
      .map((r) => (
        <li key={r} className={`codex-row ${has(`birth:${r}`) ? 'is-found' : 'is-unknown'}`}>
          <span className="codex-dot" style={{ background: RARITY_COLORS[r as keyof typeof RARITY_COLORS] }} />
          <span>
            <strong>{t(`birth.${r}` as MessageKey)}</strong>
            <small>
              {((BIRTH_OUTCOMES[r] / BIRTH_SPACE) * 100).toLocaleString(undefined, { maximumSignificantDigits: 4 })} % · {has(`birth:${r}`) ? '✓' : t('codex.locked')}
            </small>
          </span>
        </li>
      ));
  }

  const list = tab === 'families' || tab === 'species' || tab === 'evolutions';
  return (
    <section className="view codex" aria-labelledby="codex-title">
      <header className="view-header">
        <h1 id="codex-title" className="title">
          {t('codex.title')}
        </h1>
        <p className="lede">{t('codex.subtitle')}</p>
        <p className="notice">
          <Icon name="info" size={18} />
          {t('codex.local')}
        </p>
      </header>
      <div className="codex-tabs" role="tablist" aria-label={t('codex.title')}>
        {tabs.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className="tab" onClick={() => setTab(k)}>
            {t(`codex.tab.${k}` as MessageKey)}
            <small>
              {totals[k].found}/{totals[k].total}
            </small>
          </button>
        ))}
      </div>
      <div className="toolbar filters">
        <label className="field inline grow">
          <span className="visually-hidden">{t('codex.search')}</span>
          <input type="search" value={query} placeholder={t('codex.search')} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="field inline">
          <span>{t('codex.filter')}</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            <option value="all">{t('codex.filter.all')}</option>
            <option value="found">{t('codex.filter.found')}</option>
            <option value="unknown">{t('codex.filter.unknown')}</option>
          </select>
        </label>
      </div>
      <div className="codex-progress" role="status">
        <span>{t('codex.progress', { found: totals[tab].found, total: totals[tab].total })}</span>
        <div className="stat-track">
          <div className="stat-fill" style={{ width: `${Math.round((totals[tab].found / Math.max(1, totals[tab].total)) * 100)}%` }} />
        </div>
      </div>
      {items.length === 0 ? <p className="hint center">{t('codex.noResults')}</p> : <ul className={list ? 'codex-grid' : 'codex-list'}>{items}</ul>}
      {profile && <FamilyProfile family={profile} seen={seen} onClose={() => setProfile(null)} />}
    </section>
  );
}

