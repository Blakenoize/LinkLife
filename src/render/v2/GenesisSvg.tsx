/**
 * Renderer v2 (Genesis). Draws a Look as layered SVG. Colours are SVG
 * attributes so exported cards match the live view; CSS only adds motion.
 */
import { useId, type CSSProperties, type ReactElement, type Ref } from 'react';
import type { Mood } from '../../core/simulation';
import { fmt, heartPath, polygonPath, starPoints } from '../geometry';
import type { Reaction } from '../CreatureSvg';
import { Finish, LimbShape, LitShape, Pattern, Texture, type Ctx } from './body';
import { Face } from './face';
import { AuraBack, BackFeatures, HeadFeatures, OrbitFront, Particles, TorsoFeatures } from './features';
import type { Look } from './look';
import { Ears, Horns, Tail, Wings } from './parts';

const f = fmt;

const TEXTURE: Record<string, string> = {
  forest: 'fur',
  frost: 'fur',
  infernal: 'scales',
  ancient: 'scales',
  crystal: 'facets',
  cyber: 'panels',
  divine: 'feathers',
  alien: 'spots',
  ocean: 'scales',
};

export interface GenesisSvgProps {
  look: Look;
  mood: Mood;
  reaction?: Reaction | null;
  reactionKey?: number;
  animated?: boolean;
  /** Draw a black silhouette (for undiscovered Codex entries). */
  silhouette?: boolean;
  title: string;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

function Defs({ c }: { c: Ctx }): ReactElement {
  const { colors } = c.look;
  return (
    <defs>
      <radialGradient id={c.id('body')} cx="36%" cy="28%" r="78%">
        <stop offset="0%" stopColor={colors.bodyLight} />
        <stop offset="52%" stopColor={colors.body} />
        <stop offset="100%" stopColor={colors.bodyShade} />
      </radialGradient>
      <radialGradient id={c.id('head')} cx="38%" cy="30%" r="75%">
        <stop offset="0%" stopColor={colors.bodyLight} />
        <stop offset="58%" stopColor={colors.body} />
        <stop offset="100%" stopColor={colors.bodyShade} />
      </radialGradient>
      <linearGradient id={c.id('limb')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={colors.body} />
        <stop offset="100%" stopColor={colors.bodyShade} />
      </linearGradient>
      <radialGradient id={c.id('ao')}>
        <stop offset="0%" stopColor={colors.bodyDeep} stopOpacity="0.55" />
        <stop offset="100%" stopColor={colors.bodyDeep} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={c.id('rim')} x1="1" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor={colors.rim} stopOpacity="0.9" />
        <stop offset="45%" stopColor={colors.rim} stopOpacity="0" />
      </linearGradient>
      <radialGradient id={c.id('aura')}>
        <stop offset="0%" stopColor={c.look.aura.color} stopOpacity="0.5" />
        <stop offset="60%" stopColor={c.look.aura.color} stopOpacity="0.16" />
        <stop offset="100%" stopColor={c.look.aura.color} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={c.id('eyeGlow')}>
        <stop offset="0%" stopColor={colors.irisLight} stopOpacity="0.7" />
        <stop offset="100%" stopColor={colors.irisLight} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={c.id('iris')} cx="50%" cy="35%" r="70%">
        <stop offset="0%" stopColor={colors.irisLight} />
        <stop offset="70%" stopColor={colors.iris} />
        <stop offset="100%" stopColor={colors.pupil} />
      </radialGradient>
      <radialGradient id={c.id('iris2')} cx="50%" cy="35%" r="70%">
        <stop offset="0%" stopColor={colors.iris2Light} />
        <stop offset="70%" stopColor={colors.iris2} />
        <stop offset="100%" stopColor={colors.pupil} />
      </radialGradient>
      <linearGradient id={c.id('wing')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={colors.secondaryLight} stopOpacity="0.92" />
        <stop offset="100%" stopColor={colors.accent} stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id={c.id('membrane')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={colors.secondary} />
        <stop offset="100%" stopColor={colors.secondaryShade} />
      </linearGradient>
      <linearGradient id={c.id('flame')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#ff5a2a" />
        <stop offset="55%" stopColor="#ffb347" />
        <stop offset="100%" stopColor="#fff2b0" />
      </linearGradient>
      <linearGradient id={c.id('rainbow')} x1="0" y1="0" x2="1" y2="1">
        {['#ff6b8b', '#ffb347', '#fff36b', '#6bffb8', '#6bc5ff', '#b36bff'].map((col, i) => (
          <stop key={col} offset={`${i * 20}%`} stopColor={col} />
        ))}
      </linearGradient>
      <linearGradient id={c.id('rainbowStroke')} x1="0" y1="0" x2="1" y2="0">
        {['#ff6b8b', '#fff36b', '#6bffb8', '#6bc5ff', '#b36bff'].map((col, i) => (
          <stop key={col} offset={`${i * 25}%`} stopColor={col} />
        ))}
      </linearGradient>
      <radialGradient id={c.id('nebula')}>
        <stop offset="0%" stopColor="#ff86dc" stopOpacity="0.9" />
        <stop offset="45%" stopColor="#7c4dff" stopOpacity="0.6" />
        <stop offset="100%" stopColor="#1a1040" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={c.id('sunburst')}>
        <stop offset="0%" stopColor="#fff6c0" />
        <stop offset="60%" stopColor="#ffb347" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={c.id('core')}>
        <stop offset="0%" stopColor="#fff" />
        <stop offset="45%" stopColor={colors.accent} />
        <stop offset="100%" stopColor={colors.accent} stopOpacity="0" />
      </radialGradient>
      <pattern id={c.id('scales')} width="8" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 6a4 4 0 0 1 8 0M-4 3a4 4 0 0 1 8 0M4 3a4 4 0 0 1 8 0" fill="none" stroke={colors.bodyDeep} strokeWidth="0.7" />
      </pattern>
      <pattern id={c.id('scales2')} width="9" height="7" patternUnits="userSpaceOnUse">
        <path d="M0 7a4.5 4.5 0 0 1 9 0M-4.5 3.5a4.5 4.5 0 0 1 9 0M4.5 3.5a4.5 4.5 0 0 1 9 0" fill={colors.secondary} fillOpacity="0.35" stroke={colors.secondaryShade} strokeWidth="0.9" />
      </pattern>
      <pattern id={c.id('feathers')} width="10" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 0q5 9 10 0M-5 4q5 9 10 0M5 4q5 9 10 0" fill="none" stroke={colors.bodyShade} strokeWidth="0.8" />
      </pattern>
      <pattern id={c.id('feathers2')} width="11" height="9" patternUnits="userSpaceOnUse">
        <path d="M0 0q5.5 10 11 0M-5.5 4.5q5.5 10 11 0M5.5 4.5q5.5 10 11 0" fill={colors.secondaryLight} fillOpacity="0.5" stroke={colors.secondaryShade} strokeWidth="0.9" />
      </pattern>
    </defs>
  );
}

function ReactionLayer({ c, reaction, mood }: { c: Ctx; reaction: Reaction | null; mood: Mood }): ReactElement | null {
  const { plan, colors } = c.look;
  const host = plan.head ?? plan.torso;
  const topY = host.cy - host.ry - 6;
  const R = Math.max(plan.torso.rx, plan.torso.ry);
  if (mood === 'sleeping') {
    return (
      <g className="g2-zzz" fill="none" stroke={colors.secondaryLight} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {[0, 1, 2].map((i) => {
          const s = 5 + i * 2;
          const x = host.cx + host.rx * 0.6 + i * 9;
          const y = topY + 6 - i * 12;
          return <path key={i} style={{ animationDelay: `${i * 0.8}s` }} d={`M${f(x)} ${f(y)}h${s}l${-s} ${s}h${s}`} />;
        })}
      </g>
    );
  }
  switch (reaction) {
    case 'pet':
      return (
        <g aria-hidden="true">
          {[-1, 0, 1].map((i) => (
            <path key={i} className="ll-rise" style={{ animationDelay: `${(i + 1) * 0.15}s` }} d={heartPath(host.cx + i * 18, topY + Math.abs(i) * 6, 5)} fill="#ff8fb3" />
          ))}
        </g>
      );
    case 'play':
    case 'mutate':
      return (
        <g aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return <path key={i} className="ll-burst" style={{ animationDelay: `${i * 0.06}s` }} d={polygonPath(starPoints(plan.torso.cx + Math.cos(a) * R * 1.35, plan.torso.cy + Math.sin(a) * R * 1.15, 5, 1.6, 4))} fill={reaction === 'mutate' ? colors.accent : '#fff'} />;
          })}
        </g>
      );
    case 'train':
      return <path className="ll-rise" aria-hidden="true" d={`M${f(host.cx + host.rx * 0.8)} ${f(topY + 10)}q-4 6 0 8q4 -2 0 -8Z`} fill="#9fd8ff" />;
    case 'eat':
      return (
        <g aria-hidden="true">
          <circle className="ll-crumb" cx={f(plan.face.cx + 6)} cy={f(plan.face.cy + plan.face.r * 0.5)} r="2" fill={colors.secondary} />
          <circle className="ll-crumb" style={{ animationDelay: '0.2s' }} cx={f(plan.face.cx - 5)} cy={f(plan.face.cy + plan.face.r * 0.52)} r="1.6" fill={colors.secondaryLight} />
        </g>
      );
    default:
      return null;
  }
}

export function GenesisSvg({ look, mood, reaction = null, reactionKey = 0, animated = true, silhouette = false, title, className, ref }: GenesisSvgProps): ReactElement {
  const rawId = useId();
  const prefix = `g2${look.uid}${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const c: Ctx = { look, id: (n) => `${prefix}-${n}`, url: (n) => `url(#${prefix}-${n})` };
  const { plan } = look;
  const texture = TEXTURE[look.family];
  const style = {
    '--breathe': `${f(look.anim.breathe)}s`,
    '--float': `${f(look.anim.float)}px`,
    '--float-dur': `${f(look.anim.breathe * 1.6)}s`,
    '--blink': `${f(look.anim.blink)}s`,
    '--bounce': `${f(look.anim.bounce)}`,
  } as CSSProperties;
  const classes = [
    'll-creature',
    'g2',
    `g2-fam-${look.family}`,
    `g2-quirk-${look.quirk}`,
    plan.floating ? 'g2-floating' : 'g2-grounded',
    animated ? 'll-animated' : 'll-static',
    `ll-mood-${mood}`,
    reaction ? `ll-react-${reaction}` : '',
    silhouette ? 'g2-silhouette' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const backLimbs = plan.limbs.filter((l) => l.back);
  const frontLimbs = plan.limbs.filter((l) => !l.back);
  const arms = frontLimbs.filter((l) => l.kind === 'arm' || l.kind === 'pseudopod' || l.kind === 'flipper');
  const legs = frontLimbs.filter((l) => !arms.includes(l));
  const R = Math.max(plan.torso.rx, plan.torso.ry);

  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 220 220" className={classes} style={style} role="img" aria-label={title} data-renderer="2">
      <title>{title}</title>
      <Defs c={c} />
      <g className={silhouette ? 'g2-sil' : undefined}>
        {!silhouette && <AuraBack c={c} />}
        <ellipse className="ll-shadow" cx="100" cy={f(plan.ground + 4)} rx={f(R * (plan.floating ? 0.6 : 0.9))} ry={f(plan.floating ? 4 : 5)} fill="#000" opacity={plan.floating ? 0.22 : 0.35} />
        <g className="ll-float g2-body-float">
          <g className="ll-react" key={reactionKey}>
            <BackFeatures c={c} />
            <Wings c={c} />
            <Tail c={c} flip={false} />
            {look.tail.twin && <Tail c={c} flip />}
            {backLimbs.map((l, i) => (
              <LimbShape key={`b${i}`} c={c} l={l} />
            ))}
            {legs.map((l, i) => (
              <LimbShape key={`l${i}`} c={c} l={l} />
            ))}
            <g className="ll-breathe">
              {!plan.head && <Ears c={c} />}
              {!plan.head && <Horns c={c} />}
              <LitShape c={c} e={plan.torso} clip="torsoclip">
                {texture ? <Texture c={c} e={plan.torso} kind={texture} /> : null}
                <Finish c={c} e={plan.torso} />
              </LitShape>
              {plan.head ? null : <Pattern c={c} torso={plan.torso} head={null} />}
              {plan.head ? <Pattern c={c} torso={plan.torso} head={plan.head} /> : null}
              <TorsoFeatures c={c} />
              {arms.map((l, i) => (
                <LimbShape key={`a${i}`} c={c} l={l} />
              ))}
              {plan.head && (
                <g className="g2-head">
                  <Ears c={c} />
                  <Horns c={c} />
                  <LitShape c={c} e={plan.head} gradient="head" clip="headclip">
                    {texture === 'fur' || texture === 'scales' ? <Texture c={c} e={plan.head} kind={texture} /> : null}
                    <Finish c={c} e={plan.head} />
                  </LitShape>
                  {look.pattern.placement === 'face' && <Pattern c={c} torso={plan.torso} head={plan.head} />}
                  <Face c={c} mood={mood} reaction={reaction} />
                  <HeadFeatures c={c} />
                </g>
              )}
              {!plan.head && <Face c={c} mood={mood} reaction={reaction} />}
              {!plan.head && <HeadFeatures c={c} />}
            </g>
            <OrbitFront c={c} />
          </g>
        </g>
        {animated && !silhouette && <Particles c={c} />}
        {!silhouette && <ReactionLayer c={c} reaction={reaction} mood={mood} />}
      </g>
    </svg>
  );
}
