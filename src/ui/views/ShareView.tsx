/** Share screen: collectible card preview, journey signature, link, QR and exports. */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { CodecError } from '../../codec/errors';
import { FILE_EXTENSION, FILE_MIME, exportCreatureFile } from '../../codec/file';
import { buildLink, encodeLinkPayload } from '../../codec/link';
import { dnaFingerprint, shortFingerprint } from '../../core/fingerprint';
import { LIMITS } from '../../core/limits';
import { computeRarity } from '../../core/rarity';
import { traitsOf } from '../../core/traits';
import type { Creature } from '../../core/types';
import { useI18n, type MessageKey } from '../../i18n';
import { creatureGlow } from '../../render/CreatureArt';
import { renderCollectibleCard, renderStoryCard } from '../../share/card';
import { clipSupport, recordClip } from '../../share/clip';
import { copyText, downloadBlob, downloadText, fileSafe } from '../../share/download';
import { qrMatrix } from '../../share/qr';
import { shareCaption } from '../../share/text';
import { CollectibleCard } from '../components/CollectibleCard';
import { Icon, type IconName } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS, familyLabel, rarityLabel, stageLabel } from '../labels';
import { CountrySelect } from '../sheets/CountrySelect';

type ShareEvent = 'handoff' | 'milestone' | 'companion';

interface Ready {
  creature: Creature;
  snapshotId: string;
  url: string;
  shareable: boolean;
  omitted: number;
}

function ExportButton({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }): ReactElement {
  return (
    <button type="button" className="export-button" onClick={onClick} disabled={disabled}>
      <span className="export-icon" aria-hidden="true">
        <Icon name={icon} size={22} />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function ShareView(): ReactElement {
  const game = useGame();
  const state = useGameState(game);
  const active = state.entries.find((e) => e.id === state.activeId)?.creature;
  const { t } = useI18n();
  if (!active) return <p className="lede center">{t('app.loading')}</p>;
  return <ShareContent key={active.lineage.branchId} creature={active} />;
}

function ShareContent({ creature }: { creature: Creature }): ReactElement {
  const game = useGame();
  const { settings } = useGameState(game);
  const { t } = useI18n();
  const [nickname, setNickname] = useState(settings.nickname);
  const [country, setCountry] = useState(settings.country);
  const [message, setMessage] = useState('');
  const [event, setEvent] = useState<ShareEvent>('handoff');
  const [phase, setPhase] = useState<'compose' | 'working' | 'ready' | 'error'>('compose');
  const [ready, setReady] = useState<Ready | null>(null);
  const [copied, setCopied] = useState<'link' | 'caption' | 'failed' | null>(null);
  const [error, setError] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [clipBusy, setClipBusy] = useState(false);
  const [clipError, setClipError] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const habitatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    void dnaFingerprint(creature.genome)
      .then((fp) => alive && setFingerprint(shortFingerprint(fp)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [creature.genome]);

  const website = t('share.website');
  const subject = ready?.creature ?? creature;
  const caption = useMemo(() => shareCaption(subject, t), [subject, t]);
  const qr = useMemo(() => (ready ? qrMatrix(ready.url) : null), [ready]);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const canClip = clipSupport() !== null;
  const habitatSvg = (): SVGSVGElement | null => habitatRef.current?.querySelector('svg') ?? null;

  const create = async (): Promise<void> => {
    setPhase('working');
    try {
      const snapshot = game.share({ signature: { nickname, country }, message, event });
      if (!snapshot) throw new Error('no creature');
      const encoded = await encodeLinkPayload(snapshot.creature, snapshot.snapshotId);
      const url = buildLink(window.location.href, encoded.payload);
      setReady({ creature: snapshot.creature, snapshotId: snapshot.snapshotId, url, shareable: encoded.shareable, omitted: encoded.omittedEntries });
      setPhase('ready');
    } catch (e) {
      setError(e instanceof CodecError && e.code === 'unsupported-browser' ? t('share.unsupported') : t('error.generic'));
      setPhase('error');
    }
  };

  const copy = async (what: 'link' | 'caption'): Promise<void> => {
    if (!ready) return;
    const ok = await copyText(what === 'link' ? ready.url : `${caption}\n${ready.url}`);
    setCopied(ok ? what : 'failed');
  };

  const cardText = (c: Creature) => {
    const rarity = computeRarity(c);
    return {
      title: c.name,
      subtitle: `${familyLabel(t, c)} · ${stageLabel(t, c.stage)}`,
      badge: rarityLabel(t, rarity.tier),
      badgeColor: RARITY_COLORS[rarity.tier],
      lines: [caption],
      footer: `LINKLIFE · ${t('app.tagline')}`,
      fingerprint,
      website,
    };
  };

  const cardBlob = async (): Promise<Blob | null> => {
    if (!svgRef.current) return null;
    const c = subject;
    const rarity = computeRarity(c);
    return renderCollectibleCard(
      svgRef.current,
      habitatSvg(),
      {
        name: c.name || t('egg.title'),
        subtitle: c.stage > 0 ? `${familyLabel(t, c)} · ${stageLabel(t, c.stage)}` : stageLabel(t, 0),
        rarity: c.stage > 0 ? rarityLabel(t, rarity.tier) : '?',
        rarityColor: RARITY_COLORS[c.stage > 0 ? rarity.tier : 'common'],
        personality: [t('card.personality'), c.stage > 0 ? t(`personality.${traitsOf(c.genome).personality}` as MessageKey) : '?'],
        generation: [t('card.generation'), String(c.lineage.generation)],
        journeys: [t('card.journeys'), String(c.lineage.journeyCount)],
        fingerprint: `${t('card.dna')} ${fingerprint}`,
        website,
        tagline: t('app.tagline'),
      },
      creatureGlow(c),
      c.genome.seed,
    );
  };

  const saveCard = async (): Promise<void> => {
    const blob = await cardBlob();
    if (blob) downloadBlob(blob, `${fileSafe(subject.name)}-linklife.png`);
  };

  const shareCard = async (): Promise<void> => {
    const blob = await cardBlob();
    if (!blob || !ready) return;
    const file = new File([blob], `${fileSafe(subject.name)}-linklife.png`, { type: 'image/png' });
    try {
      await navigator.share({ files: [file], text: `${caption}\n${ready.url}` });
    } catch {
      // user cancelled
    }
  };

  const saveStory = async (): Promise<void> => {
    if (!svgRef.current) return;
    const blob = await renderStoryCard(svgRef.current, habitatSvg(), cardText(subject), creatureGlow(subject), subject.genome.seed);
    downloadBlob(blob, `${fileSafe(subject.name)}-story.png`);
  };

  const saveClip = async (): Promise<void> => {
    if (!svgRef.current) return;
    setClipBusy(true);
    setClipError(false);
    try {
      const { blob, ext } = await recordClip(svgRef.current, habitatSvg(), subject.name, website);
      downloadBlob(blob, `${fileSafe(subject.name)}-linklife.${ext}`);
    } catch {
      setClipError(true);
    } finally {
      setClipBusy(false);
    }
  };

  const nativeShare = async (): Promise<void> => {
    if (!ready) return;
    try {
      await navigator.share({ title: `LINKLIFE · ${ready.creature.name}`, text: caption, url: ready.url });
    } catch {
      // cancelled; copy remains available
    }
  };

  const saveFile = async (): Promise<void> => {
    if (!ready) return;
    downloadText(await exportCreatureFile(ready.creature, ready.snapshotId), `${fileSafe(ready.creature.name)}${FILE_EXTENSION}`, FILE_MIME);
  };

  const canShareFiles = (() => {
    try {
      return canNativeShare && typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([new Uint8Array(1)], 'x.png', { type: 'image/png' })] });
    } catch {
      return false;
    }
  })();

  return (
    <section className="view share-view" aria-labelledby="share-title">
      <header className="view-header">
        <h1 id="share-title" className="title">
          {t('share.title')}
        </h1>
        <p className="lede">{t('share.view.subtitle', { name: creature.name || t('egg.title') })}</p>
      </header>

      <div className="share-layout">
        <div className="share-card-col">
          <CollectibleCard creature={subject} fingerprint={fingerprint} svgRef={svgRef} habitatRef={habitatRef} />
        </div>

        <div className="share-flow">
          <p className="notice">
            <Icon name="info" size={18} />
            {t('share.privacy')}
          </p>

          {(phase === 'compose' || phase === 'working') && (
            <form
              className="panel form"
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <h2 className="panel-title">
                <span className="step">1</span>
                {t('share.step.sign')}
              </h2>
              <p className="hint">{t('share.intro', { name: creature.name || t('egg.title') })}</p>
              <div className="grid-2">
                <label className="field">
                  <span>{t('share.nickname')}</span>
                  <input value={nickname} maxLength={LIMITS.NICKNAME_MAX} onChange={(e) => setNickname(e.target.value)} autoComplete="nickname" />
                </label>
                <label className="field">
                  <span>{t('share.country')}</span>
                  <CountrySelect value={country} onChange={setCountry} />
                </label>
              </div>
              <label className="field">
                <span>{t('share.message')}</span>
                <textarea value={message} maxLength={LIMITS.MESSAGE_MAX} rows={2} placeholder={t('share.messagePlaceholder')} onChange={(e) => setMessage(e.target.value)} />
                <small className="counter">
                  {Array.from(message).length}/{LIMITS.MESSAGE_MAX}
                </small>
              </label>
              <label className="field">
                <span>{t('share.event')}</span>
                <select value={event} onChange={(e) => setEvent(e.target.value as ShareEvent)}>
                  <option value="handoff">{t('journey.event.handoff')}</option>
                  <option value="milestone">{t('journey.event.milestone')}</option>
                  <option value="companion">{t('journey.event.companion')}</option>
                </select>
              </label>
              {creature.stage === 0 && <p className="hint">{t('share.eggNote')}</p>}
              <button type="submit" className="cta" disabled={phase === 'working'}>
                <Icon name="link" />
                {phase === 'working' ? t('share.creating') : t('share.create')}
              </button>
            </form>
          )}

          {phase === 'error' && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}

          {phase === 'ready' && ready && (
            <div className="panel share-ready">
              <h2 className="panel-title">
                <span className="step">2</span>
                {t('share.step.share')}
              </h2>
              {ready.shareable ? (
                <>
                  <div className="link-pill">
                    <Icon name="link" size={18} />
                    <label className="visually-hidden" htmlFor="share-link">
                      {t('share.linkLabel')}
                    </label>
                    <input id="share-link" className="link-output" readOnly value={ready.url} onFocus={(e) => e.currentTarget.select()} data-testid="share-link" />
                    <button type="button" className="primary small" onClick={() => void copy('link')}>
                      <Icon name="copy" size={16} />
                      {copied === 'link' ? t('share.copied') : t('share.copy')}
                    </button>
                  </div>
                  <p className="hint">
                    {t('share.length', { chars: ready.url.length })}
                    {ready.omitted > 0 && ` · ${t('share.omitted', { count: ready.omitted })}`}
                  </p>
                  {copied === 'failed' && <p className="field-error">{t('share.copyFailed')}</p>}
                  {canNativeShare && (
                    <button type="button" className="cta" onClick={() => void nativeShare()}>
                      <Icon name="share" />
                      {t('share.native')}
                    </button>
                  )}
                  <div className="qr-panel">
                    {qr ? (
                      <svg viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label={t('share.qrAlt')} shapeRendering="crispEdges">
                        <rect x="-4" y="-4" width={qr.size + 8} height={qr.size + 8} fill="#fff" rx="3" />
                        <path d={qr.path} fill="#0b0b1a" />
                      </svg>
                    ) : (
                      <p className="hint">{t('share.qrTooLong')}</p>
                    )}
                    <div className="qr-text">
                      <strong>{t('share.qr')}</strong>
                      <span className="hint">{subject.name}</span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="notice">{t('share.tooLong')}</p>
              )}
              <div className="caption">
                <span className="caption-label">{t('share.text')}</span>
                <p>{caption}</p>
                <button type="button" className="ghost small" onClick={() => void copy('caption')}>
                  <Icon name="copy" size={16} />
                  {copied === 'caption' ? t('share.copied') : t('share.textCopy')}
                </button>
              </div>
              <button type="button" className="ghost wide" onClick={() => setPhase('compose')}>
                {t('share.newLink')}
              </button>
            </div>
          )}

          <section className="panel" aria-labelledby="exports-title">
            <h2 id="exports-title" className="panel-title">
              {t('share.exports')}
            </h2>
            <div className="export-grid">
              <ExportButton icon="image" label={t('share.card')} onClick={() => void saveCard()} />
              <ExportButton icon="image" label={t('share.story')} onClick={() => void saveStory()} />
              {canClip && <ExportButton icon="sparkle" label={clipBusy ? t('share.clipWorking') : t('share.clip')} onClick={() => void saveClip()} disabled={clipBusy} />}
              {canShareFiles && ready?.shareable && <ExportButton icon="share" label={t('share.shareCard')} onClick={() => void shareCard()} />}
              <ExportButton icon="download" label={t('share.file')} onClick={() => void saveFile()} disabled={!ready} />
            </div>
            {clipError && <p className="field-error">{t('share.clipUnsupported')}</p>}
          </section>
        </div>
      </div>
    </section>
  );
}
