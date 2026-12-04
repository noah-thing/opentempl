import { getLocale, t, toggleLocale } from './index';
import './language.css';

// Compact EN / 中文 toggle. The visible word is always the language you can
// switch *to*, which keeps the control self-explanatory in both languages.
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const next = getLocale() === 'en' ? '中文' : 'EN';
  return (
    <button
      type="button"
      className={`lang-switch ${className}`}
      onClick={toggleLocale}
      title={t('Switch language')}
      aria-label={t('Switch language')}
    >
      {next}
    </button>
  );
}
