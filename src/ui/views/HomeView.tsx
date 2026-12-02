import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { BREEDING_MIN_STAGE } from '../../core/breeding';
import { suggestName } from '../../core/creature';
import { evolutionStatus } from '../../core/evolution';
import { traitsOf } from '../../core/traits';
import { LIMITS } from '../../core/limits';
import { computeRarity } from '../../core/rarity';
import { moodOf, type ActionOutcome } from '../../core/simulation';
import type { ActionId, Creature } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import type { Reaction } from '../../render/CreatureSvg';
import { CreatureArt } from '../../render/CreatureArt';
import { BIRTH_TIERS } from '../../core/genesis/rarity';
import { playSfx, startAmbient, stopAmbient, unlockAudio } from '../audio';
import { Habitat } from '../../render/Habitat';
import { Dialog } from '../components/Dialog';
import { Icon, type IconName } from '../components/Icon';
import { StatBar } from '../components/StatBar';
import { useGame, useNav } from '../context';
import { RarityBadge } from '../components/RarityBadge';
import { useGameState } from '../game';
import { familyLabel, formatAge, stageLabel } from '../labels';
import { useReducedMotion } from '../motion';
import { BreedSheet } from '../sheets/BreedSheet';
import { NoteSheet } from '../sheets/NoteSheet';

const ACTION_ICONS: Record<ActionId, IconName> = { feed: 'feed', play: 'play', sleep: 'sleep', train: 'train', pet: 'pet' };
const ACTION_REACTION: Record<ActionId, Reaction> = { feed: 'eat', play: 'play', sleep: 'sleep', train: 'train', pet: 'pet' };

/* ------------------------------------------------------------------ */

const TIER_GLOW = ['#cdb8ff', '#7fe0b0', '#6ec3ff', '#c38bff', '#ffc861', '#ff7ad9', '#ffffff'] as const;
type HatchStep = 'idle' | 'shake' | 'crack' | 'burst' | 'reveal' | 'naming';

function EggStage({ creature }: { creature: Creature }): ReactElement {
  const game = useGame();
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [step, setStep] = useState<HatchStep>('idle');
  const [name, setName] = useState('');
  const [suggestion, setSuggestion] = useState(0);
  const [error, setError] = useState(false);
  const parents = creature.lineage.ancestors.filter((a) => a.slot < 2);
  const tier = creature.birthRarity;
  const glow = tier >= 0 ? (TIER_GLOW[tier] ?? TIER_GLOW[0]) : TIER_GLOW[0];
  const preview = useMemo(() => ({ ...creature, stage: 1 as const }), [creature]);
  const familyName = t(`family.${traitsOf(creature.genome).family}` as MessageKey);

  useEffect(() => {
    if (step === 'idle' || step === 'reveal' || step === 'naming') return;
    const slow = 1 + Math.max(0, tier) * 0.15;
    const durations: Record<string, number> = { shake: 1300 * slow, crack: 1200 * slow, burst: 900 };
    const next: Record<string, HatchStep> = { shake: 'crack', crack: 'burst', burst: 'reveal' };
    if (step === 'burst') playSfx('hatch', Math.max(0, tier));
    const id = setTimeout(() => setStep(next[step] ?? 'reveal'), reduced ? 120 : durations[step]);
    return () => clearTimeout(id);
  }, [step, reduced, tier]);

  const confirm = (): void => {
    if (!name.trim()) {
      setError(true);
      return;
    }
    game.hatchActive(name);
  };

  const revealing = step === 'reveal' || step === 'naming';
  return (
    <section className={`stage egg-stage hatch-${step} hatch-tier-${Math.max(0, tier)}`} aria-labelledby="egg-title" style={{ ['--hatch-glow' as string]: glow }}>
      <div className="creature-frame">
        {revealing ? (
          <div className="hatch-reveal">
            <div className="hatch-burst" aria-hidden="true" />
            <CreatureArt creature={preview} mood="happy" reaction="play" title={familyName} />
          </div>
        ) : (
          <CreatureArt creature={creature} mood="egg" title={t('egg.title')} hatching={step !== 'idle'} hatchPhase={step === 'idle' ? 'idle' : step === 'shake' ? 'shake' : step === 'crack' ? 'crack' : 'burst'} eggGlow={step === 'idle' ? TIER_GLOW[0] : glow} />
        )}
      </div>
      {revealing ? (
        <div className="stack center reveal-text" aria-live="polite">
          <p className="eyebrow">{t('hatch.discovered')}</p>
          <h1 id="egg-title" className="title">
            {familyName}
          </h1>
          {tier >= 0 && (
            <span className={`rarity-chip rarity-reveal tier-${tier}`} style={{ color: glow, borderColor: glow }}>
              {t(`birth.${BIRTH_TIERS[tier] ?? 'common'}` as MessageKey)}
            </span>
          )}
          <p className="hint">{t('hatch.saved')}</p>
          <button type="button" className="cta" onClick={() => setStep('naming')}>
            <Icon name="pencil" />
            {t('name.title')}
          </button>
        </div>
      ) : (
        <>
          <h1 id="egg-title" className="title">
            {parents.length === 2 ? t('egg.offspring', { a: parents[0]?.name ?? '?', b: parents[1]?.name ?? '?' }) : t('egg.title')}
          </h1>
          <p className="lede">{t('egg.subtitle')}</p>
          <p className="hint">{creature.genome.version === 2 ? t('egg.hintGenesis') : t('egg.hint', { family: familyName })}</p>
          <button type="button" className="cta" onClick={() => setStep('shake')} disabled={step !== 'idle'}>
            <Icon name="sparkle" />
            {step === 'idle' ? t('egg.hatch') : t('egg.hatching')}
          </button>
        </>
      )}

      <Dialog open={step === 'naming'} onClose={() => setStep('reveal')} title={t('name.title')}>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          <label className="field">
            <span>{t('name.label')}</span>
            <input
              autoFocus
              value={name}
              maxLength={LIMITS.NAME_MAX}
              onChange={(e) => {
                setName(e.target.value);
                setError(false);
              }}
              aria-invalid={error}
              aria-describedby={error ? 'name-error' : undefined}
              autoComplete="off"
              enterKeyHint="done"
            />
          </label>
          {error && (
            <p id="name-error" className="field-error">
              {t('name.required')}
            </p>
          )}
          <div className="row">
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setName(suggestName(creature.genome.seed + suggestion));
                setSuggestion((x) => x + 1);
                setError(false);
              }}
            >
              <Icon name="sparkle" size={18} />
              {t('name.suggest')}
            </button>
            <button type="submit" className="primary">
              {t('name.confirm')}
            </button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}

/* ------------------------------------------------------------------ */

interface ReactionState {
  reaction: Reaction | null;
  key: number;
  text: string;
  xp: number;
}

function reactionText(t: (k: MessageKey, v?: Record<string, string | number>) => string, name: string, action: ActionId, outcome: ActionOutcome, wasSleeping: boolean): string {
  if (outcome === 'favorite') return t('react.favorite', { name });
  if (outcome === 'ok') return action === 'pet' && wasSleeping ? t('react.pet-sleeping', { name }) : t(`react.${action}` as MessageKey, { name });
  return t(`react.${outcome}` as MessageKey, { name });
}

function CreatureStage({ creature, favorite }: { creature: Creature; favorite: boolean }): ReactElement {
  const game = useGame();
  const go = useNav();
  const { awayNotice, settings } = useGameState(game);
  const { t } = useI18n();
  const [r, setR] = useState<ReactionState>({ reaction: null, key: 0, text: '', xp: 0 });
  const [sheet, setSheet] = useState<'breed' | 'note' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const traits = useMemo(() => traitsOf(creature.genome), [creature.genome]);
  const rarity = useMemo(() => computeRarity(creature), [creature]);
  const evo = evolutionStatus(creature);
  const mood = moodOf(creature);
  const favoriteAction = traits.favorite;

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (!settings.sound) return;
    startAmbient(traits.family);
    return () => stopAmbient();
  }, [settings.sound, traits.family]);

  const doAction = (action: ActionId): void => {
    unlockAudio();
    const wasSleeping = creature.sleeping;
    const result = game.act(action);
    if (!result) return;
    const refused = result.outcome.startsWith('refused');
    const reaction: Reaction | null = refused ? 'refuse' : result.outcome === 'woke-up' ? null : ACTION_REACTION[action];
    const mutated = result.events.some((e) => e.type === 'mutated');
    setR((prev) => ({
      reaction: mutated ? 'mutate' : reaction,
      key: prev.key + 1,
      text: reactionText(t, creature.name, action, result.outcome, wasSleeping),
      xp: result.xpGained,
    }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setR((prev) => ({ ...prev, reaction: null, xp: 0 })), 1700);
  };

  const status = r.text || (awayNotice === creature.name ? t('react.away', { name: creature.name }) : t(`mood.${mood}` as MessageKey, { name: creature.name }));
  const canBreed = creature.stage >= BREEDING_MIN_STAGE;
  const evoLabel = evo.nextStage === null ? t('stat.maxStage') : t('evo.next', { stage: stageLabel(t, evo.nextStage) });

  return (
    <section className="home" aria-labelledby="creature-name">
      <div className={`stage-card rarity-${rarity.tier}`}>
        <Habitat family={traits.family} hour={new Date().getHours()} sleeping={creature.sleeping} sad={mood === 'sad' || mood === 'unwell'} happy={mood === 'happy'} />
        <div className="stage-light" aria-hidden="true" />
        <p className="speech" aria-live="polite">
          <span key={`speech-${r.key}`} className="speech-text">
            {status}
          </span>
        </p>
        <button type="button" className="creature-button" onClick={() => doAction('pet')} aria-label={`${t('action.pet')}: ${creature.name}`}>
          <CreatureArt creature={creature} mood={mood} reaction={r.reaction} reactionKey={r.key} title={`${creature.name} — ${familyLabel(t, creature)}, ${stageLabel(t, creature.stage)}`} />
        </button>
        {r.xp > 0 && (
          <span key={`xp-${r.key}`} className="xp-pop" aria-hidden="true">
            {t('react.xp', { xp: r.xp })}
          </span>
        )}
        <div className="nameplate">
          <div className="nameplate-text">
            <h1 id="creature-name" className="nameplate-name">
              {creature.name}
              {favorite && <Icon name="star" size={16} filled label="★" />}
            </h1>
            <p className="nameplate-meta">
              {familyLabel(t, creature)} · {stageLabel(t, creature.stage)} · {t(`personality.${traits.personality}` as MessageKey)}
            </p>
          </div>
          <div className="nameplate-side">
            <RarityBadge tier={rarity.tier} />
            <button type="button" className="chip-button" onClick={() => go('profile')}>
              <Icon name="dna" size={16} />
              {t('home.profile')}
            </button>
          </div>
        </div>
      </div>

      <section className="panel status-panel" aria-label={t('home.status')}>
        <div className="stats">
          <StatBar kind="health" icon="heart" label={t('stat.health')} value={creature.stats.health} />
          <StatBar kind="hunger" icon="hunger" label={t('stat.hunger')} value={creature.stats.hunger} invert />
          <StatBar kind="happiness" icon="smile" label={t('stat.happiness')} value={creature.stats.happiness} />
          <StatBar kind="energy" icon="bolt" label={t('stat.energy')} value={creature.stats.energy} />
        </div>
        <div className="evolution">
          <StatBar kind="evolution" icon="sparkle" label={evoLabel} value={evo.progress * 100} detail={t('react.xp', { xp: creature.xp }).replace('+', '')} />
          {evo.blockers.length > 0 && evo.blockers[0] !== 'max-stage' && evo.progress >= 1 && (
            <p className="hint">{evo.blockers.filter((b) => b !== 'xp' && b !== 'egg').map((b) => t(`evo.blocker.${b}` as MessageKey)).join(' ')}</p>
          )}
        </div>
        <dl className="facts">
          <div>
            <dt>{t('stat.age')}</dt>
            <dd title={t('stat.localTime')}>{formatAge(t, creature.ageMinutes)}</dd>
          </div>
          <div>
            <dt>{t('stat.journeys')}</dt>
            <dd>{creature.lineage.journeyCount}</dd>
          </div>
          <div>
            <dt>{t('stat.generation')}</dt>
            <dd>{creature.lineage.generation}</dd>
          </div>
        </dl>
      </section>

      <button type="button" className="cta journey-cta" onClick={() => go('share')}>
        <Icon name="share" />
        {t('home.share')}
      </button>
      <p className="hint center">{t('home.shareHint', { name: creature.name })}</p>
      <div className="row secondary-actions">
        <button type="button" className="ghost" onClick={() => setSheet('note')}>
          <Icon name="pencil" size={18} />
          {t('home.addNote')}
        </button>
        <button type="button" className="ghost" onClick={() => setSheet('breed')} disabled={!canBreed} title={canBreed ? undefined : t('home.breedHint')}>
          <Icon name="heart" size={18} />
          {t('home.breed')}
        </button>
      </div>

      <div className="action-dock" role="group" aria-label={t('action.group')}>
        {(['feed', 'play', 'sleep', 'train', 'pet'] as const).map((a) => {
          const label = a === 'sleep' && creature.sleeping ? t('action.wake') : t(`action.${a}` as MessageKey);
          return (
            <button key={a} type="button" className={`action action-${a}`} onClick={() => doAction(a)}>
              <span className="action-icon">
                <Icon name={a === 'sleep' && creature.sleeping ? 'wake' : ACTION_ICONS[a]} size={24} />
                {a === favoriteAction && (
                  <span className="action-fav" title={t('action.favorite')} aria-hidden="true">
                    ★
                  </span>
                )}
              </span>
              <span className="action-label">{label}</span>
            </button>
          );
        })}
      </div>

      {sheet === 'breed' && <BreedSheet creature={creature} onClose={() => setSheet(null)} />}
      {sheet === 'note' && <NoteSheet onClose={() => setSheet(null)} />}
    </section>
  );
}

export function HomeView(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const active = state.entries.find((e) => e.id === state.activeId);
  if (!active) return <p className="lede center">{t('app.loading')}</p>;
  return active.creature.stage === 0 ? (
    <EggStage key={active.id} creature={active.creature} />
  ) : (
    <CreatureStage key={active.id} creature={active.creature} favorite={active.favorite} />
  );
}
