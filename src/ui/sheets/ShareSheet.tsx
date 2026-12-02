/** "Continue my journey": sign the journey, create the link, share it. */
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { dnaFingerprint, shortFingerprint } from '../../core/fingerprint';
import { traitsOf } from '../../core/traits';
import { Habitat } from '../../render/Habitat';
import { renderStoryCard } from '../../share/card';
import { clipSupport, recordClip } from '../../share/clip';
import { CodecError } from '../../codec/errors';
import { FILE_EXTENSION, FILE_MIME, exportCreatureFile } from '../../codec/file';
import { buildLink, encodeLinkPayload } from '../../codec/link';
import { LIMITS } from '../../core/limits';
import { computeRarity } from '../../core/rarity';
import type { Creature } from '../../core/types';
import { useI18n } from '../../i18n';
import { CreatureArt, creatureGlow } from '../../render/CreatureArt';
import { renderCreatureCard } from '../../share/card';
import { copyText, downloadBlob, downloadText, fileSafe } from '../../share/download';
import { qrMatrix } from '../../share/qr';
import { shareCaption } from '../../share/text';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { useGame } from '../context';
import { useGameState } from '../game';
import { RARITY_COLORS, familyLabel, rarityLabel, stageLabel } from '../labels';
import { CountrySelect } from './CountrySelect';

type ShareEvent = 'handoff' | 'milestone' | 'companion';

interface Ready {
  creature: Creature;
  snapshotId: string;
  url: string;
  shareable: boolean;
  omitted: number;
}

export function ShareSheet({ creature, onClose }: { creature: Creature; onClose: () => void }): ReactElement {
  const game = useGame();
  const { settings } = useGameState(game);
  const { t } = useI18n();
  const [nickname, setNickname] = useState(settings.nickname);
  const [country, setCountry] = useState(settings.country);
  const [message, setMessage] = useState('');
  const [event, setEvent] = useState<ShareEvent>('handoff');
  const [phase, setPhase] = useState<'compose' | 'working' | 'ready' | 'error'>('compose');
  const [ready, setReady] = useState<Ready | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState<'link' | 'caption' | 'failed' | null>(null);
  const [error, setError] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);
  const habitatRef = useRef<HTMLDivElement>(null);
  const [fingerprint, setFingerprint] = useState('');
  const [clipBusy, setClipBusy] = useState(false);
  const [clipError, setClipError] = useState(false);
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
  const qr = useMemo(() => (ready && showQr ? qrMatrix(ready.url) : null), [ready, showQr]);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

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

  const cardBlob = async (): Promise<Blob | null> => {
    if (!svgRef.current || !ready) return null;
    const rarity = computeRarity(ready.creature);
    return renderCreatureCard(
      svgRef.current,
      {
        title: ready.creature.name,
        subtitle: `${familyLabel(t, ready.creature)} · ${stageLabel(t, ready.creature.stage)}`,
        badge: rarityLabel(t, rarity.tier),
        badgeColor: RARITY_COLORS[rarity.tier],
        lines: [caption],
        footer: `LINKLIFE · ${t('app.tagline')}`,
        fingerprint,
        website,
      },
      creatureGlow(ready.creature),
      ready.creature.genome.seed,
    );
  };

  const saveStory = async (): Promise<void> => {
    if (!svgRef.current || !ready) return;
    const rarity = computeRarity(ready.creature);
    const blob = await renderStoryCard(
      svgRef.current,
      habitatRef.current?.querySelector('svg') ?? null,
      {
        title: ready.creature.name,
        subtitle: `${familyLabel(t, ready.creature)} · ${stageLabel(t, ready.creature.stage)}`,
        badge: rarityLabel(t, rarity.tier),
        badgeColor: RARITY_COLORS[rarity.tier],
        lines: [caption],
        footer: `LINKLIFE · ${t('app.tagline')}`,
        fingerprint,
        website,
      },
      creatureGlow(ready.creature),
      ready.creature.genome.seed,
    );
    downloadBlob(blob, `${fileSafe(ready.creature.name)}-story.png`);
  };

  const saveClip = async (): Promise<void> => {
    if (!svgRef.current || !ready) return;
    setClipBusy(true);
    setClipError(false);
    try {
      const { blob, ext } = await recordClip(svgRef.current, habitatRef.current?.querySelector('svg') ?? null, ready.creature.name, website);
      downloadBlob(blob, `${fileSafe(ready.creature.name)}-linklife.${ext}`);
    } catch {
      setClipError(true);
    } finally {
      setClipBusy(false);
    }
  };
  const canClip = clipSupport() !== null;

  const saveCard = async (): Promise<void> => {
    const blob = await cardBlob();
    if (blob && ready) downloadBlob(blob, `${fileSafe(ready.creature.name)}-linklife.png`);
  };

  const shareCard = async (): Promise<void> => {
    const blob = await cardBlob();
    if (!blob || !ready) return;
    const file = new File([blob], `${fileSafe(ready.creature.name)}-linklife.png`, { type: 'image/png' });
    try {
      await navigator.share({ files: [file], text: `${caption}\n${ready.url}` });
    } catch {
      // user cancelled
    }
  };

  const nativeShare = async (): Promise<void> => {
    if (!ready) return;
    try {
      await navigator.share({ title: `LINKLIFE · ${ready.creature.name}`, text: caption, url: ready.url });
    } catch {
      // user cancelled or share failed; the copy button remains available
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
    <Dialog open onClose={onClose} title={t('share.title')} className="share-sheet">
      <div ref={habitatRef} className="offscreen" aria-hidden="true">
        <Habitat family={traitsOf(creature.genome).family} hour={new Date().getHours()} sleeping={false} sad={false} happy />
      </div>
      <div className="share-preview">
        <div className="share-creature">
          <CreatureArt ref={svgRef} creature={subject} mood="happy" title={subject.name} />
        </div>
        <p className="lede">{t('share.intro', { name: subject.name })}</p>
      </div>
      <p className="notice">
        <Icon name="info" size={18} />
        {t('share.privacy')}
      </p>

      {phase === 'compose' || phase === 'working' ? (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <fieldset>
            <legend>{t('share.sign')}</legend>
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
          </fieldset>
          <button type="submit" className="cta" disabled={phase === 'working'}>
            <Icon name="link" />
            {phase === 'working' ? t('share.creating') : t('share.create')}
          </button>
        </form>
      ) : null}

      {phase === 'error' && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {phase === 'ready' && ready && (
        <div className="share-ready">
          {ready.shareable ? (
            <>
              <label className="field">
                <span>
                  {t('share.linkLabel')} · {t('share.length', { chars: ready.url.length })}
                </span>
                <textarea className="link-output" readOnly rows={3} value={ready.url} onFocus={(e) => e.currentTarget.select()} data-testid="share-link" />
              </label>
              {ready.omitted > 0 && <p className="hint">{t('share.omitted', { count: ready.omitted })}</p>}
              <div className="button-grid">
                {canNativeShare && (
                  <button type="button" className="primary" onClick={() => void nativeShare()}>
                    <Icon name="share" size={18} />
                    {t('share.native')}
                  </button>
                )}
                <button type="button" className={canNativeShare ? 'ghost' : 'primary'} onClick={() => void copy('link')}>
                  <Icon name="copy" size={18} />
                  {copied === 'link' ? t('share.copied') : t('share.copy')}
                </button>
                <button type="button" className="ghost" onClick={() => setShowQr((v) => !v)} aria-expanded={showQr}>
                  <Icon name="qr" size={18} />
                  {t('share.qr')}
                </button>
              </div>
              {copied === 'failed' && <p className="field-error">{t('share.copyFailed')}</p>}
              {showQr &&
                (qr ? (
                  <div className="qr">
                    <svg viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label={t('share.qrAlt')} shapeRendering="crispEdges">
                      <rect x="-4" y="-4" width={qr.size + 8} height={qr.size + 8} fill="#fff" />
                      <path d={qr.path} fill="#0b0b1a" />
                    </svg>
                  </div>
                ) : (
                  <p className="hint">{t('share.qrTooLong')}</p>
                ))}
            </>
          ) : (
            <p className="notice">{t('share.tooLong')}</p>
          )}

          <div className="button-grid">
            <button type="button" className="ghost" onClick={() => void saveCard()}>
              <Icon name="image" size={18} />
              {t('share.card')}
            </button>
            {canShareFiles && ready.shareable && (
              <button type="button" className="ghost" onClick={() => void shareCard()}>
                <Icon name="share" size={18} />
                {t('share.shareCard')}
              </button>
            )}
            <button type="button" className="ghost" onClick={() => void saveStory()}>
              <Icon name="image" size={18} />
              {t('share.story')}
            </button>
            {canClip && (
              <button type="button" className="ghost" onClick={() => void saveClip()} disabled={clipBusy}>
                <Icon name="sparkle" size={18} />
                {clipBusy ? t('share.clipWorking') : t('share.clip')}
              </button>
            )}
            <button type="button" className="ghost" onClick={() => void saveFile()}>
              <Icon name="download" size={18} />
              {t('share.file')}
            </button>
          </div>

          {clipError && <p className="field-error">{t('share.clipUnsupported')}</p>}
          <div className="caption">
            <span className="caption-label">{t('share.text')}</span>
            <p>{caption}</p>
            <button type="button" className="ghost small" onClick={() => void copy('caption')}>
              <Icon name="copy" size={16} />
              {copied === 'caption' ? t('share.copied') : t('share.textCopy')}
            </button>
          </div>
          <button type="button" className="primary wide" onClick={onClose}>
            {t('share.done')}
          </button>
        </div>
      )}
    </Dialog>
  );
}
