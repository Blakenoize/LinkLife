import type { ReactElement } from 'react';
import { ACHIEVEMENT_IDS } from '../../core/achievements';
import { useI18n, type MessageKey } from '../../i18n';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';

export function AchievementsView(): ReactElement {
  const game = useGame();
  const { achievements } = useGameState(game);
  const { t, formatDate } = useI18n();
  const done = ACHIEVEMENT_IDS.filter((id) => achievements[id] !== undefined).length;
  return (
    <section className="view" aria-labelledby="ach-title">
      <header className="view-header">
        <h1 id="ach-title" className="title">
          {t('achievements.title')}
        </h1>
        <p className="lede">{t('achievements.progress', { done, total: ACHIEVEMENT_IDS.length })}</p>
        <p className="notice">
          <Icon name="info" size={18} />
          {t('achievements.local')}
        </p>
      </header>
      <ul className="achievements">
        {ACHIEVEMENT_IDS.map((id) => {
          const at = achievements[id];
          const unlocked = at !== undefined;
          return (
            <li key={id} className={`achievement ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
              <span className="achievement-icon" aria-hidden="true">
                <Icon name={unlocked ? 'trophy' : 'star'} size={26} />
              </span>
              <div>
                <h2>{t(`achievement.${id}.title` as MessageKey)}</h2>
                <p>{t(`achievement.${id}.desc` as MessageKey)}</p>
                <small>{unlocked ? t('achievements.unlockedOn', { date: formatDate(at) }) : t('achievements.locked')}</small>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
