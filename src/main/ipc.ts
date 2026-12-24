import { ipcMain } from 'electron';
import {
  AppSettings,
  COMMUNITY_LINKS,
  Contributor,
  DailySummaryEntry,
  ExternalLinkKey,
  PetState,
} from '../shared/types';
import { sanitizeSettingsPatch } from '../shared/validation';

export interface IpcHandlersDeps {
  getSettings: () => AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => AppSettings;
  getPetState: () => PetState;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  movePetBy: (dx: number, dy: number) => void;
  savePetPosition: (x: number, y: number) => void;
  setConsent: (accepted: boolean) => PetState;
  openSettings: () => void;
  togglePause: () => boolean;
  getRecentSummary: (days: number) => DailySummaryEntry[];
  getDefaultExclusions: () => string[];
  getContributors: () => Contributor[];
  openExternalLink: (key: ExternalLinkKey) => void;
}

export function registerIpcHandlers(deps: IpcHandlersDeps): void {
  ipcMain.on('pet:setIgnoreMouseEvents', (_event, ignore: unknown) => {
    if (typeof ignore === 'boolean') {
      deps.setIgnoreMouseEvents(ignore);
    }
  });

  ipcMain.on('pet:moveBy', (_event, payload: unknown) => {
    if (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as { dx?: unknown }).dx === 'number' &&
      typeof (payload as { dy?: unknown }).dy === 'number'
    ) {
      const { dx, dy } = payload as { dx: number; dy: number };
      if (Number.isFinite(dx) && Number.isFinite(dy)) {
        deps.movePetBy(dx, dy);
      }
    }
  });

  ipcMain.handle('pet:savePosition', (_event, payload: unknown) => {
    if (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as { x?: unknown }).x === 'number' &&
      typeof (payload as { y?: unknown }).y === 'number'
    ) {
      const { x, y } = payload as { x: number; y: number };
      if (Number.isFinite(x) && Number.isFinite(y)) {
        deps.savePetPosition(x, y);
      }
    }
  });

  ipcMain.handle('pet:getState', () => deps.getPetState());

  ipcMain.handle('pet:setConsent', (_event, accepted: unknown) => {
    return deps.setConsent(accepted === true);
  });

  ipcMain.handle('settings:get', () => deps.getSettings());

  ipcMain.handle('settings:update', (_event, patch: unknown) => {
    const clean = sanitizeSettingsPatch(patch);
    return deps.updateSettings(clean);
  });

  ipcMain.handle('settings:open', () => {
    deps.openSettings();
  });

  ipcMain.handle('tracking:togglePause', () => {
    return deps.togglePause();
  });

  ipcMain.handle('summary:getRecent', (_event, days: unknown) => {
    const parsed = typeof days === 'number' && Number.isFinite(days) ? days : 7;
    return deps.getRecentSummary(parsed);
  });

  ipcMain.handle('exclusions:getDefaults', () => {
    return deps.getDefaultExclusions();
  });

  ipcMain.handle('contributors:get', () => {
    return deps.getContributors();
  });

  ipcMain.handle('links:openExternal', (_event, key: unknown) => {
    if (typeof key === 'string' && Object.prototype.hasOwnProperty.call(COMMUNITY_LINKS, key)) {
      deps.openExternalLink(key as ExternalLinkKey);
    }
  });
}
