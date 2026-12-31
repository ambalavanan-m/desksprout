import { describe, expect, it } from 'vitest';
import {
  buildExcludedSet,
  checkPrivacyFilter,
  getDefaultExcludedApps,
  matchCategory,
  normalizeProcessName,
} from '../src/main/privacyFilter';

describe('normalizeProcessName', () => {
  it('lowercases and strips .exe and full paths', () => {
    expect(normalizeProcessName('Code.exe')).toBe('code');
    expect(normalizeProcessName('C:\\Program Files\\Microsoft VS Code\\Code.exe')).toBe('code');
    expect(normalizeProcessName('/usr/bin/bitwarden')).toBe('bitwarden');
    expect(normalizeProcessName('  KeePassXC.EXE  ')).toBe('keepassxc');
    expect(normalizeProcessName('BITWARDEN.EXE')).toBe('bitwarden');
    expect(normalizeProcessName('BITWARDEN.EXE...')).toBe('bitwarden');
    
  });

  it('returns empty string for null, undefined, or blank input', () => {
    expect(normalizeProcessName(null)).toBe('');
    expect(normalizeProcessName(undefined)).toBe('');
    expect(normalizeProcessName('   ')).toBe('');
  });
});

describe('getDefaultExcludedApps & buildExcludedSet', () => {
  it('loads bundled password managers and finance exclusions', () => {
    const defaults = getDefaultExcludedApps();
    expect(defaults).toContain('1password');
    expect(defaults).toContain('bitwarden');
    expect(defaults).toContain('keepassxc');
    expect(defaults).toContain('quicken');
  });

  it('merges user exclusions normalized with defaults', () => {
    const set = buildExcludedSet(['MyBankApp.exe', 'CUSTOM']);
    expect(set.has('bitwarden')).toBe(true);
    expect(set.has('mybankapp')).toBe(true);
    expect(set.has('custom')).toBe(true);
  });
});

describe('checkPrivacyFilter', () => {
  it('blocks observations when tracking consent is false', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: false,
        trackingPaused: false,
        processName: 'code.exe',
      })
    ).toEqual({ allowed: false, reason: 'no-consent' });
  });

  it('blocks observations when tracking is paused', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: true,
        trackingPaused: true,
        processName: 'code.exe',
      })
    ).toEqual({ allowed: false, reason: 'paused' });
  });

  it('blocks empty process names', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: true,
        trackingPaused: false,
        processName: '   ',
      })
    ).toEqual({ allowed: false, reason: 'empty' });
  });

  it('blocks default sensitive apps (case-insensitive, with .exe)', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: true,
        trackingPaused: false,
        processName: 'Bitwarden.exe',
      })
    ).toEqual({ allowed: false, reason: 'excluded' });
  });

  it('blocks user-excluded apps', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: true,
        trackingPaused: false,
        processName: 'SecretBank.exe',
        userExcludedApps: ['sEcRetBaNk'],
      })
    ).toEqual({ allowed: false, reason: 'excluded' });
  });

  it('allows normal consented, unpaused, non-excluded process names', () => {
    expect(
      checkPrivacyFilter({
        trackingConsent: true,
        trackingPaused: false,
        processName: 'C:\\Tools\\Code.exe',
      })
    ).toEqual({ allowed: true, processName: 'code' });
  });
});

describe('matchCategory', () => {
  it('returns idle when isIdle is true regardless of process name', () => {
    expect(matchCategory('code.exe', { isIdle: true })).toBe('idle');
  });

  it('maps coding apps to coding category', () => {
    expect(matchCategory('Code.exe')).toBe('coding');
    expect(matchCategory('windowsterminal.exe')).toBe('coding');
    expect(matchCategory('cursor')).toBe('coding');
  });

  it('maps design, writing, communication, media, and research apps', () => {
    expect(matchCategory('Figma.exe')).toBe('design');
    expect(matchCategory('obsidian.exe')).toBe('writing');
    expect(matchCategory('notepad.exe')).toBe('writing');
    expect(matchCategory('Slack.exe')).toBe('communication');
    expect(matchCategory('spotify.exe')).toBe('media');
    expect(matchCategory('chrome.exe')).toBe('research');
  });

  it('prefers user overrides over bundled mappings', () => {
    expect(matchCategory('chrome.exe', { userOverrides: { chrome: 'coding' } })).toBe('coding');
    expect(matchCategory('myapp.exe', { userOverrides: { myapp: 'design' } })).toBe('design');
  });

  it('falls back to general for unknown or empty process names', () => {
    expect(matchCategory('someunknownapp.exe')).toBe('general');
    expect(matchCategory(null)).toBe('general');
  });
});
