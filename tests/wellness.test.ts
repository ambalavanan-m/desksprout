import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivityDatabase } from '../src/main/database';
import { RuleEngine } from '../src/main/ruleEngine';
import { getBreathingPhases, resolveBreathingStep } from '../src/renderer/pet/BreathingRingSvg';
import { computeWellnessProgress } from '../src/renderer/pet/WellnessGoalRing';
import { DEFAULT_WELLNESS_PRESETS } from '../src/shared/types';
import { sanitizeSettingsPatch } from '../src/shared/validation';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('wellness breathing & goal helpers', () => {
  it('computes Box Breathing and 4-7-8 breathing phases accurately', () => {
    expect(getBreathingPhases('box').map((p) => p.durationSeconds)).toEqual([4, 4, 4, 4]);
    expect(getBreathingPhases('4-7-8').map((p) => p.durationSeconds)).toEqual([4, 7, 8]);

    expect(resolveBreathingStep('box', 0.5).label).toBe('Inhale');
    expect(resolveBreathingStep('box', 4.5).label).toBe('Hold');
    expect(resolveBreathingStep('box', 8.5).label).toBe('Exhale');
    expect(resolveBreathingStep('4-7-8', 11.5).label).toBe('Exhale');
  });

  it('computes combined daily wellness goal progress', () => {
    expect(
      computeWellnessProgress({ day: '2026-12-31', breaksTaken: 0, hydrationGlasses: 0 }, 6, 8)
    ).toBe(0);
    expect(
      computeWellnessProgress({ day: '2026-12-31', breaksTaken: 3, hydrationGlasses: 8 }, 6, 8)
    ).toBeCloseTo(0.75);
    expect(
      computeWellnessProgress({ day: '2026-12-31', breaksTaken: 10, hydrationGlasses: 12 }, 6, 8)
    ).toBe(1);
  });

  it('validates and clamps wellness settings patches', () => {
    const clean = sanitizeSettingsPatch({
      breathingPattern: '4-7-8',
      dailyBreaksGoal: 50,
      dailyHydrationGoal: 0,
      wellnessPresets: {
        eyeRest: { enabled: false, intervalMinutes: 2 },
        hydration: { enabled: true, intervalMinutes: 300 },
      },
    });

    expect(clean.breathingPattern).toBe('4-7-8');
    expect(clean.dailyBreaksGoal).toBe(30);
    expect(clean.dailyHydrationGoal).toBe(1);
    expect(clean.wellnessPresets?.eyeRest).toEqual({ enabled: false, intervalMinutes: 5 });
    expect(clean.wellnessPresets?.hydration).toEqual({ enabled: true, intervalMinutes: 240 });
  });
});

describe('RuleEngine wellness presets and snooze', () => {
  it('respects disabled presets and snoozes a break rule for 5 minutes', () => {
    const engine = new RuleEngine({
      rules: [
        {
          id: 'eye-rest-reminder',
          when: { category: 'any', minutes: 20 },
          then: { animation: 'squint', say: 'Rest your eyes' },
          cooldownMinutes: 20,
        },
        {
          id: 'hydration-reminder',
          when: { category: 'any', minutes: 60 },
          then: { animation: 'mug-sip', say: 'Drink water' },
          cooldownMinutes: 60,
        },
      ],
      getSettings: () => ({
        longSessionMinutes: 50,
        breakReminderMinutes: 5,
        wellnessPresets: {
          ...DEFAULT_WELLNESS_PRESETS,
          eyeRest: { enabled: false, intervalMinutes: 20 },
          hydration: { enabled: true, intervalMinutes: 10 },
        },
      }),
    });

    const t0 = 1_000_000;
    expect(engine.evaluate({ category: 'coding', processName: 'code', idleSeconds: 0, timestamp: t0 })).toBeNull();
    const fired = engine.evaluate({
      category: 'coding',
      processName: 'code',
      idleSeconds: 0,
      timestamp: t0 + 10 * 60 * 1000,
    });
    expect(fired?.ruleId).toBe('hydration-reminder');

    engine.snoozeRule('hydration-reminder', 5 * 60 * 1000, t0 + 10 * 60 * 1000);
    expect(
      engine.evaluate({
        category: 'coding',
        processName: 'code',
        idleSeconds: 0,
        timestamp: t0 + 14 * 60 * 1000,
      })
    ).toBeNull();
    expect(
      engine.evaluate({
        category: 'coding',
        processName: 'code',
        idleSeconds: 0,
        timestamp: t0 + 15 * 60 * 1000,
      })?.ruleId
    ).toBe('hydration-reminder');
  });
});

describe('ActivityDatabase wellness counters', () => {
  it('persists daily breaks taken and hydration glasses locally in SQLite', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-wellness-'));
    tempDirs.push(dir);
    const dbPath = path.join(dir, 'desksprout.db');

    const db = new ActivityDatabase({ dbPath });
    await db.init();

    expect(db.getWellnessStats('2026-12-31')).toEqual({
      day: '2026-12-31',
      breaksTaken: 0,
      hydrationGlasses: 0,
    });
    expect(db.incrementBreaksTaken(1, '2026-12-31').breaksTaken).toBe(1);
    expect(db.incrementHydrationGlasses(2, '2026-12-31').hydrationGlasses).toBe(2);
    db.close();

    const reopened = new ActivityDatabase({ dbPath });
    await reopened.init();
    expect(reopened.getWellnessStats('2026-12-31')).toEqual({
      day: '2026-12-31',
      breaksTaken: 1,
      hydrationGlasses: 2,
    });
    reopened.clearActivityHistory();
    expect(reopened.getWellnessStats('2026-12-31')).toEqual({
      day: '2026-12-31',
      breaksTaken: 0,
      hydrationGlasses: 0,
    });
    reopened.close();
  });
});
