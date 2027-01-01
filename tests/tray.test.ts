import { describe, expect, it } from 'vitest';
import { getTomorrowStartMs, isDndActive, resolveTrayIconState } from '../src/main/tray';
import { DEFAULT_SETTINGS, TRAY_DOUBLE_CLICK_ACTIONS } from '../src/shared/types';
import { sanitizeSettingsPatch } from '../src/shared/validation';

describe('tray helpers', () => {
  it('resolves tray icon state with focus taking precedence over paused', () => {
    expect(resolveTrayIconState(false, false)).toBe('normal');
    expect(resolveTrayIconState(true, false)).toBe('paused');
    expect(resolveTrayIconState(false, true)).toBe('focus');
    expect(resolveTrayIconState(true, true)).toBe('focus');
  });

  it('evaluates DND active window accurately', () => {
    const now = 1_700_000_000_000;
    expect(isDndActive(null, now)).toBe(false);
    expect(isDndActive(now, now)).toBe(false);
    expect(isDndActive(now - 1000, now)).toBe(false);
    expect(isDndActive(now + 1000, now)).toBe(true);
    expect(isDndActive(Number.NaN, now)).toBe(false);
  });

  it('computes tomorrow start at local midnight', () => {
    const sample = new Date(2027, 0, 1, 14, 30, 15, 500);
    const tomorrow = new Date(getTomorrowStartMs(sample));
    expect(tomorrow.getFullYear()).toBe(2027);
    expect(tomorrow.getMonth()).toBe(0);
    expect(tomorrow.getDate()).toBe(2);
    expect(tomorrow.getHours()).toBe(0);
    expect(tomorrow.getMinutes()).toBe(0);
    expect(tomorrow.getSeconds()).toBe(0);
    expect(tomorrow.getMilliseconds()).toBe(0);
  });

  it('validates trayDoubleClickAction and dndUntil settings', () => {
    expect(DEFAULT_SETTINGS.trayDoubleClickAction).toBe('toggle-pet');
    expect(DEFAULT_SETTINGS.dndUntil).toBeNull();

    for (const action of TRAY_DOUBLE_CLICK_ACTIONS) {
      expect(sanitizeSettingsPatch({ trayDoubleClickAction: action })).toEqual({
        trayDoubleClickAction: action,
      });
    }
    expect(sanitizeSettingsPatch({ trayDoubleClickAction: 'invalid-action' })).toEqual({});

    expect(sanitizeSettingsPatch({ dndUntil: null })).toEqual({ dndUntil: null });
    expect(sanitizeSettingsPatch({ dndUntil: 1_700_000_000_000.4 })).toEqual({
      dndUntil: 1_700_000_000_000,
    });
    expect(sanitizeSettingsPatch({ dndUntil: 0 })).toEqual({});
    expect(sanitizeSettingsPatch({ dndUntil: -100 })).toEqual({});
    expect(sanitizeSettingsPatch({ dndUntil: 'later' })).toEqual({});
  });
});
