import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { payloadFromHash } from '../codec/link';
import { computeRarity } from '../core/rarity';
import { I18nProvider, useI18n, type MessageKey } from '../i18n';
import { setSoundEnabled } from './audio';
import { Dialog } from './components/Dialog';
import { Icon, type IconName } from './components/Icon';
import { Logo } from './components/Logo';
import { RarityBadge } from './components/RarityBadge';
import { Toasts } from './components/Toasts';
import { GameContext, NavContext, useGame, type View } from './context';
import { Game, useGameState } from './game';
import { familyLabel } from './labels';
import { applyMotion } from './motion';
import { ArrivalSheet } from './sheets/ArrivalSheet';
import { MomentOverlay } from './sheets/MomentOverlay';
import { AchievementsView } from './views/AchievementsView';
import { CodexView } from './views/CodexView';
import { HomeView } from './views/HomeView';
import { LineageView } from './views/LineageView';
import { ProfileView } from './views/ProfileView';
import { SanctuaryView } from './views/SanctuaryView';
import { SettingsView } from './views/SettingsView';
import { ShareView } from './views/ShareView';

const NAV: ReadonlyArray<{ id: View; icon: IconName; key: MessageKey }> = [
  { id: 'home', icon: 'home', key: 'nav.home' },
  { id: 'sanctuary', icon: 'sanctuary', key: 'nav.sanctuary' },
  { id: 'codex', icon: 'book', key: 'nav.codex' },
  { id: 'lineage', icon: 'tree', key: 'nav.lineage' },
  { id: 'share', icon: 'share', key: 'nav.share' },
];

const TICK_MS = 10_000;

function clearHash(): void {
  if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search);
}

function TopBar({ onMenu, go }: { onMenu: () => void; go: (v: View) => void }): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const active = state.entries.find((e) => e.id === state.activeId)?.creature;
  const rarity = useMemo(() => (active && active.stage > 0 ? computeRarity(active) : null), [active]);
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => go('home')} aria-label={`${t('app.name')} — ${t('nav.home')}`}>
        <Logo size={30} />
        <span className="brand-name">{t('app.name')}</span>
      </button>
      <button type="button" className="topbar-creature" onClick={() => go(active && active.stage > 0 ? 'profile' : 'home')}>
        {active && active.stage > 0 ? (
          <>
            <span className="topbar-name">{active.name}</span>
            <span className="topbar-meta">
              {familyLabel(t, active)}
              {rarity && <RarityBadge tier={rarity.tier} size="xs" />}
            </span>
          </>
        ) : (
          <span className="topbar-meta">{active ? t('egg.title') : t('topbar.noCreature')}</span>
        )}
      </button>
      <div className="topbar-actions">
        <button
          type="button"
          className={`icon-button sound-toggle ${state.settings.sound ? 'is-on' : ''}`}
          aria-pressed={state.settings.sound}
          aria-label={t('menu.sound')}
          onClick={() => game.updateSettings({ sound: !state.settings.sound })}
        >
          <Icon name="sound" size={20} />
        </button>
        <button type="button" className="icon-button" aria-label={t('menu.open')} onClick={onMenu}>
          <Icon name="menu" size={22} />
        </button>
      </div>
    </header>
  );
}

function Menu({ open, onClose, go }: { open: boolean; onClose: () => void; go: (v: View) => void }): ReactElement {
  const { t } = useI18n();
  const item = (view: View, icon: IconName, key: MessageKey) => (
    <button
      type="button"
      className="menu-item"
      onClick={() => {
        onClose();
        go(view);
      }}
    >
      <Icon name={icon} size={22} />
      <span>{t(key)}</span>
      <Icon name="chevron" size={18} />
    </button>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t('menu.title')} className="menu-sheet">
      <nav className="menu-list" aria-label={t('menu.title')}>
        {item('profile', 'dna', 'home.profile')}
        {item('achievements', 'trophy', 'nav.achievements')}
        {item('settings', 'settings', 'nav.settings')}
      </nav>
      <p className="hint center">{t('menu.about')}</p>
    </Dialog>
  );
}

function Shell(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const { t } = useI18n();
  const [view, setView] = useState<View>('home');
  const [menu, setMenu] = useState(false);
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

  const navView: View = view === 'profile' ? 'home' : view;
  let screen: ReactElement;
  switch (view) {
    case 'sanctuary':
      screen = <SanctuaryView onOpen={() => go('home')} />;
      break;
    case 'codex':
      screen = <CodexView />;
      break;
    case 'lineage':
      screen = <LineageView />;
      break;
    case 'share':
      screen = <ShareView />;
      break;
    case 'profile':
      screen = <ProfileView />;
      break;
    case 'achievements':
      screen = <AchievementsView />;
      break;
    case 'settings':
      screen = <SettingsView />;
      break;
    default:
      screen = <HomeView />;
  }

  return (
    <NavContext.Provider value={go}>
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <div className="cosmos" aria-hidden="true">
        <div className="stars stars-a" />
        <div className="stars stars-b" />
        <div className="nebula" />
      </div>
      <TopBar onMenu={() => setMenu(true)} go={go} />
      <main id="main" ref={mainRef} tabIndex={-1} className={`main view-${view}`}>
        {!state.ready ? (
          <div className="center stack boot">
            <div className="loader" aria-hidden="true" />
            <p className="lede">{t('app.loading')}</p>
          </div>
        ) : (
          <div className="screen" key={view}>
            {screen}
          </div>
        )}
      </main>
      <nav className="nav" aria-label={t('nav.main')}>
        {NAV.map((n) => (
          <button key={n.id} type="button" className="nav-item" aria-current={navView === n.id ? 'page' : undefined} onClick={() => go(n.id)}>
            <span className="nav-icon">
              <Icon name={n.icon} size={22} />
            </span>
            <span className="nav-label">{t(n.key)}</span>
          </button>
        ))}
      </nav>
      <Menu open={menu} onClose={() => setMenu(false)} go={go} />
      <ArrivalSheet
        onDone={() => {
          clearHash();
          go('home');
        }}
      />
      <MomentOverlay />
      <Toasts />
    </NavContext.Provider>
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
