import { useState, type ReactElement } from 'react';
import { LIMITS } from '../../core/limits';
import { useI18n } from '../../i18n';
import { Dialog } from '../components/Dialog';
import { useGame } from '../context';

export function NoteSheet({ onClose }: { onClose: () => void }): ReactElement {
  const game = useGame();
  const { t } = useI18n();
  const [message, setMessage] = useState('');
  const [event, setEvent] = useState<'note' | 'milestone' | 'companion'>('note');
  return (
    <Dialog open onClose={onClose} title={t('journey.noteTitle')}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!message.trim()) return;
          game.addNote(message, event);
          onClose();
        }}
      >
        <label className="field">
          <span>{t('share.event')}</span>
          <select value={event} onChange={(e) => setEvent(e.target.value as typeof event)}>
            <option value="note">{t('journey.event.note')}</option>
            <option value="milestone">{t('journey.event.milestone')}</option>
            <option value="companion">{t('journey.event.companion')}</option>
          </select>
        </label>
        <label className="field">
          <span>{t('note.message')}</span>
          <textarea value={message} maxLength={LIMITS.MESSAGE_MAX} rows={3} onChange={(e) => setMessage(e.target.value)} autoFocus />
          <small className="counter">
            {Array.from(message).length}/{LIMITS.MESSAGE_MAX}
          </small>
        </label>
        <p className="hint">{t('share.privacy')}</p>
        <div className="row">
          <button type="button" className="ghost" onClick={onClose}>
            {t('journey.cancel')}
          </button>
          <button type="submit" className="primary" disabled={!message.trim()}>
            {t('journey.noteSave')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
