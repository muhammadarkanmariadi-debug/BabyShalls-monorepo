'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { ADMIN_MESSAGES, type AdminTranslationKey } from './dictionaries';
import {
  ADMIN_PREFS_STORAGE_KEY,
  DEFAULT_ADMIN_UI_PREFS,
  formatAdminMessage,
  isAdminFontScale,
  isAdminLocale,
  stepAdminFontScale,
  type AdminFontScale,
  type AdminLocale,
  type AdminTranslationParams,
  type AdminUiPrefs,
} from './types';

interface AdminPreferencesContextValue {
  locale: AdminLocale;
  fontScale: AdminFontScale;
  dateLocale: string;
  setLocale: (next: AdminLocale) => void;
  setFontScale: (next: AdminFontScale) => void;
  increaseFontScale: () => void;
  decreaseFontScale: () => void;
  resetFontScale: () => void;
  t: (key: AdminTranslationKey, params?: AdminTranslationParams) => string;
}

const AdminPreferencesContext = createContext<AdminPreferencesContextValue | null>(null);

const listeners = new Set<() => void>();
let cachedRawPrefs: string | null = null;
let cachedParsedPrefs: AdminUiPrefs = DEFAULT_ADMIN_UI_PREFS;

function readPrefsSnapshot(): AdminUiPrefs {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_UI_PREFS;
  try {
    const raw = window.localStorage.getItem(ADMIN_PREFS_STORAGE_KEY);
    if (raw === cachedRawPrefs) return cachedParsedPrefs;
    cachedRawPrefs = raw;
    if (!raw) {
      cachedParsedPrefs = DEFAULT_ADMIN_UI_PREFS;
      return cachedParsedPrefs;
    }
    const parsed = JSON.parse(raw) as Partial<AdminUiPrefs>;
    cachedParsedPrefs = {
      locale: isAdminLocale(parsed.locale) ? parsed.locale : DEFAULT_ADMIN_UI_PREFS.locale,
      fontScale: isAdminFontScale(parsed.fontScale)
        ? parsed.fontScale
        : DEFAULT_ADMIN_UI_PREFS.fontScale,
    };
    return cachedParsedPrefs;
  } catch {
    return DEFAULT_ADMIN_UI_PREFS;
  }
}

function getServerSnapshot(): AdminUiPrefs {
  return DEFAULT_ADMIN_UI_PREFS;
}

function subscribePrefs(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === ADMIN_PREFS_STORAGE_KEY) {
      cachedRawPrefs = null;
      callback();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function writePrefs(next: AdminUiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(ADMIN_PREFS_STORAGE_KEY, serialized);
    cachedRawPrefs = serialized;
    cachedParsedPrefs = next;
  } catch {
    // ignore storage quota errors
  }
  for (const listener of listeners) {
    listener();
  }
}

export function AdminPreferencesProvider({ children }: { children: React.ReactNode }) {
  const prefs = useSyncExternalStore(subscribePrefs, readPrefsSnapshot, getServerSnapshot);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.adminFontScale = prefs.fontScale;
    return () => {
      delete document.documentElement.dataset.adminFontScale;
    };
  }, [prefs.fontScale]);

  const setLocale = useCallback((next: AdminLocale) => {
    const current = readPrefsSnapshot();
    writePrefs({ ...current, locale: next });
  }, []);

  const setFontScale = useCallback((next: AdminFontScale) => {
    const current = readPrefsSnapshot();
    writePrefs({ ...current, fontScale: next });
  }, []);

  const increaseFontScale = useCallback(() => {
    const current = readPrefsSnapshot();
    writePrefs({ ...current, fontScale: stepAdminFontScale(current.fontScale, 1) });
  }, []);

  const decreaseFontScale = useCallback(() => {
    const current = readPrefsSnapshot();
    writePrefs({ ...current, fontScale: stepAdminFontScale(current.fontScale, -1) });
  }, []);

  const resetFontScale = useCallback(() => {
    const current = readPrefsSnapshot();
    writePrefs({ ...current, fontScale: 'md' });
  }, []);

  const t = useCallback(
    (key: AdminTranslationKey, params?: AdminTranslationParams): string => {
      const template = ADMIN_MESSAGES[prefs.locale][key] ?? ADMIN_MESSAGES.en[key] ?? key;
      return formatAdminMessage(template, params);
    },
    [prefs.locale]
  );

  const value = useMemo<AdminPreferencesContextValue>(
    () => ({
      locale: prefs.locale,
      fontScale: prefs.fontScale,
      dateLocale: prefs.locale === 'id' ? 'id-ID' : 'en-US',
      setLocale,
      setFontScale,
      increaseFontScale,
      decreaseFontScale,
      resetFontScale,
      t,
    }),
    [
      prefs.locale,
      prefs.fontScale,
      setLocale,
      setFontScale,
      increaseFontScale,
      decreaseFontScale,
      resetFontScale,
      t,
    ]
  );

  return (
    <AdminPreferencesContext.Provider value={value}>{children}</AdminPreferencesContext.Provider>
  );
}

const FALLBACK_CONTEXT: AdminPreferencesContextValue = {
  locale: 'en',
  fontScale: 'md',
  dateLocale: 'en-US',
  setLocale: () => {},
  setFontScale: () => {},
  increaseFontScale: () => {},
  decreaseFontScale: () => {},
  resetFontScale: () => {},
  t: (key, params) => formatAdminMessage(ADMIN_MESSAGES.en[key] ?? key, params),
};

export function useAdminPreferences(): AdminPreferencesContextValue {
  return useContext(AdminPreferencesContext) ?? FALLBACK_CONTEXT;
}

export function useAdminI18n() {
  const { locale, setLocale, dateLocale, t } = useAdminPreferences();
  return { locale, setLocale, dateLocale, t };
}

