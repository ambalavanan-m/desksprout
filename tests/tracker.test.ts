import { describe, expect, it, vi } from 'vitest';
import { ActivityTracker } from '../src/main/tracker';
import { ActivityObservation, AppSettings, DEFAULT_SETTINGS } from '../src/shared/types';

function makeSettings(overrides: Partial<AppSettings> = {}): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    petPosition: { ...DEFAULT_SETTINGS.petPosition },
    excludedApps: [],
    ...overrides,
  };
}

describe('ActivityTracker', () => {
  it('uses the configured polling interval and doubles it on battery power', () => {
    const tracker = new ActivityTracker({
      getSettings: () => makeSettings(),
      onObservation: vi.fn(),
      pollIntervalMs: 12000,
    });

    expect(tracker.getActivePollIntervalMs()).toBe(12000);
    tracker.setOnBatteryPower(true);
    expect(tracker.getActivePollIntervalMs()).toBe(24000);
    tracker.setPollIntervalMs(20000);
    expect(tracker.getActivePollIntervalMs()).toBe(30000);
    tracker.setPollIntervalMs(1000);
    expect(tracker.getActivePollIntervalMs()).toBe(6000);
  });

  it('does not probe OS or emit when consent is false', async () => {
    const probeProcess = vi.fn().mockResolvedValue('code.exe');
    const onObservation = vi.fn();
    const tracker = new ActivityTracker({
      getSettings: () => makeSettings({ trackingConsent: false, trackingPaused: false }),
      onObservation,
      probeProcess,
      getIdleSeconds: () => 0,
    });

    const result = await tracker.tick();
    expect(result).toBeNull();
    expect(probeProcess).not.toHaveBeenCalled();
    expect(onObservation).not.toHaveBeenCalled();
  });

  it('does not probe OS or emit when paused', async () => {
    const probeProcess = vi.fn().mockResolvedValue('code.exe');
    const onObservation = vi.fn();
    const tracker = new ActivityTracker({
      getSettings: () => makeSettings({ trackingConsent: true, trackingPaused: true }),
      onObservation,
      probeProcess,
      getIdleSeconds: () => 0,
    });

    const result = await tracker.tick();
    expect(result).toBeNull();
    expect(probeProcess).not.toHaveBeenCalled();
    expect(onObservation).not.toHaveBeenCalled();
  });

  it('emits idle observation without probing foreground process when idle threshold is reached', async () => {
    const probeProcess = vi.fn().mockResolvedValue('code.exe');
    const observations: ActivityObservation[] = [];
    const tracker = new ActivityTracker({
      getSettings: () =>
        makeSettings({ trackingConsent: true, trackingPaused: false, idleThresholdSeconds: 180 }),
      onObservation: (obs) => observations.push(obs),
      probeProcess,
      getIdleSeconds: () => 240,
      now: () => 1700000000000,
    });

    const result = await tracker.tick();
    expect(result).toEqual({
      category: 'idle',
      processName: null,
      idleSeconds: 240,
      timestamp: 1700000000000,
    });
    expect(probeProcess).not.toHaveBeenCalled();
    expect(observations).toHaveLength(1);
  });

  it('ignores excluded apps and triggers onExcluded callback', async () => {
    const probeProcess = vi.fn().mockResolvedValue('1Password.exe');
    const onObservation = vi.fn();
    const onExcluded = vi.fn();
    const tracker = new ActivityTracker({
      getSettings: () => makeSettings({ trackingConsent: true, trackingPaused: false }),
      onObservation,
      onExcluded,
      probeProcess,
      getIdleSeconds: () => 5,
    });

    const result = await tracker.tick();
    expect(result).toBeNull();
    expect(onObservation).not.toHaveBeenCalled();
    expect(onExcluded).toHaveBeenCalledTimes(1);
  });

  it('emits coding observation for coding apps with normalized process name', async () => {
    const probeProcess = vi.fn().mockResolvedValue('Code.exe');
    const observations: ActivityObservation[] = [];
    const tracker = new ActivityTracker({
      getSettings: () => makeSettings({ trackingConsent: true, trackingPaused: false }),
      onObservation: (obs) => observations.push(obs),
      probeProcess,
      getIdleSeconds: () => 10,
      now: () => 1700000001000,
    });

    const result = await tracker.tick();
    expect(result).toEqual({
      category: 'coding',
      processName: 'code',
      idleSeconds: 10,
      timestamp: 1700000001000,
    });
    expect(observations).toHaveLength(1);
  });
});
