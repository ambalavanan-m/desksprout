import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { AppSettings, DEFAULT_SETTINGS } from '../shared/types';
import { mergeWithDefaults, sanitizeSettingsPatch } from '../shared/validation';
import { DEFAULT_MAX_BACKUPS, createRollingBackup, writeFileAtomicSync } from './backup';

const BACKUP_THROTTLE_MS = 60 * 1000;

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

function getBackupsDir(): string {
  return path.join(app.getPath('userData'), 'backups');
}

function createFreshDefaults(): AppSettings {
  return mergeWithDefaults(DEFAULT_SETTINGS);
}

export class SettingsStore {
  private settings: AppSettings;
  private lastBackupAt = 0;

  constructor() {
    this.settings = this.load();
  }

  private load(): AppSettings {
    const filePath = getSettingsPath();
    try {
      if (!fs.existsSync(filePath)) {
        return createFreshDefaults();
      }
      createRollingBackup(filePath, getBackupsDir(), DEFAULT_MAX_BACKUPS);
      this.lastBackupAt = Date.now();
      const raw = fs.readFileSync(filePath, 'utf-8');
      return mergeWithDefaults(JSON.parse(raw));
    } catch {
      return createFreshDefaults();
    }
  }

  private save(settings: AppSettings, forceBackup = false): void {
    const filePath = getSettingsPath();
    const now = Date.now();
    if (forceBackup || now - this.lastBackupAt >= BACKUP_THROTTLE_MS) {
      if (createRollingBackup(filePath, getBackupsDir(), DEFAULT_MAX_BACKUPS)) {
        this.lastBackupAt = now;
      }
    }
    writeFileAtomicSync(filePath, JSON.stringify(settings, null, 2));
  }

  public get(): AppSettings {
    return {
      ...this.settings,
      petPosition: { ...this.settings.petPosition },
      idleRoamingBounds: { ...this.settings.idleRoamingBounds },
      excludedApps: [...this.settings.excludedApps],
      reactionCategories: { ...this.settings.reactionCategories },
      searchFolders: [...this.settings.searchFolders],
      fileSearchExtensions: [...this.settings.fileSearchExtensions],
      fileSearchExcludeGlobs: [...this.settings.fileSearchExcludeGlobs],
      avatarConfig: { ...this.settings.avatarConfig },
      avatarPresets: this.settings.avatarPresets.map((preset) => (preset ? { ...preset } : null)),
      cozyAccessories: [...this.settings.cozyAccessories],
      cozyAccessoryColors: { ...this.settings.cozyAccessoryColors },
      hotkeys: { ...this.settings.hotkeys },
      wellnessPresets: {
        eyeRest: { ...this.settings.wellnessPresets.eyeRest },
        hydration: { ...this.settings.wellnessPresets.hydration },
        posture: { ...this.settings.wellnessPresets.posture },
        deskStretch: { ...this.settings.wellnessPresets.deskStretch },
      },
    };
  }

  public update(patch: Partial<AppSettings>): AppSettings {
    const clean = sanitizeSettingsPatch(patch);
    const nextSettings: AppSettings = {
      ...this.settings,
      ...clean,
      petPosition: clean.petPosition ? { ...clean.petPosition } : { ...this.settings.petPosition },
      idleRoamingBounds: clean.idleRoamingBounds
        ? { ...clean.idleRoamingBounds }
        : { ...this.settings.idleRoamingBounds },
      excludedApps: clean.excludedApps ? [...clean.excludedApps] : [...this.settings.excludedApps],
      reactionCategories: clean.reactionCategories
        ? { ...clean.reactionCategories }
        : { ...this.settings.reactionCategories },
      searchFolders: clean.searchFolders ? [...clean.searchFolders] : [...this.settings.searchFolders],
      fileSearchExtensions: clean.fileSearchExtensions
        ? [...clean.fileSearchExtensions]
        : [...this.settings.fileSearchExtensions],
      fileSearchExcludeGlobs: clean.fileSearchExcludeGlobs
        ? [...clean.fileSearchExcludeGlobs]
        : [...this.settings.fileSearchExcludeGlobs],
      avatarConfig: clean.avatarConfig ? { ...clean.avatarConfig } : { ...this.settings.avatarConfig },
      avatarPresets: clean.avatarPresets
        ? clean.avatarPresets.map((preset) => (preset ? { ...preset } : null))
        : this.settings.avatarPresets.map((preset) => (preset ? { ...preset } : null)),
      cozyAccessories: clean.cozyAccessories ? [...clean.cozyAccessories] : [...this.settings.cozyAccessories],
      cozyAccessoryColors: clean.cozyAccessoryColors
        ? { ...clean.cozyAccessoryColors }
        : { ...this.settings.cozyAccessoryColors },
      hotkeys: clean.hotkeys ? { ...clean.hotkeys } : { ...this.settings.hotkeys },
      wellnessPresets: clean.wellnessPresets
        ? {
            eyeRest: { ...clean.wellnessPresets.eyeRest },
            hydration: { ...clean.wellnessPresets.hydration },
            posture: { ...clean.wellnessPresets.posture },
            deskStretch: { ...clean.wellnessPresets.deskStretch },
          }
        : {
            eyeRest: { ...this.settings.wellnessPresets.eyeRest },
            hydration: { ...this.settings.wellnessPresets.hydration },
            posture: { ...this.settings.wellnessPresets.posture },
            deskStretch: { ...this.settings.wellnessPresets.deskStretch },
          },
    };
    this.save(nextSettings);
    this.settings = nextSettings;
    return this.get();
  }

  public resetToDefaults(): AppSettings {
    const fresh = createFreshDefaults();
    this.save(fresh, true);
    this.settings = fresh;
    return this.get();
  }
}
