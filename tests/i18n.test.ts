import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { translate } from '../src/shared/i18n';
import { sanitizeSettingsPatch } from '../src/shared/validation';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

describe('locale catalogs', () => {
  it('keeps Hindi and Gujarati keys aligned with English', () => {
    const root = path.resolve(process.cwd(), 'data/locales');
    const english = JSON.parse(fs.readFileSync(path.join(root, 'en.json'), 'utf-8'));
    const expected = collectKeys(english).sort();

    for (const locale of ['hi', 'gu']) {
      const catalog = JSON.parse(fs.readFileSync(path.join(root, `${locale}.json`), 'utf-8'));
      expect(collectKeys(catalog).sort()).toEqual(expected);
    }
  });

  it('falls back to English and never exposes a dotted key path', () => {
    expect(translate('fr', 'ui.localFirst')).toBe('Local-First');
    expect(translate('hi', 'settings.missingKey')).toBe('missing Key');
  });

  it('interpolates localized parameters', () => {
    expect(translate('hi', 'ui.todoReminder', { text: 'Water plants' })).toContain('Water plants');
  });

  it('only accepts supported locales in settings patches', () => {
    expect(sanitizeSettingsPatch({ locale: 'hi' })).toEqual({ locale: 'hi' });
    expect(sanitizeSettingsPatch({ locale: 'fr' })).toEqual({});
  });
});
