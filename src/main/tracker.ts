import { execFile } from 'node:child_process';
import { powerMonitor } from 'electron';
import { ActivityObservation, AppSettings } from '../shared/types';
import { checkPrivacyFilter, matchCategory } from './privacyFilter';

export const DEFAULT_POLL_INTERVAL_MS = 3500;

/**
 * Process-name-only Win32 foreground probe.
 * Deliberately never calls GetWindowText so window titles are never even read.
 */
const WIN32_PROCESS_NAME_SCRIPT = [
  'Add-Type -TypeDefinition @"',
  'using System;',
  'using System.Runtime.InteropServices;',
  'public static class DeskSproutFg {',
  '  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();',
  '  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);',
  '}',
  '"@',
  '$hwnd = [DeskSproutFg]::GetForegroundWindow()',
  'if ($hwnd -eq [IntPtr]::Zero) { exit 0 }',
  '$pidOut = 0',
  '[void][DeskSproutFg]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)',
  'if ($pidOut -le 0) { exit 0 }',
  '$proc = Get-Process -Id $pidOut -ErrorAction SilentlyContinue',
  'if ($null -ne $proc) { Write-Output $proc.ProcessName }',
].join('\n');

export type ActiveProcessProbe = () => Promise<string | null>;

export function probeWindowsForegroundProcess(): Promise<string | null> {
  if (process.platform !== 'win32') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WIN32_PROCESS_NAME_SCRIPT],
      {
        windowsHide: true,
        timeout: 3000,
        maxBuffer: 1024 * 64,
      },
      (error, stdout) => {
        if (error) {
          resolve(null);
          return;
        }
        const name = stdout.trim();
        resolve(name.length > 0 ? name : null);
      }
    );
  });
}

export interface ActivityTrackerOptions {
  getSettings: () => AppSettings;
  onObservation: (observation: ActivityObservation) => void;
  onExcluded?: () => void;
  pollIntervalMs?: number;
  probeProcess?: ActiveProcessProbe;
  getIdleSeconds?: () => number;
  now?: () => number;
}

export class ActivityTracker {
  private timer: NodeJS.Timeout | null = null;
  private inFlight = false;
  private readonly pollIntervalMs: number;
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
    this.timer = setInterval(() => {
      void this.tick();
    }, this.pollIntervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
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
      });

      if (!privacyResult.allowed) {
        if (privacyResult.reason === 'excluded') {
          this.options.onExcluded?.();
        }
        return null;
      }

      const category = matchCategory(privacyResult.processName);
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
