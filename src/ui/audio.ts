/**
 * Optional sound, synthesised on the device with the Web Audio API — no
 * audio files, nothing downloaded. Off by default; enabled in Settings.
 */
import type { FamilyId } from '../core/species';

let enabled = false;
let ctx: AudioContext | null = null;
let ambient: { stop: () => void; family: FamilyId } | null = null;

function audio(): AudioContext | null {
  if (!enabled) return null;
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on) stopAmbient();
}

export function soundSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.AudioContext === 'function';
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12): void {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ac.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ac.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  o.connect(g).connect(ac.destination);
  o.start(ac.currentTime + start);
  o.stop(ac.currentTime + start + dur + 0.05);
}

/** Short effects. `tier` (0..6) makes hatch chimes richer for rarer births. */
export function playSfx(kind: 'hatch' | 'evolve' | 'mutate' | 'arrive', tier = 0): void {
  const ac = audio();
  if (!ac) return;
  const base = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  if (kind === 'hatch') {
    const notes = base.slice(0, 3 + Math.min(3, tier));
    notes.forEach((n, i) => tone(ac, n, i * 0.09, 0.5, 'triangle', 0.1));
  } else if (kind === 'evolve') {
    [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((n, i) => tone(ac, n, i * 0.12, 0.9, 'sine', 0.1));
    tone(ac, 130.81, 0, 1.6, 'triangle', 0.06);
  } else if (kind === 'mutate') {
    [880, 1174.66, 1567.98].forEach((n, i) => tone(ac, n, i * 0.07, 0.4, 'square', 0.04));
  } else {
    [392, 523.25, 659.25].forEach((n, i) => tone(ac, n, i * 0.15, 0.7, 'sine', 0.08));
  }
}

/** Per-habitat ambience: filtered noise (wind, water, fire) and a soft drone. */
const AMBIENCE: Record<FamilyId, { filter: BiquadFilterType; freq: number; q: number; lfo: number; drone: number; gain: number }> = {
  lunar: { filter: 'bandpass', freq: 900, q: 0.6, lfo: 0.05, drone: 196, gain: 0.025 },
  forest: { filter: 'bandpass', freq: 2200, q: 0.5, lfo: 0.12, drone: 0, gain: 0.03 },
  ember: { filter: 'highpass', freq: 3000, q: 0.7, lfo: 0.9, drone: 98, gain: 0.025 },
  ocean: { filter: 'lowpass', freq: 600, q: 0.7, lfo: 0.09, drone: 0, gain: 0.05 },
  crystal: { filter: 'bandpass', freq: 4000, q: 4, lfo: 0.07, drone: 523.25, gain: 0.015 },
  void: { filter: 'lowpass', freq: 250, q: 1, lfo: 0.04, drone: 55, gain: 0.04 },
  cyber: { filter: 'bandpass', freq: 1200, q: 8, lfo: 0.3, drone: 110, gain: 0.015 },
  divine: { filter: 'bandpass', freq: 1500, q: 1, lfo: 0.06, drone: 261.63, gain: 0.02 },
  infernal: { filter: 'lowpass', freq: 400, q: 1.5, lfo: 0.6, drone: 65.41, gain: 0.04 },
  frost: { filter: 'bandpass', freq: 1800, q: 0.8, lfo: 0.15, drone: 0, gain: 0.035 },
  ancient: { filter: 'bandpass', freq: 2600, q: 0.6, lfo: 0.2, drone: 82.41, gain: 0.03 },
  alien: { filter: 'bandpass', freq: 700, q: 6, lfo: 0.4, drone: 146.83, gain: 0.02 },
};

export function startAmbient(family: FamilyId): void {
  if (ambient?.family === family) return;
  stopAmbient();
  const ac = audio();
  if (!ac) return;
  const p = AMBIENCE[family];
  const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = p.filter;
  filter.frequency.value = p.freq;
  filter.Q.value = p.q;
  const gain = ac.createGain();
  gain.gain.value = p.gain;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = p.lfo;
  lfoGain.gain.value = p.gain * 0.8;
  lfo.connect(lfoGain).connect(gain.gain);
  noise.connect(filter).connect(gain).connect(ac.destination);
  const nodes: AudioScheduledSourceNode[] = [noise, lfo];
  if (p.drone) {
    const d = ac.createOscillator();
    const dg = ac.createGain();
    d.frequency.value = p.drone;
    dg.gain.value = 0.012;
    d.connect(dg).connect(ac.destination);
    nodes.push(d);
  }
  nodes.forEach((n) => n.start());
  ambient = { family, stop: () => nodes.forEach((n) => n.stop()) };
}

export function stopAmbient(): void {
  ambient?.stop();
  ambient = null;
}

/** Call from a user gesture so iOS/Safari allow audio later. */
export function unlockAudio(): void {
  void audio();
}
