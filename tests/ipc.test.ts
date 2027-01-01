import { beforeEach, describe, expect, it, vi } from 'vitest';

const handleMap = new Map<string, (...args: unknown[]) => unknown>();
const onMap = new Map<string, (...args: unknown[]) => unknown>();

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
      handleMap.set(channel, handler);
    }),
    on: vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
      onMap.set(channel, handler);
    }),
  },
}));

import { registerIpcHandlers, IpcHandlersDeps } from '../src/main/ipc';
import { DEFAULT_SETTINGS } from '../src/shared/types';

function makeDeps(overrides: Partial<IpcHandlersDeps> = {}): IpcHandlersDeps {
  return {
    getSettings: () => ({ ...DEFAULT_SETTINGS }),
    getDisplays: () => [],
    updateSettings: vi.fn((patch) => ({ ...DEFAULT_SETTINGS, ...patch })),
    getPetState: () => ({} as never),
    setIgnoreMouseEvents: vi.fn(),
    setPetDragging: vi.fn(),
    movePetBy: vi.fn(),
    savePetPosition: vi.fn(),
    resetPetPosition: vi.fn(),
    setConsent: vi.fn(() => ({} as never)),
    showPet: vi.fn(),
    hidePet: vi.fn(),
    importCustomPet: vi.fn(async () => ({ ok: false })),
    clearCustomPet: vi.fn(),
    triggerWalkPreview: vi.fn(),
    showPetContextMenu: vi.fn(),
    getHotkeyStatus: () => ({ enabled: true, errors: {} }),
    listTodos: () => [],
    addTodo: vi.fn((text) => ({
      id: 1,
      text,
      dueAt: null,
      done: false,
      remindedAt: null,
      createdAt: 0,
      completedAt: null,
      recurrence: 'none',
      priority: 'normal',
      tag: '',
      parentId: null,
      sortOrder: 0,
    })),
    toggleTodo: vi.fn(() => null),
    deleteTodo: vi.fn(() => false),
    updateTodo: vi.fn(() => null),
    snoozeTodo: vi.fn(() => false),
    clearCompletedTodos: vi.fn(() => 0),
    reorderTodos: vi.fn(),
    getTodoStreak: () => 0,
    setIslandIgnoreMouseEvents: vi.fn(),
    setIslandExpanded: vi.fn(),
    searchFiles: vi.fn(async () => []),
    getRecentFiles: vi.fn(async () => []),
    getScratchpad: () => '',
    saveScratchpad: vi.fn(),
    openFile: vi.fn(async () => false),
    revealFile: vi.fn(() => false),
    pickSearchFolder: vi.fn(async () => null),
    getDefaultSearchFolders: () => [],
    getPomodoroState: () => ({ mode: 'focus', running: false, remainingSeconds: 1500, totalSeconds: 1500, completedSessionsToday: 0 }),
    startPausePomodoro: vi.fn(() => ({ mode: 'focus', running: true, remainingSeconds: 1500, totalSeconds: 1500, completedSessionsToday: 0 })),
    resetPomodoro: vi.fn(() => ({ mode: 'focus', running: false, remainingSeconds: 1500, totalSeconds: 1500, completedSessionsToday: 0 })),
    listRules: () => [],
    saveRules: vi.fn((rules) => {
      if (!Array.isArray(rules)) return { ok: false, errors: ['Rules must be an array'] };
      return { ok: true, rules: [] };
    }),
    previewRule: vi.fn(() => false),
    exportRulesJson: vi.fn(async () => ({ ok: false })),
    importRulesJson: vi.fn(async () => ({ ok: false, canceled: true })),
    exportDataJson: vi.fn(async () => ({ ok: false })),
    exportDataCsv: vi.fn(async () => ({ ok: false })),
    exportProfile: vi.fn(async () => ({ ok: false })),
    importProfile: vi.fn(async () => ({ ok: false, canceled: true })),
    clearHistory: vi.fn(() => true),
    clearHistoryOnly: vi.fn(() => true),
    clearPomodoroLogs: vi.fn(() => true),
    resetCooldowns: vi.fn(() => true),
    resetSettings: vi.fn(() => ({ ...DEFAULT_SETTINGS })),
    exportAppearancePack: vi.fn(async () => ({ ok: false })),
    importAppearancePack: vi.fn(async () => ({ ok: false })),
    getEffectiveTheme: () => 'emerald-dark',
    getMediaState: () => ({ available: false, title: '', artist: '', album: '', playbackStatus: 'unknown', appName: '' }),
    controlMedia: vi.fn(async () => undefined),
    getUpdaterState: () => ({ status: 'dev', currentVersion: '1.2.1' }),
    checkUpdatesNow: vi.fn(async () => ({ status: 'dev', currentVersion: '1.2.1' })),
    installUpdateNow: vi.fn(),
    openSettings: vi.fn(),
    togglePause: vi.fn(() => false),
    getRecentSummary: vi.fn(() => []),
    getActivityInsights: vi.fn(() => ({
      heatmap30: [],
      heatmap90: [],
      weeklyComparison: {
        thisWeek: { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 },
        lastWeek: { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 },
      },
      streaks: { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 },
    })),
    getCategoryOverrides: () => ({}),
    saveCategoryOverrides: vi.fn(() => ({})),
    getQuickClassify: () => [],
    dismissUncategorized: vi.fn(() => false),
    getDefaultExclusions: () => [],
    getExclusionPresets: () => [],
    getPrivacyStatus: () => 'off',
    listRunningApps: async () => [],
    getPrivacySelfAudit: () => ({
      userDataPath: '',
      files: [],
      totalBytes: 0,
      outboundActivityEndpoints: 0,
      updateCheckNote: '',
    }),
    getChangelogEntries: () => [],
    getAppVersion: () => '1.2.1',
    getResourceDiagnostics: () => ({ activePollingIntervalMs: 5000, databaseSizeBytes: 0, fileSearchCacheEntries: 0, appMemoryBytes: 0 }),
    getWellnessToday: () => ({ day: '2027-01-01', breaksTaken: 0, hydrationGlasses: 0 }),
    logWellnessBreak: () => ({ day: '2027-01-01', breaksTaken: 1, hydrationGlasses: 0 }),
    logWellnessHydration: () => ({ day: '2027-01-01', breaksTaken: 0, hydrationGlasses: 1 }),
    snoozeBreak: vi.fn(),
    skipBreak: vi.fn(),
    getContributors: () => [],
    openExternalLink: vi.fn(),
    ...overrides,
  };
}

describe('IPC payload validation', () => {
  beforeEach(() => {
    handleMap.clear();
    onMap.clear();
  });

  it('sanitizes malformed settings patches before calling updateSettings', () => {
    const updateSettings = vi.fn((patch) => ({ ...DEFAULT_SETTINGS, ...patch }));
    registerIpcHandlers(makeDeps({ updateSettings }));

    const handler = handleMap.get('settings:update')!;
    handler({}, 'not-an-object');
    expect(updateSettings).toHaveBeenLastCalledWith({});

    handler({}, {
      petScale: 99,
      dataRetentionDays: 123,
      unknownKey: 'drop-me',
      muted: 'yes',
      theme: 'invalid-theme',
    });
    expect(updateSettings).toHaveBeenLastCalledWith({ petScale: 1.6 });
  });

  it('blocks disallowed external link keys and allows known keys only', () => {
    const openExternalLink = vi.fn();
    registerIpcHandlers(makeDeps({ openExternalLink }));

    const handler = handleMap.get('links:openExternal')!;
    handler({}, 'https://evil.example');
    handler({}, '__proto__');
    handler({}, 'toString');
    handler({}, null);
    expect(openExternalLink).not.toHaveBeenCalled();

    handler({}, 'discord');
    expect(openExternalLink).toHaveBeenCalledTimes(1);
    expect(openExternalLink).toHaveBeenCalledWith('discord');
  });

  it('passes invalid rule arrays cleanly to saveRules and returns errors', () => {
    const saveRules = vi.fn((raw) => {
      if (!Array.isArray(raw)) return { ok: false, errors: ['Rules must be an array'] };
      return { ok: true, rules: [] };
    });
    registerIpcHandlers(makeDeps({ saveRules }));

    const handler = handleMap.get('rules:save')!;
    expect(handler({}, { id: 'bad' })).toEqual({ ok: false, errors: ['Rules must be an array'] });
    expect(handler({}, 'eval(1)')).toEqual({ ok: false, errors: ['Rules must be an array'] });
  });

  it('rejects invalid display IDs, media commands, and oversized scratchpad payloads', () => {
    const controlMedia = vi.fn(async () => undefined);
    const saveScratchpad = vi.fn();
    registerIpcHandlers(makeDeps({ controlMedia, saveScratchpad }));

    expect(() => handleMap.get('pet:resetPosition')!({}, 'bad display id')).toThrow();
    expect(() => handleMap.get('scratchpad:save')!({}, 'x'.repeat(100_001))).toThrow();
    expect(() => handleMap.get('scratchpad:save')!({}, 42)).toThrow();
    expect(saveScratchpad).not.toHaveBeenCalled();

    handleMap.get('media:control')!({}, 'deleteAll');
    handleMap.get('media:control')!({}, 123);
    expect(controlMedia).not.toHaveBeenCalled();

    handleMap.get('media:control')!({}, 'playPause');
    expect(controlMedia).toHaveBeenCalledWith('playPause');
  });

  it('ignores non-boolean mouse event flags and non-finite pet coordinates', () => {
    const setIgnoreMouseEvents = vi.fn();
    const movePetBy = vi.fn();
    registerIpcHandlers(makeDeps({ setIgnoreMouseEvents, movePetBy }));

    onMap.get('pet:setIgnoreMouseEvents')!({}, 'true');
    expect(setIgnoreMouseEvents).not.toHaveBeenCalled();
    onMap.get('pet:setIgnoreMouseEvents')!({}, true);
    expect(setIgnoreMouseEvents).toHaveBeenCalledWith(true);

    onMap.get('pet:moveBy')!({}, { dx: Number.NaN, dy: 10 });
    onMap.get('pet:moveBy')!({}, null);
    expect(movePetBy).not.toHaveBeenCalled();
    onMap.get('pet:moveBy')!({}, { dx: 12, dy: -4 });
    expect(movePetBy).toHaveBeenCalledWith(12, -4);
  });

  it('normalizes summary:getRecent days and exposes summary:getInsights', () => {
    const getRecentSummary = vi.fn(() => []);
    const getActivityInsights = vi.fn(() => ({
      heatmap30: [],
      heatmap90: [],
      weeklyComparison: {
        thisWeek: { focusSeconds: 100, completedSessions: 1, breaksTaken: 1 },
        lastWeek: { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 },
      },
      streaks: { currentStreak: 1, longestStreak: 1, totalActiveDays: 1 },
    }));
    registerIpcHandlers(makeDeps({ getRecentSummary, getActivityInsights }));

    handleMap.get('summary:getRecent')!({}, 'invalid');
    expect(getRecentSummary).toHaveBeenLastCalledWith(7);
    handleMap.get('summary:getRecent')!({}, 90);
    expect(getRecentSummary).toHaveBeenLastCalledWith(90);

    const insights = handleMap.get('summary:getInsights')!({});
    expect(getActivityInsights).toHaveBeenCalledTimes(1);
    expect(insights).toMatchObject({ streaks: { currentStreak: 1 } });
  });
});
