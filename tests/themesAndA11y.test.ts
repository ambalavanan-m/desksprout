import { describe, expect, it } from 'vitest';
import {
  deriveAccentTokens,
  getContrastRatio,
} from '../src/renderer/shared/accentColors';
import {
  DEFAULT_SETTINGS,
  THEME_IDS,
  UI_FONT_SCALES,
} from '../src/shared/types';
import { sanitizeSettingsPatch } from '../src/shared/validation';

describe('themes and accessibility settings', () => {
  it('includes Nordic Frost, Solarized Warm, and High Contrast themes', () => {
    expect(THEME_IDS).toContain('nordic-frost');
    expect(THEME_IDS).toContain('solarized-warm');
    expect(THEME_IDS).toContain('high-contrast');

    expect(sanitizeSettingsPatch({ theme: 'nordic-frost' })).toEqual({ theme: 'nordic-frost' });
    expect(sanitizeSettingsPatch({ theme: 'solarized-warm' })).toEqual({ theme: 'solarized-warm' });
    expect(sanitizeSettingsPatch({ theme: 'high-contrast' })).toEqual({ theme: 'high-contrast' });
  });

  it('validates UI font scale, speech bubble duration, and high contrast boost', () => {
    expect(DEFAULT_SETTINGS.uiFontScale).toBe(100);
    expect(DEFAULT_SETTINGS.speechBubbleDurationSeconds).toBe(6);
    expect(DEFAULT_SETTINGS.speechBubbleHighContrast).toBe(false);

    for (const scale of UI_FONT_SCALES) {
      expect(sanitizeSettingsPatch({ uiFontScale: scale })).toEqual({ uiFontScale: scale });
    }
    expect(sanitizeSettingsPatch({ uiFontScale: 135 })).toEqual({});

    expect(sanitizeSettingsPatch({ speechBubbleDurationSeconds: 1 })).toEqual({
      speechBubbleDurationSeconds: 3,
    });
    expect(sanitizeSettingsPatch({ speechBubbleDurationSeconds: 12.4 })).toEqual({
      speechBubbleDurationSeconds: 12,
    });
    expect(sanitizeSettingsPatch({ speechBubbleDurationSeconds: 25 })).toEqual({
      speechBubbleDurationSeconds: 15,
    });

    expect(sanitizeSettingsPatch({ speechBubbleHighContrast: true })).toEqual({
      speechBubbleHighContrast: true,
    });
  });

  it('derives hover/tint tokens and flags low-contrast custom accents', () => {
    expect(deriveAccentTokens('not-a-color', 'emerald-dark')).toBeNull();

    const highContrast = deriveAccentTokens('#ffff00', 'high-contrast');
    expect(highContrast).not.toBeNull();
    expect(highContrast!.accentInk).toBe('#0b1210');
    expect(highContrast!.accentTint).toContain('rgba(255, 255, 0,');
    expect(highContrast!.contrastWarning).toBeNull();
    expect(getContrastRatio('#ffff00', '#000000')).toBeGreaterThan(18);

    const lowContrastDark = deriveAccentTokens('#14201a', 'emerald-dark');
    expect(lowContrastDark).not.toBeNull();
    expect(lowContrastDark!.contrastWarning).toMatch(/Low contrast/i);

    const lowContrastLight = deriveAccentTokens('#f2f5f3', 'daylight-light');
    expect(lowContrastLight).not.toBeNull();
    expect(lowContrastLight!.contrastWarning).toMatch(/Low contrast/i);
  });
});
