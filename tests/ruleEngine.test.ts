import { describe, expect, it } from 'vitest';
import { RuleEngine, loadDefaultRules } from '../src/main/ruleEngine';
import { ActivityObservation } from '../src/shared/types';

const MIN = 60 * 1000;

function obs(category: ActivityObservation['category'], timestamp: number): ActivityObservation {
  return {
    category,
    processName: category === 'coding' ? 'code' : category === 'general' ? 'firefox' : null,
    idleSeconds: category === 'idle' ? 300 : 0,
    timestamp,
  };
}

describe('RuleEngine', () => {
  it('triggers deep-focus after 30 minutes of continuous coding', () => {
    const engine = new RuleEngine({ rules: loadDefaultRules() });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + 29 * MIN))?.ruleId).toBe('eye-rest-reminder');

    const triggered = engine.evaluate(obs('coding', t0 + 30 * MIN));
    expect(triggered).toMatchObject({
      ruleId: 'deep-focus',
      animation: 'glasses',
      sayKey: 'reactions.deepFocus',
    });
  });

  it('resets coding session timer when switching to general or idle', () => {
    const engine = new RuleEngine({ rules: loadDefaultRules() });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + 25 * MIN))?.ruleId).toBe('eye-rest-reminder');
    // Going idle resets both coding and active timers; returning after a
    // real break (>= welcome-back minutes away) fires welcome-back.
    expect(engine.evaluate(obs('idle', t0 + 26 * MIN))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + 32 * MIN))?.ruleId).toBe('welcome-back');
    expect(engine.evaluate(obs('coding', t0 + 52 * MIN))?.ruleId).toBe('eye-rest-reminder');
    expect(engine.evaluate(obs('coding', t0 + 62 * MIN))?.ruleId).toBe('deep-focus');
  });

  it('triggers take-a-break across mixed coding/general active time, but not during idle', () => {
    const engine = new RuleEngine({
      rules: loadDefaultRules(),
      initialCooldowns: { 'deep-focus': 1_000_000 },
    });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('general', t0 + 25 * MIN))?.ruleId).toBe('eye-rest-reminder');
    expect(engine.evaluate(obs('coding', t0 + 49 * MIN))?.ruleId).toBe('eye-rest-reminder');

    const triggered = engine.evaluate(obs('general', t0 + 50 * MIN));
    expect(triggered).toMatchObject({
      ruleId: 'take-a-break',
      animation: 'stretch',
      sayKey: 'reactions.takeABreak',
    });

    // Idle should never trigger take-a-break
    const idleEngine = new RuleEngine({
      rules: loadDefaultRules(),
      initialCooldowns: { 'sleepy-idle': t0 + 100 * MIN },
    });
    expect(idleEngine.evaluate(obs('idle', t0))).toBeNull();
    expect(idleEngine.evaluate(obs('idle', t0 + 60 * MIN))).toBeNull();
  });

  it('triggers sleepy-idle after 5 minutes of idle and enforces 30-min cooldown', () => {
    const engine = new RuleEngine({ rules: loadDefaultRules() });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('idle', t0))).toBeNull();
    expect(engine.evaluate(obs('idle', t0 + 4 * MIN))).toBeNull();

    const first = engine.evaluate(obs('idle', t0 + 5 * MIN));
    expect(first).toMatchObject({
      ruleId: 'sleepy-idle',
      animation: 'yawn',
      sayKey: 'reactions.sleepyIdle',
    });

    // Still on cooldown before 30 minutes pass
    expect(engine.evaluate(obs('idle', t0 + 34 * MIN))).toBeNull();

    // Fires again once cooldown expires
    const second = engine.evaluate(obs('idle', t0 + 35 * MIN));
    expect(second?.ruleId).toBe('sleepy-idle');
  });

  it('preserves cooldowns when resetSession is called', () => {
    const engine = new RuleEngine({ rules: loadDefaultRules() });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('idle', t0))).toBeNull();
    expect(engine.evaluate(obs('idle', t0 + 5 * MIN))?.ruleId).toBe('sleepy-idle');

    engine.resetSession();

    expect(engine.evaluate(obs('idle', t0 + 10 * MIN))).toBeNull();
    expect(engine.evaluate(obs('idle', t0 + 15 * MIN))).toBeNull();
    expect(engine.getCooldownSnapshot()['sleepy-idle']).toBe(t0 + 5 * MIN);
  });

  it('honors configurable longSessionMinutes and breakReminderMinutes overrides', () => {
    const engine = new RuleEngine({
      rules: loadDefaultRules(),
      getSettings: () => ({
        longSessionMinutes: 20,
        breakReminderMinutes: 2,
      }),
    });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('general', t0))).toBeNull();
    expect(engine.evaluate(obs('general', t0 + 19 * MIN))).toBeNull();
    expect(engine.evaluate(obs('general', t0 + 20 * MIN))?.ruleId).toBe('take-a-break');

    expect(engine.evaluate(obs('idle', t0 + 21 * MIN))).toBeNull();
    expect(engine.evaluate(obs('idle', t0 + 22 * MIN))).toBeNull();
    expect(engine.evaluate(obs('idle', t0 + 23 * MIN))?.ruleId).toBe('sleepy-idle');
  });

  it('supports optional when.onChange flag', () => {
    const engine = new RuleEngine({
      rules: [
        {
          id: 'coding-switch',
          when: { category: 'coding', minutes: 0.01, onChange: true },
          then: { animation: 'wave', say: 'Coding time!' },
          cooldownMinutes: 0,
        },
      ],
    });
    const t0 = 1_000_000;

    expect(engine.evaluate(obs('general', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + MIN))).toBeNull(); // categoryStartedAt resets on switch
    const engine2 = new RuleEngine({
      rules: [
        {
          id: 'instant-switch',
          when: { category: 'coding', minutes: 1, onChange: true },
          then: { animation: 'wave', say: 'Coding time!' },
          cooldownMinutes: 0,
        },
      ],
    });
    expect(engine2.evaluate(obs('coding', t0))).toBeNull();
    expect(engine2.evaluate(obs('coding', t0 + 2 * MIN))).toBeNull();
  });

  it('fires generic trigger="return-from-idle" for any rule id', () => {
    const engine = new RuleEngine({
      rules: [
        {
          id: 'custom-return',
          when: { category: 'any', minutes: 1, trigger: 'return-from-idle' },
          then: { animation: 'cozy-smile', say: 'Back again!' },
          cooldownMinutes: 0,
        },
      ],
    });
    const t0 = 1_000_000;
    expect(engine.evaluate(obs('idle', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + 61_000))).toMatchObject({
      ruleId: 'custom-return',
      say: 'Back again!',
    });
  });

  it('skips disabled rules and evaluates higher priority rules first', () => {
    const engine = new RuleEngine({
      rules: [
        {
          id: 'disabled-top',
          enabled: false,
          priority: 100,
          when: { category: 'coding', minutes: 1 },
          then: { animation: 'wave', say: 'Should not fire' },
          cooldownMinutes: 0,
        },
        {
          id: 'low-prio',
          priority: 1,
          when: { category: 'coding', minutes: 1 },
          then: { animation: 'wave', say: 'Low' },
          cooldownMinutes: 0,
        },
        {
          id: 'high-prio',
          priority: 10,
          when: { category: 'coding', minutes: 1 },
          then: { animation: 'celebrate', say: 'High' },
          cooldownMinutes: 0,
        },
      ],
    });
    const t0 = 1_000_000;
    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + MIN))?.ruleId).toBe('high-prio');
  });

  it('enforces day-of-week and overnight hours schedule windows', () => {
    // 2026-12-28 is a Monday (day 1)
    const mondayMorning = new Date(2026, 11, 28, 9, 0, 0).getTime();
    const mondayNight = new Date(2026, 11, 28, 23, 0, 0).getTime();
    const sundayNight = new Date(2026, 11, 27, 23, 0, 0).getTime();

    const engine = new RuleEngine({
      rules: [
        {
          id: 'weekday-night',
          when: {
            category: 'coding',
            minutes: 1,
            days: [1, 2, 3, 4, 5],
            hours: { start: '22:00', end: '06:00' },
          },
          then: { animation: 'sleepy', say: 'Late coding!' },
          cooldownMinutes: 0,
        },
      ],
    });

    expect(engine.evaluate(obs('coding', mondayMorning))).toBeNull();
    expect(engine.evaluate(obs('coding', mondayMorning + MIN))).toBeNull();
    engine.resetSession();
    expect(engine.evaluate(obs('coding', sundayNight))).toBeNull();
    engine.resetSession();
    expect(engine.evaluate(obs('coding', mondayNight))).toBeNull();
    expect(engine.evaluate(obs('coding', mondayNight + MIN))?.ruleId).toBe('weekday-night');
  });

  it('suppresses rules with duringFocus=false during active Pomodoro focus', () => {
    let focusActive = true;
    const engine = new RuleEngine({
      isFocusActive: () => focusActive,
      rules: [
        {
          id: 'quiet-in-focus',
          when: { category: 'coding', minutes: 1, duringFocus: false },
          then: { animation: 'wave', say: 'Chatty reminder' },
          cooldownMinutes: 0,
        },
      ],
    });
    const t0 = 1_000_000;
    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + MIN))).toBeNull();

    focusActive = false;
    expect(engine.evaluate(obs('coding', t0 + 2 * MIN))?.ruleId).toBe('quiet-in-focus');
  });

  it('rotates through array say messages', () => {
    const engine = new RuleEngine({
      rules: [
        {
          id: 'rotating',
          when: { category: 'coding', minutes: 1 },
          then: { animation: 'happy', say: ['First!', 'Second!'] },
          cooldownMinutes: 0,
        },
      ],
    });
    const t0 = 1_000_000;
    expect(engine.evaluate(obs('coding', t0))).toBeNull();
    expect(engine.evaluate(obs('coding', t0 + MIN))?.say).toBe('First!');
    expect(engine.evaluate(obs('coding', t0 + 2 * MIN))?.say).toBe('Second!');
    expect(engine.evaluate(obs('coding', t0 + 3 * MIN))?.say).toBe('First!');
  });
});
