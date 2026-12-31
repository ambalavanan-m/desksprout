import { describe, expect, it } from 'vitest';
import {
  computeTargetAmbientGain,
  getSleepTimerDurationMs,
} from '../src/renderer/shared/audioEngine';
import { sanitizeSettingsPatch, mergeWithDefaults } from '../src/shared/validation';

describe('audioEngine helpers', () => {
  it('computes sleep timer durations accurately', () => {
    expect(getSleepTimerDurationMs('off')).toBeNull();
    expect(getSleepTimerDurationMs('follow-focus')).toBeNull();
    expect(getSleepTimerDurationMs('15m')).toBe(15 * 60 * 1000);
    expect(getSleepTimerDurationMs('30m')).toBe(30 * 60 * 1000);
    expect(getSleepTimerDurationMs('60m')).toBe(60 * 60 * 1000);
  });

  it('computes target ambient gain across mute, fade, and sleep states', () => {
    const base = {
      sound: 'soft-rain' as const,
      volume: 100,
      muted: false,
      autoFadeIdle: true,
      autoFadeMedia: true,
      isIdleOrPaused: false,
      systemMediaPlaying: false,
      sleepTimer: 'off' as const,
      sleepExpired: false,
      pomodoroRunning: false,
      pomodoroMode: 'focus' as const,
    };

    expect(computeTargetAmbientGain(base)).toBeCloseTo(0.45);
    expect(computeTargetAmbientGain({ ...base, volume: 50 })).toBeCloseTo(0.225);
    expect(computeTargetAmbientGain({ ...base, sound: 'off' })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, muted: true })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, sleepExpired: true })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, isIdleOrPaused: true })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, isIdleOrPaused: true, autoFadeIdle: false })).toBeCloseTo(0.45);
    expect(computeTargetAmbientGain({ ...base, systemMediaPlaying: true })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, systemMediaPlaying: true, autoFadeMedia: false })).toBeCloseTo(0.45);
    expect(computeTargetAmbientGain({ ...base, sleepTimer: 'follow-focus', pomodoroRunning: false })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, sleepTimer: 'follow-focus', pomodoroRunning: true, pomodoroMode: 'break' })).toBe(0);
    expect(computeTargetAmbientGain({ ...base, sleepTimer: 'follow-focus', pomodoroRunning: true, pomodoroMode: 'focus' })).toBeCloseTo(0.45);
  });
});

describe('audio settings validation', () => {
  it('validates and clamps audio settings patches', () => {
    const clean = sanitizeSettingsPatch({
      ambientSound: 'cafe-hum',
      ambientVolume: 145,
      ambientMuted: true,
      chimeVolume: -10,
      chimeStyle: 'marimba',
      chimePomodoroEnabled: false,
      chimeTodoEnabled: true,
      ambientAutoFadeIdle: false,
      ambientAutoFadeMedia: true,
      ambientSleepTimer: 'follow-focus',
    });

    expect(clean.ambientSound).toBe('cafe-hum');
    expect(clean.ambientVolume).toBe(100);
    expect(clean.ambientMuted).toBe(true);
    expect(clean.chimeVolume).toBe(0);
    expect(clean.chimeStyle).toBe('marimba');
    expect(clean.chimePomodoroEnabled).toBe(false);
    expect(clean.chimeTodoEnabled).toBe(true);
    expect(clean.ambientAutoFadeIdle).toBe(false);
    expect(clean.ambientAutoFadeMedia).toBe(true);
    expect(clean.ambientSleepTimer).toBe('follow-focus');
  });

  it('rejects invalid enum values and keeps defaults', () => {
    const merged = mergeWithDefaults({
      ambientSound: 'thunderstorm',
      chimeStyle: 'airhorn',
      ambientSleepTimer: '99h',
    });

    expect(merged.ambientSound).toBe('off');
    expect(merged.chimeStyle).toBe('bell');
    expect(merged.ambientSleepTimer).toBe('off');
  });
});
