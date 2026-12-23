import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import { AppSettings, DEFAULT_SETTINGS } from '../shared/types';
import { mergeWithDefaults, sanitizeSettingsPatch } from '../shared/validation';

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

export class SettingsStore {
  private settings: AppSettings;

  constructor() {
    this.settings = this.load();
  }

  private load(): AppSettings {
    const filePath = getSettingsPath();
    try {
      if (!fs.existsSync(filePath)) {
        return {
          ...DEFAULT_SETTINGS,
          petPosition: { ...DEFAULT_SETTINGS.petPosition },
          excludedApps: [],
        };
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      return mergeWithDefaults(JSON.parse(raw));
    } catch {
      return {
        ...DEFAULT_SETTINGS,
        petPosition: { ...DEFAULT_SETTINGS.petPosition },
        excludedApps: [],
      };
    }
  }

  private save(): void {
    const filePath = getSettingsPath();
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(this.settings, null, 2), 'utf-8');
    } catch {
      // Fail silently to avoid crashing the desktop pet if disk is temporarily busy.
    }
  }

  public get(): AppSettings {
    return {
      ...this.settings,
      petPosition: { ...this.settings.petPosition },
      excludedApps: [...this.settings.excludedApps],
    };
  }

  public update(patch: Partial<AppSettings>): AppSettings {
    const clean = sanitizeSettingsPatch(patch);
    this.settings = {
      ...this.settings,
      ...clean,
      petPosition: clean.petPosition ? { ...clean.petPosition } : { ...this.settings.petPosition },
      excludedApps: clean.excludedApps ? [...clean.excludedApps] : [...this.settings.excludedApps],
    };
    this.save();
    return this.get();
  }
}
