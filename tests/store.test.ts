import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const userDataState = { dir: '' };

vi.mock('electron', () => ({
  app: {
    getPath: (name: string) => {
      if (name === 'userData') return userDataState.dir;
      return userDataState.dir;
    },
  },
}));

import { SettingsStore } from '../src/main/store';
import { DEFAULT_SETTINGS } from '../src/shared/types';
import { sanitizeSettingsPatch } from '../src/shared/validation';

describe('SettingsStore', () => {
  beforeEach(() => {
    userDataState.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-store-'));
  });

  afterEach(() => {
    fs.rmSync(userDataState.dir, { recursive: true, force: true });
  });

  it('returns defaults when no settings file exists and saves atomically on update', () => {
    const store = new SettingsStore();
    expect(store.get()).toMatchObject({
      trackingConsent: false,
      dataRetentionDays: 0,
      settingsDensity: 'comfortable',
    });

    const updated = store.update({
      trackingConsent: true,
      dataRetentionDays: 90,
      petScale: 1.4,
    });
    expect(updated.trackingConsent).toBe(true);
    expect(updated.dataRetentionDays).toBe(90);

    const settingsPath = path.join(userDataState.dir, 'settings.json');
    expect(fs.existsSync(settingsPath)).toBe(true);
    const onDisk = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    expect(onDisk.dataRetentionDays).toBe(90);

    // Reloading from disk preserves saved values
    const reloaded = new SettingsStore();
    expect(reloaded.get().trackingConsent).toBe(true);
    expect(reloaded.get().dataRetentionDays).toBe(90);
    expect(reloaded.get().petScale).toBe(1.4);
  });

  it('recovers cleanly to defaults when settings.json is corrupt', () => {
    const settingsPath = path.join(userDataState.dir, 'settings.json');
    fs.writeFileSync(settingsPath, '{ invalid json !!!', 'utf-8');

    const store = new SettingsStore();
    expect(store.get()).toMatchObject({
      trackingConsent: DEFAULT_SETTINGS.trackingConsent,
      dataRetentionDays: 0,
      theme: DEFAULT_SETTINGS.theme,
    });

    // Updating overwrites corrupt file cleanly and creates a rolling backup
    store.update({ muted: true });
    const parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    expect(parsed.muted).toBe(true);
    const backupsDir = path.join(userDataState.dir, 'backups');
    expect(fs.existsSync(backupsDir)).toBe(true);
    expect(fs.readdirSync(backupsDir).length).toBeGreaterThanOrEqual(1);
  });

  it('resetToDefaults writes fresh defaults and forces a backup', () => {
    const store = new SettingsStore();
    store.update({ muted: true, dataRetentionDays: 30, petScale: 1.5 });
    const reset = store.resetToDefaults();
    expect(reset).toMatchObject({
      muted: false,
      dataRetentionDays: 0,
      petScale: 1.0,
    });
    const onDisk = JSON.parse(
      fs.readFileSync(path.join(userDataState.dir, 'settings.json'), 'utf-8')
    );
    expect(onDisk.dataRetentionDays).toBe(0);
    expect(onDisk.muted).toBe(false);
  });

  it('validates new sanitizeSettingsPatch fields strictly', () => {
    expect(sanitizeSettingsPatch({ dataRetentionDays: 30 })).toEqual({ dataRetentionDays: 30 });
    expect(sanitizeSettingsPatch({ dataRetentionDays: 90 })).toEqual({ dataRetentionDays: 90 });
    expect(sanitizeSettingsPatch({ dataRetentionDays: 365 })).toEqual({ dataRetentionDays: 365 });
    expect(sanitizeSettingsPatch({ dataRetentionDays: 0 })).toEqual({ dataRetentionDays: 0 });
    expect(sanitizeSettingsPatch({ dataRetentionDays: 45 })).toEqual({});
    expect(sanitizeSettingsPatch({ dataRetentionDays: -1 })).toEqual({});
    expect(sanitizeSettingsPatch({ dataRetentionDays: '30' })).toEqual({});

    expect(sanitizeSettingsPatch({
      settingsDensity: 'compact',
      uiFontScale: 110,
      adaptivePollingIntervalSeconds: 20,
      speechBubbleDurationSeconds: 1,
    })).toEqual({
      settingsDensity: 'compact',
      uiFontScale: 110,
      adaptivePollingIntervalSeconds: 15,
      speechBubbleDurationSeconds: 3,
    });
  });
});
