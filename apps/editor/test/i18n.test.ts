import { describe, expect, it } from 'vitest';
import { dictionaries, getLocale, setLocale, t, type Locale } from '../src/i18n';

describe('i18n', () => {
  it('keeps English as the source language', () => {
    expect(t('Templates')).toBe('Templates');
    expect(dictionaries.en['Templates']).toBe('Templates');
  });

  it('translates UI strings in Chinese', () => {
    setLocale('zh-CN');
    expect(getLocale()).toBe('zh-CN');
    expect(t('Templates')).toBe('模板');
    expect(t('Start designing')).toBe('开始设计');
    expect(t('Switch language')).toBe('切换语言');
  });

  it('interpolates placeholders', () => {
    setLocale('zh-CN');
    expect(t('{n} templates', { n: 337 })).toBe('337 个模板');
    expect(t('{n} min ago', { n: 5 })).toBe('5 分钟前');
  });

  it('falls back to English for untranslated keys', () => {
    setLocale('zh-CN');
    expect(t('A string that is not in any dictionary')).toBe('A string that is not in any dictionary');
  });

  it('does not lose keys between the two dictionaries', () => {
    const en = Object.keys(dictionaries.en);
    const zh = Object.keys(dictionaries['zh-CN' as Locale]);
    expect(zh).toEqual(en);
  });
});
