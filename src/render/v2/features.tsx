/** Renderer v2 — family extras, evolution-path features, mutation parts, auras, particles. */
import type { ReactElement } from 'react';
import { fmt, heartPath, polygonPath, starPoints } from '../geometry';
import type { Ctx } from './body';
import { at, shapePath } from './plan';

const f = fmt;

/* ------------------------------------------------------------------ */
/* Behind the body                                                    */
/* ------------------------------------------------------------------ */

export function BackFeatures({ c }: { c: Ctx }): ReactElement {
  const { plan, colors, features, pathLevel } = c.look;
  const t = plan.torso;
  const R = Math.max(t.rx, t.ry);
  const has = (k: string) => features.has(k);
  const ex = new Set(plan.extras);
  return (
    <g>
      {has('m:shadow-echo') && <path className="g2-echo" d={shapePath(t)} fill={colors.accent} opacity="0.22" transform="translate(7 -5)" />}
      {/* Lunar veil / Void wisps / smoke trail below floating bodies */}
      {ex.has('veil') && (
        <path
          className="g2-sway"
          d={`M${f(t.cx - t.rx * 0.8)} ${f(t.cy + t.ry * 0.3)}Q${f(t.cx - t.rx * 0.7)} ${f(t.cy + t.ry * 1.3)} ${f(t.cx - t.rx * 0.3)} ${f(t.cy + t.ry * 1.45)}Q${f(t.cx)} ${f(t.cy + t.ry * 1.2)} ${f(t.cx + t.rx * 0.3)} ${f(t.cy + t.ry * 1.45)}Q${f(t.cx + t.rx * 0.7)} ${f(t.cy + t.ry * 1.3)} ${f(t.cx + t.rx * 0.8)} ${f(t.cy + t.ry * 0.3)}Z`}
          fill={c.url('wing')}
          opacity="0.6"
        />
      )}
      {ex.has('wisps') &&
        [-1, 0, 1].map((k) => (
          <path
            key={k}
            className="g2-sway"
            style={{ animationDelay: `${k * 0.4}s` }}
            d={`M${f(t.cx + k * t.rx * 0.45)} ${f(t.cy + t.ry * 0.7)}q${f(k * 6)} ${f(R * 0.5)} ${f(-k * 3)} ${f(R * (has('p:long-wisps') ? 1.2 : 0.75))}`}
            stroke={colors.bodyDeep}
            strokeWidth={f(R * 0.12)}
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
        ))}
      {has('p:tendrils') &&
        [-2, -1, 1, 2].map((k) => <path key={k} className="g2-sway" d={`M${f(t.cx + k * t.rx * 0.3)} ${f(t.cy + t.ry * 0.6)}q${f(k * 8)} ${f(R * 0.6)} ${f(k * 2)} ${f(R * 1.1)}`} stroke={colors.bodyDeep} strokeWidth="3" fill="none" strokeLinecap="round" />)}
      {/* Spines & plates along the back */}
      {(has('m:spines') || has('p:back-spines') || has('p:spikes') || ex.has('plates')) &&
        [-150, -125, -100, -75, -50].map((a, i) => {
          const p = at(t, a);
          const h = R * (ex.has('plates') && !has('p:back-spines') ? 0.22 : 0.3) * (1 + (pathLevel > 1 ? 0.2 : 0));
          return <path key={a} d={polygonPath([{ x: p.x - h * 0.35, y: p.y + 2 }, { x: p.x + Math.cos(((a - 90) * Math.PI) / 180) * 2, y: p.y - h }, { x: p.x + h * 0.35, y: p.y + 2 }])} fill={i % 2 ? colors.secondary : colors.secondaryShade} stroke={colors.outline} strokeWidth="0.8" />;
        })}
      {has('m:coral') || has('p:coral')
        ? [-140, -90, -40].map((a) => {
            const p = at(t, a);
            return (
              <g key={a} stroke="#ff7f8a" strokeWidth="2.6" strokeLinecap="round" fill="none">
                <path d={`M${f(p.x)} ${f(p.y + 2)}v${f(-R * 0.3)}m0 ${f(R * 0.12)}l${f(R * 0.12)} ${f(-R * 0.12)}m${f(-R * 0.12)} ${f(R * 0.05)}l${f(-R * 0.1)} ${f(-R * 0.1)}`} />
              </g>
            );
          })
        : null}
      {(has('m:crystals') || has('p:inner-crystals') || has('p:floating-shards')) &&
        [-150, -30, -125].map((a, i) => {
          const p = at(t, a);
          const h = R * (0.42 - i * 0.08);
          const w = h * 0.4;
          return (
            <g key={a} transform={`translate(${f(p.x)} ${f(p.y + 2)}) rotate(${f(a + 90)})`} className={has('p:floating-shards') ? 'g2-bob' : undefined}>
              <path d={polygonPath([{ x: -w / 2, y: 3 }, { x: -w / 2, y: -h * 0.6 }, { x: 0, y: -h }, { x: w / 2, y: -h * 0.6 }, { x: w / 2, y: 3 }])} fill={colors.accent} opacity="0.85" stroke={colors.secondaryLight} strokeWidth="0.8" />
              <path d={polygonPath([{ x: -w / 2, y: 3 }, { x: -w / 2, y: -h * 0.6 }, { x: 0, y: -h }, { x: 0, y: 3 }])} fill="#fff" opacity="0.35" />
            </g>
          );
        })}
      {(has('p:big-fins') || ex.has('fins')) && (
        <path className="g2-fin" d={`M${f(t.cx - t.rx * 0.2)} ${f(t.cy - t.ry * 0.8)}Q${f(t.cx + t.rx * 0.1)} ${f(t.cy - t.ry * (has('p:big-fins') ? 1.8 : 1.4))} ${f(t.cx + t.rx * 0.45)} ${f(t.cy - t.ry * 0.75)}Z`} fill={colors.secondary} stroke={colors.outline} strokeWidth="1" opacity="0.9" />
      )}
      {has('p:jets') &&
        [-1, 1].map((k) => (
          <g key={k}>
            <rect x={f(t.cx + k * t.rx * 0.9 - 5)} y={f(t.cy - 4)} width="10" height="16" rx="3" fill="#6d7690" stroke="#3b4258" />
            <path className="g2-flicker" d={`M${f(t.cx + k * t.rx * 0.9 - 4)} ${f(t.cy + 12)}q4 10 8 0Z`} fill="#7ef0ff" />
          </g>
        ))}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* On top of the torso (before the head)                              */
/* ------------------------------------------------------------------ */

export function TorsoFeatures({ c }: { c: Ctx }): ReactElement {
  const { plan, colors, features } = c.look;
  const t = plan.torso;
  const R = Math.max(t.rx, t.ry);
  const ex = new Set(plan.extras);
  const has = (k: string) => features.has(k);
  const chest = plan.chest;
  return (
    <g>
      {ex.has('shell') && (
        <g clipPath={c.url('torsoclip')} opacity="0.85">
          {[-0.55, 0, 0.55].map((k) => (
            <path key={k} d={polygonPath([{ x: t.cx + k * t.rx - R * 0.22, y: t.cy - t.ry * 0.55 }, { x: t.cx + k * t.rx, y: t.cy - t.ry * 0.85 }, { x: t.cx + k * t.rx + R * 0.22, y: t.cy - t.ry * 0.55 }, { x: t.cx + k * t.rx + R * 0.15, y: t.cy - t.ry * 0.15 }, { x: t.cx + k * t.rx - R * 0.15, y: t.cy - t.ry * 0.15 }])} fill={colors.secondary} stroke={colors.secondaryShade} strokeWidth="1.4" />
          ))}
          <path d={`M${f(t.cx - t.rx)} ${f(t.cy + t.ry * 0.05)}H${f(t.cx + t.rx)}`} stroke={colors.secondaryShade} strokeWidth="3" />
        </g>
      )}
      {ex.has('moss') && (
        <g fill={colors.secondary}>
          {[-150, -125, -100, -75].map((a, i) => {
            const p = at(t, a);
            return <ellipse key={a} cx={f(p.x)} cy={f(p.y + 3)} rx={f(R * 0.22)} ry={f(R * 0.12)} opacity={0.9 - i * 0.1} />;
          })}
          {[-130, -95].map((a) => {
            const p = at(t, a);
            return <circle key={a} cx={f(p.x)} cy={f(p.y - 2)} r="2.4" fill="#ffd6e8" />;
          })}
        </g>
      )}
      {ex.has('panels') && <rect x={f(chest.x - R * 0.28)} y={f(chest.y - R * 0.18)} width={f(R * 0.56)} height={f(R * 0.22)} rx="3" fill="#0b1020" stroke={colors.outline} />}
      {ex.has('panels') && [0, 1, 2].map((i) => <circle key={i} className="g2-led" style={{ animationDelay: `${i * 0.3}s` }} cx={f(chest.x - R * 0.15 + i * R * 0.15)} cy={f(chest.y - R * 0.07)} r="1.8" fill={i === 1 ? '#7fe0b0' : colors.accent} />)}
      {ex.has('core') && (
        <g className="g2-pulse">
          <circle cx={f(chest.x)} cy={f(chest.y)} r={f(R * 0.3)} fill={c.url('core')} />
          <path d={polygonPath(starPoints(chest.x, chest.y, R * 0.12, R * 0.05, 4))} fill="#fff" />
        </g>
      )}
      {(has('m:cosmic-heart') || has('m:mech-heart')) && (
        <g className="g2-pulse">
          <circle cx={f(chest.x)} cy={f(chest.y)} r={f(R * 0.28)} fill={c.url('core')} />
          {has('m:mech-heart') ? (
            <g>
              <circle cx={f(chest.x)} cy={f(chest.y)} r={f(R * 0.11)} fill="#b7c2dc" stroke="#3b4258" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <rect key={a} x={f(chest.x - 1.5)} y={f(chest.y - R * 0.16)} width="3" height="4" fill="#b7c2dc" transform={`rotate(${a} ${f(chest.x)} ${f(chest.y)})`} />
              ))}
            </g>
          ) : (
            <path d={heartPath(chest.x, chest.y, R * 0.1)} fill="#fff" />
          )}
        </g>
      )}
      {(has('m:veins') || has('p:lava-veins') || has('m:ice-blood') || has('p:circuits-glow')) && (
        <g clipPath={c.url('torsoclip')} stroke={has('m:ice-blood') ? '#9fe8ff' : has('p:circuits-glow') ? colors.accent : has('p:lava-veins') ? '#ff8a3c' : colors.accent} strokeWidth="1.5" fill="none" strokeLinecap="round" className="g2-pulse">
          {[-0.5, 0, 0.5].map((k) =>
            has('p:circuits-glow') ? (
              <path key={k} d={`M${f(t.cx + k * t.rx)} ${f(t.cy - t.ry * 0.6)}v${f(R * 0.4)}h${f(R * 0.2)}v${f(R * 0.3)}`} />
            ) : (
              <path key={k} d={`M${f(t.cx + k * t.rx * 0.4)} ${f(chest.y)}q${f(k * R * 0.4)} ${f(-R * 0.3)} ${f(k * R * 0.7)} ${f(-R * 0.1)}m${f(-k * R * 0.35)} ${f(-R * 0.12)}l${f(k * R * 0.05)} ${f(-R * 0.25)}`} />
            ),
          )}
        </g>
      )}
      {has('m:bones') && (
        <g clipPath={c.url('torsoclip')} stroke="#fdfbe8" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" className="g2-pulse">
          <path d={`M${f(t.cx)} ${f(t.cy - t.ry * 0.7)}v${f(t.ry * 1.3)}`} />
          {[-0.35, -0.1, 0.15].map((k) => (
            <path key={k} d={`M${f(t.cx - t.rx * 0.55)} ${f(t.cy + t.ry * k)}q${f(t.rx * 0.55)} ${f(-R * 0.15)} ${f(t.rx * 1.1)} 0`} />
          ))}
        </g>
      )}
      {(has('m:plates') || has('p:rock-plates') || has('p:armor') || has('p:gold-armor') || has('p:ice-armor') || has('p:bone-plates') || has('p:carapace') || has('p:crescent-armor') || has('p:rough-shell')) && (
        <g clipPath={c.url('torsoclip')}>
          {[-0.5, 0.05, 0.6].map((k, i) => (
            <path
              key={k}
              d={`M${f(t.cx - t.rx * 0.95)} ${f(t.cy + t.ry * (k - 0.25))}q${f(t.rx * 0.95)} ${f(-R * 0.22)} ${f(t.rx * 1.9)} 0v${f(R * 0.18)}q${f(-t.rx * 0.95)} ${f(-R * 0.2)} ${f(-t.rx * 1.9)} 0Z`}
              fill={has('p:gold-armor') ? '#e9c46a' : has('p:ice-armor') ? '#d9f6ff' : has('p:armor') || has('p:crescent-armor') ? '#aeb9d3' : has('p:bone-plates') ? '#efe6cf' : colors.secondaryShade}
              opacity={has('p:ice-armor') ? 0.6 : 0.85}
              stroke={colors.outline}
              strokeWidth="0.8"
              className={i === 1 && has('p:rock-plates') ? 'g2-pulse' : undefined}
            />
          ))}
        </g>
      )}
      {has('p:bark') && (
        <g clipPath={c.url('torsoclip')} stroke={colors.secondaryShade} strokeWidth="1.6" fill="none" opacity="0.7">
          {[-0.6, -0.2, 0.2, 0.6].map((k) => <path key={k} d={`M${f(t.cx + k * t.rx)} ${f(t.cy - t.ry)}q${f(R * 0.06)} ${f(t.ry)} 0 ${f(t.ry * 2)}`} />)}
        </g>
      )}
      {(has('p:galaxy') || has('p:starmap') || has('p:nebula')) && (
        <g clipPath={c.url('torsoclip')}>
          <ellipse cx={f(t.cx)} cy={f(t.cy)} rx={f(t.rx)} ry={f(t.ry * 0.5)} fill={c.url('nebula')} opacity={has('p:galaxy') ? 0.8 : 0.45} transform={`rotate(-20 ${f(t.cx)} ${f(t.cy)})`} />
          {has('p:starmap') && <path d={`M${f(t.cx - t.rx * 0.5)} ${f(t.cy)}L${f(t.cx - t.rx * 0.1)} ${f(t.cy - t.ry * 0.3)}L${f(t.cx + t.rx * 0.3)} ${f(t.cy - t.ry * 0.1)}L${f(t.cx + t.rx * 0.55)} ${f(t.cy + t.ry * 0.25)}`} stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.8" />}
        </g>
      )}
      {(has('p:aurora-streaks') || has('p:rainbow-facets')) && (
        <rect clipPath={c.url('torsoclip')} className="g2-prism" x={f(t.cx - t.rx)} y={f(t.cy - t.ry)} width={f(t.rx * 2)} height={f(t.ry * 2)} fill={c.url('rainbow')} opacity="0.4" />
      )}
      {(has('p:holo') || has('p:scanlines')) && (
        <g clipPath={c.url('torsoclip')} stroke={colors.accent} strokeWidth="0.8" opacity="0.45" className="g2-scan">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d={`M${f(t.cx - t.rx)} ${f(t.cy - t.ry + (i * t.ry * 2) / 8)}h${f(t.rx * 2)}`} />
          ))}
        </g>
      )}
      {has('p:pearls') && [-0.4, 0, 0.4].map((k) => <circle key={k} cx={f(t.cx + k * t.rx)} cy={f(t.cy + t.ry * 0.55)} r="3" fill="#fff8f0" stroke="#e8d8d0" />)}
      {(has('m:runes') || has('p:bone-marks')) && (
        <g stroke={has('p:bone-marks') ? '#efe6cf' : colors.accent} strokeWidth="1.3" fill="none" className="g2-pulse" clipPath={c.url('torsoclip')}>
          <path d={`M${f(t.cx - R * 0.3)} ${f(t.cy)}l${f(R * 0.1)} ${f(-R * 0.18)}l${f(R * 0.1)} ${f(R * 0.18)}M${f(t.cx + R * 0.15)} ${f(t.cy - R * 0.12)}v${f(R * 0.25)}h${f(R * 0.12)}`} />
        </g>
      )}
      {(ex.has('collar') || has('m:feather-collar') || has('p:petal-collar')) && (
        <g>
          {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((k) => (
            <ellipse
              key={k}
              cx={f(t.cx + k * t.rx * 0.8)}
              cy={f(t.cy - t.ry * 0.72 + Math.abs(k) * R * 0.12)}
              rx={f(R * 0.12)}
              ry={f(R * 0.22)}
              transform={`rotate(${f(k * 40)} ${f(t.cx + k * t.rx * 0.8)} ${f(t.cy - t.ry * 0.72)})`}
              fill={has('p:petal-collar') ? '#ffc2dc' : colors.secondaryLight}
              stroke={colors.outline}
              strokeWidth="0.6"
            />
          ))}
        </g>
      )}
      {(ex.has('leafmane') || has('m:leaf-mane') || has('p:mane') || has('p:fluffy') || has('m:flame-mane') || has('p:mane-fire')) && (
        <g>
          {[-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((k, i) => {
            const x = (plan.head ?? t).cx + k * (plan.head ?? t).rx * 0.95;
            const y = (plan.head ?? t).cy + (plan.head ?? t).ry * 0.55 + Math.abs(k) * R * 0.05;
            const fire = has('m:flame-mane') || has('p:mane-fire');
            const leaf = ex.has('leafmane') || has('m:leaf-mane');
            const fill = fire ? c.url('flame') : leaf ? colors.secondary : has('p:fluffy') ? '#fff' : colors.secondaryShade;
            return <path key={i} className={fire ? 'g2-flicker' : undefined} d={`M${f(x - R * 0.12)} ${f(y)}Q${f(x)} ${f(y + R * (fire ? 0.1 : 0.32))} ${f(x + R * 0.12)} ${f(y)}Q${f(x)} ${f(y - R * (fire ? 0.42 : 0.12))} ${f(x - R * 0.12)} ${f(y)}Z`} fill={fill} stroke={fire ? 'none' : colors.outline} strokeWidth="0.6" />;
          })}
        </g>
      )}
      {ex.has('flames') && (
        <g className="g2-flicker">
          {[-0.45, 0, 0.45].map((k) => {
            const p = at(t, -90 + k * 60);
            return <path key={k} d={`M${f(p.x - R * 0.12)} ${f(p.y + R * 0.15)}C${f(p.x - R * 0.15)} ${f(p.y - R * 0.15)} ${f(p.x)} ${f(p.y - R * 0.2)} ${f(p.x + R * 0.02)} ${f(p.y - R * (k === 0 ? 0.55 : 0.4) * (has('p:big-flames') ? 1.5 : 1))}C${f(p.x + R * 0.12)} ${f(p.y - R * 0.2)} ${f(p.x + R * 0.18)} ${f(p.y)} ${f(p.x + R * 0.12)} ${f(p.y + R * 0.15)}Z`} fill={c.url('flame')} />;
          })}
        </g>
      )}
      {ex.has('fluke') && null}
      {ex.has('smoke') && (
        <g className="g2-smoke" fill={colors.bodyDeep} opacity="0.35">
          <circle cx={f(t.cx - t.rx * 0.6)} cy={f(t.cy - t.ry)} r={f(R * 0.1)} />
          <circle cx={f(t.cx - t.rx * 0.5)} cy={f(t.cy - t.ry * 1.25)} r={f(R * 0.14)} />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Head / crown features (after the face)                             */
/* ------------------------------------------------------------------ */

export function HeadFeatures({ c }: { c: Ctx }): ReactElement {
  const { plan, colors, features } = c.look;
  const host = plan.head ?? plan.torso;
  const R = Math.max(host.rx, host.ry);
  const ex = new Set(plan.extras);
  const has = (k: string) => features.has(k);
  const top = plan.crown;
  return (
    <g>
      {ex.has('crescent') && (
        <path
          d={`M${f(plan.face.cx + R * 0.05)} ${f(plan.face.cy - R * 0.62)}A${f(R * 0.13)} ${f(R * 0.13)} 0 1 0 ${f(plan.face.cx + R * 0.05)} ${f(plan.face.cy - R * 0.36)}A${f(R * 0.1)} ${f(R * 0.1)} 0 1 1 ${f(plan.face.cx + R * 0.05)} ${f(plan.face.cy - R * 0.62)}Z`}
          fill={colors.secondaryLight}
          opacity="0.9"
        />
      )}
      {ex.has('crest') && (
        <g className="g2-flicker" transform={`translate(${f(top.x)} ${f(top.y + 4)})`}>
          <path d={`M${f(-R * 0.25)} 0C${f(-R * 0.3)} ${f(-R * 0.35)} ${f(-R * 0.05)} ${f(-R * 0.35)} 0 ${f(-R * 0.65)}C${f(R * 0.12)} ${f(-R * 0.4)} ${f(R * 0.32)} ${f(-R * 0.32)} ${f(R * 0.25)} 0Z`} fill={c.url('flame')} />
        </g>
      )}
      {ex.has('antenna') && (
        <g>
          <path d={`M${f(top.x)} ${f(top.y + 2)}v${f(-R * 0.4)}`} stroke="#8e99b4" strokeWidth="2.2" strokeLinecap="round" />
          <circle className="g2-led" cx={f(top.x)} cy={f(top.y - R * 0.42)} r={f(R * 0.08)} fill={colors.accent} />
        </g>
      )}
      {(ex.has('antennae') || has('m:moth-antennae')) &&
        [-1, 1].map((k) => (
          <g key={k} className="g2-sway" style={{ animationDelay: `${k * 0.3}s` }}>
            <path d={`M${f(top.x + k * R * 0.2)} ${f(top.y + 3)}q${f(k * R * 0.1)} ${f(-R * 0.4)} ${f(k * R * 0.35)} ${f(-R * 0.55)}`} stroke={colors.bodyShade} strokeWidth="2" fill="none" strokeLinecap="round" />
            {has('m:moth-antennae') ? (
              <ellipse cx={f(top.x + k * R * 0.4)} cy={f(top.y - R * 0.55)} rx={f(R * 0.1)} ry={f(R * 0.2)} fill={colors.secondaryLight} transform={`rotate(${k * 30} ${f(top.x + k * R * 0.4)} ${f(top.y - R * 0.55)})`} />
            ) : (
              <circle cx={f(top.x + k * R * 0.35)} cy={f(top.y - R * 0.53)} r={f(R * 0.07)} fill={colors.accent} className="g2-led" />
            )}
          </g>
        ))}
      {ex.has('dome') && <ellipse cx={f(host.cx - host.rx * 0.2)} cy={f(host.cy - host.ry * 0.55)} rx={f(host.rx * 0.35)} ry={f(host.ry * 0.12)} fill="#fff" opacity="0.35" />}
      {ex.has('brow') && <path d={`M${f(plan.face.cx - R * 0.5)} ${f(plan.face.cy - R * 0.38)}Q${f(plan.face.cx)} ${f(plan.face.cy - R * 0.5)} ${f(plan.face.cx + R * 0.5)} ${f(plan.face.cy - R * 0.38)}`} stroke={colors.bodyDeep} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.6" />}
      {ex.has('snowcap') && <path d={`M${f(host.cx - host.rx * 0.85)} ${f(host.cy - host.ry * 0.45)}Q${f(host.cx)} ${f(host.cy - host.ry * 1.25)} ${f(host.cx + host.rx * 0.85)} ${f(host.cy - host.ry * 0.45)}q${f(-host.rx * 0.2)} ${f(host.ry * 0.12)} ${f(-host.rx * 0.35)} 0t${f(-host.rx * 0.45)} 0t${f(-host.rx * 0.5)} 0Z`} fill="#f4fbff" opacity="0.92" />}
      {(ex.has('snowcap') || has('m:icicles')) &&
        [-0.5, -0.15, 0.2, 0.5].map((k) => (
          <path key={k} d={`M${f(host.cx + k * host.rx - 2)} ${f(host.cy - host.ry * (has('m:icicles') ? 0.95 : 0.5))}l2 ${f(has('m:icicles') ? -R * 0.35 : R * 0.18)}l2 ${f(has('m:icicles') ? R * 0.35 : -R * 0.18)}Z`} fill="#d9f6ff" stroke="#9fd8ff" strokeWidth="0.6" />
        ))}
      {ex.has('screen') && plan.head && null}
      {(has('m:petals') || has('p:flowers')) &&
        [-0.4, 0, 0.4].map((k) => {
          const p = at(host, -90 + k * 60);
          return (
            <g key={k}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx={f(p.x)} cy={f(p.y - R * 0.08)} rx={f(R * 0.05)} ry={f(R * 0.1)} transform={`rotate(${a} ${f(p.x)} ${f(p.y)})`} fill="#ffc2dc" />
              ))}
              <circle cx={f(p.x)} cy={f(p.y)} r={f(R * 0.04)} fill="#ffe07a" />
            </g>
          );
        })}
      {has('m:mushroom') && (
        <g>
          <path d={`M${f(top.x - R * 0.45)} ${f(top.y + 2)}Q${f(top.x)} ${f(top.y - R * 0.65)} ${f(top.x + R * 0.45)} ${f(top.y + 2)}Z`} fill="#e2554f" stroke={colors.outline} strokeWidth="1" />
          {[-0.2, 0.15, 0].map((k, i) => <circle key={i} cx={f(top.x + k * R)} cy={f(top.y - R * (0.15 + i * 0.1))} r={f(R * 0.05)} fill="#fff" />)}
        </g>
      )}
      {(has('m:tiara') || has('m:celestial-crown') || has('m:ember-crown') || has('m:thorns')) && (
        <g className="g2-bob">
          {[-2, -1, 0, 1, 2].map((i) => {
            const x = top.x + i * R * 0.22;
            const y = top.y - 6 - (2 - Math.abs(i)) * 4;
            if (has('m:ember-crown')) return <path key={i} className="g2-flicker" d={`M${f(x - 3)} ${f(y + 6)}C${f(x - 3)} ${f(y)} ${f(x)} ${f(y - 2)} ${f(x)} ${f(y - 7)}C${f(x + 2)} ${f(y - 2)} ${f(x + 4)} ${f(y)} ${f(x + 3)} ${f(y + 6)}Z`} fill={c.url('flame')} />;
            if (has('m:thorns')) return <path key={i} d={`M${f(x - 3)} ${f(y + 6)}L${f(x)} ${f(y - 4)}L${f(x + 3)} ${f(y + 6)}Z`} fill="#3a2230" stroke="#7a2a3a" strokeWidth="0.6" />;
            return <path key={i} d={polygonPath(starPoints(x, y, 4.5, 1.5, 4))} fill={has('m:celestial-crown') ? '#fff4c2' : colors.secondaryLight} />;
          })}
        </g>
      )}
      {(has('m:halo') || has('p:halo')) && <ellipse className="g2-bob" cx={f(top.x)} cy={f(top.y - R * 0.38)} rx={f(R * 0.48)} ry={f(R * 0.12)} fill="none" stroke="#ffe9a8" strokeWidth="3" opacity="0.9" />}
      {has('m:cosmic-halo') && (
        <g className="g2-bob">
          <ellipse cx={f(top.x)} cy={f(top.y - R * 0.4)} rx={f(R * 0.55)} ry={f(R * 0.14)} fill="none" stroke={c.url('rainbowStroke')} strokeWidth="3.4" />
          {[0, 1, 2].map((i) => <path key={i} d={polygonPath(starPoints(top.x - R * 0.4 + i * R * 0.4, top.y - R * 0.4, 3, 1, 4))} fill="#fff" />)}
        </g>
      )}
      {has('m:black-sun') && (
        <g className="g2-bob">
          <circle cx={f(top.x)} cy={f(top.y - R * 0.6)} r={f(R * 0.28)} fill="#ffb347" opacity="0.6" />
          <circle cx={f(top.x)} cy={f(top.y - R * 0.6)} r={f(R * 0.22)} fill="#05030a" />
        </g>
      )}
      {has('m:visor') && <rect x={f(plan.face.cx - R * 0.6)} y={f(plan.face.cy - R * 0.3)} width={f(R * 1.2)} height={f(R * 0.28)} rx={f(R * 0.14)} fill={colors.accent} opacity="0.35" stroke={colors.accent} />}
      {has('m:gills') &&
        [-1, 1].map((k) =>
          [0, 1, 2].map((i) => <path key={`${k}${i}`} d={`M${f(plan.face.cx + k * R * (0.75 + i * 0.07))} ${f(plan.face.cy - R * 0.1 + i * 4)}l${f(k * R * 0.18)} ${f(-R * 0.08)}`} stroke={colors.secondary} strokeWidth="2" strokeLinecap="round" />),
        )}
      {has('p:brain-glow') && <ellipse className="g2-pulse" cx={f(host.cx)} cy={f(host.cy - host.ry * 0.55)} rx={f(host.rx * 0.55)} ry={f(host.ry * 0.3)} fill={colors.accentGlow} />}
      {has('p:crest-feathers') &&
        [-1, 0, 1].map((k) => (
          <ellipse key={k} cx={f(top.x + k * R * 0.12)} cy={f(top.y - R * 0.2)} rx={f(R * 0.07)} ry={f(R * 0.3)} transform={`rotate(${k * 25 - 15} ${f(top.x)} ${f(top.y)})`} fill={colors.secondary} stroke={colors.outline} strokeWidth="0.6" />
        ))}
      {has('p:wave-crest') && <path d={`M${f(top.x - R * 0.4)} ${f(top.y + 3)}q${f(R * 0.2)} ${f(-R * 0.5)} ${f(R * 0.5)} ${f(-R * 0.35)}q${f(-R * 0.2)} ${f(R * 0.05)} ${f(-R * 0.1)} ${f(R * 0.25)}q${f(R * 0.2)} ${f(-R * 0.15)} ${f(R * 0.3)} ${f(R * 0.1)}Z`} fill={colors.secondaryLight} opacity="0.9" />}
      {has('p:hood') && <path d={`M${f(host.cx - host.rx * 1.05)} ${f(host.cy + host.ry * 0.2)}Q${f(host.cx)} ${f(host.cy - host.ry * 1.6)} ${f(host.cx + host.rx * 1.05)} ${f(host.cy + host.ry * 0.2)}Q${f(host.cx)} ${f(host.cy - host.ry * 0.9)} ${f(host.cx - host.rx * 1.05)} ${f(host.cy + host.ry * 0.2)}Z`} fill={colors.bodyDeep} opacity="0.85" />}
      {has('p:eclipse') && (
        <g className="g2-bob">
          <circle cx={f(top.x)} cy={f(top.y - R * 0.55)} r={f(R * 0.2)} fill="#ffe9a8" />
          <circle cx={f(top.x + R * 0.07)} cy={f(top.y - R * 0.58)} r={f(R * 0.18)} fill="#0b0d20" />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Auras (behind) and particles (front)                               */
/* ------------------------------------------------------------------ */

export function AuraBack({ c }: { c: Ctx }): ReactElement | null {
  const { aura, plan, features } = c.look;
  const t = plan.torso;
  const R = Math.max(t.rx, t.ry) * 1.1;
  const cx = t.cx;
  const cy = (plan.head ? (plan.head.cy + t.cy) / 2 : t.cy) - 2;
  const elements: ReactElement[] = [];
  if (aura.type) {
    switch (aura.type) {
      case 'soft':
        elements.push(<circle key="a" cx={f(cx)} cy={f(cy)} r={f(R * 1.5)} fill={c.url('aura')} />);
        break;
      case 'pulse':
        elements.push(<circle key="a" className="g2-pulse" cx={f(cx)} cy={f(cy)} r={f(R * 1.55)} fill={c.url('aura')} />);
        break;
      case 'ring':
        elements.push(<circle key="a" cx={f(cx)} cy={f(cy)} r={f(R * 1.45)} fill={c.url('aura')} />, <circle key="b" className="g2-spin" cx={f(cx)} cy={f(cy)} r={f(R * 1.35)} fill="none" stroke={aura.color} strokeWidth="1.2" strokeDasharray="3 6" opacity="0.8" />);
        break;
      case 'flames':
        elements.push(
          <g key="a" className="g2-flicker">
            {Array.from({ length: 9 }, (_, i) => {
              const a = Math.PI + (i / 8) * Math.PI;
              const x = cx + Math.cos(a) * R * 1.05;
              const y = cy + Math.sin(a) * R * 1.05;
              return <path key={i} d={`M${f(x - 5)} ${f(y + 6)}C${f(x - 5)} ${f(y - 2)} ${f(x)} ${f(y - 4)} ${f(x + Math.cos(a) * 6)} ${f(y - 14)}C${f(x + 3)} ${f(y - 3)} ${f(x + 6)} ${f(y)} ${f(x + 5)} ${f(y + 6)}Z`} fill={aura.color} opacity="0.55" />;
            })}
          </g>,
        );
        break;
      case 'sparkles':
        elements.push(<circle key="a" cx={f(cx)} cy={f(cy)} r={f(R * 1.4)} fill={c.url('aura')} opacity="0.6" />);
        break;
      case 'mist':
        elements.push(
          <g key="a" className="g2-drift">
            <ellipse cx={f(cx - R * 0.55)} cy={f(t.cy + t.ry * 0.85)} rx={f(R * 1.0)} ry={f(R * 0.38)} fill={c.url('aura')} />
            <ellipse cx={f(cx + R * 0.6)} cy={f(t.cy + t.ry * 0.7)} rx={f(R * 0.9)} ry={f(R * 0.34)} fill={c.url('aura')} />
          </g>,
        );
        break;
      case 'rays':
        elements.push(
          <g key="a" className="g2-spin-slow">
            {Array.from({ length: 10 }, (_, i) => {
              const a = (i * Math.PI) / 5;
              return <path key={i} d={`M${f(cx + Math.cos(a) * R * 0.9)} ${f(cy + Math.sin(a) * R * 0.9)}L${f(cx + Math.cos(a - 0.06) * R * 1.65)} ${f(cy + Math.sin(a - 0.06) * R * 1.65)}L${f(cx + Math.cos(a + 0.06) * R * 1.65)} ${f(cy + Math.sin(a + 0.06) * R * 1.65)}Z`} fill={aura.color} opacity="0.22" />;
            })}
          </g>,
          <circle key="b" cx={f(cx)} cy={f(cy)} r={f(R * 1.3)} fill={c.url('aura')} />,
        );
        break;
      case 'orbit':
        elements.push(<ellipse key="a" cx={f(cx)} cy={f(cy)} rx={f(R * 1.75)} ry={f(R * 0.42)} transform={`rotate(-14 ${f(cx)} ${f(cy)})`} fill="none" stroke={aura.color} strokeWidth="1.4" strokeDasharray="2 5" opacity="0.85" className="g2-dash" />);
        break;
    }
  }
  if (features.has('p:sun-rays')) {
    elements.push(
      <g key="sun" className="g2-spin-slow" opacity="0.55">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${f(cx + Math.cos((i * Math.PI) / 8) * R * 0.9)} ${f(cy + Math.sin((i * Math.PI) / 8) * R * 0.9)}l${f(Math.cos((i * Math.PI) / 8) * R * 0.85)} ${f(Math.sin((i * Math.PI) / 8) * R * 0.85)}`} stroke="#ffd36b" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        ))}
      </g>,
    );
  }
  if (features.has('p:moon-ring') || features.has('m:rings') || features.has('p:orbit-rings')) {
    elements.push(<ellipse key="ring" cx={f(cx)} cy={f(cy)} rx={f(R * 1.6)} ry={f(R * 0.35)} transform={`rotate(-10 ${f(cx)} ${f(cy)})`} fill="none" stroke={c.look.colors.secondaryLight} strokeWidth="2.4" opacity="0.7" />);
  }
  if (plan.stage >= 5) {
    elements.push(<ellipse key="cel" className="g2-dash" cx={f(cx)} cy={f(cy)} rx={f(R * 1.85)} ry={f(R * 0.48)} transform={`rotate(-14 ${f(cx)} ${f(cy)})`} fill="none" stroke={c.look.colors.accent} strokeWidth="1.2" strokeDasharray="2 5" opacity="0.8" />);
  }
  return elements.length ? <g aria-hidden="true">{elements}</g> : null;
}

export function OrbitFront({ c }: { c: Ctx }): ReactElement | null {
  const { features, plan, colors } = c.look;
  const t = plan.torso;
  const R = Math.max(t.rx, t.ry);
  if (!features.has('m:floating-crystals') && !features.has('m:rings') && !features.has('p:orbit-rings') && !features.has('p:moon-ring')) return null;
  return (
    <g aria-hidden="true">
      {(features.has('m:rings') || features.has('p:orbit-rings') || features.has('p:moon-ring')) && (
        <path d={`M${f(t.cx - R * 1.6)} ${f(t.cy + R * 0.1)}A${f(R * 1.6)} ${f(R * 0.35)} -10 0 0 ${f(t.cx + R * 1.6)} ${f(t.cy - R * 0.25)}`} fill="none" stroke={colors.secondaryLight} strokeWidth="2.4" opacity="0.85" />
      )}
      {features.has('m:floating-crystals') &&
        [0, 1, 2].map((i) => {
          const x = t.cx + (i - 1) * R * 1.3;
          const y = t.cy - R * (0.9 + (i % 2) * 0.35);
          return <path key={i} className="g2-bob" style={{ animationDelay: `${i * 0.6}s` }} d={polygonPath([{ x, y: y - 7 }, { x: x + 4, y }, { x, y: y + 7 }, { x: x - 4, y }])} fill={colors.accent} stroke="#fff" strokeWidth="0.6" />;
        })}
    </g>
  );
}

export function Particles({ c }: { c: Ctx }): ReactElement | null {
  const { particles, colors } = c.look;
  if (particles.dots.length === 0) return null;
  return (
    <g className="g2-particles" aria-hidden="true">
      {particles.dots.map((d, i) => {
        const style = { animationDelay: `${f(d.delay)}s` };
        const cls = 'g2-particle';
        switch (particles.kind) {
          case 'stars':
          case 'shards':
          case 'stardust':
            return <path key={i} className={cls} style={style} d={polygonPath(starPoints(d.x, d.y, d.r * 1.8, d.r * 0.5, 4))} fill={i % 2 ? colors.accent : '#fff'} />;
          case 'bubbles':
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 1.3)} fill="none" stroke={colors.secondaryLight} strokeWidth="0.8" />;
          case 'leaves':
          case 'petals':
            return <ellipse key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} rx={f(d.r * 1.5)} ry={f(d.r * 0.7)} transform={`rotate(${f(d.rot)} ${f(d.x)} ${f(d.y)})`} fill={particles.kind === 'petals' ? '#ffc2dc' : colors.secondary} />;
          case 'embers':
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r)} fill="#ffb347" />;
          case 'ash':
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 0.9)} fill={i % 3 ? '#4a3b3b' : '#ff6a3d'} />;
          case 'snow':
            return <path key={i} className={cls} style={style} d={`M${f(d.x - 3)} ${f(d.y)}h6M${f(d.x)} ${f(d.y - 3)}v6M${f(d.x - 2)} ${f(d.y - 2)}l4 4M${f(d.x + 2)} ${f(d.y - 2)}l-4 4`} stroke="#fff" strokeWidth="0.9" />;
          case 'sparks':
          case 'electric':
            return <path key={i} className={cls} style={style} d={`M${f(d.x)} ${f(d.y - 4)}l-2 4h3l-2 4`} stroke={particles.kind === 'electric' ? '#9ff3ff' : colors.accent} strokeWidth="1.2" fill="none" />;
          case 'feathers':
            return <ellipse key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} rx={f(d.r * 0.8)} ry={f(d.r * 2)} transform={`rotate(${f(d.rot)} ${f(d.x)} ${f(d.y)})`} fill="#fffaf0" />;
          case 'spores':
          case 'fireflies':
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 0.9)} fill={particles.kind === 'fireflies' ? '#f7ff8a' : colors.secondaryLight} />;
          case 'glyphs':
          case 'runes':
            return <path key={i} className={cls} style={style} d={`M${f(d.x - 2)} ${f(d.y + 3)}L${f(d.x)} ${f(d.y - 3)}L${f(d.x + 2)} ${f(d.y + 3)}M${f(d.x - 1.5)} ${f(d.y + 0.5)}h3`} stroke={colors.accent} strokeWidth="1" fill="none" />;
          case 'dark-matter':
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 1.6)} fill="#05030a" stroke="#8a5cff" strokeWidth="0.8" />;
          case 'notes':
            return <path key={i} className={cls} style={style} d={`M${f(d.x)} ${f(d.y)}v-6l4 -1v5`} stroke={colors.secondaryLight} strokeWidth="1.2" fill="none" />;
          case 'hearts':
            return <path key={i} className={cls} style={style} d={heartPath(d.x, d.y, 2.6)} fill="#ff8fb3" />;
          case 'embers2':
          case 'motes':
          default:
            return <circle key={i} className={cls} style={style} cx={f(d.x)} cy={f(d.y)} r={f(d.r)} fill={colors.secondaryLight} />;
        }
      })}
    </g>
  );
}
