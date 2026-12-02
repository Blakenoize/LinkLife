/**
 * Habitats: one hand-composed SVG scene per family, drawn locally.
 * Day/night follows the device clock; the scene dims while the creature
 * sleeps and loses colour when it is sad. Motion is CSS-only and switches
 * off with reduced motion / lite mode.
 */
import { memo, type ReactElement } from 'react';
import type { FamilyId } from '../core/species';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export function dayPhase(hour: number): DayPhase {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

const SKY: Record<FamilyId, Record<DayPhase, [string, string]>> = {
  lunar: { dawn: ['#2b2a5c', '#7b6aa8'], day: ['#3c4a8c', '#9aa9de'], dusk: ['#2a2350', '#8a5b8e'], night: ['#070818', '#1d1f4a'] },
  forest: { dawn: ['#3f5a6a', '#f2c49b'], day: ['#5fa7c9', '#cde9d0'], dusk: ['#3e3a63', '#e8946a'], night: ['#08131a', '#17323a'] },
  ember: { dawn: ['#3a1410', '#c4562a'], day: ['#5a1d12', '#e3833a'], dusk: ['#2a0c10', '#b3402a'], night: ['#120406', '#3a0e0c'] },
  ocean: { dawn: ['#0f3b5c', '#3aa1b8'], day: ['#0e4f78', '#5cc8d6'], dusk: ['#0b2c4a', '#2c7d9a'], night: ['#03101f', '#0b2c45'] },
  crystal: { dawn: ['#1c1238', '#5a3a7a'], day: ['#221545', '#6a4a92'], dusk: ['#160e30', '#4e2f6c'], night: ['#0b0720', '#2a1a48'] },
  void: { dawn: ['#05030c', '#241640'], day: ['#07040f', '#2a1a4a'], dusk: ['#05030c', '#1e1238'], night: ['#020107', '#140c26'] },
  cyber: { dawn: ['#1a1a3a', '#e08bb0'], day: ['#1b2a4a', '#58a6c9'], dusk: ['#1a1033', '#c45a9a'], night: ['#050816', '#1a1640'] },
  divine: { dawn: ['#f3c9a0', '#fff1d8'], day: ['#9ccbf0', '#fdf6e3'], dusk: ['#e79a7a', '#fbe2c0'], night: ['#1c2350', '#56609e'] },
  infernal: { dawn: ['#1a0507', '#5a1410'], day: ['#22070a', '#6e1a12'], dusk: ['#18040a', '#521010'], night: ['#0a0204', '#2a0808'] },
  frost: { dawn: ['#7f9cc4', '#f2d8e6'], day: ['#8cc4ec', '#eef8ff'], dusk: ['#5a6a9e', '#e8b8c8'], night: ['#0a1430', '#24406a'] },
  ancient: { dawn: ['#4a5a3a', '#e8b87a'], day: ['#7cb38a', '#e6efc0'], dusk: ['#3a3a2a', '#d07a4a'], night: ['#0a120c', '#1e2e1e'] },
  alien: { dawn: ['#3a1a4a', '#7ae0b0'], day: ['#2a5a6a', '#b0f0c0'], dusk: ['#3a1440', '#e07ac0'], night: ['#08061a', '#1a1438'] },
};

function Stars({ n = 26, opacity = 0.9 }: { n?: number; opacity?: number }): ReactElement {
  return (
    <g fill="#fff" opacity={opacity}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} className="hb-twinkle" style={{ animationDelay: `${(i * 0.37) % 4}s` }} cx={(i * 97) % 400} cy={(i * 53) % 150} r={i % 5 === 0 ? 1.4 : 0.8} />
      ))}
    </g>
  );
}

function Sun({ x, y, color = '#fff3c4', r = 22 }: { x: number; y: number; color?: string; r?: number }): ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2.2} fill={color} opacity="0.15" />
      <circle cx={x} cy={y} r={r} fill={color} />
    </g>
  );
}

function Moon({ x, y, r = 18 }: { x: number; y: number; r?: number }): ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2} fill="#dfe6ff" opacity="0.1" />
      <circle cx={x} cy={y} r={r} fill="#eef1ff" />
      <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.22} fill="#cdd4f0" />
      <circle cx={x + r * 0.35} cy={y + r * 0.3} r={r * 0.15} fill="#cdd4f0" />
    </g>
  );
}

function Weather({ kind }: { kind: 'snow' | 'rain' | 'ash' | 'bubbles' | 'leaves' | 'embers' | 'motes' | 'none' }): ReactElement | null {
  if (kind === 'none') return null;
  const n = kind === 'rain' ? 30 : 18;
  return (
    <g className={`hb-weather hb-${kind}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const x = (i * 73) % 400;
        const y = (i * 41) % 300;
        const style = { animationDelay: `${(i * 0.53) % 6}s`, animationDuration: `${kind === 'rain' ? 1.2 : 7 + (i % 5)}s` };
        switch (kind) {
          case 'snow':
            return <circle key={i} className="hb-fall" style={style} cx={x} cy={y - 300} r={1 + (i % 3) * 0.6} fill="#fff" opacity="0.85" />;
          case 'rain':
            return <path key={i} className="hb-fall" style={style} d={`M${x} ${y - 300}l-3 10`} stroke="#bfe3ff" strokeWidth="1" opacity="0.5" />;
          case 'ash':
            return <circle key={i} className="hb-fall" style={style} cx={x} cy={y - 300} r="1.2" fill={i % 3 ? '#5a4a4a' : '#ff6a3d'} />;
          case 'leaves':
            return <ellipse key={i} className="hb-fall" style={style} cx={x} cy={y - 300} rx="3" ry="1.5" fill={i % 2 ? '#9fcf6a' : '#e0b04a'} />;
          case 'bubbles':
            return <circle key={i} className="hb-rise" style={style} cx={x} cy={y + 300} r={1.5 + (i % 3)} fill="none" stroke="#bff3ff" strokeWidth="0.8" opacity="0.7" />;
          case 'embers':
            return <circle key={i} className="hb-rise" style={style} cx={x} cy={y + 300} r="1.3" fill="#ffb347" />;
          default:
            return <circle key={i} className="hb-rise" style={style} cx={x} cy={y + 300} r="1" fill="#fff" opacity="0.6" />;
        }
      })}
    </g>
  );
}

function Scene({ family, phase }: { family: FamilyId; phase: DayPhase }): ReactElement {
  const night = phase === 'night';
  switch (family) {
    case 'lunar':
      return (
        <>
          <Stars n={40} />
          <Moon x={300} y={70} r={30} />
          <path d="M0 230Q100 200 200 222T400 215V300H0Z" fill="#3a3e6e" />
          <path d="M0 255Q120 238 240 252T400 248V300H0Z" fill="#4c518a" />
          {[60, 170, 300].map((x) => (
            <ellipse key={x} cx={x} cy={262} rx="18" ry="5" fill="#2e3260" />
          ))}
          <Weather kind="motes" />
        </>
      );
    case 'forest':
      return (
        <>
          {night ? <Stars n={20} /> : <Sun x={320} y={60} />}
          <path d="M0 200Q80 160 160 190T320 180T400 190V300H0Z" fill={night ? '#12302a' : '#4f8f5a'} />
          {[30, 80, 330, 375].map((x, i) => (
            <g key={x}>
              <rect x={x - 3} y={160 + (i % 2) * 10} width="6" height="40" fill={night ? '#1a1410' : '#5a3a22'} />
              <circle cx={x} cy={150 + (i % 2) * 10} r={22 - (i % 2) * 4} fill={night ? '#173d2e' : '#3e8a46'} />
            </g>
          ))}
          <path d="M0 240Q120 225 220 238T400 232V300H0Z" fill={night ? '#0f2620' : '#3f7a44'} />
          <g fill={night ? '#7a3a3a' : '#e2554f'}>
            <path d="M60 252q8 -12 16 0Z" />
            <path d="M330 248q8 -12 16 0Z" />
          </g>
          <Weather kind={night ? 'motes' : 'leaves'} />
        </>
      );
    case 'ember':
      return (
        <>
          {night && <Stars n={14} opacity={0.5} />}
          <path d="M90 230L190 90L215 100L240 88L330 230Z" fill="#2a0c0a" />
          <path className="hb-glow" d="M205 98q10 -18 22 -6" stroke="#ff7a2a" strokeWidth="6" fill="none" opacity="0.8" />
          <path d="M0 240Q100 220 200 240T400 230V300H0Z" fill="#1c0806" />
          <path className="hb-glow" d="M0 270Q120 258 240 268T400 262" stroke="#ff5a1a" strokeWidth="5" fill="none" opacity="0.7" />
          <Weather kind="embers" />
        </>
      );
    case 'ocean':
      return (
        <>
          <g opacity={night ? 0.15 : 0.35}>
            {[80, 170, 260, 340].map((x, i) => (
              <path key={x} className="hb-sway" style={{ animationDelay: `${i}s` }} d={`M${x} 0l-30 300h20l40 -300Z`} fill="#bff3ff" opacity="0.4" />
            ))}
          </g>
          <path d="M0 255Q100 240 200 252T400 248V300H0Z" fill="#c8b383" opacity={night ? 0.4 : 0.85} />
          {[40, 90, 320, 360].map((x, i) => (
            <path key={x} className="hb-sway" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x} 260q-10 -30 0 -60q10 -30 0 -60`} stroke={night ? '#1a4a3a' : '#2f8a5a'} strokeWidth="6" fill="none" strokeLinecap="round" />
          ))}
          <Weather kind="bubbles" />
        </>
      );
    case 'crystal':
      return (
        <>
          <path d="M0 0H400V60Q300 100 200 70T0 80Z" fill="#120a26" />
          {[30, 90, 310, 370].map((x, i) => (
            <path key={x} className="hb-glow" style={{ animationDelay: `${i * 0.8}s` }} d={`M${x - 14} 260L${x - 6} ${190 - i * 8}L${x + 4} ${180 - i * 6}L${x + 14} 260Z`} fill={['#f08ad8', '#7ad8f0', '#c08af0', '#8af0c8'][i]} opacity="0.75" />
          ))}
          <path d="M0 255Q100 240 200 252T400 248V300H0Z" fill="#1d1238" />
          <Weather kind="motes" />
        </>
      );
    case 'void':
      return (
        <>
          <Stars n={30} opacity={0.6} />
          <ellipse className="hb-spin" cx="200" cy="120" rx="140" ry="40" fill="none" stroke="#7c4dff" strokeOpacity="0.25" strokeWidth="2" />
          {[[70, 200, 26], [330, 170, 18], [260, 240, 12]].map(([x, y, r], i) => (
            <g key={i} className="hb-bob" style={{ animationDelay: `${i}s` }}>
              <ellipse cx={x} cy={y} rx={r} ry={(r ?? 10) * 0.5} fill="#1a1030" />
              <path d={`M${(x ?? 0) - (r ?? 0)} ${y}q${r} ${(r ?? 0) * 1.2} ${(r ?? 0) * 2} 0Z`} fill="#120a22" />
            </g>
          ))}
          <path d="M0 270Q200 255 400 270V300H0Z" fill="#0c0718" />
        </>
      );
    case 'cyber':
      return (
        <>
          {night && <Stars n={10} opacity={0.4} />}
          {[0, 40, 75, 120, 165, 210, 250, 300, 340, 370].map((x, i) => {
            const h = 70 + ((i * 37) % 90);
            return (
              <g key={x}>
                <rect x={x} y={240 - h} width={30 + (i % 3) * 8} height={h} fill={night ? '#0e1430' : '#2a3a5c'} />
                {Array.from({ length: 4 }, (_, k) => (
                  <rect key={k} className={night ? 'hb-blink' : undefined} style={{ animationDelay: `${(i + k) % 5}s` }} x={x + 6 + (k % 2) * 12} y={250 - h + k * 14} width="5" height="4" fill={night ? '#7ef0ff' : '#9ab6d8'} opacity={night ? 0.8 : 0.5} />
                ))}
              </g>
            );
          })}
          <path d="M0 240H400V300H0Z" fill="#0b0f22" />
          <g stroke="#ff7ad9" strokeOpacity="0.35">
            {[260, 280].map((y) => (
              <path key={y} d={`M0 ${y}H400`} />
            ))}
            {[0, 80, 160, 240, 320, 400].map((x) => (
              <path key={x} d={`M200 240L${x} 300`} />
            ))}
          </g>
        </>
      );
    case 'divine':
      return (
        <>
          {night ? <Stars n={24} /> : <Sun x={200} y={60} color="#fff6d6" r={28} />}
          {[[70, 220], [200, 245], [330, 225]].map(([x, y], i) => (
            <g key={i} className="hb-drift" style={{ animationDelay: `${i * 2}s` }} fill={night ? '#3c4680' : '#ffffff'} opacity="0.9">
              <ellipse cx={x} cy={y} rx="60" ry="18" />
              <ellipse cx={(x ?? 0) - 25} cy={(y ?? 0) - 10} rx="28" ry="16" />
              <ellipse cx={(x ?? 0) + 20} cy={(y ?? 0) - 12} rx="32" ry="18" />
            </g>
          ))}
          {[40, 360].map((x) => (
            <rect key={x} x={x - 10} y="120" width="20" height="130" fill={night ? '#5a63a0' : '#f4ead2'} opacity="0.85" />
          ))}
        </>
      );
    case 'infernal':
      return (
        <>
          <path d="M0 180L40 120L70 170L110 100L150 160L190 110L230 170L270 105L310 165L350 115L400 170V300H0Z" fill="#1a0507" />
          <path d="M0 240Q200 220 400 240V300H0Z" fill="#120304" />
          <path className="hb-glow" d="M0 262Q100 252 200 262T400 258V275Q300 268 200 276T0 272Z" fill="#ff4a1a" opacity="0.65" />
          <Weather kind="ash" />
        </>
      );
    case 'frost':
      return (
        <>
          {night ? <Stars n={30} /> : <Sun x={90} y={60} color="#fff" r={18} />}
          {night && <path className="hb-glow" d="M0 60Q100 30 200 70T400 50" stroke="#7affc8" strokeWidth="10" fill="none" opacity="0.25" />}
          <path d="M0 220Q100 180 200 210T400 200V300H0Z" fill={night ? '#3a5080' : '#dbeefa'} />
          {[50, 110, 300, 360].map((x, i) => (
            <g key={x}>
              <path d={`M${x} ${150 + (i % 2) * 15}l-18 50h36Z`} fill={night ? '#1e3a4a' : '#3c6e5a'} />
              <path d={`M${x} ${150 + (i % 2) * 15}l-8 20h16Z`} fill="#fff" />
            </g>
          ))}
          <path d="M0 250Q120 235 240 248T400 244V300H0Z" fill={night ? '#4a6494' : '#f4fbff'} />
          <Weather kind="snow" />
        </>
      );
    case 'ancient':
      return (
        <>
          {night ? <Stars n={16} /> : <Sun x={330} y={55} color="#fff1c0" r={20} />}
          <path d="M240 200L290 130L300 135L340 200Z" fill={night ? '#1a2018' : '#5a6a4a'} opacity="0.7" />
          {[20, 70, 340, 385].map((x, i) => (
            <g key={x} className="hb-sway" style={{ animationDelay: `${i * 0.5}s` }} fill={night ? '#14301c' : '#3f8a4a'}>
              <path d={`M${x} 250q-30 -60 -10 -110q10 40 10 110Z`} />
              <path d={`M${x} 250q30 -50 15 -100q-20 40 -15 100Z`} />
            </g>
          ))}
          <path d="M0 245Q120 230 240 244T400 240V300H0Z" fill={night ? '#16241a' : '#5a7a3e'} />
          <Weather kind={night ? 'motes' : 'none'} />
        </>
      );
    case 'alien':
      return (
        <>
          <Stars n={night ? 30 : 8} opacity={night ? 0.9 : 0.4} />
          <g>
            <circle cx="300" cy="80" r="34" fill="#e0a0ff" opacity="0.85" />
            <ellipse cx="300" cy="80" rx="58" ry="10" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
            <circle cx="90" cy="50" r="10" fill="#bff3e0" />
          </g>
          <path d="M0 235Q100 215 200 232T400 225V300H0Z" fill={night ? '#1a1438' : '#3a6a7a'} />
          {[50, 120, 290, 350].map((x, i) => (
            <g key={x} className="hb-sway" style={{ animationDelay: `${i * 0.6}s` }}>
              <path d={`M${x} 245q-4 -40 4 -60`} stroke={night ? '#5ae0b0' : '#6af0a0'} strokeWidth="3" fill="none" />
              <circle className="hb-glow" cx={x + 4} cy="183" r="6" fill="#ff7ad9" />
            </g>
          ))}
        </>
      );
  }
}

export interface HabitatProps {
  family: FamilyId;
  hour: number;
  sleeping: boolean;
  sad: boolean;
  happy: boolean;
}

function HabitatImpl({ family, hour, sleeping, sad, happy }: HabitatProps): ReactElement {
  const phase = sleeping ? 'night' : dayPhase(hour);
  const [top, bottom] = SKY[family][phase];
  return (
    <svg className={`habitat habitat-${family} habitat-${phase}${sad ? ' habitat-sad' : ''}${happy ? ' habitat-happy' : ''}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-phase={phase}>
      <defs>
        <linearGradient id={`hab-${family}-${phase}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top} />
          <stop offset="100%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#hab-${family}-${phase})`} />
      <Scene family={family} phase={phase} />
      {sleeping && <rect width="400" height="300" fill="#000" opacity="0.25" />}
    </svg>
  );
}

export const Habitat = memo(HabitatImpl);
export const HABITAT_FAMILIES: readonly FamilyId[] = Object.keys(SKY) as FamilyId[];
