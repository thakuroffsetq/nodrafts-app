import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Language } from '@/data/types';
import { storage } from '@/services/storage';

import { STRINGS, type StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface I18nValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: T;
  ready: boolean;
}

const I18nContext = createContext<I18nValue | null>(null);

function deviceLanguage(): Language {
  try {
    return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(deviceLanguage());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    storage.get('language').then((v) => {
      if (v === 'en' || v === 'es') setLangState(v);
      setReady(true);
    });
  }, []);

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    storage.set('language', l);
  }, []);

  const t = useCallback<T>(
    (key, params) => {
      let s: string = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      if (params) for (const [k, v] of Object.entries(params)) s = s.replace(`{${k}}`, String(v));
      return s;
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t, ready }), [lang, setLang, t, ready]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

/** Locale tag for Intl date formatting. */
export const localeTag = (lang: Language) => (lang === 'es' ? 'es-US' : 'en-US');
