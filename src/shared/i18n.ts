import en from '../../data/locales/en.json';
import gu from '../../data/locales/gu.json';
import hi from '../../data/locales/hi.json';
import { Locale, SUPPORTED_LOCALES } from './types';
type LocaleMessages = typeof en;

const catalogs: Record<Locale, LocaleMessages> = { en, hi, gu };

function resolveMessage(catalog: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((current, part) => {
    if (typeof current !== 'object' || current === null) return undefined;
    return (current as Record<string, unknown>)[part];
  }, catalog);
}

export function normalizeLocale(locale: string): Locale {
  return SUPPORTED_LOCALES.includes(locale as Locale) ? (locale as Locale) : 'en';
}

export function translate(
  locale: string,
  key: string,
  params?: Record<string, string | number>
): string {
  const message =
    resolveMessage(catalogs[normalizeLocale(locale)], key) ??
    resolveMessage(en, key);
  const fallback = key.split('.').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') ?? 'Text';
  const text = typeof message === 'string' ? message : fallback;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    params && Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match
  );
}
