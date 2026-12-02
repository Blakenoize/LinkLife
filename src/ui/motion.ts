/** Motion & performance preferences → <html data-motion / data-perf>. */
import { useEffect, useState } from 'react';
import type { MotionSetting } from './game';

const QUERY = '(prefers-reduced-motion: reduce)';

export function systemPrefersReduced(): boolean {
  return typeof matchMedia === 'function' && matchMedia(QUERY).matches;
}

/** Heuristic for weak devices: few cores or little memory → simplified effects. */
export function isLiteDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
}

export function applyMotion(setting: MotionSetting): void {
  const reduced = setting === 'reduced' || (setting === 'system' && systemPrefersReduced());
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  document.documentElement.dataset.perf = isLiteDevice() ? 'lite' : 'normal';
}

/** True when animations should be minimised. */
export function useReducedMotion(): boolean {
  const read = (): boolean => document.documentElement.dataset.motion === 'reduced';
  const [reduced, setReduced] = useState(read);
  useEffect(() => {
    const obs = new MutationObserver(() => setReduced(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    return () => obs.disconnect();
  }, []);
  return reduced;
}
