import { contextBridge, ipcRenderer } from 'electron';
import {
  ActivityInsights,
  AppSettings,
  CategoryOverrides,
  ChangelogEntry,
  ChimeEvent,
  Contributor,
  DailySummaryEntry,
  DisplayOption,
  DeskSproutAPI,
  ExclusionPresetGroup,
  ExternalLinkKey,
  FileSearchResult,
  HotkeyStatus,
  MediaCommand,
  MediaState,
  PetState,
  PomodoroState,
  PrivacyLiveState,
  PrivacySelfAudit,
  ReactionRule,
  ResourceDiagnostics,
  ThemeId,
  TodoItem,
  TodoPriority,
  TodoRecurrence,
  TodoSnooze,
  UncategorizedCountEntry,
  UpdaterState,
  WellnessDailyStats,
} from '../shared/types';

const api: DeskSproutAPI = {
  pet: {
    setIgnoreMouseEvents: (ignore: boolean) => {
      ipcRenderer.send('pet:setIgnoreMouseEvents', ignore);
    },
    setDragging: (dragging: boolean) => {
      ipcRenderer.send('pet:setDragging', dragging);
    },
    moveBy: (dx: number, dy: number) => {
      ipcRenderer.send('pet:moveBy', { dx, dy });
    },
    resetPosition: (displayId: string) => ipcRenderer.invoke('pet:resetPosition', displayId) as Promise<void>,
    savePosition: (x: number, y: number) => {
      return ipcRenderer.invoke('pet:savePosition', { x, y });
    },
    getState: () => {
      return ipcRenderer.invoke('pet:getState') as Promise<PetState>;
    },
    onStateChange: (cb: (state: PetState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: PetState) => {
        cb(state);
      };
      ipcRenderer.on('pet:stateChanged', listener);
      return () => {
        ipcRenderer.removeListener('pet:stateChanged', listener);
      };
    },
    setConsent: (accepted: boolean) => {
      return ipcRenderer.invoke('pet:setConsent', accepted) as Promise<PetState>;
    },
    show: () => ipcRenderer.invoke('pet:show') as Promise<void>,
    hide: () => ipcRenderer.invoke('pet:hide') as Promise<void>,
    importCustomPet: (mode: 'file' | 'folder') =>
      ipcRenderer.invoke('pet:importCustomPet', mode) as Promise<{
        ok: boolean;
        dataUrl?: string;
        dataUrls?: Partial<Record<import('../shared/types').AnimationState, string>>;
        error?: string;
      }>,
    clearCustomPet: () => ipcRenderer.invoke('pet:clearCustomPet') as Promise<void>,
    triggerWalkPreview: () => ipcRenderer.invoke('pet:triggerWalkPreview') as Promise<void>,
    showContextMenu: () => {
      ipcRenderer.send('pet:showContextMenu');
    },
    onOpenQuickTodo: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('pet:openQuickTodo', listener);
      return () => {
        ipcRenderer.removeListener('pet:openQuickTodo', listener);
      };
    },
    onChime: (cb: (event: ChimeEvent) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, chime: ChimeEvent) => {
        cb(chime);
      };
      ipcRenderer.on('pet:chime', listener);
      return () => {
        ipcRenderer.removeListener('pet:chime', listener);
      };
    },
  },
  todos: {
    list: () => ipcRenderer.invoke('todos:list') as Promise<TodoItem[]>,
    add: (
      text: string,
      dueAt: number | null,
      recurrence: TodoRecurrence,
      priority: TodoPriority,
      tag?: string,
      parentId?: number | null
    ) =>
      ipcRenderer.invoke('todos:add', { text, dueAt, recurrence, priority, tag, parentId }) as Promise<TodoItem>,
    toggle: (id: number) => ipcRenderer.invoke('todos:toggle', id) as Promise<TodoItem | null>,
    remove: (id: number) => ipcRenderer.invoke('todos:remove', id) as Promise<boolean>,
    update: (
      id: number,
      text: string,
      dueAt: number | null,
      recurrence: TodoRecurrence,
      priority: TodoPriority,
      tag?: string
    ) =>
      ipcRenderer.invoke('todos:update', { id, text, dueAt, recurrence, priority, tag }) as Promise<TodoItem | null>,
    snooze: (id: number, duration: TodoSnooze) =>
      ipcRenderer.invoke('todos:snooze', { id, duration }) as Promise<boolean>,
    clearCompleted: () => ipcRenderer.invoke('todos:clearCompleted') as Promise<number>,
    reorder: (orderedIds: number[]) => ipcRenderer.invoke('todos:reorder', orderedIds) as Promise<void>,
    getStreak: () => ipcRenderer.invoke('todos:getStreak') as Promise<number>,
  },
  island: {
    setIgnoreMouseEvents: (ignore: boolean) => {
      ipcRenderer.send('island:setIgnoreMouseEvents', ignore);
    },
    setExpanded: (expanded: boolean) => {
      ipcRenderer.send('island:setExpanded', expanded);
    },
    onRequestCollapse: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('island:requestCollapse', listener);
      return () => {
        ipcRenderer.removeListener('island:requestCollapse', listener);
      };
    },
  },
  scratchpad: {
    get: () => ipcRenderer.invoke('scratchpad:get') as Promise<string>,
    save: (markdown: string) => ipcRenderer.invoke('scratchpad:save', markdown) as Promise<void>,
  },
  pomodoro: {
    getState: () => ipcRenderer.invoke('pomodoro:getState') as Promise<PomodoroState>,
    onStateChange: (cb: (state: PomodoroState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: PomodoroState) => cb(state);
      ipcRenderer.on('pomodoro:stateChanged', listener);
      return () => {
        ipcRenderer.removeListener('pomodoro:stateChanged', listener);
      };
    },
    startPause: () => ipcRenderer.invoke('pomodoro:startPause') as Promise<PomodoroState>,
    reset: (mode?: 'focus' | 'break' | 'longBreak') =>
      ipcRenderer.invoke('pomodoro:reset', mode) as Promise<PomodoroState>,
  },
  rules: {
    list: () => ipcRenderer.invoke('rules:list') as Promise<ReactionRule[]>,
    save: (rules: ReactionRule[]) =>
      ipcRenderer.invoke('rules:save', rules) as Promise<{
        ok: boolean;
        errors?: string[];
        rules?: ReactionRule[];
      }>,
    preview: (rule: ReactionRule) => ipcRenderer.invoke('rules:preview', rule) as Promise<boolean>,
    exportJson: () =>
      ipcRenderer.invoke('rules:exportJson') as Promise<{ ok: boolean; path?: string; error?: string }>,
    importJson: () =>
      ipcRenderer.invoke('rules:importJson') as Promise<{
        ok: boolean;
        rules?: ReactionRule[];
        errors?: string[];
        canceled?: boolean;
      }>,
  },
  data: {
    exportJson: () =>
      ipcRenderer.invoke('data:exportJson') as Promise<{ ok: boolean; path?: string }>,
    exportCsv: () =>
      ipcRenderer.invoke('data:exportCsv') as Promise<{ ok: boolean; path?: string }>,
    exportProfile: () =>
      ipcRenderer.invoke('data:exportProfile') as Promise<{ ok: boolean; path?: string; error?: string }>,
    importProfile: () =>
      ipcRenderer.invoke('data:importProfile') as Promise<{
        ok: boolean;
        error?: string;
        canceled?: boolean;
        counts?: { rules: number; todos: number };
      }>,
    clearHistory: () => ipcRenderer.invoke('data:clearHistory') as Promise<boolean>,
    clearHistoryOnly: () => ipcRenderer.invoke('data:clearHistoryOnly') as Promise<boolean>,
    clearPomodoroLogs: () => ipcRenderer.invoke('data:clearPomodoroLogs') as Promise<boolean>,
    resetCooldowns: () => ipcRenderer.invoke('data:resetCooldowns') as Promise<boolean>,
    resetSettings: (keepTodos: boolean) =>
      ipcRenderer.invoke('data:resetSettings', keepTodos) as Promise<AppSettings>,
  },
  appearancePack: {
    export: () => ipcRenderer.invoke('appearancePack:export') as Promise<{ ok: boolean; path?: string; error?: string }>,
    import: () => ipcRenderer.invoke('appearancePack:import') as Promise<{ ok: boolean; error?: string }>,
  },
  theme: {
    getEffective: () => ipcRenderer.invoke('theme:getEffective') as Promise<Exclude<ThemeId, 'system'>>,
    onChanged: (
      cb: (payload: {
        theme: ThemeId;
        effectiveTheme: Exclude<ThemeId, 'system'>;
        customAccentColor: string | null;
        glassyUi: boolean;
      }) => void
    ) => {
      const listener = (
        _event: Electron.IpcRendererEvent,
        payload: {
          theme: ThemeId;
          effectiveTheme: Exclude<ThemeId, 'system'>;
          customAccentColor: string | null;
          glassyUi: boolean;
        }
      ) => cb(payload);
      ipcRenderer.on('theme:changed', listener);
      return () => {
        ipcRenderer.removeListener('theme:changed', listener);
      };
    },
  },
  search: {
    query: (term: string) => ipcRenderer.invoke('search:query', term) as Promise<FileSearchResult[]>,
    getRecentFiles: () => ipcRenderer.invoke('search:getRecentFiles') as Promise<FileSearchResult[]>,
    openFile: (filePath: string) => ipcRenderer.invoke('search:openFile', filePath) as Promise<boolean>,
    revealFile: (filePath: string) => ipcRenderer.invoke('search:revealFile', filePath) as Promise<boolean>,
    pickFolder: () => ipcRenderer.invoke('search:pickFolder') as Promise<string | null>,
    getDefaultFolders: () => ipcRenderer.invoke('search:getDefaultFolders') as Promise<string[]>,
  },
  media: {
    getState: () => ipcRenderer.invoke('media:getState') as Promise<MediaState>,
    onStateChange: (cb: (state: MediaState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: MediaState) => {
        cb(state);
      };
      ipcRenderer.on('media:stateChanged', listener);
      return () => {
        ipcRenderer.removeListener('media:stateChanged', listener);
      };
    },
    control: (command: MediaCommand) => ipcRenderer.invoke('media:control', command) as Promise<void>,
  },
  updater: {
    getState: () => ipcRenderer.invoke('updater:getState') as Promise<UpdaterState>,
    onStateChange: (cb: (state: UpdaterState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: UpdaterState) => {
        cb(state);
      };
      ipcRenderer.on('updater:stateChanged', listener);
      return () => {
        ipcRenderer.removeListener('updater:stateChanged', listener);
      };
    },
    checkNow: () => ipcRenderer.invoke('updater:checkNow') as Promise<UpdaterState>,
    installNow: () => ipcRenderer.invoke('updater:installNow') as Promise<void>,
  },
  settings: {
    get: () => {
      return ipcRenderer.invoke('settings:get') as Promise<AppSettings>;
    },
    getDisplays: () => ipcRenderer.invoke('settings:getDisplays') as Promise<DisplayOption[]>,
    onDisplaysChanged: (cb: (displays: DisplayOption[]) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, displays: DisplayOption[]) => cb(displays);
      ipcRenderer.on('displays:changed', listener);
      return () => ipcRenderer.removeListener('displays:changed', listener);
    },
    update: (patch: Partial<AppSettings>) => {
      return ipcRenderer.invoke('settings:update', patch) as Promise<AppSettings>;
    },
    onChanged: (cb: (settings: AppSettings) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, settings: AppSettings) => {
        cb(settings);
      };
      ipcRenderer.on('settings:changed', listener);
      return () => {
        ipcRenderer.removeListener('settings:changed', listener);
      };
    },
    open: () => {
      return ipcRenderer.invoke('settings:open') as Promise<void>;
    },
  },
  hotkeys: {
    getStatus: () => ipcRenderer.invoke('hotkeys:getStatus') as Promise<HotkeyStatus>,
    onStatusChanged: (cb: (status: HotkeyStatus) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: HotkeyStatus) => cb(status);
      ipcRenderer.on('hotkeys:statusChanged', listener);
      return () => {
        ipcRenderer.removeListener('hotkeys:statusChanged', listener);
      };
    },
  },
  tracking: {
    togglePause: () => {
      return ipcRenderer.invoke('tracking:togglePause') as Promise<boolean>;
    },
  },
  summary: {
    getRecent: (days?: number) => {
      return ipcRenderer.invoke('summary:getRecent', days) as Promise<DailySummaryEntry[]>;
    },
    getInsights: () => {
      return ipcRenderer.invoke('summary:getInsights') as Promise<ActivityInsights>;
    },
  },
  categories: {
    getOverrides: () => ipcRenderer.invoke('categories:getOverrides') as Promise<CategoryOverrides>,
    saveOverrides: (overrides: CategoryOverrides) =>
      ipcRenderer.invoke('categories:saveOverrides', overrides) as Promise<CategoryOverrides>,
    getQuickClassify: (limit?: number) =>
      ipcRenderer.invoke('categories:getQuickClassify', limit) as Promise<UncategorizedCountEntry[]>,
    dismissUncategorized: (processName: string) =>
      ipcRenderer.invoke('categories:dismissUncategorized', processName) as Promise<boolean>,
  },
  exclusions: {
    getDefaults: () => {
      return ipcRenderer.invoke('exclusions:getDefaults') as Promise<string[]>;
    },
    getPresets: () => {
      return ipcRenderer.invoke('exclusions:getPresets') as Promise<ExclusionPresetGroup[]>;
    },
  },
  privacy: {
    getStatus: () => ipcRenderer.invoke('privacy:getStatus') as Promise<PrivacyLiveState>,
    onStatusChanged: (cb: (status: PrivacyLiveState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, status: PrivacyLiveState) => cb(status);
      ipcRenderer.on('privacy:statusChanged', listener);
      return () => {
        ipcRenderer.removeListener('privacy:statusChanged', listener);
      };
    },
    listRunningApps: () => ipcRenderer.invoke('privacy:listRunningApps') as Promise<string[]>,
    getSelfAudit: () => ipcRenderer.invoke('privacy:getSelfAudit') as Promise<PrivacySelfAudit>,
  },
  changelog: {
    getEntries: () => ipcRenderer.invoke('changelog:getEntries') as Promise<ChangelogEntry[]>,
    getCurrentVersion: () => ipcRenderer.invoke('changelog:getCurrentVersion') as Promise<string>,
  },
  contributors: {
    get: () => {
      return ipcRenderer.invoke('contributors:get') as Promise<Contributor[]>;
    },
  },
  diagnostics: {
    getResources: () => ipcRenderer.invoke('diagnostics:getResources') as Promise<ResourceDiagnostics>,
  },
  wellness: {
    getToday: () => ipcRenderer.invoke('wellness:getToday') as Promise<WellnessDailyStats>,
    logBreak: () => ipcRenderer.invoke('wellness:logBreak') as Promise<WellnessDailyStats>,
    logHydration: () => ipcRenderer.invoke('wellness:logHydration') as Promise<WellnessDailyStats>,
    snoozeBreak: (ruleId: string | null) => ipcRenderer.invoke('wellness:snoozeBreak', ruleId) as Promise<void>,
    skipBreak: () => ipcRenderer.invoke('wellness:skipBreak') as Promise<void>,
    onStatsChanged: (cb: (stats: WellnessDailyStats) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, stats: WellnessDailyStats) => {
        cb(stats);
      };
      ipcRenderer.on('wellness:statsChanged', listener);
      return () => {
        ipcRenderer.removeListener('wellness:statsChanged', listener);
      };
    },
  },
  links: {
    openExternal: (key: ExternalLinkKey) => {
      return ipcRenderer.invoke('links:openExternal', key) as Promise<void>;
    },
  },
};

contextBridge.exposeInMainWorld('deskSprout', api);
