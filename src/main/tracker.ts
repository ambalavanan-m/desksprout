import { execFile } from 'node:child_process';
import { powerMonitor } from 'electron';
import { ActivityObservation, AppSettings, CategoryOverrides } from '../shared/types';
import { checkPrivacyFilter, getDefaultExcludedApps, matchCategory, normalizeProcessName } from './privacyFilter';
import { getForegroundProcessName } from './powerShellWorker';

export const DEFAULT_POLL_INTERVAL_MS = 5000;

export type ActiveProcessProbe = () => Promise<string | null>;

export function probeWindowsForegroundProcess(): Promise<string | null> {
  return getForegroundProcessName();
}

/**
 * Lists currently running process names on Windows for the Privacy "Pick Running App" modal.
 * Strictly reads ProcessName only — never reads window titles, command lines, or paths.
 */
export function listRunningProcessNames(): Promise<string[]> {
  if (process.platform !== 'win32') return Promise.resolve([]);
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        'Get-Process | Select-Object -ExpandProperty ProcessName | Sort-Object -Unique',
      ],
      { timeout: 4000, windowsHide: true, maxBuffer: 256 * 1024 },
      (error, stdout) => {
        if (error || typeof stdout !== 'string') {
          resolve([]);
          return;
        }
        const seen = new Set<string>();
        const names: string[] = [];
        for (const line of stdout.split(/\r?\n/)) {
          const normalized = normalizeProcessName(line);
          if (!normalized || normalized === 'idle' || normalized === 'system' || seen.has(normalized)) {
            continue;
          }
          seen.add(normalized);
          names.push(normalized);
        }
        names.sort();
        resolve(names);
      }
    );
  });
}

export interface ActivityTrackerOptions {
  getSettings: () => AppSettings;
  onObservation: (observation: ActivityObservation) => void;
  onExcluded?: () => void;
  getCategoryOverrides?: () => CategoryOverrides;
  pollIntervalMs?: number;
  probeProcess?: ActiveProcessProbe;
  getIdleSeconds?: () => number;
  now?: () => number;
}

export class ActivityTracker {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private inFlight = false;
  private pollIntervalMs: number;
  private onBatteryPower = false;
  private readonly probeProcess: ActiveProcessProbe;
  private readonly getIdleSeconds: () => number;
  private readonly now: () => number;

  constructor(private readonly options: ActivityTrackerOptions) {
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    this.probeProcess = options.probeProcess ?? probeWindowsForegroundProcess;
    this.getIdleSeconds = options.getIdleSeconds ?? (() => powerMonitor.getSystemIdleTime());
    this.now = options.now ?? (() => Date.now());
  }

  public start(): void {
    if (this.timer) return;
    this.running = true;
    this.scheduleNextTick();
  }

  public setPollIntervalMs(intervalMs: number): void {
    this.pollIntervalMs = Math.min(15000, Math.max(3000, Math.round(intervalMs)));
    if (this.timer) this.scheduleNextTick();
  }

  public setOnBatteryPower(onBatteryPower: boolean): void {
    if (this.onBatteryPower === onBatteryPower) return;
    this.onBatteryPower = onBatteryPower;
    if (this.timer) this.scheduleNextTick();
  }

  public getActivePollIntervalMs(): number {
    return this.pollIntervalMs * (this.onBatteryPower ? 2 : 1);
  }

  public stop(): void {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private scheduleNextTick(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      void this.tick().catch((error: unknown) => {
        if (this.running) console.warn('[DeskSprout] Activity polling failed:', error);
      });
    }, this.getActivePollIntervalMs());
  }

  public async tick(): Promise<ActivityObservation | null> {
    if (this.inFlight) return null;

    const settings = this.options.getSettings();
    // Short-circuit before touching the OS when not consented or paused.
    if (!settings.trackingConsent || settings.trackingPaused) {
      return null;
    }

    this.inFlight = true;
    try {
      const idleSeconds = Math.max(0, this.getIdleSeconds());
      if (idleSeconds >= settings.idleThresholdSeconds) {
        const observation: ActivityObservation = {
          category: 'idle',
          processName: null,
          idleSeconds,
          timestamp: this.now(),
        };
        this.options.onObservation(observation);
        return observation;
      }

      const rawProcessName = await this.probeProcess();
      const privacyResult = checkPrivacyFilter({
        trackingConsent: settings.trackingConsent,
        trackingPaused: settings.trackingPaused,
        processName: rawProcessName,
        userExcludedApps: settings.excludedApps,
        defaultExcludedApps: getDefaultExcludedApps(undefined, settings.enabledExclusionGroups),
      });

      if (!privacyResult.allowed) {
        if (privacyResult.reason === 'excluded') {
          this.options.onExcluded?.();
        }
        return null;
      }

      const category = matchCategory(privacyResult.processName, {
        userOverrides: this.options.getCategoryOverrides?.(),
      });
      const observation: ActivityObservation = {
        category,
        processName: privacyResult.processName,
        idleSeconds,
        timestamp: this.now(),
      };
      this.options.onObservation(observation);
      return observation;
    } finally {
      this.inFlight = false;
    }
  }
}
