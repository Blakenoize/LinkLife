/** Celebrates evolutions and mutation discoveries with a short, skippable animation. */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { MUTATIONS } from '../../core/mutation';
import { computeRarity } from '../../core/rarity';
import { ASPECTS } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { CreatureSvg } from '../../render/CreatureSvg';
import { computePhenotype } from '../../render/phenotype';
import { renderCreatureCard } from '../../share/card';
import { downloadBlob, fileSafe } from '../../share/download';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS, familyLabel, mutationLabel, rarityLabel, stageLabel } from '../labels';
import { useReducedMotion } from '../motion';

export function MomentOverlay(): ReactElement | null {
  const game = useGame();
  const { moments, entries } = useGameState(game);
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const moment = moments[0];
  const entry = moment ? entries.find((e) => e.id === moment.creatureId) : undefined;
  const [revealed, setRevealed] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const before = useMemo(() => {
    if (!entry || !moment || moment.kind !== 'evolved') return null;
    const c = entry.creature;
    return computePhenotype({ ...c, stage: moment.from, aspects: c.aspects.slice(0, Math.max(0, moment.from - 1)) });
  }, [entry, moment]);
  const after = useMemo(() => (entry ? computePhenotype(entry.creature) : null), [entry]);

  useEffect(() => {
    setRevealed(false);
    if (!moment) return;
    const id = setTimeout(() => setRevealed(true), reduced || moment.kind === 'mutated' ? 50 : 1600);
    return () => clearTimeout(id);
  }, [moment, reduced]);

  useEffect(() => {
    if (revealed) buttonRef.current?.focus();
  }, [revealed]);

  useEffect(() => {
    if (moment && !entry) game.dismissMoment(moment.id);
  }, [moment, entry, game]);

  if (!moment || !entry || !after) return null;
  const c = entry.creature;
  const mutationId = moment.kind === 'evolved' ? moment.mutationId : moment.mutationId;
  const mutation = mutationId !== null ? MUTATIONS[mutationId] : undefined;

  const saveCard = async (): Promise<void> => {
    if (!svgRef.current) return;
    const rarity = computeRarity(c);
    const blob = await renderCreatureCard(
      svgRef.current,
      {
        title: moment.kind === 'evolved' ? t('evo.title', { name: c.name }) : mutation ? mutationLabel(t, mutationId ?? 0) : c.name,
        subtitle: `${familyLabel(t, c)} · ${stageLabel(t, c.stage)}`,
        badge: rarityLabel(t, rarity.tier),
        badgeColor: RARITY_COLORS[rarity.tier],
        lines: moment.kind === 'evolved' ? [t('evo.aspect', { aspect: t(`aspect.${moment.aspect}` as MessageKey), desc: t(`aspectDesc.${moment.aspect}` as MessageKey) })] : [],
        footer: `LINKLIFE · ${t('app.tagline')}`,
      },
      after.palette.glow,
      c.genome.seed,
    );
    downloadBlob(blob, `${fileSafe(c.name)}-${moment.kind === 'evolved' ? 'evolution' : 'mutation'}.png`);
  };

  return (
    <div className={`moment moment-${moment.kind} ${revealed ? 'moment-revealed' : ''}`} role="dialog" aria-modal="true" aria-labelledby="moment-title">
      <div className="moment-burst" aria-hidden="true" />
      <div className="moment-stage">
        {moment.kind === 'evolved' && before && !revealed && (
          <div className="moment-before">
            <CreatureSvg phenotype={before} mood="happy" title={c.name} />
          </div>
        )}
        <div className="moment-after">
          <CreatureSvg ref={svgRef} phenotype={after} mood="happy" reaction={revealed ? 'mutate' : null} title={c.name} />
        </div>
      </div>
      <div className="moment-text" aria-live="assertive">
        {revealed && (
          <>
            <h2 id="moment-title" className="title">
              {moment.kind === 'evolved' ? t('evo.title', { name: c.name }) : t('evo.mutationTitle')}
            </h2>
            {moment.kind === 'evolved' && (
              <>
                <p className="lede">{t('evo.into', { stage: stageLabel(t, moment.to) })}</p>
                <p className="hint">
                  {t('evo.aspect', { aspect: t(`aspect.${ASPECTS[ASPECTS.indexOf(moment.aspect)] ?? 'harmony'}` as MessageKey), desc: t(`aspectDesc.${moment.aspect}` as MessageKey) })}
                </p>
              </>
            )}
            {mutation && (
              <p className="rarity-chip" style={{ color: RARITY_COLORS[mutation.tier], borderColor: RARITY_COLORS[mutation.tier] }}>
                {moment.kind === 'evolved' && `${t('evo.mutationTitle')} `}
                {t('evo.mutation', { mutation: mutationLabel(t, mutationId ?? 0), tier: rarityLabel(t, mutation.tier) })}
              </p>
            )}
            <div className="row">
              <button type="button" className="ghost" onClick={() => void saveCard()}>
                <Icon name="image" size={18} />
                {t('evo.card')}
              </button>
              <button ref={buttonRef} type="button" className="primary" onClick={() => game.dismissMoment(moment.id)}>
                {t('evo.continue')}
              </button>
            </div>
          </>
        )}
        {!revealed && <h2 id="moment-title" className="visually-hidden">{t('evo.title', { name: c.name })}</h2>}
      </div>
    </div>
  );
}
