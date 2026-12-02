import type { ReactElement } from 'react';
import { useI18n, type MessageKey } from '../../i18n';
import { useGame } from '../context';
import { useGameState } from '../game';

export function Toasts(): ReactElement {
  const game = useGame();
  const { toasts } = useGameState(game);
  const { t } = useI18n();
  return (
    <div className="toasts" role="status" aria-live="polite" aria-label={t('common.notifications')}>
      {toasts.map((toast) => {
        const vars = { ...(toast.vars ?? {}) };
        if (typeof vars.achievement === 'string') vars.title = vars.achievement.split(',').map((id) => t(`achievement.${id}.title` as MessageKey)).join(', ');
        return (
          <button key={toast.id} type="button" className={`toast toast-${toast.tone}`} onClick={() => game.dismissToast(toast.id)}>
            {toast.key ? t(toast.key as MessageKey, vars) : toast.text}
          </button>
        );
      })}
    </div>
  );
}
