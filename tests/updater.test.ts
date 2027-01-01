import { beforeEach, describe, expect, it, vi } from 'vitest';

const listeners = new Map<string, (...args: unknown[]) => void>();
const mockAutoUpdater = {
  autoDownload: false,
  autoInstallOnAppQuit: false,
  checkForUpdates: vi.fn(async () => undefined),
  quitAndInstall: vi.fn(),
  on: vi.fn((event: string, listener: (...args: unknown[]) => void) => {
    listeners.set(event, listener);
  }),
};

const appState = { isPackaged: false, version: '1.2.1' };

vi.mock('electron', () => ({
  app: {
    get isPackaged() {
      return appState.isPackaged;
    },
    getVersion: () => appState.version,
  },
}));

vi.mock('electron-updater', () => ({
  autoUpdater: mockAutoUpdater,
}));

import { AppUpdater } from '../src/main/updater';
import { UpdaterState } from '../src/shared/types';

describe('AppUpdater', () => {
  beforeEach(() => {
    listeners.clear();
    mockAutoUpdater.checkForUpdates.mockReset();
    mockAutoUpdater.quitAndInstall.mockReset();
    mockAutoUpdater.on.mockClear();
    appState.isPackaged = false;
    appState.version = '1.2.1';
  });

  it('stays in dev mode when app is not packaged and skips autoUpdater init', async () => {
    const states: UpdaterState[] = [];
    const updater = new AppUpdater({
      isEnabled: () => true,
      onStateChange: (state) => states.push(state),
      updater: mockAutoUpdater,
    });

    expect(updater.getState()).toEqual({ status: 'dev', currentVersion: '1.2.1' });
    const res = await updater.checkNow();
    expect(res).toEqual({ status: 'dev', currentVersion: '1.2.1' });
    expect(mockAutoUpdater.checkForUpdates).not.toHaveBeenCalled();
  });

  it('transitions through checking, available, downloading, downloaded, and triggers installNow', async () => {
    appState.isPackaged = true;
    const states: UpdaterState[] = [];
    const updater = new AppUpdater({
      isEnabled: () => true,
      onStateChange: (state) => states.push(state),
      updater: mockAutoUpdater,
    });

    expect(updater.getState()).toEqual({ status: 'idle', currentVersion: '1.2.1' });
    await updater.checkNow();

    expect(mockAutoUpdater.autoDownload).toBe(true);
    expect(mockAutoUpdater.autoInstallOnAppQuit).toBe(true);
    expect(mockAutoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);

    listeners.get('checking-for-update')?.();
    expect(updater.getState()).toEqual({ status: 'checking', currentVersion: '1.2.1' });

    listeners.get('update-available')?.({ version: '1.3.0' });
    expect(updater.getState()).toEqual({ status: 'available', currentVersion: '1.2.1', latestVersion: '1.3.0' });

    listeners.get('download-progress')?.({ percent: 47.6 });
    expect(updater.getState()).toEqual({
      status: 'downloading',
      currentVersion: '1.2.1',
      latestVersion: '1.3.0',
      progress: 48,
    });

    // Cannot install before download completes
    updater.installNow();
    expect(mockAutoUpdater.quitAndInstall).not.toHaveBeenCalled();

    listeners.get('update-downloaded')?.({ version: '1.3.0' });
    expect(updater.getState()).toEqual({
      status: 'downloaded',
      currentVersion: '1.2.1',
      latestVersion: '1.3.0',
      progress: 100,
    });

    updater.installNow();
    expect(mockAutoUpdater.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it('handles up-to-date and error events and rejected checkForUpdates calls', async () => {
    appState.isPackaged = true;
    const updater = new AppUpdater({
      isEnabled: () => true,
      onStateChange: () => undefined,
      updater: mockAutoUpdater,
    });

    mockAutoUpdater.checkForUpdates.mockRejectedValueOnce(new Error('Network offline'));
    const failed = await updater.checkNow();
    expect(failed).toEqual({
      status: 'error',
      currentVersion: '1.2.1',
      error: 'Network offline',
    });

    listeners.get('update-not-available')?.();
    expect(updater.getState()).toEqual({ status: 'up-to-date', currentVersion: '1.2.1' });

    listeners.get('error')?.('unknown');
    expect(updater.getState()).toEqual({
      status: 'error',
      currentVersion: '1.2.1',
      error: 'Update check failed',
    });
  });
});
