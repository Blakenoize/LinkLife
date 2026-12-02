import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { payloadFromHash } from '../codec/link';
import { I18nProvider, useI18n } from '../i18n';
import { Icon, type IconName } from './components/Icon';
import { Logo } from './components/Logo';
import { Toasts } from './components/Toasts';
import { GameContext, useGame } from './context';
import { Game, useGameState } from './game';
import { applyMotion } from './motion';
import { ArrivalSheet } from './sheets/ArrivalSheet';
import { MomentOverlay } from './sheets/MomentOverlay';
import { AchievementsView } from './views/AchievementsView';
import { CodexView } from './views/CodexView';
import { setSoundEnabled } from './audio';
import { HomeView } from './views/HomeView';
import { SanctuaryView } from './views/SanctuaryView';
import { SettingsView } from './views/SettingsView';

type View = 'creature' | 'sanctuary' | 'codex' | 'achievements' | 'settings';

const NAV: ReadonlyArray<{ id: View; icon: IconName; key: 'nav.creature' | 'nav.sanctuary' | 'nav.codex' | 'nav.achievements' | 'nav.settings' }> = [
  { id: 'creature', icon: 'home', key: 'nav.creature' },
  { id: 'sanctuary', icon: 'sanctuary', key: 'nav.sanctuary' },
  { id: 'codex', icon: 'book', key: 'nav.codex' },
  { id: 'achievements', icon: 'trophy', key: 'nav.achievements' },
  { id: 'settings', icon: 'settings', key: 'nav.settings' },
];

const TICK_MS = 10_000;

function clearHash(): void {
  if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search);
}

function Shell(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const [view, setView] = useState<View>('creature');
  const mainRef = useRef<HTMLElement>(null);

  const go = useCallback((v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, []);

  // Links: #life=… on load and whenever the hash changes.
  useEffect(() => {
    if (!state.ready) return;
    const check = (): void => {
      const payload = payloadFromHash(window.location.hash);
      if (payload !== null) void game.openPayload(payload);
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [state.ready, game]);

  // Live simulation while visible; persist when hidden.
  useEffect(() => {
    if (!state.ready) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') game.tick();
    }, TICK_MS);
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') game.flush();
      else game.tick();
    };
    const onHide = (): void => game.flush();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
    };
  }, [state.ready, game]);

  useEffect(() => {
    setSoundEnabled(state.settings.sound);
  }, [state.settings.sound]);

  useEffect(() => {
    applyMotion(state.settings.motion);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (): void => applyMotion(state.settings.motion);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [state.settings.motion]);

  return (
    <>
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <div className="cosmos" aria-hidden="true">
        <div className="stars stars-a" />
        <div className="stars stars-b" />
        <div className="nebula" />
      </div>
      <header className="topbar">
        <button type="button" className="brand" onClick={() => go('creature')}>
          <Logo size={34} />
          <span className="brand-text">
            <span className="brand-name">{t('app.name')}</span>
            <span className="brand-tagline">{t('app.tagline')}</span>
          </span>
        </button>
        <nav className="nav" aria-label={t('nav.main')}>
          {NAV.map((n) => (
            <button key={n.id} type="button" className="nav-item" aria-current={view === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
              <Icon name={n.icon} size={22} />
              <span>{t(n.key)}</span>
            </button>
          ))}
        </nav>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1} className={`main view-${view}`}>
        {!state.ready ? (
          <div className="center stack boot">
            <div className="loader" aria-hidden="true" />
            <p className="lede">{t('app.loading')}</p>
          </div>
        ) : view === 'creature' ? (
          <HomeView />
        ) : view === 'sanctuary' ? (
          <SanctuaryView onOpen={() => go('creature')} />
        ) : view === 'codex' ? (
          <CodexView />
        ) : view === 'achievements' ? (
          <AchievementsView />
        ) : (
          <SettingsView />
        )}
      </main>
      <ArrivalSheet
        onDone={() => {
          clearHash();
          go('creature');
        }}
      />
      <MomentOverlay />
      <Toasts />
    </>
  );
}

function LanguageRoot({ game }: { game: Game }): ReactElement {
  const { settings } = useGameState(game);
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);
  return (
    <I18nProvider lang={settings.language}>
      <Shell />
    </I18nProvider>
  );
}

export function App({ game }: { game: Game }): ReactElement {
  return (
    <GameContext.Provider value={game}>
      <LanguageRoot game={game} />
    </GameContext.Provider>
  );
}
