/** Hard limits shared by the game logic, validation and codecs. */
export const LIMITS = {
  NAME_MAX: 24,
  NICKNAME_MAX: 24,
  MESSAGE_MAX: 80,
  /** Journey entries kept inside a creature at all. */
  JOURNEY_MAX: 32,
  MUTATIONS_MAX: 8,
  ANCESTORS_MAX: 6,
  ASPECTS_MAX: 5,
  STAT_MAX: 100,
  COUNTER_MAX: 1_000_000,
  XP_MAX: 10_000_000,
  GENERATION_MAX: 10_000,
  JOURNEY_COUNT_MAX: 1_000_000,
  BRANCH_DEPTH_MAX: 1_000_000,
  EVENT_COUNTER_MAX: 0xffffffff,
  AGE_MINUTES_MAX: 0xffffffff,
  /** Unix seconds; ~year 2106. */
  TIME_MAX: 0xffffffff,
} as const;

/** Removes control characters, bidi overrides and excess whitespace; caps length in code points. */
export function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  const cleaned = input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff0-\uffff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, maxLength).join('');
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampInt(value: number, min: number, max: number): number {
  return Math.round(clamp(value, min, max));
}

export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
