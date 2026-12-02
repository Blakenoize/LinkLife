/** Creature profile: portrait, identity, traits, mutations, lineage, DNA and journey. */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { BREEDING_MIN_STAGE } from '../../core/breeding';
import { dnaFingerprint, shortFingerprint } from '../../core/fingerprint';
import { BIRTH_TIERS } from '../../core/genesis/rarity';
import { MUTATIONS } from '../../core/mutation';
import { computeRarity } from '../../core/rarity';
import { moodOf } from '../../core/simulation';
import { traitsOf } from '../../core/traits';
import type { Creature, Stage } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureArt } from '../../render/CreatureArt';
import { Habitat } from '../../render/Habitat';
import { Icon } from '../components/Icon';
import { RarityBadge } from '../components/RarityBadge';
import { useGame, useNav } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS, familyLabel, formatAge, mutationLabel, rarityLabel, stageLabel } from '../labels';
import { BreedSheet } from '../sheets/BreedSheet';
import { NoteSheet } from '../sheets/NoteSheet';
import { DnaPanel } from './DnaPanel';
import { JourneyPanel } from './JourneyPanel';

type Tab = 'overview' | 'dna' | 'journey';

function Info({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div className="info-tile">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function ProfileView(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const entry = state.entries.find((e) => e.id === state.activeId);
  if (!entry) return <p className="lede center">{t('app.loading')}</p>;
  if (entry.creature.stage === 0) return <p className="lede center profile-egg">{t('profile.eggHint')}</p>;
  return <Profile key={entry.id} creature={entry.creature} favorite={entry.favorite} />;
}

function Profile({ creature, favorite }: { creature: Creature; favorite: boolean }): ReactElement {
  const game = useGame();
  const go = useNav();
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('overview');
  const [sheet, setSheet] = useState<'breed' | 'note' | null>(null);
  const [fingerprint, setFingerprint] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);
  const traits = useMemo(() => traitsOf(creature.genome), [creature.genome]);
  const rarity = useMemo(() => computeRarity(creature), [creature]);
  const mood = moodOf(creature);

  useEffect(() => {
    let alive = true;
    void dnaFingerprint(creature.genome)
      .then((fp) => alive && setFingerprint(shortFingerprint(fp)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [creature.genome]);

  const l = creature.lineage;
  return (
    <section className="view profile" aria-labelledby="profile-name">
      <div className={`profile-hero rarity-${rarity.tier}`}>
        <Habitat family={traits.family} hour={new Date().getHours()} sleeping={creature.sleeping} sad={false} happy={mood === 'happy'} />
        <div className="profile-portrait">
          <CreatureArt ref={svgRef} creature={creature} mood={mood} title={creature.name} />
        </div>
        <div className="nameplate">
          <div className="nameplate-text">
            <p className="eyebrow">{t('profile.title')}</p>
            <h1 id="profile-name" className="nameplate-name">
              {creature.name}
              <button
                type="button"
                className={`icon-button fav-toggle ${favorite ? 'is-fav' : ''}`}
                aria-pressed={favorite}
                aria-label={favorite ? t('sanctuary.unfavorite', { name: creature.name }) : t('sanctuary.favorite', { name: creature.name })}
                onClick={() => game.toggleFavorite(l.branchId)}
              >
                <Icon name="star" size={18} filled={favorite} />
              </button>
            </h1>
            <p className="nameplate-meta">
              {familyLabel(t, creature)} · {stageLabel(t, creature.stage)}
            </p>
          </div>
          <RarityBadge tier={rarity.tier} size="lg" />
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label={t('profile.title')}>
        {(['overview', 'dna', 'journey'] as const).map((id) => (
          <button key={id} type="button" role="tab" id={`ptab-${id}`} aria-selected={tab === id} aria-controls={`ppanel-${id}`} className="tab" onClick={() => setTab(id)}>
            {t(`profile.tab.${id}` as MessageKey)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`ppanel-${tab}`} aria-labelledby={`ptab-${tab}`} className="tabpanel">
        {tab === 'overview' && (
          <div className="stack">
            <dl className="info-grid">
              <Info label={t('profile.personality')} value={t(`personality.${traits.personality}` as MessageKey)} />
              <Info label={t('stat.age')} value={formatAge(t, creature.ageMinutes)} />
              <Info label={t('profile.favorite')} value={t(`action.${traits.favorite}` as MessageKey)} />
              {traits.quirk && <Info label={t('profile.quirk')} value={t(`quirk.${traits.quirk}` as MessageKey)} />}
              <Info label={t('rarity.view.birth')} value={creature.birthRarity >= 0 ? t(`birth.${BIRTH_TIERS[creature.birthRarity] ?? 'common'}` as MessageKey) : t('rarity.legacyBirth')} />
              <Info label={t('rarity.view.collector')} value={rarityLabel(t, rarity.tier)} />
            </dl>

            <div className="panel fingerprint-panel">
              <span className="eyebrow">{t('dna.fingerprint')}</span>
              <code className="fingerprint" data-testid="profile-fingerprint">
                {fingerprint || '…'}
              </code>
              <p className="hint">{t('dna.fingerprintNote')}</p>
            </div>

            <section className="panel">
              <h2 className="panel-title">{t('profile.mutations')}</h2>
              {creature.mutations.length === 0 ? (
                <p className="hint">{t('dna.noMutations')}</p>
              ) : (
                <ul className="chips">
                  {creature.mutations.map((m) => {
                    const def = MUTATIONS[m.id];
                    if (!def) return null;
                    const dormant = creature.stage < m.stage;
                    return (
                      <li key={m.id} className={`chip ${dormant ? 'chip-dormant' : ''}`} style={{ borderColor: RARITY_COLORS[def.tier] }}>
                        <span style={{ color: RARITY_COLORS[def.tier] }}>{mutationLabel(t, m.id)}</span>
                        <small>
                          {rarityLabel(t, def.tier)}
                          {dormant && ` · ${t('dna.dormant', { stage: stageLabel(t, m.stage as Stage) })}`}
                        </small>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="panel">
              <h2 className="panel-title">{t('profile.lineage')}</h2>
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
                  <dt>{t('dna.creatureId')}</dt>
                  <dd>
                    <code title={l.lineageId}>{l.lineageId.slice(0, 8)}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t('dna.branchId')}</dt>
                  <dd>
                    <code title={l.branchId}>{l.branchId.slice(0, 8)}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t('lineage.parentSnapshot')}</dt>
                  <dd>{l.parentSnapshotId ? <code>{l.parentSnapshotId.slice(0, 8)}</code> : t('lineage.original')}</dd>
                </div>
              </dl>
              <button type="button" className="ghost wide" onClick={() => go('lineage')}>
                <Icon name="tree" size={18} />
                {t('profile.openLineage')}
              </button>
            </section>

            <div className="row secondary-actions">
              <button type="button" className="ghost" onClick={() => setSheet('note')}>
                <Icon name="pencil" size={18} />
                {t('home.addNote')}
              </button>
              <button type="button" className="ghost" onClick={() => setSheet('breed')} disabled={creature.stage < BREEDING_MIN_STAGE} title={creature.stage < BREEDING_MIN_STAGE ? t('home.breedHint') : undefined}>
                <Icon name="heart" size={18} />
                {t('home.breed')}
              </button>
            </div>
          </div>
        )}
        {tab === 'dna' && <DnaPanel creature={creature} />}
        {tab === 'journey' && <JourneyPanel creature={creature} svgRef={svgRef} />}
      </div>
      {sheet === 'breed' && <BreedSheet creature={creature} onClose={() => setSheet(null)} />}
      {sheet === 'note' && <NoteSheet onClose={() => setSheet(null)} />}
    </section>
  );
}
