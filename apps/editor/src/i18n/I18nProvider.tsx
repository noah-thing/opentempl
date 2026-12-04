import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { getLocale, onLocaleChange } from './index';

// Components read translations through the module-level t(), so switching
// language only needs one full remount to re-evaluate every string. Keying a
// Fragment keeps the DOM structure (and the app's layout) untouched.
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(getLocale());
  useEffect(() => onLocaleChange(() => setLocale(getLocale())), []);
  return <Fragment key={locale}>{children}</Fragment>;
}
