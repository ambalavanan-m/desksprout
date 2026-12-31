import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveLocale, translate } from '../src/shared/i18n';
import { sanitizeSettingsPatch } from '../src/shared/validation';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

function collectStrings(value: unknown, prefix = ''): Map<string, string> {
  if (typeof value === 'string') return new Map([[prefix, value]]);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return new Map();
  return new Map(
    Object.entries(value).flatMap(([key, child]) =>
      [...collectStrings(child, prefix ? `${prefix}.${key}` : key)]
    )
  );
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('locale catalogs', () => {
  it('keeps every locale aligned with English keys and placeholders', () => {
    const root = path.resolve(process.cwd(), 'data/locales');
    const english = JSON.parse(fs.readFileSync(path.join(root, 'en.json'), 'utf-8'));
    const expected = collectKeys(english).sort();
    const englishStrings = collectStrings(english);

    for (const filename of fs.readdirSync(root).filter((file) => file.endsWith('.json') && file !== 'en.json')) {
      const locale = filename.slice(0, -'.json'.length);
      const catalog = JSON.parse(fs.readFileSync(path.join(root, filename), 'utf-8'));
      const localizedStrings = collectStrings(catalog);
      expect(collectKeys(catalog).sort()).toEqual(expected);
      for (const [key, sourceText] of englishStrings) {
        const localizedText = localizedStrings.get(key) ?? '';
        expect(localizedText.trim()).not.toBe('');
        expect(placeholders(localizedText)).toEqual(placeholders(sourceText));
      }
    }
  });

  it('falls back to English and never exposes a dotted key path', () => {
    expect(translate('fr', 'ui.localFirst')).toBe('Local-First');
    expect(translate('unknown', 'ui.localFirst')).toBe('Local-First');
    expect(translate('hi', 'settings.missingKey')).toBe('missing Key');
  });

  it('interpolates localized parameters', () => {
    expect(translate('hi', 'ui.todoReminder', { text: 'Water plants' })).toContain('Water plants');
  });

  it('resolves default reaction message keys through the selected locale', () => {
    const root = path.resolve(process.cwd(), 'data');
    const rules = JSON.parse(fs.readFileSync(path.join(root, 'rules.json'), 'utf-8'));
    expect(rules.every((rule: { then: { sayKey?: string } }) => Boolean(rule.then.sayKey))).toBe(true);
    expect(translate('es', rules[0].then.sayKey)).toBe('¡Concentración total!');
  });

  it('only accepts supported locales in settings patches', () => {
    expect(sanitizeSettingsPatch({ locale: 'system' })).toEqual({ locale: 'system' });
    expect(sanitizeSettingsPatch({ locale: 'hi' })).toEqual({ locale: 'hi' });
    expect(sanitizeSettingsPatch({ locale: 'fr' })).toEqual({ locale: 'fr' });
  });

  it('resolves System language to an available catalog', () => {
    expect(['en', 'hi', 'gu', 'es', 'fr', 'ja']).toContain(resolveLocale('system'));
    expect(resolveLocale('es-MX')).toBe('en');
  });
});
