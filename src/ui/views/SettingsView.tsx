import { useEffect, useState, type ReactElement } from 'react';
import { FORMAT_VERSION } from '../../codec/binary';
import { LIMITS } from '../../core/limits';
import { RENDERER_VERSION } from '../../core/version';
import { LANGUAGES, LANGUAGE_NAMES, isLanguage, useI18n } from '../../i18n';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState, type MotionSetting } from '../game';
import { CountrySelect } from '../sheets/CountrySelect';
import { soundSupported } from '../audio';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
}

export const SOURCE_URL = 'https://github.com/Blakenoize/LinkLife';

export function SettingsView(): ReactElement {
  const game = useGame();
  const { settings } = useGameState(game);
  const { t } = useI18n();
  const [nickname, setNickname] = useState(settings.nickname);
  const [install, setInstall] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const handler = (e: Event): void => {
      e.preventDefault();
      setInstall(e as InstallPrompt);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  return (
    <section className="view settings" aria-labelledby="settings-title">
      <header className="view-header">
        <h1 id="settings-title" className="title">
          {t('settings.title')}
        </h1>
      </header>

      <div className="panel">
        <label className="field">
          <span>
            <Icon name="globe" size={18} /> {t('settings.language')}
          </span>
          <select value={settings.language} onChange={(e) => isLanguage(e.target.value) && game.updateSettings({ language: e.target.value })}>
            {Object.keys(LANGUAGES).map((l) => (
              <option key={l} value={l} lang={l}>
                {LANGUAGE_NAMES[l as keyof typeof LANGUAGES]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t('settings.motion')}</span>
          <select value={settings.motion} onChange={(e) => game.updateSettings({ motion: e.target.value as MotionSetting })}>
            <option value="system">{t('settings.motion.system')}</option>
            <option value="reduced">{t('settings.motion.reduced')}</option>
            <option value="full">{t('settings.motion.full')}</option>
          </select>
        </label>

        <div className="field">
          <span>{t('settings.sound')}</span>
          <label className="check">
            <input type="checkbox" checked={settings.sound} onChange={(e) => game.updateSettings({ sound: e.target.checked })} disabled={!soundSupported()} />
            {t('settings.soundOn')}
          </label>
          <small className="hint">{t('settings.soundHelp')}</small>
        </div>

        <fieldset>
          <legend>{t('settings.signature')}</legend>
          <p className="hint">{t('settings.signatureHelp')}</p>
          <div className="grid-2">
            <label className="field">
              <span>{t('share.nickname')}</span>
              <input
                value={nickname}
                maxLength={LIMITS.NICKNAME_MAX}
                onChange={(e) => setNickname(e.target.value)}
                onBlur={() => game.updateSettings({ nickname })}
                autoComplete="nickname"
              />
            </label>
            <label className="field">
              <span>{t('share.country')}</span>
              <CountrySelect value={settings.country} onChange={(country) => game.updateSettings({ country })} />
            </label>
          </div>
        </fieldset>
      </div>

      <div className="panel prose">
        <h2>{t('settings.data')}</h2>
        <p>{t('settings.dataHelp')}</p>
        <h2>{t('settings.privacyTitle')}</h2>
        <p>{t('settings.privacy')}</p>
        <h2>{t('settings.limits')}</h2>
        <p>{t('settings.limitsText')}</p>
        <h2>{t('settings.about')}</h2>
        <p>{t('settings.version', { version: __APP_VERSION__, format: FORMAT_VERSION, renderer: RENDERER_VERSION })}</p>
        <p>{t('settings.offline')}</p>
        {install && (
          <button
            type="button"
            className="primary"
            onClick={() => {
              void install.prompt();
              setInstall(null);
            }}
          >
            <Icon name="download" size={18} />
            {t('settings.install')}
          </button>
        )}
        <p>
          <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            {t('settings.source')}
          </a>
        </p>
      </div>
    </section>
  );
}
