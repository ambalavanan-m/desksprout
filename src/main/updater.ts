import { app } from 'electron';
import { UpdaterState } from '../shared/types';

export interface AppUpdaterOptions {
  onStateChange: (state: UpdaterState) => void;
  isEnabled: () => boolean;
  /** Optional injected updater for unit tests. */
  updater?: AutoUpdaterLike;
}

/**
 * Automatic background update checker backed by GitHub Releases + electron-updater.
 * Only checks version metadata from GitHub Releases; never transmits user activity,
 * file lists, todos, or telemetry. Safe no-op during development.
 */
export interface AutoUpdaterLike {
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  checkForUpdates: () => Promise<unknown>;
  quitAndInstall: (isSilent?: boolean, isForceRunAfter?: boolean) => void;
  on: (event: string, listener: (...args: unknown[]) => void) => void;
}

export class AppUpdater {
  private readonly onStateChange: (state: UpdaterState) => void;
  private readonly isEnabled: () => boolean;
  private readonly injectedUpdater?: AutoUpdaterLike;
  private state: UpdaterState;
  private updaterInstance: AutoUpdaterLike | null = null;
  private initialized = false;

  constructor(options: AppUpdaterOptions) {
    this.onStateChange = options.onStateChange;
    this.isEnabled = options.isEnabled;
    this.injectedUpdater = options.updater;
    this.state = {
      status: app.isPackaged ? 'idle' : 'dev',
      currentVersion: app.getVersion(),
    };
  }

  public getState(): UpdaterState {
    return this.state;
  }

  private setState(next: UpdaterState): void {
    this.state = next;
    this.onStateChange(next);
  }

  private ensureInit(): boolean {
    if (this.initialized) return this.updaterInstance !== null;
    this.initialized = true;
    if (!app.isPackaged) {
      this.setState({ status: 'dev', currentVersion: app.getVersion() });
      return false;
    }
    try {
      const au =
        this.injectedUpdater ??
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        ((require('electron-updater') as { autoUpdater?: AutoUpdaterLike }).autoUpdater ?? null);
      if (!au) return false;
      au.autoDownload = true;
      au.autoInstallOnAppQuit = true;

      au.on('checking-for-update', () => {
        this.setState({ status: 'checking', currentVersion: app.getVersion() });
      });
      au.on('update-available', (info: unknown) => {
        const version =
          typeof info === 'object' && info !== null && typeof (info as { version?: unknown }).version === 'string'
            ? (info as { version: string }).version
            : undefined;
        this.setState({ status: 'available', currentVersion: app.getVersion(), latestVersion: version });
      });
      au.on('update-not-available', () => {
        this.setState({ status: 'up-to-date', currentVersion: app.getVersion() });
      });
      au.on('download-progress', (progress: unknown) => {
        const percent =
          typeof progress === 'object' &&
          progress !== null &&
          typeof (progress as { percent?: unknown }).percent === 'number'
            ? Math.round((progress as { percent: number }).percent)
            : 0;
        this.setState({
          status: 'downloading',
          currentVersion: app.getVersion(),
          latestVersion: this.state.latestVersion,
          progress: percent,
        });
      });
      au.on('update-downloaded', (info: unknown) => {
        const version =
          typeof info === 'object' && info !== null && typeof (info as { version?: unknown }).version === 'string'
            ? (info as { version: string }).version
            : this.state.latestVersion;
        this.setState({
          status: 'downloaded',
          currentVersion: app.getVersion(),
          latestVersion: version,
          progress: 100,
        });
      });
      au.on('error', (err: unknown) => {
        const message = err instanceof Error ? err.message : 'Update check failed';
        this.setState({
          status: 'error',
          currentVersion: app.getVersion(),
          error: message,
        });
      });

      this.updaterInstance = au;
      return true;
    } catch {
      this.setState({
        status: 'error',
        currentVersion: app.getVersion(),
        error: 'Updater module unavailable',
      });
      return false;
    }
  }

  public checkOnLaunch(): void {
    if (!this.isEnabled() || !app.isPackaged) return;
    setTimeout(() => {
      void this.checkNow();
    }, 3500);
  }

  public async checkNow(): Promise<UpdaterState> {
    if (!this.ensureInit() || !this.updaterInstance) {
      return this.state;
    }
    try {
      await this.updaterInstance.checkForUpdates();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Update check failed';
      this.setState({ status: 'error', currentVersion: app.getVersion(), error: message });
    }
    return this.state;
  }

  public installNow(): void {
    if (this.updaterInstance && this.state.status === 'downloaded') {
      this.updaterInstance.quitAndInstall(false, true);
    }
  }
}
