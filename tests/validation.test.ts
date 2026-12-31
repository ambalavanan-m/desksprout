import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  detectHotkeyConflicts,
  mergeWithDefaults,
  normalizeHotkeyAccelerator,
  sanitizeCategoryOverrides,
  sanitizeSettingsPatch,
  validateAppearancePack,
  validateRules,
} from '../src/shared/validation';
import { DEFAULT_HOTKEY_BINDINGS, DEFAULT_REACTION_CATEGORY_FILTERS } from '../src/shared/types';

describe('avatar customization settings', () => {
  it('accepts the expanded avatar options and clamps blush intensity', () => {
    const result = sanitizeSettingsPatch({
      avatarConfig: {
        hairStyle: 'afro',
        eyeShape: 'almond',
        eyeColor: '#123456',
        facialHair: 'mustache',
        outfitStyle: 'blazer',
        glassesFrame: 'aviator',
        blushIntensity: 1.4,
        freckles: true,
        mole: true,
      },
    });
    expect(result.avatarConfig).toMatchObject({
      hairStyle: 'afro',
      eyeShape: 'almond',
      eyeColor: '#123456',
      facialHair: 'mustache',
      outfitStyle: 'blazer',
      glassesFrame: 'aviator',
      blushIntensity: 1,
      freckles: true,
      mole: true,
    });
  });

  it('keeps six sanitized local preset slots and defaults older avatar configs', () => {
    const config = mergeWithDefaults({}).avatarConfig;
    const presets = sanitizeSettingsPatch({
      avatarPresets: [{ hairStyle: 'braids', freckles: true }, null, { eyeColor: 'red' }, config, config, config, config],
    }).avatarPresets!;
    expect(presets).toHaveLength(6);
    expect(presets[0]).toMatchObject({ hairStyle: 'braids', freckles: true });
    expect(presets[1]).toBeNull();
    expect(presets[2]?.eyeColor).toBe(config.eyeColor);
    expect(mergeWithDefaults({}).avatarPresets).toHaveLength(6);
    expect(mergeWithDefaults({ avatarConfig: { hairStyle: 'ponytail' } }).avatarConfig.hairStyle).toBe('ponytail');
  });
});

describe('expanded activity categories and rule validation', () => {
  it('defaults reactionCategories filters to true and sanitizes boolean patches', () => {
    expect(mergeWithDefaults({}).reactionCategories).toEqual(DEFAULT_REACTION_CATEGORY_FILTERS);
    const patched = sanitizeSettingsPatch({
      reactionCategories: {
        media: false,
        communication: false,
        design: 'yes',
      },
    });
    expect(patched.reactionCategories?.media).toBe(false);
    expect(patched.reactionCategories?.communication).toBe(false);
    expect(patched.reactionCategories?.design).toBe(true);
  });

  it('sanitizes process-name to category override maps', () => {
    expect(sanitizeCategoryOverrides({
      'C:\\Apps\\Figma.exe': 'design',
      'SLACK.EXE': 'communication',
      'bad-app': 'gaming',
      '   ': 'coding',
    })).toEqual({
      figma: 'design',
      slack: 'communication',
    });
  });

  it('accepts design, writing, communication, media, and research in RuleCategory', () => {
    const categories = ['design', 'writing', 'communication', 'media', 'research'] as const;
    for (const category of categories) {
      const result = validateRules([
        {
          id: `rule-${category}`,
          when: { category, minutes: 5 },
          then: { animation: 'happy', say: `Nice ${category}!` },
          cooldownMinutes: 10,
        },
      ]);
      expect(result.valid).toBe(true);
    }
  });
});

describe('customizable global hotkeys and context menu', () => {
  it('defaults all hotkey actions and enables the right-click pet context menu', () => {
    const settings = mergeWithDefaults({});
    expect(settings.hotkeys).toEqual(DEFAULT_HOTKEY_BINDINGS);
    expect(settings.petContextMenuEnabled).toBe(true);
  });

  it('normalizes valid accelerators and rejects invalid or bare-key accelerators', () => {
    expect(normalizeHotkeyAccelerator('ctrl+shift+t')).toBe('Ctrl+Shift+T');
    expect(normalizeHotkeyAccelerator('control + alt + space')).toBe('Ctrl+Alt+Space');
    expect(normalizeHotkeyAccelerator('F10')).toBe('F10');
    expect(normalizeHotkeyAccelerator('')).toBe('');
    expect(normalizeHotkeyAccelerator('a')).toBeNull();
    expect(normalizeHotkeyAccelerator('Ctrl+Ctrl+A')).toBeNull();
    expect(normalizeHotkeyAccelerator('Alt+UnknownKey')).toBeNull();
    expect(normalizeHotkeyAccelerator('Alt+')).toBeNull();
  });

  it('detects duplicate hotkey conflicts across actions', () => {
    const conflicts = detectHotkeyConflicts({
      ...DEFAULT_HOTKEY_BINDINGS,
      toggleMute: 'alt+p',
    });
    expect(conflicts.togglePet).toBeDefined();
    expect(conflicts.toggleMute).toBeDefined();
    expect(conflicts.openIsland).toBeUndefined();
  });

  it('sanitizes hotkey patches while keeping defaults for invalid entries', () => {
    const patched = sanitizeSettingsPatch({
      petContextMenuEnabled: false,
      hotkeys: {
        toggleMute: 'ctrl+shift+m',
        quickAddTodo: 'invalid-bare-key',
        openSettings: '',
      },
    });
    expect(patched.petContextMenuEnabled).toBe(false);
    expect(patched.hotkeys?.toggleMute).toBe('Ctrl+Shift+M');
    expect(patched.hotkeys?.quickAddTodo).toBe(DEFAULT_HOTKEY_BINDINGS.quickAddTodo);
    expect(patched.hotkeys?.openSettings).toBe('');
  });
});

describe('settings density', () => {
  it('uses comfortable spacing for existing settings and accepts only known density values', () => {
    expect(mergeWithDefaults({}).settingsDensity).toBe('comfortable');
    expect(sanitizeSettingsPatch({ settingsDensity: 'compact' })).toEqual({
      settingsDensity: 'compact',
    });
    expect(sanitizeSettingsPatch({ settingsDensity: 'dense' })).toEqual({});
  });
});

describe('pet behavior settings', () => {
  it('defaults the new controls and clamps opacity, roaming speed, and patrol bounds', () => {
    expect(mergeWithDefaults({})).toMatchObject({
      petOpacity: 100,
      petHoverOpacity: 100,
      petPositionLocked: false,
      petGhostMode: false,
      petSnapToEdge: false,
      hideOnFullscreen: false,
      idleRoamingEnabled: false,
      idleRoamingSpeed: 18,
      idleRoamingBounds: { left: 10, right: 90 },
    });

    expect(sanitizeSettingsPatch({
      petOpacity: 10,
      petHoverOpacity: 130,
      petPositionLocked: true,
      petGhostMode: true,
      petSnapToEdge: true,
      hideOnFullscreen: true,
      idleRoamingEnabled: true,
      idleRoamingSpeed: 100,
      idleRoamingBounds: { left: 80, right: 85 },
    })).toMatchObject({
      petOpacity: 30,
      petHoverOpacity: 100,
      petPositionLocked: true,
      petGhostMode: true,
      petSnapToEdge: true,
      hideOnFullscreen: true,
      idleRoamingEnabled: true,
      idleRoamingSpeed: 60,
      idleRoamingBounds: { left: 80, right: 90 },
    });
    expect(sanitizeSettingsPatch({
      idleRoamingBounds: { left: 100, right: 0 },
    }).idleRoamingBounds).toEqual({ left: 90, right: 100 });
  });
});

describe('appearance packs', () => {
  it('validates a data-only theme and sticker pack and bounds sticker size', () => {
    const pack = {
      formatVersion: 1,
      name: 'Evening setup',
      theme: 'ocean-dusk',
      customAccentColor: '#f97316',
      stickerPack: 'retro-pixel',
      stickerPosition: 'floating-above',
      stickerSize: 32,
    };
    expect(validateAppearancePack(pack)).toMatchObject({ valid: true, pack });
    expect(validateAppearancePack({ ...pack, stickerSize: 49 })).toMatchObject({ valid: false });
    expect(validateAppearancePack({ ...pack, command: 'not-data' })).toMatchObject({ valid: false });
  });

  it('sanitizes sticker position and size settings', () => {
    expect(sanitizeSettingsPatch({ stickerPosition: 'top-left', stickerSize: 80 })).toMatchObject({
      stickerPosition: 'top-left',
      stickerSize: 48,
    });
    expect(mergeWithDefaults({}).stickerPosition).toBe('top-right');
  });
});

describe('Island and file-search settings', () => {
  it('clamps delays and depth and normalizes extension and folder-glob filters', () => {
    expect(sanitizeSettingsPatch({
      islandHoverExpandMs: 4000,
      islandPinnedExpanded: true,
      islandCompactMode: 'pet-status',
      fileSearchExtensions: ['*.PDF', '.ts', 'pdf', '../bad'],
      fileSearchExcludeGlobs: ['**\\node_modules\\**', '**/node_modules/**', ''],
      fileSearchMaxDepth: 20,
    })).toEqual({
      islandHoverExpandMs: 3000,
      islandPinnedExpanded: true,
      islandCompactMode: 'pet-status',
      fileSearchExtensions: ['pdf', 'ts'],
      fileSearchExcludeGlobs: ['**/node_modules/**'],
      fileSearchMaxDepth: 10,
    });
    expect(mergeWithDefaults({}).islandCompactMode).toBe('clock-pomodoro');
    expect(sanitizeSettingsPatch({ islandCompactMode: 'unknown' })).toEqual({});
  });
});

describe('adaptive polling interval', () => {
  it('defaults to five seconds and clamps saved intervals to 3–15 seconds', () => {
    expect(mergeWithDefaults({}).adaptivePollingIntervalSeconds).toBe(5);
    expect(sanitizeSettingsPatch({ adaptivePollingIntervalSeconds: 2 })).toEqual({
      adaptivePollingIntervalSeconds: 3,
    });
    expect(sanitizeSettingsPatch({ adaptivePollingIntervalSeconds: 16 })).toEqual({
      adaptivePollingIntervalSeconds: 15,
    });
    expect(sanitizeSettingsPatch({ adaptivePollingIntervalSeconds: 9.6 })).toEqual({
      adaptivePollingIntervalSeconds: 10,
    });
    expect(sanitizeSettingsPatch({ adaptivePollingIntervalSeconds: '5' })).toEqual({});
  });
});

describe('music-bop preference', () => {
  it('is opt-in by default and accepts only boolean patches', () => {
    expect(mergeWithDefaults({}).musicBopEnabled).toBe(false);
    expect(sanitizeSettingsPatch({ musicBopEnabled: true })).toEqual({ musicBopEnabled: true });
    expect(sanitizeSettingsPatch({ musicBopEnabled: 'yes' })).toEqual({});
  });

  it('accepts new built-in pets as selected pets', () => {
    expect(sanitizeSettingsPatch({ selectedPet: 'fox' })).toEqual({ selectedPet: 'fox' });
    expect(sanitizeSettingsPatch({ selectedPet: 'cactus' })).toEqual({ selectedPet: 'cactus' });
  });
});

describe('sanitizeSettingsPatch display targets', () => {
  it('accepts primary and numeric display IDs while rejecting invalid IDs', () => {
    expect(sanitizeSettingsPatch({ petDisplayId: 'primary', islandDisplayId: '-12345' })).toEqual({
      petDisplayId: 'primary',
      islandDisplayId: '-12345',
    });
    expect(sanitizeSettingsPatch({ petDisplayId: '../display', islandDisplayId: '' })).toEqual({});
  });
});

describe('sanitize Pomodoro settings', () => {
  it('clamps durations and daily goal and accepts only a boolean auto-start setting', () => {
    expect(sanitizeSettingsPatch({
      focusMinutes: 200,
      focusBreakMinutes: 0,
      longBreakMinutes: 90,
      dailyFocusGoalMinutes: 10,
      autoStartNextPhase: true,
    })).toEqual({
      focusMinutes: 120,
      focusBreakMinutes: 1,
      longBreakMinutes: 60,
      dailyFocusGoalMinutes: 30,
      autoStartNextPhase: true,
    });

    expect(sanitizeSettingsPatch({ autoStartNextPhase: 'yes' })).toEqual({});
    expect(mergeWithDefaults({}).longBreakMinutes).toBe(15);
  });
});

describe('cozy accessories and motion settings', () => {
  it('accepts the expanded accessory and mood lists', () => {
    const result = sanitizeSettingsPatch({
      cozyAccessories: ['sunhat', 'wizard-hat', 'bow-tie', 'leaf-crown', 'winter-earmuffs', 'bandana'],
      seasonalMood: 'rainbow-mist',
      reducedMotion: true,
    });
    expect(result.cozyAccessories).toEqual([
      'sunhat',
      'wizard-hat',
      'bow-tie',
      'leaf-crown',
      'winter-earmuffs',
      'bandana',
    ]);
    expect(result.seasonalMood).toBe('rainbow-mist');
    expect(result.reducedMotion).toBe(true);
  });

  it('accepts only valid hex accessory tint colors', () => {
    expect(sanitizeSettingsPatch({
      cozyAccessoryColors: {
        beanie: '#123ABC',
        scarf: 'red',
        unknown: '#ffffff',
      },
    })).toEqual({
      cozyAccessoryColors: {
        beanie: '#123ABC',
      },
    });
  });

  it('provides cozy defaults for existing settings', () => {
    const settings = mergeWithDefaults({});
    expect(settings.cozyAccessoryColors).toEqual({});
    expect(settings.reducedMotion).toBe(false);
  });
});

describe('validateRules', () => {
  it('validates the bundled data/rules.json with the 3 default reactions', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'data/rules.json'), 'utf-8')
    );
    const result = validateRules(raw);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    const ids = result.rules.map((r) => r.id);
    expect(ids).toEqual([
      'deep-focus',
      'take-a-break',
      'sleepy-idle',
      'hydration-reminder',
      'eye-rest-reminder',
      'posture-reminder',
      'welcome-back',
    ]);
  });

  it('rejects non-array root values', () => {
    expect(validateRules({})).toMatchObject({ valid: false });
    expect(validateRules(null)).toMatchObject({ valid: false });
    expect(validateRules('rules')).toMatchObject({ valid: false });
  });

  it('rejects unknown keys at rule, when, and then levels', () => {
    const result = validateRules([
      {
        id: 'bad-rule',
        exec: 'calc.exe',
        when: { category: 'coding', minutes: 10, extra: true },
        then: { animation: 'wave', say: 'Hi!', shell: 'nope' },
        cooldownMinutes: 5,
      },
    ]);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.errors.some((e) => e.includes('unknown key "exec"'))).toBe(true);
    expect(result.errors.some((e) => e.includes('unknown key "extra"'))).toBe(true);
    expect(result.errors.some((e) => e.includes('unknown key "shell"'))).toBe(true);
  });

  it('rejects invalid animations, categories, negative cooldowns, and non-positive minutes', () => {
    const result = validateRules([
      {
        id: 'invalid-values',
        when: { category: 'gaming', minutes: 0, onChange: 'yes' },
        then: { animation: 'explode', say: '' },
        cooldownMinutes: -1,
      },
    ]);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('rejects duplicate rule ids and invalid slug ids', () => {
    const result = validateRules([
      {
        id: 'dup-id',
        when: { category: 'coding', minutes: 5 },
        then: { animation: 'glasses', say: 'One' },
        cooldownMinutes: 10,
      },
      {
        id: 'dup-id',
        when: { category: 'general', minutes: 5 },
        then: { animation: 'wave', say: 'Two' },
        cooldownMinutes: 10,
      },
      {
        id: 'Bad Space ID',
        when: { category: 'idle', minutes: 5 },
        then: { animation: 'sleepy', say: 'Three' },
        cooldownMinutes: 10,
      },
    ]);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.errors.some((e) => e.includes('duplicate rule id "dup-id"'))).toBe(true);
    expect(result.errors.some((e) => e.includes('lowercase slug'))).toBe(true);
  });

  it('rejects overly long say messages', () => {
    const result = validateRules([
      {
        id: 'too-long',
        when: { category: 'coding', minutes: 1 },
        then: { animation: 'happy', say: 'a'.repeat(161) },
        cooldownMinutes: 0,
      },
    ]);
    expect(result.valid).toBe(false);
  });

  it('accepts the new expression states as rule animations', () => {
    for (const animation of ['celebrate', 'focus-flame', 'hydrate', 'thinking', 'music-bop', 'meditate']) {
      const result = validateRules([
        {
          id: 'new-expression',
          when: { category: 'general', minutes: 1 },
          then: { animation, say: 'Hello!' },
          cooldownMinutes: 0,
        },
      ]);
      expect(result.valid).toBe(true);
    }
  });

  it('accepts localized reaction keys and rejects ambiguous or malformed message text', () => {
    const localized = validateRules([
      {
        id: 'localized-rule',
        when: { category: 'general', minutes: 1 },
        then: { animation: 'wave', sayKey: 'reactions.welcomeBack' },
        cooldownMinutes: 0,
      },
    ]);
    expect(localized.valid).toBe(true);

    expect(validateRules([
      {
        id: 'ambiguous-rule',
        when: { category: 'general', minutes: 1 },
        then: { animation: 'wave', say: 'Hello!', sayKey: 'reactions.welcomeBack' },
        cooldownMinutes: 0,
      },
    ]).valid).toBe(false);
    expect(validateRules([
      {
        id: 'malformed-key',
        when: { category: 'general', minutes: 1 },
        then: { animation: 'wave', sayKey: 'reactions; process' },
        cooldownMinutes: 0,
      },
    ]).valid).toBe(false);
  });

  it('validates trigger, enabled, priority, days, hours, duringFocus, and say arrays', () => {
    const valid = validateRules([
      {
        id: 'full-featured-rule',
        enabled: true,
        priority: 5,
        when: {
          category: 'design',
          minutes: 10,
          trigger: 'return-from-idle',
          days: [1, 3, 5],
          hours: { start: '09:00', end: '18:30' },
          duringFocus: false,
        },
        then: {
          animation: 'cozy-smile',
          say: ['Welcome back!', 'Ready to design?'],
        },
        cooldownMinutes: 15,
      },
    ]);
    expect(valid.valid).toBe(true);

    expect(validateRules([
      {
        id: 'bad-trigger',
        when: { category: 'coding', minutes: 5, trigger: 'hover' },
        then: { animation: 'wave', say: 'Hi' },
        cooldownMinutes: 0,
      },
    ]).valid).toBe(false);

    expect(validateRules([
      {
        id: 'bad-hours',
        when: { category: 'coding', minutes: 5, hours: { start: '25:00', end: '09:00' } },
        then: { animation: 'wave', say: 'Hi' },
        cooldownMinutes: 0,
      },
    ]).valid).toBe(false);

    expect(validateRules([
      {
        id: 'empty-say-array',
        when: { category: 'coding', minutes: 5 },
        then: { animation: 'wave', say: [] },
        cooldownMinutes: 0,
      },
    ]).valid).toBe(false);
  });
});
