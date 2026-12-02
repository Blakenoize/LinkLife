/** DNA view for Genesis (genome v2) creatures. */
import type { ReactElement } from 'react';
import {
  AURAS_V2,
  EARS_V2,
  EYE_COLORS,
  EYE_SHAPES_V2,
  EVOLUTION_PATHS,
  HORNS_V2,
  PALETTES_V2,
  PATTERNS_V2,
  TAILS_V2,
  WINGS_V2,
  BODY_SHAPES_V2,
  type Variant,
} from '../../core/genesis/catalog';
import { LOCI_V2, dominantVariant, expressGenesis, locusIndexV2 } from '../../core/genesis/genome';
import type { Creature } from '../../core/types';
import { useI18n, type MessageKey, type Translate } from '../../i18n';

type Key = 'body' | 'palette' | 'eyeShape' | 'eyeColor' | 'ears' | 'horns' | 'wings' | 'tail' | 'pattern' | 'aura';

export function genesisVariantLabel(t: Translate, key: Key, index: number): string {
  const formStyle = (list: readonly Variant[], form: string, style: string) => {
    const v = list[index];
    if (!v || v.id === 'none') return t('variant.none');
    return `${t(`${form}.${v.form}` as MessageKey)} · ${t(`${style}.${v.style}` as MessageKey)}`;
  };
  switch (key) {
    case 'body':
      return t(`body.${BODY_SHAPES_V2[index]?.id ?? 'orb'}` as MessageKey);
    case 'palette': {
      const p = PALETTES_V2[index];
      if (!p) return '';
      if (p.family) return t('palette.family', { family: t(`family.${p.family}` as MessageKey), n: Number(p.id.split('-').at(-1)) });
      const [name, accent] = [p.id.slice(0, p.id.lastIndexOf('-')), p.id.slice(p.id.lastIndexOf('-') + 1)];
      return `${t(`palette.${name}` as MessageKey)} · ${t(`paletteAccent.${accent}` as MessageKey)}`;
    }
    case 'eyeShape': {
      const v = EYE_SHAPES_V2[index];
      return v ? `${t(`eyeForm.${v.form}` as MessageKey)} · ${t(`pupil.${v.style}` as MessageKey)}` : '';
    }
    case 'eyeColor':
      return t(`eyeColor.${EYE_COLORS[index]?.id ?? 'amber'}` as MessageKey);
    case 'ears':
      return formStyle(EARS_V2, 'earForm', 'earStyle');
    case 'horns':
      return formStyle(HORNS_V2, 'hornForm', 'hornStyle');
    case 'wings':
      return formStyle(WINGS_V2, 'wingForm', 'wingStyle');
    case 'tail':
      return formStyle(TAILS_V2, 'tailForm', 'tailStyle');
    case 'pattern':
      return formStyle(PATTERNS_V2, 'motif', 'placement');
    case 'aura':
      return formStyle(AURAS_V2, 'auraType', 'auraColor');
  }
}

const SHOWN: Array<[Key, MessageKey]> = [
  ['body', 'trait.body'],
  ['palette', 'trait.palette'],
  ['eyeShape', 'trait.eyeShape'],
  ['eyeColor', 'trait.eyeColor'],
  ['ears', 'trait.ears'],
  ['horns', 'trait.horns'],
  ['wings', 'trait.wings'],
  ['tail', 'trait.tail'],
  ['pattern', 'trait.pattern'],
  ['aura', 'trait.aura'],
];

export function GenesisTraits({ creature }: { creature: Creature }): ReactElement {
  const { t } = useI18n();
  const g = expressGenesis(creature.genome);
  const expressed: Record<Key, number> = {
    body: g.bodyIndex,
    palette: g.paletteIndex,
    eyeShape: g.eyeShapeIndex,
    eyeColor: g.eyeColorIndex,
    ears: g.earsIndex,
    horns: g.hornsIndex,
    wings: g.wingsIndex,
    tail: g.tailIndex,
    pattern: g.patternIndex,
    aura: g.auraIndex,
  };
  const path = creature.evolutionPath >= 0 ? EVOLUTION_PATHS[g.family][creature.evolutionPath] : null;
  return (
    <>
      <dl className="traits">
        <div className="trait">
          <dt>{t('trait.family')}</dt>
          <dd>{t(`family.${g.family}` as MessageKey)}</dd>
        </div>
        <div className="trait">
          <dt>{t('dna.path')}</dt>
          <dd>
            {path ? t(`path.${path}` as MessageKey) : t('rarity.none')}
            {!path && <span className="carried">{t('pathHint')}</span>}
          </dd>
        </div>
        {SHOWN.map(([key, label]) => {
          const i = locusIndexV2(key);
          const locus = LOCI_V2[i];
          const a = creature.genome.alleles[i * 2] ?? 0;
          const b = creature.genome.alleles[i * 2 + 1] ?? 0;
          const size = locus?.size ?? 1;
          const hidden = dominantVariant(locus!, a, b) === a % size ? b % size : a % size;
          return (
            <div key={key} className="trait">
              <dt>{t(label)}</dt>
              <dd>
                {genesisVariantLabel(t, key, expressed[key])}
                {hidden !== expressed[key] && <span className="carried">{t('dna.carried', { variant: genesisVariantLabel(t, key, hidden) })}</span>}
              </dd>
            </div>
          );
        })}
        <div className="trait">
          <dt>{t('trait.quirk')}</dt>
          <dd>{t(`quirk.${g.quirk}` as MessageKey)}</dd>
        </div>
        <div className="trait">
          <dt>{t('trait.favorite')}</dt>
          <dd>{t(`action.${g.favorite}` as MessageKey)}</dd>
        </div>
      </dl>
    </>
  );
}
