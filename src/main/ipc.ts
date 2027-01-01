import { ipcMain } from 'electron';
import {
  ActivityInsights,
  AnimationState,
  AppSettings,
  CategoryOverrides,
  ChangelogEntry,
  COMMUNITY_LINKS,
  Contributor,
  DailySummaryEntry,
  DisplayOption,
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
import { sanitizeSettingsPatch } from '../shared/validation';

export interface IpcHandlersDeps {
  getSettings: () => AppSettings;
  getDisplays: () => DisplayOption[];
  updateSettings: (patch: Partial<AppSettings>) => AppSettings;
  getPetState: () => PetState;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  setPetDragging: (dragging: boolean) => void;
  movePetBy: (dx: number, dy: number) => void;
  savePetPosition: (x: number, y: number) => void;
  resetPetPosition: (displayId: string) => void;
  setConsent: (accepted: boolean) => PetState;
  showPet: () => void;
  hidePet: () => void;
  importCustomPet: (mode: 'file' | 'folder') => Promise<{
    ok: boolean;
    dataUrl?: string;
    dataUrls?: Partial<Record<AnimationState, string>>;
    error?: string;
  }>;
  clearCustomPet: () => void;
  triggerWalkPreview: () => void;
  showPetContextMenu: () => void;
  getHotkeyStatus: () => HotkeyStatus;
  listTodos: () => TodoItem[];
  addTodo: (
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string,
    parentId?: number | null
  ) => TodoItem;
  toggleTodo: (id: number) => TodoItem | null;
  deleteTodo: (id: number) => boolean;
  updateTodo: (
    id: number,
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string
  ) => TodoItem | null;
  snoozeTodo: (id: number, duration: TodoSnooze) => boolean;
  clearCompletedTodos: () => number;
  reorderTodos: (orderedIds: number[]) => void;
  getTodoStreak: () => number;
  setIslandIgnoreMouseEvents: (ignore: boolean) => void;
  setIslandExpanded: (expanded: boolean) => void;
  searchFiles: (term: string) => Promise<FileSearchResult[]>;
  getRecentFiles: () => Promise<FileSearchResult[]>;
  getScratchpad: () => string;
  saveScratchpad: (markdown: string) => void;
  openFile: (filePath: string) => Promise<boolean>;
  revealFile: (filePath: string) => boolean;
  pickSearchFolder: () => Promise<string | null>;
  getDefaultSearchFolders: () => string[];
  getPomodoroState: () => PomodoroState;
  startPausePomodoro: () => PomodoroState;
  resetPomodoro: (mode?: 'focus' | 'break' | 'longBreak') => PomodoroState;
  listRules: () => ReactionRule[];
  saveRules: (rules: unknown) => { ok: boolean; errors?: string[]; rules?: ReactionRule[] };
  previewRule: (rule: unknown) => boolean;
  exportRulesJson: () => Promise<{ ok: boolean; path?: string; error?: string }>;
  importRulesJson: () => Promise<{ ok: boolean; rules?: ReactionRule[]; errors?: string[]; canceled?: boolean }>;
  exportDataJson: () => Promise<{ ok: boolean; path?: string }>;
  exportDataCsv: () => Promise<{ ok: boolean; path?: string }>;
  exportProfile: () => Promise<{ ok: boolean; path?: string; error?: string }>;
  importProfile: () => Promise<{ ok: boolean; error?: string; canceled?: boolean; counts?: { rules: number; todos: number } }>;
  clearHistory: () => boolean;
  clearHistoryOnly: () => boolean;
  clearPomodoroLogs: () => boolean;
  resetCooldowns: () => boolean;
  resetSettings: (keepTodos: boolean) => AppSettings;
  exportAppearancePack: () => Promise<{ ok: boolean; path?: string; error?: string }>;
  importAppearancePack: () => Promise<{ ok: boolean; error?: string }>;
  getEffectiveTheme: () => Exclude<ThemeId, 'system'>;
  getMediaState: () => MediaState;
  controlMedia: (command: MediaCommand) => Promise<void>;
  getUpdaterState: () => UpdaterState;
  checkUpdatesNow: () => Promise<UpdaterState>;
  installUpdateNow: () => void;
  openSettings: () => void;
  togglePause: () => boolean;
  getRecentSummary: (days: number) => DailySummaryEntry[];
  getActivityInsights: () => ActivityInsights;
  getCategoryOverrides: () => CategoryOverrides;
  saveCategoryOverrides: (overrides: unknown) => CategoryOverrides;
  getQuickClassify: (limit: number) => UncategorizedCountEntry[];
  dismissUncategorized: (processName: string) => boolean;
  getDefaultExclusions: () => string[];
  getExclusionPresets: () => ExclusionPresetGroup[];
  getPrivacyStatus: () => PrivacyLiveState;
  listRunningApps: () => Promise<string[]>;
  getPrivacySelfAudit: () => PrivacySelfAudit;
  getChangelogEntries: () => ChangelogEntry[];
  getAppVersion: () => string;
  getResourceDiagnostics: () => ResourceDiagnostics;
  getWellnessToday: () => WellnessDailyStats;
  logWellnessBreak: () => WellnessDailyStats;
  logWellnessHydration: () => WellnessDailyStats;
  snoozeBreak: (ruleId: string | null) => void;
  skipBreak: () => void;
  getContributors: () => Contributor[];
  openExternalLink: (key: ExternalLinkKey) => void;
}

const VALID_MEDIA_COMMANDS = new Set<string>(['playPause', 'next', 'previous']);

export function registerIpcHandlers(deps: IpcHandlersDeps): void {
  ipcMain.on('pet:setIgnoreMouseEvents', (_event, ignore: unknown) => {
    if (typeof ignore === 'boolean') {
      deps.setIgnoreMouseEvents(ignore);
    }
  });

  ipcMain.on('pet:setDragging', (_event, dragging: unknown) => {
    if (typeof dragging === 'boolean') {
      deps.setPetDragging(dragging);
    }
  });

  ipcMain.on('pet:moveBy', (_event, payload: unknown) => {
    if (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as { dx?: unknown }).dx === 'number' &&
      typeof (payload as { dy?: unknown }).dy === 'number'
    ) {
      const { dx, dy } = payload as { dx: number; dy: number };
      if (Number.isFinite(dx) && Number.isFinite(dy)) {
        deps.movePetBy(dx, dy);
      }
    }
  });

  ipcMain.handle('pet:savePosition', (_event, payload: unknown) => {
    if (
      typeof payload === 'object' &&
      payload !== null &&
      typeof (payload as { x?: unknown }).x === 'number' &&
      typeof (payload as { y?: unknown }).y === 'number'
    ) {
      const { x, y } = payload as { x: number; y: number };
      if (Number.isFinite(x) && Number.isFinite(y)) {
        deps.savePetPosition(x, y);
      }
    }
  });

  ipcMain.handle('pet:resetPosition', (_event, displayId: unknown) => {
    if (
      typeof displayId !== 'string' ||
      (displayId !== 'primary' && !/^-?\d+$/.test(displayId))
    ) {
      throw new Error('A valid display ID is required to reset pet position.');
    }
    deps.resetPetPosition(displayId);
  });

  ipcMain.handle('pet:getState', () => deps.getPetState());

  ipcMain.handle('pet:setConsent', (_event, accepted: unknown) => {
    return deps.setConsent(accepted === true);
  });

  ipcMain.handle('pet:show', () => {
    deps.showPet();
  });

  ipcMain.handle('pet:hide', () => {
    deps.hidePet();
  });

  ipcMain.handle('pet:importCustomPet', (_event, mode: unknown) => {
    return deps.importCustomPet(mode === 'folder' ? 'folder' : 'file');
  });

  ipcMain.handle('pet:clearCustomPet', () => {
    deps.clearCustomPet();
  });

  ipcMain.handle('pet:triggerWalkPreview', () => {
    deps.triggerWalkPreview();
  });

  ipcMain.on('pet:showContextMenu', () => {
    deps.showPetContextMenu();
  });

  ipcMain.handle('hotkeys:getStatus', () => deps.getHotkeyStatus());

  ipcMain.handle('todos:list', () => deps.listTodos());

  ipcMain.handle('todos:add', (_event, payload: unknown) => {
    if (typeof payload !== 'object' || payload === null) {
      return {
        id: 0,
        text: '',
        dueAt: null,
        done: false,
        remindedAt: null,
        createdAt: Date.now(),
        completedAt: null,
        recurrence: 'none',
        priority: 'normal',
        tag: '',
        parentId: null,
        sortOrder: 0,
      };
    }
    const text = typeof (payload as { text?: unknown }).text === 'string'
      ? (payload as { text: string }).text
      : '';
    const dueAtRaw = (payload as { dueAt?: unknown }).dueAt;
    const dueAt = typeof dueAtRaw === 'number' && Number.isFinite(dueAtRaw) ? dueAtRaw : null;
    const recurrenceRaw = (payload as { recurrence?: unknown }).recurrence;
    const recurrence: TodoRecurrence =
      recurrenceRaw === 'daily' || recurrenceRaw === 'weekdays' || recurrenceRaw === 'weekly'
        ? recurrenceRaw
        : 'none';
    const priority: TodoPriority = (payload as { priority?: unknown }).priority === 'high' ? 'high' : 'normal';
    const tag = typeof (payload as { tag?: unknown }).tag === 'string'
      ? (payload as { tag: string }).tag
      : '';
    const parentIdRaw = (payload as { parentId?: unknown }).parentId;
    const parentId = typeof parentIdRaw === 'number' && Number.isFinite(parentIdRaw) ? parentIdRaw : null;
    return deps.addTodo(text, dueAt, recurrence, priority, tag, parentId);
  });

  ipcMain.handle('todos:toggle', (_event, id: unknown) => {
    if (typeof id !== 'number' || !Number.isFinite(id)) return null;
    return deps.toggleTodo(id);
  });

  ipcMain.handle('todos:remove', (_event, id: unknown) => {
    if (typeof id !== 'number' || !Number.isFinite(id)) return false;
    return deps.deleteTodo(id);
  });

  ipcMain.handle('todos:update', (_event, payload: unknown) => {
    if (typeof payload !== 'object' || payload === null) return null;
    const data = payload as {
      id?: unknown;
      text?: unknown;
      dueAt?: unknown;
      recurrence?: unknown;
      priority?: unknown;
      tag?: unknown;
    };
    if (typeof data.id !== 'number' || !Number.isFinite(data.id) || typeof data.text !== 'string') return null;
    const dueAt = typeof data.dueAt === 'number' && Number.isFinite(data.dueAt) ? data.dueAt : null;
    const recurrence: TodoRecurrence =
      data.recurrence === 'daily' || data.recurrence === 'weekdays' || data.recurrence === 'weekly'
        ? data.recurrence
        : 'none';
    const priority: TodoPriority = data.priority === 'high' ? 'high' : 'normal';
    const tag = typeof data.tag === 'string' ? data.tag : undefined;
    return deps.updateTodo(data.id, data.text, dueAt, recurrence, priority, tag);
  });

  ipcMain.handle('todos:snooze', (_event, payload: unknown) => {
    if (typeof payload !== 'object' || payload === null) return false;
    const data = payload as { id?: unknown; duration?: unknown };
    if (
      typeof data.id !== 'number' ||
      !Number.isFinite(data.id) ||
      (data.duration !== '10m' && data.duration !== '1h' && data.duration !== 'tomorrow')
    ) {
      return false;
    }
    return deps.snoozeTodo(data.id, data.duration);
  });

  ipcMain.handle('todos:clearCompleted', () => deps.clearCompletedTodos());

  ipcMain.handle('todos:reorder', (_event, orderedIds: unknown) => {
    if (!Array.isArray(orderedIds)) return;
    const ids = orderedIds.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    deps.reorderTodos(ids);
  });

  ipcMain.handle('todos:getStreak', () => deps.getTodoStreak());

  ipcMain.on('island:setIgnoreMouseEvents', (_event, ignore: unknown) => {
    if (typeof ignore === 'boolean') {
      deps.setIslandIgnoreMouseEvents(ignore);
    }
  });

  ipcMain.on('island:setExpanded', (_event, expanded: unknown) => {
    if (typeof expanded === 'boolean') {
      deps.setIslandExpanded(expanded);
    }
  });

  ipcMain.handle('scratchpad:get', () => deps.getScratchpad());

  ipcMain.handle('scratchpad:save', (_event, markdown: unknown) => {
    if (typeof markdown !== 'string' || markdown.length > 100_000) {
      throw new Error('Scratchpad content must be text no longer than 100,000 characters.');
    }
    deps.saveScratchpad(markdown);
  });

  ipcMain.handle('search:query', (_event, term: unknown) => {
    if (typeof term !== 'string') return [];
    return deps.searchFiles(term);
  });

  ipcMain.handle('search:getRecentFiles', () => deps.getRecentFiles());

  ipcMain.handle('search:openFile', (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !filePath) return false;
    return deps.openFile(filePath);
  });

  ipcMain.handle('search:revealFile', (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !filePath) return false;
    return deps.revealFile(filePath);
  });

  ipcMain.handle('search:pickFolder', () => deps.pickSearchFolder());

  ipcMain.handle('search:getDefaultFolders', () => deps.getDefaultSearchFolders());

  ipcMain.handle('pomodoro:getState', () => deps.getPomodoroState());
  ipcMain.handle('pomodoro:startPause', () => deps.startPausePomodoro());
  ipcMain.handle('pomodoro:reset', (_event, mode: unknown) => {
    const validMode =
      mode === 'focus' || mode === 'break' || mode === 'longBreak' ? mode : undefined;
    return deps.resetPomodoro(validMode);
  });

  ipcMain.handle('rules:list', () => deps.listRules());
  ipcMain.handle('rules:save', (_event, rules: unknown) => deps.saveRules(rules));
  ipcMain.handle('rules:preview', (_event, rule: unknown) => deps.previewRule(rule));
  ipcMain.handle('rules:exportJson', () => deps.exportRulesJson());
  ipcMain.handle('rules:importJson', () => deps.importRulesJson());

  ipcMain.handle('data:exportJson', () => deps.exportDataJson());
  ipcMain.handle('data:exportCsv', () => deps.exportDataCsv());
  ipcMain.handle('data:exportProfile', () => deps.exportProfile());
  ipcMain.handle('data:importProfile', () => deps.importProfile());
  ipcMain.handle('data:clearHistory', () => deps.clearHistory());
  ipcMain.handle('data:clearHistoryOnly', () => deps.clearHistoryOnly());
  ipcMain.handle('data:clearPomodoroLogs', () => deps.clearPomodoroLogs());
  ipcMain.handle('data:resetCooldowns', () => deps.resetCooldowns());
  ipcMain.handle('data:resetSettings', (_event, keepTodos: unknown) => {
    return deps.resetSettings(keepTodos !== false);
  });
  ipcMain.handle('appearancePack:export', () => deps.exportAppearancePack());
  ipcMain.handle('appearancePack:import', () => deps.importAppearancePack());

  ipcMain.handle('theme:getEffective', () => deps.getEffectiveTheme());

  ipcMain.handle('media:getState', () => deps.getMediaState());

  ipcMain.handle('media:control', (_event, command: unknown) => {
    if (typeof command === 'string' && VALID_MEDIA_COMMANDS.has(command)) {
      return deps.controlMedia(command as MediaCommand);
    }
    return undefined;
  });

  ipcMain.handle('updater:getState', () => deps.getUpdaterState());

  ipcMain.handle('updater:checkNow', () => deps.checkUpdatesNow());

  ipcMain.handle('updater:installNow', () => {
    deps.installUpdateNow();
  });

  ipcMain.handle('settings:get', () => deps.getSettings());
  ipcMain.handle('settings:getDisplays', () => deps.getDisplays());

  ipcMain.handle('settings:update', (_event, patch: unknown) => {
    const clean = sanitizeSettingsPatch(patch);
    return deps.updateSettings(clean);
  });

  ipcMain.handle('settings:open', () => {
    deps.openSettings();
  });

  ipcMain.handle('tracking:togglePause', () => {
    return deps.togglePause();
  });

  ipcMain.handle('summary:getRecent', (_event, days: unknown) => {
    const parsed = typeof days === 'number' && Number.isFinite(days) ? days : 7;
    return deps.getRecentSummary(parsed);
  });

  ipcMain.handle('summary:getInsights', () => deps.getActivityInsights());

  ipcMain.handle('categories:getOverrides', () => deps.getCategoryOverrides());

  ipcMain.handle('categories:saveOverrides', (_event, overrides: unknown) => {
    return deps.saveCategoryOverrides(overrides);
  });

  ipcMain.handle('categories:getQuickClassify', (_event, limit: unknown) => {
    const parsed = typeof limit === 'number' && Number.isFinite(limit) ? limit : 15;
    return deps.getQuickClassify(parsed);
  });

  ipcMain.handle('categories:dismissUncategorized', (_event, processName: unknown) => {
    if (typeof processName !== 'string') return false;
    return deps.dismissUncategorized(processName);
  });

  ipcMain.handle('exclusions:getDefaults', () => {
    return deps.getDefaultExclusions();
  });

  ipcMain.handle('exclusions:getPresets', () => deps.getExclusionPresets());

  ipcMain.handle('privacy:getStatus', () => deps.getPrivacyStatus());
  ipcMain.handle('privacy:listRunningApps', () => deps.listRunningApps());
  ipcMain.handle('privacy:getSelfAudit', () => deps.getPrivacySelfAudit());

  ipcMain.handle('changelog:getEntries', () => deps.getChangelogEntries());
  ipcMain.handle('changelog:getCurrentVersion', () => deps.getAppVersion());

  ipcMain.handle('diagnostics:getResources', () => deps.getResourceDiagnostics());

  ipcMain.handle('wellness:getToday', () => deps.getWellnessToday());
  ipcMain.handle('wellness:logBreak', () => deps.logWellnessBreak());
  ipcMain.handle('wellness:logHydration', () => deps.logWellnessHydration());
  ipcMain.handle('wellness:snoozeBreak', (_event, ruleId: unknown) => {
    deps.snoozeBreak(typeof ruleId === 'string' && ruleId.length > 0 ? ruleId : null);
  });
  ipcMain.handle('wellness:skipBreak', () => {
    deps.skipBreak();
  });

  ipcMain.handle('contributors:get', () => {
    return deps.getContributors();
  });

  ipcMain.handle('links:openExternal', (_event, key: unknown) => {
    if (typeof key === 'string' && Object.prototype.hasOwnProperty.call(COMMUNITY_LINKS, key)) {
      deps.openExternalLink(key as ExternalLinkKey);
    }
  });
}
