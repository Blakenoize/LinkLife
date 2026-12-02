/** Minimal, extensible i18n: add a language by adding a Messages object. */
import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from 'react';
import { de } from './de';
import { en, type MessageKey, type Messages } from './en';

export const LANGUAGES = { en, de } as const satisfies Record<string, Messages>;
export type Language = keyof typeof LANGUAGES;
export const DEFAULT_LANGUAGE: Language = 'en';
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', de: 'Deutsch' };

export function isLanguage(v: unknown): v is Language {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, v);
}

export type Vars = Record<string, string | number>;
export type Translate = (key: MessageKey, vars?: Vars) => string;

export function translate(lang: Language, key: MessageKey, vars?: Vars): string {
  const template = LANGUAGES[lang][key] ?? en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

export interface I18n {
  lang: Language;
  t: Translate;
  /** Locale-aware helpers. */
  formatDate: (unixSeconds: number) => string;
  formatNumber: (n: number) => string;
  countryName: (code: string) => string;
}

export function createI18n(lang: Language): I18n {
  const dateFmt = new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'short', day: 'numeric' });
  const numFmt = new Intl.NumberFormat(lang);
  let regions: Intl.DisplayNames | null = null;
  try {
    regions = new Intl.DisplayNames([lang], { type: 'region' });
  } catch {
    regions = null;
  }
  return {
    lang,
    t: (key, vars) => translate(lang, key, vars),
    formatDate: (s) => dateFmt.format(new Date(s * 1000)),
    formatNumber: (n) => numFmt.format(n),
    countryName: (code) => {
      if (!code) return '';
      try {
        return regions?.of(code) ?? code;
      } catch {
        return code;
      }
    },
  };
}

const I18nContext = createContext<I18n>(createI18n(DEFAULT_LANGUAGE));

export function I18nProvider({ lang, children }: { lang: Language; children: ReactNode }): ReactElement {
  const value = useMemo(() => createI18n(lang), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}

export type { MessageKey };
