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
          cozyAccessories: [],
          cozyAccessoryColors: {},
        };
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      return mergeWithDefaults(JSON.parse(raw));
    } catch {
      return {
        ...DEFAULT_SETTINGS,
        petPosition: { ...DEFAULT_SETTINGS.petPosition },
        excludedApps: [],
        cozyAccessories: [],
        cozyAccessoryColors: {},
      };
    }
  }

  private save(settings: AppSettings): void {
    const filePath = getSettingsPath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf-8');
  }

  public get(): AppSettings {
    return {
      ...this.settings,
      petPosition: { ...this.settings.petPosition },
      excludedApps: [...this.settings.excludedApps],
      searchFolders: [...this.settings.searchFolders],
      fileSearchExtensions: [...this.settings.fileSearchExtensions],
      fileSearchExcludeGlobs: [...this.settings.fileSearchExcludeGlobs],
      cozyAccessories: [...this.settings.cozyAccessories],
      cozyAccessoryColors: { ...this.settings.cozyAccessoryColors },
    };
  }

  public update(patch: Partial<AppSettings>): AppSettings {
    const clean = sanitizeSettingsPatch(patch);
    const nextSettings: AppSettings = {
      ...this.settings,
      ...clean,
      petPosition: clean.petPosition ? { ...clean.petPosition } : { ...this.settings.petPosition },
      excludedApps: clean.excludedApps ? [...clean.excludedApps] : [...this.settings.excludedApps],
      searchFolders: clean.searchFolders ? [...clean.searchFolders] : [...this.settings.searchFolders],
      fileSearchExtensions: clean.fileSearchExtensions
        ? [...clean.fileSearchExtensions]
        : [...this.settings.fileSearchExtensions],
      fileSearchExcludeGlobs: clean.fileSearchExcludeGlobs
        ? [...clean.fileSearchExcludeGlobs]
        : [...this.settings.fileSearchExcludeGlobs],
      cozyAccessories: clean.cozyAccessories ? [...clean.cozyAccessories] : [...this.settings.cozyAccessories],
      cozyAccessoryColors: clean.cozyAccessoryColors
        ? { ...clean.cozyAccessoryColors }
        : { ...this.settings.cozyAccessoryColors },
    };
    this.save(nextSettings);
    this.settings = nextSettings;
    return this.get();
  }
}
