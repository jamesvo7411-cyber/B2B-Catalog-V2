import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'vi';

const LANG_STORAGE_KEY = 'dream-tomorrow-lang';

function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang')?.trim().toLowerCase();
    if (paramLang === 'vi' || paramLang === 'vn') return 'vi';
    if (paramLang === 'en') return 'en';
  } catch {
    // ignore URL parse errors
  }
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'vi' || stored === 'en') return stored;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(detectInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'vi' : 'en');
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      if (typeof window === 'undefined') return;
      const paramLang = new URLSearchParams(window.location.search)
        .get('lang')
        ?.trim()
        .toLowerCase();
      if (paramLang === 'vi' || paramLang === 'vn') {
        setLangState('vi');
      } else if (paramLang === 'en') {
        setLangState('en');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
