import en from '../../data/locales/en.json';
import gu from '../../data/locales/gu.json';
import hi from '../../data/locales/hi.json';
import es from '../../data/locales/es.json';
import fr from '../../data/locales/fr.json';
import ja from '../../data/locales/ja.json';
import { Locale, SUPPORTED_LOCALES } from './types';
type LocaleMessages = typeof en;

const catalogs: Record<Exclude<Locale, 'system'>, LocaleMessages> = { en, hi, gu, es, fr, ja };

function resolveMessage(catalog: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((current, part) => {
    if (typeof current !== 'object' || current === null) return undefined;
    return (current as Record<string, unknown>)[part];
  }, catalog);
}

export function normalizeLocale(locale: string): Locale {
  return SUPPORTED_LOCALES.includes(locale as Locale) ? (locale as Locale) : 'en';
}

export function resolveLocale(locale: string): Exclude<Locale, 'system'> {
  const normalized = normalizeLocale(locale);
  if (normalized !== 'system') return normalized;
  const detected = Intl.DateTimeFormat().resolvedOptions().locale.split(/[-_]/)[0].toLowerCase();
  return SUPPORTED_LOCALES.includes(detected as Locale) && detected !== 'system'
    ? (detected as Exclude<Locale, 'system'>)
    : 'en';
}

export function translate(
  locale: string,
  key: string,
  params?: Record<string, string | number>
): string {
  const message =
    resolveMessage(catalogs[resolveLocale(locale)], key) ??
    resolveMessage(en, key);
  const fallback = key.split('.').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') ?? 'Text';
  const text = typeof message === 'string' ? message : fallback;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    params && Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match
  );
}
