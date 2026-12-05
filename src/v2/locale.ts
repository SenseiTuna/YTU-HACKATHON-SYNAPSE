declare const __VITRUVIAN_ENGLISH__: boolean;
declare const __SOURCE_TITLES__: Record<string, string>;

export const english = __VITRUVIAN_ENGLISH__;
export const appLanguage = english ? 'en' : 'tr';
export const formatLocale = english ? 'en-US' : 'tr-TR';
const percentage = new Intl.NumberFormat(formatLocale, { style: 'percent', maximumFractionDigits: 1 });
const fixedDecimals = [1, 2].map(digits => new Intl.NumberFormat(formatLocale, {
  minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false,
}));

export function formatPercent(value: number) {
  return percentage.format(value / 100);
}

export function formatFixed(value: number, digits: 1 | 2) {
  return fixedDecimals[digits - 1].format(value);
}

const preference = 'vitruvian-language';
const sourceTitles = __SOURCE_TITLES__;

export function sourceTitle(title: string) {
  return Object.hasOwn(sourceTitles, title) ? sourceTitles[title] : title;
}

export function rememberLanguage(language: 'en' | 'tr') {
  try { localStorage.setItem(preference, language); }
  catch { /* Language links still work when browser storage is unavailable. */ }
}

export function siteHome() {
  return new URL(english && /\/en\/(?:index\.html)?$/.test(window.location.pathname) ? '../' : './', window.location.href);
}

export function languageUrl(language: 'en' | 'tr') {
  const target = new URL(language === 'en' ? 'en/' : './', siteHome());
  target.search = window.location.search;
  target.hash = window.location.hash;
  return target.href;
}

export function useEnglishEntry() {
  if (english) { rememberLanguage('en'); return false; }
  if (import.meta.env.DEV || /\/en\//.test(window.location.pathname)) return false;
  try { return localStorage.getItem(preference) === 'en'; }
  catch { return false; }
}
