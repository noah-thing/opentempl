// A tiny, dependency-free translation layer. English is the source language:
// every key is the English string as it appears in the UI, so adding a new
// language only means adding one more dictionary. Missing keys fall back to
// English, which keeps the app usable while a translation is in progress.

import { en } from './en';
import { zhCN } from './zh-CN';

export type Locale = 'en' | 'zh-CN';

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'zh-CN', label: '简体中文' },
];

type Vars = Record<string, string | number>;

const STORAGE_KEY = 'opentempl:locale';
const CHANGE_EVENT = 'opentempl:localechange';

export const dictionaries: Record<Locale, Record<string, string>> = {
  en,
  'zh-CN': zhCN,
};

function detect(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh-CN') return saved;
    if (/^zh\b/i.test(navigator.language)) return 'zh-CN';
  } catch {
    // Storage can be unavailable in private windows; navigator still works.
  }
  return 'en';
}

let current: Locale = detect();

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale) {
  if (locale === current) return;
  current = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // The change still applies for this session.
  }
  applyLang();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT));
    // Some labels live in module-level arrays evaluated at import time.
    // Reloading guarantees every one of them is re-created in the new language.
    window.location.reload();
  }
}

export function toggleLocale() {
  setLocale(current === 'en' ? 'zh-CN' : 'en');
}

export function onLocaleChange(fn: () => void) {
  window.addEventListener(CHANGE_EVENT, fn);
  return () => window.removeEventListener(CHANGE_EVENT, fn);
}

// `{count}` placeholders are replaced from the second argument, e.g.
// t('{count} pages', { count: 3 }).
export function t(key: string, vars?: Vars): string {
  const text = dictionaries[current][key] ?? en[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => (name in vars ? String(vars[name]) : `{${name}}`));
}

export function applyLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current === 'zh-CN' ? 'zh-CN' : 'en';
}

applyLang();
