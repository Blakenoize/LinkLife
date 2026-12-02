/** Accessible modal built on the native <dialog> element (focus trap + Esc for free). */
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { useI18n } from '../../i18n';
import { Icon } from './Icon';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  /** Hide the close button (e.g. forced choices). */
  hideClose?: boolean;
}

export function Dialog({ open, onClose, title, children, className, hideClose }: DialogProps): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      if (typeof el.showModal === 'function') el.showModal();
      else el.setAttribute('open', '');
    } else if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`sheet ${className ?? ''}`}
      aria-labelledby={`${title}-title`.replace(/\W+/g, '-')}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="sheet-body">
          <header className="sheet-header">
            <h2 id={`${title}-title`.replace(/\W+/g, '-')}>{title}</h2>
            {!hideClose && (
              <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}>
                <Icon name="close" />
              </button>
            )}
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}
