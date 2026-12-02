import type { ReactElement } from 'react';
import { expressTraits, expressVariant, LOCI } from '../../core/genetics';
import { MUTATIONS } from '../../core/mutation';
import { personalityDef } from '../../core/personality';
import { computeRarity } from '../../core/rarity';
import { rendererFor } from '../../core/version';
import type { Creature, Stage } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { RARITY_COLORS, mutationLabel, rarityLabel, stageLabel } from '../labels';

const SHOWN = ['family', 'bodyShape', 'eyeShape', 'ears', 'horns', 'wings', 'tail', 'pattern', 'glow'] as const;

function Meter({ label, value, low, high }: { label: string; value: number; low?: string; high?: string }): ReactElement {
  return (
    <div className="meter">
      <span>{label}</span>
      <div className="stat-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
        <div className="stat-fill" style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
      {low && high && (
        <span className="meter-ends" aria-hidden="true">
          <span>{low}</span>
          <span>{high}</span>
        </span>
      )}
    </div>
  );
}

export function DnaPanel({ creature }: { creature: Creature }): ReactElement {
  const { t } = useI18n();
  const traits = expressTraits(creature.genome);
  const rarity = computeRarity(creature);
  const variantLabel = (key: string, id: string): string => (key === 'family' ? t(`family.${id}` as MessageKey) : t(`variant.${id}` as MessageKey));

  return (
    <div className="panel">
      <h3>{t('dna.personality')}</h3>
      <p className="lede">
        <strong>{t(`personality.${traits.personality}` as MessageKey)}</strong> — {t(`personalityDesc.${traits.personality}` as MessageKey)}
      </p>
      <p className="hint">{t('dna.favoriteAction', { action: t(`action.${personalityDef(traits.personalityIndex).favorite}` as MessageKey) })}</p>
      <div className="meters">
        <Meter label={t('dna.temperament')} value={traits.temperament} low={t('dna.temperamentLow')} high={t('dna.temperamentHigh')} />
        <Meter label={t('dna.activity')} value={traits.activity} />
        <Meter label={t('dna.mutationRate')} value={traits.mutationRate} />
      </div>

      <h3>{t('dna.traits')}</h3>
      <dl className="traits">
        {SHOWN.map((key) => {
          const index = LOCI.findIndex((l) => l.key === key);
          const def = LOCI[index];
          if (!def || def.kind !== 'categorical') return null;
          const a = creature.genome.alleles[index * 2] ?? 0;
          const b = creature.genome.alleles[index * 2 + 1] ?? 0;
          const expressed = expressVariant(def.variants, a, b);
          const va = a % def.variants.length;
          const vb = b % def.variants.length;
          const hidden = va === expressed ? vb : va;
          const exp = def.variants[expressed]?.id ?? '';
          return (
            <div key={key} className="trait">
              <dt>{t(`trait.${key}` as MessageKey)}</dt>
              <dd>
                {variantLabel(key, exp)}
                {hidden !== expressed && <span className="carried">{t('dna.carried', { variant: variantLabel(key, def.variants[hidden]?.id ?? '') })}</span>}
              </dd>
            </div>
          );
        })}
      </dl>

      <h3>{t('dna.mutations')}</h3>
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

      <h3>{t('dna.rarity', { tier: rarityLabel(t, rarity.tier) })}</h3>
      <p className="hint">{t('dna.rarityScore', { score: rarity.score })}</p>
      {rarity.contributions.length === 0 ? (
        <p className="hint">{t('dna.rarityNone')}</p>
      ) : (
        <ul className="breakdown">
          {rarity.contributions.map((c, i) => (
            <li key={i}>
              <span>{c.kind === 'trait' ? `${t(`trait.${c.key}` as MessageKey)}: ${variantLabel(c.key, c.variant ?? '')}` : t(`mutation.${c.key}` as MessageKey)}</span>
              <span>+{c.points}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="meta-line">
        {t('dna.seed')}: <code>{creature.genome.seed.toString(16).padStart(8, '0')}</code> · {t('dna.renderer', { version: rendererFor(creature.genome.version) })}
      </p>
    </div>
  );
}
