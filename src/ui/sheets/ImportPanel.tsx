/** Paste a link or pick a .linklife file. All input is treated as untrusted. */
import { useId, useState, type ReactElement } from 'react';
import type { Decoded } from '../../codec/binary';
import { CodecError, type CodecErrorCode } from '../../codec/errors';
import { MAX_BACKUP_FILE_BYTES, parseLinklifeFile, type ParsedFile } from '../../codec/file';
import { decodePayload, extractPayload } from '../../codec/link';
import { useI18n, type MessageKey } from '../../i18n';
import { readFileText } from '../../share/download';
import { Icon } from '../components/Icon';

interface ImportPanelProps {
  onCreature: (decoded: Decoded) => void;
  onBackup?: (parsed: Extract<ParsedFile, { kind: 'backup' }>) => void;
  /** Accept backups in the file picker. */
  allowBackup?: boolean;
}

export function ImportPanel({ onCreature, onBackup, allowBackup }: ImportPanelProps): ReactElement {
  const { t } = useI18n();
  const id = useId();
  const [text, setText] = useState('');
  const [error, setError] = useState<CodecErrorCode | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = (e: unknown): void => setError(e instanceof CodecError ? e.code : 'invalid-data');

  const openLink = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      onCreature(await decodePayload(extractPayload(text)));
      setText('');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const openFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const content = await readFileText(file, MAX_BACKUP_FILE_BYTES).catch(() => {
        throw new CodecError('too-large');
      });
      const parsed = await parseLinklifeFile(content);
      if (parsed.kind === 'creature') onCreature(parsed.decoded);
      else if (allowBackup && onBackup) onBackup(parsed);
      else throw new CodecError('not-linklife');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="import-panel">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void openLink();
        }}
      >
        <label className="field" htmlFor={`${id}-link`}>
          <span>{t('import.linkLabel')}</span>
        </label>
        <div className="input-row">
          <input
            id={`${id}-link`}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder="https://…#life=…"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="primary" disabled={!text.trim() || busy}>
            <Icon name="link" size={18} />
            {t('import.open')}
          </button>
        </div>
      </form>
      <p className="divider">
        <span>{t('import.or')}</span>
      </p>
      <label className="file-button ghost">
        <Icon name="upload" size={18} />
        {t('import.file')}
        <input
          type="file"
          accept=".linklife,application/json,application/x-linklife+json"
          onChange={(e) => {
            void openFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {error && (
        <p className="field-error" role="alert">
          {t(`error.${error}` as MessageKey)}
        </p>
      )}
    </div>
  );
}
