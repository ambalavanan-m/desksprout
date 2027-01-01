import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, Menu, app, dialog, globalShortcut, nativeTheme, powerMonitor, screen, shell } from 'electron';
import {
  ActivityCategory,
  ActivityObservation,
  ANIMATION_STATES,
  AnimationState,
  AppearancePack,
  AppSettings,
  BreakReminderKind,
  CategoryOverrides,
  ChangelogEntry,
  ChimeEvent,
  COMMUNITY_LINKS,
  Contributor,
  DisplayOption,
  ExternalLinkKey,
  FileSearchResult,
  FullProfileExport,
  HOTKEY_ACTIONS,
  HotkeyAction,
  HotkeyStatus,
  MediaCommand,
  MediaState,
  PET_IDS,
  PetId,
  PetState,
  PomodoroState,
  PrivacyAuditFile,
  PrivacyLiveState,
  PrivacySelfAudit,
  ReactionRule,
  ResourceDiagnostics,
  ThemeId,
  UpdaterState,
  WellnessDailyStats,
} from '../shared/types';
import { detectHotkeyConflicts, normalizeHotkeyAccelerator, validateAppearancePack, validateFullProfile, validateRules } from '../shared/validation';
import { translate } from '../shared/i18n';
import { sanitizeCustomPetSvg } from './customPet';
import { formatActivitySummaryCsv } from './backup';
import { ActivityDatabase } from './database';
import { LocalFileSearch, getDefaultSearchFolders } from './fileSearch';
import { registerIpcHandlers } from './ipc';
import { EMPTY_MEDIA_STATE, MediaTracker } from './mediaTracker';
import {
  getDefaultExcludedApps,
  getExclusionPresets,
  isExplicitlyCategorized,
  loadUserCategoryOverrides,
  saveUserCategoryOverrides,
} from './privacyFilter';
import { RuleEngine } from './ruleEngine';
import { SettingsStore } from './store';
import { ActivityTracker, DEFAULT_POLL_INTERVAL_MS, listRunningProcessNames } from './tracker';
import { getForegroundWindowFullscreen, stopPowerShellWorker } from './powerShellWorker';
import { AppTray, PET_MENU_LABELS, TrayState, isDndActive } from './tray';
import { AppUpdater } from './updater';
import { createIslandWindow, setIslandExpandedBounds } from './windows/islandWindow';
import {
  PET_HEIGHT,
  PET_WIDTH,
  clampPositionToDisplay,
  clampPositionToDisplays,
  createPetWindow,
  getDefaultPetPosition,
  resolveDisplay,
  snapPositionToDisplay,
} from './windows/petWindow';
import { createSettingsWindow } from './windows/settingsWindow';
import { stripWin32TitleBar } from './windows/win32Borderless';

const REACTION_BUBBLE_MS = 6000;
const STATUS_BUBBLE_MS = 3500;
const DB_FLUSH_INTERVAL_MS = 30000;
const TODO_CHECK_INTERVAL_MS = 15000;
const MAX_CUSTOM_PET_BYTES = 2 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let petWindow: BrowserWindow | null = null;
let islandWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let appTray: AppTray | null = null;
let tracker: ActivityTracker | null = null;
let mediaTracker: MediaTracker | null = null;
let fileSearch: LocalFileSearch | null = null;
let recentFiles: FileSearchResult[] = [];
let appUpdater: AppUpdater | null = null;
let ruleEngine: RuleEngine | null = null;
let activityDb: ActivityDatabase | null = null;
let store: SettingsStore;
let categoryOverrides: CategoryOverrides = {};
let onBatteryPower = false;

let petVisible = true;
let petDragging = false;
let hiddenByFullscreen = false;
let walkPhase: PetState['walkPhase'] = 'none';
let activeTodoReminderId: number | null = null;
let activeBreakKind: BreakReminderKind | null = null;
let activeBreakRuleId: string | null = null;
let walkTimer: NodeJS.Timeout | null = null;
let walkInterval: NodeJS.Timeout | null = null;
let todoCheckTimer: NodeJS.Timeout | null = null;
let fullscreenPollTimer: NodeJS.Timeout | null = null;
let roamingTimer: NodeJS.Timeout | null = null;
let fullscreenPollPending = false;
let roamingDirection = 1;
let roamingLastTick = 0;
let pomodoroTimer: NodeJS.Timeout | null = null;
let customPetDataUrls: Partial<Record<AnimationState, string>> = {};
let customPetDataUrl: string | null = null;
const fileIconCache = new Map<string, string>();
let hotkeyStatus: HotkeyStatus = { enabled: true, errors: {} };
let islandExpandedState = false;
let pomodoroState: PomodoroState = {
  mode: 'focus',
  running: false,
  remainingSeconds: 25 * 60,
  totalSeconds: 25 * 60,
  completedSessionsToday: 0,
};

let currentAnimation: PetState['animation'] = 'idle';
let currentBubbleText: string | null = null;
let lastCategory: ActivityCategory | null = null;
let lastObservationAt: number | null = null;
let briefExpressionTimer: NodeJS.Timeout | null = null;
let bubbleTimer: NodeJS.Timeout | null = null;
let dbFlushTimer: NodeJS.Timeout | null = null;
let dndExpiryTimer: NodeJS.Timeout | null = null;

function getUserCategoriesPath(): string {
  return path.join(app.getPath('userData'), 'categories.json');
}

function getCustomPetMetaPath(): string {
  return path.join(app.getPath('userData'), 'custom-pet.json');
}

function loadCustomPetFromDisk(): Partial<Record<AnimationState, string>> {
  try {
    const metaPath = getCustomPetMetaPath();
    if (!fs.existsSync(metaPath)) return {};
    const parsed = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as { dataUrl?: unknown; dataUrls?: unknown };
    const source = parsed.dataUrls && typeof parsed.dataUrls === 'object'
      ? parsed.dataUrls as Record<string, unknown>
      : { idle: parsed.dataUrl };
    const dataUrls: Partial<Record<AnimationState, string>> = {};
    for (const state of Object.keys(source)) {
      if (!ANIMATION_STATES.includes(state as AnimationState)) continue;
      const dataUrl = normalizeCustomPetDataUrl(source[state]);
      if (dataUrl) dataUrls[state as AnimationState] = dataUrl;
    }
    if (!dataUrls.idle) {
      fs.unlinkSync(metaPath);
      return {};
    }
    if (JSON.stringify(dataUrls) !== JSON.stringify(source)) saveCustomPetToDisk(dataUrls);
    return dataUrls;
  } catch {
    return {};
  }
}

function saveCustomPetToDisk(dataUrls: Partial<Record<AnimationState, string>> | null): void {
  const metaPath = getCustomPetMetaPath();
  if (!dataUrls) {
    if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
    return;
  }
  fs.mkdirSync(path.dirname(metaPath), { recursive: true });
  fs.writeFileSync(metaPath, JSON.stringify({ dataUrls }), 'utf-8');
}

function normalizeCustomPetDataUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^data:image\/(svg\+xml|png);base64,([A-Za-z0-9+/]*={0,2})$/i.exec(value);
  if (!match || match[2].length % 4 !== 0) return null;

  const buffer = Buffer.from(match[2], 'base64');
  if (
    buffer.length === 0 ||
    buffer.length > MAX_CUSTOM_PET_BYTES ||
    buffer.toString('base64') !== match[2]
  ) return null;
  if (match[1].toLowerCase() === 'png') {
    if (buffer.length < PNG_SIGNATURE.length || !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
      return null;
    }
    return `data:image/png;base64,${buffer.toString('base64')}`;
  }

  const source = buffer.toString('utf8');
  if (!Buffer.from(source, 'utf8').equals(buffer)) return null;
  const result = sanitizeCustomPetSvg(source);
  return result.ok
    ? `data:image/svg+xml;base64,${Buffer.from(result.svg, 'utf8').toString('base64')}`
    : null;
}

let privacyLiveState: PrivacyLiveState = 'off';

function computeBasePrivacyState(settings: AppSettings): PrivacyLiveState {
  if (!settings.trackingConsent) return 'off';
  if (settings.trackingPaused) return 'paused';
  return 'active';
}

function setPrivacyLiveState(next: PrivacyLiveState): void {
  if (privacyLiveState === next) return;
  privacyLiveState = next;
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('privacy:statusChanged', next);
  }
}

function loadChangelog(): ChangelogEntry[] {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'data', 'changelog.json'),
    path.resolve(__dirname, '../../data/changelog.json'),
    path.resolve(process.cwd(), 'data/changelog.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!filePath || !fs.existsSync(filePath)) continue;
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(parsed)) continue;
      return parsed.filter(
        (item): item is ChangelogEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { version?: unknown }).version === 'string' &&
          typeof (item as { date?: unknown }).date === 'string' &&
          Array.isArray((item as { highlights?: unknown }).highlights)
      );
    } catch {
      // Try next candidate.
    }
  }
  return [];
}

function getDirectorySizeBytes(dirPath: string): number {
  let total = 0;
  try {
    if (!fs.existsSync(dirPath)) return 0;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const full = path.join(dirPath, entry.name);
      if (entry.isFile()) {
        total += fs.statSync(full).size;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

function buildPrivacySelfAudit(): PrivacySelfAudit {
  const userDataPath = app.getPath('userData');
  const candidates = [
    { name: 'settings.json', filePath: path.join(userDataPath, 'settings.json'), isDir: false },
    { name: 'desksprout.db', filePath: path.join(userDataPath, 'desksprout.db'), isDir: false },
    { name: 'categories.json', filePath: path.join(userDataPath, 'categories.json'), isDir: false },
    { name: 'custom-rules.json', filePath: path.join(userDataPath, 'custom-rules.json'), isDir: false },
    { name: 'backups/', filePath: path.join(userDataPath, 'backups'), isDir: true },
  ];
  const files: PrivacyAuditFile[] = candidates.map((item) => {
    const exists = fs.existsSync(item.filePath);
    const sizeBytes = exists
      ? item.isDir
        ? getDirectorySizeBytes(item.filePath)
        : fs.statSync(item.filePath).size
      : 0;
    return { name: item.name, path: item.filePath, exists, sizeBytes };
  });
  return {
    userDataPath,
    files,
    totalBytes: files.reduce((sum, f) => sum + f.sizeBytes, 0),
    outboundActivityEndpoints: 0,
    updateCheckNote: 'Optional version-only GitHub Releases check (toggleable in General).',
  };
}

function loadContributors(): Contributor[] {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'data', 'contributors.json'),
    path.resolve(__dirname, '../../data/contributors.json'),
    path.resolve(process.cwd(), 'data/contributors.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!filePath || !fs.existsSync(filePath)) continue;
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(parsed)) continue;
      return parsed.filter(
        (item): item is Contributor =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { name?: unknown }).name === 'string' &&
          typeof (item as { role?: unknown }).role === 'string'
      );
    } catch {
      // Try next candidate.
    }
  }
  return [];
}

function getEffectiveTheme(): Exclude<ThemeId, 'system'> {
  const configured = store.get().theme;
  if (configured === 'system') {
    return nativeTheme.shouldUseDarkColors ? 'emerald-dark' : 'daylight-light';
  }
  return configured;
}

function broadcastTheme(): void {
  const s = store.get();
  const payload = {
    theme: s.theme,
    effectiveTheme: getEffectiveTheme(),
    customAccentColor: s.customAccentColor,
    glassyUi: s.glassyUi,
  };
  for (const win of [petWindow, islandWindow, settingsWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('theme:changed', payload);
    }
  }
}

function applyStartupSetting(): void {
  if (!app.isPackaged) return;
  try {
    app.setLoginItemSettings({ openAtLogin: store.get().launchAtStartup });
  } catch {
    // Ignore platform startup registration failures.
  }
}

function setPetIgnoreMouseEvents(ignore: boolean): void {
  if (!petWindow || petWindow.isDestroyed()) return;
  const ghostMode = store.get().petGhostMode;
  petWindow.setIgnoreMouseEvents(ghostMode || ignore, { forward: true });
}

function toggleGhostMode(): void {
  updateSettings({ petGhostMode: !store.get().petGhostMode });
}

function toggleMute(): void {
  const nextMuted = !store.get().muted;
  updateSettings({ muted: nextMuted });
  if (!nextMuted) {
    showBubble('Sound on!', STATUS_BUBBLE_MS);
    broadcastPetState();
  }
}

function openQuickTodo(): void {
  showPet();
  const win = ensurePetWindow();
  win.focus();
  win.webContents.send('pet:openQuickTodo');
}

function triggerPetWave(): void {
  const s = store.get();
  if (s.hideUntilReminder || !petVisible) {
    triggerWalkReminder(s.muted ? '' : 'Hey there!', 'wave', 3500);
    return;
  }
  clearBriefExpressionTimer();
  currentAnimation = 'wave';
  if (!s.muted) {
    showBubble('Hey there!', STATUS_BUBBLE_MS, 'idle');
  } else {
    briefExpressionTimer = setTimeout(() => {
      briefExpressionTimer = null;
      currentAnimation = 'idle';
      broadcastPetState();
    }, STATUS_BUBBLE_MS);
  }
  broadcastPetState();
}

function showPetContextMenu(): void {
  if (!store.get().petContextMenuEnabled || !petWindow || petWindow.isDestroyed()) return;
  const s = store.get();
  const petSubmenu = PET_IDS.filter((id): id is Exclude<PetId, 'custom'> => id !== 'custom').map((id) => ({
    label: PET_MENU_LABELS[id],
    type: 'radio' as const,
    checked: s.selectedPet === id,
    click: () => {
      updateSettings({ selectedPet: id });
    },
  }));
  if (customPetDataUrl) {
    petSubmenu.push({
      label: 'Custom Pet',
      type: 'radio' as const,
      checked: s.selectedPet === 'custom',
      click: () => {
        updateSettings({ selectedPet: 'custom' });
      },
    });
  }

  const menu = Menu.buildFromTemplate([
    {
      label: 'Quick Todo',
      click: () => openQuickTodo(),
    },
    {
      label: pomodoroState.running ? 'Pause Focus Timer' : 'Start Focus Timer',
      click: () => {
        startPausePomodoro();
      },
    },
    {
      label: 'Switch Pet',
      submenu: petSubmenu,
    },
    {
      label: 'Mute',
      type: 'checkbox',
      checked: s.muted,
      click: () => toggleMute(),
    },
    {
      label: 'Hide',
      click: () => hidePet(),
    },
    { type: 'separator' },
    {
      label: 'Settings',
      click: () => openSettings(),
    },
  ]);

  menu.popup({ window: petWindow });
}

function broadcastHotkeyStatus(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('hotkeys:statusChanged', hotkeyStatus);
  }
}

function isDndNow(): boolean {
  return Boolean(store && isDndActive(store.get().dndUntil));
}

function buildTrayState(): TrayState {
  const s = store.get();
  return {
    paused: s.trackingPaused,
    visible: petVisible,
    ghostMode: s.petGhostMode,
    locale: s.locale,
    pomodoroRunning: pomodoroState.running,
    focusActive: pomodoroState.running && pomodoroState.mode === 'focus',
    muted: s.muted,
    selectedPet: s.selectedPet,
    hasCustomPet: Boolean(customPetDataUrl),
    theme: s.theme,
    dndUntil: isDndActive(s.dndUntil) ? s.dndUntil : null,
    doubleClickAction: s.trayDoubleClickAction,
  };
}

function syncTrayMenu(): void {
  if (!appTray || !store) return;
  appTray.updateMenu(buildTrayState());
}

function clearDndExpiryTimer(): void {
  if (dndExpiryTimer) {
    clearTimeout(dndExpiryTimer);
    dndExpiryTimer = null;
  }
}

function scheduleDndExpiry(): void {
  clearDndExpiryTimer();
  const dndUntil = store.get().dndUntil;
  if (dndUntil === null) return;
  const remaining = dndUntil - Date.now();
  if (remaining <= 0) {
    store.update({ dndUntil: null });
    syncTrayMenu();
    return;
  }
  const delay = Math.min(remaining, 2_147_483_647);
  dndExpiryTimer = setTimeout(() => {
    dndExpiryTimer = null;
    if (isDndActive(store.get().dndUntil)) {
      scheduleDndExpiry();
    } else {
      store.update({ dndUntil: null });
      broadcastSettings();
      broadcastPetState();
    }
  }, delay);
}

function setDnd(dndUntil: number | null): void {
  updateSettings({ dndUntil });
}

function openIsland(): void {
  if (!store.get().islandEnabled) {
    updateSettings({ islandEnabled: true });
  }
  if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.show();
    islandWindow.focus();
  }
}

function startFocus25m(): void {
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer);
    pomodoroTimer = null;
  }
  const totalSeconds = 25 * 60;
  pomodoroState = {
    mode: 'focus',
    running: false,
    remainingSeconds: totalSeconds,
    totalSeconds,
    completedSessionsToday: pomodoroState.completedSessionsToday,
  };
  startPausePomodoro();
}

function resetPetToDefaultPosition(): void {
  const s = store.get();
  const display = resolveDisplay(s.petDisplayId);
  const position = getDefaultPetPosition(display);
  const savedDisplayId = display.id === screen.getPrimaryDisplay().id ? 'primary' : String(display.id);
  store.update({ petPosition: position, petDisplayId: savedDisplayId });
  const win = ensurePetWindow();
  win.setPosition(position.x, position.y, false);
  syncIdleRoaming(store.get());
  broadcastSettings();
}

function handleTrayDoubleClick(): void {
  switch (store.get().trayDoubleClickAction) {
    case 'open-settings':
      openSettings();
      break;
    case 'toggle-focus':
      startPausePomodoro();
      break;
    case 'open-island':
      openIsland();
      break;
    case 'toggle-pet':
    default:
      if (petVisible) hidePet();
      else showPet();
      break;
  }
}

function executeHotkeyAction(action: HotkeyAction): void {
  switch (action) {
    case 'openIsland':
      openIsland();
      break;
    case 'togglePet':
      if (petVisible) hidePet();
      else showPet();
      break;
    case 'toggleGhostMode':
      toggleGhostMode();
      break;
    case 'toggleMute':
      toggleMute();
      break;
    case 'toggleFocusTimer':
      startPausePomodoro();
      break;
    case 'quickAddTodo':
      openQuickTodo();
      break;
    case 'triggerPetWave':
      triggerPetWave();
      break;
    case 'openSettings':
      openSettings();
      break;
  }
}

function syncGlobalHotkeys(): void {
  globalShortcut.unregisterAll();
  const s = store.get();
  if (!s.hotkeysEnabled) {
    hotkeyStatus = { enabled: false, errors: {} };
    broadcastHotkeyStatus();
    return;
  }

  const errors: Partial<Record<HotkeyAction, string>> = {};
  const conflicts = detectHotkeyConflicts(s.hotkeys);
  Object.assign(errors, conflicts);

  for (const action of HOTKEY_ACTIONS) {
    if (conflicts[action]) continue;
    const raw = s.hotkeys[action];
    if (!raw || !raw.trim()) continue;
    const normalized = normalizeHotkeyAccelerator(raw);
    if (!normalized) {
      errors[action] = `Invalid shortcut "${raw}".`;
      continue;
    }
    try {
      const ok = globalShortcut.register(normalized, () => executeHotkeyAction(action));
      if (!ok) {
        errors[action] = `Could not register "${normalized}". It may already be in use by another app.`;
      }
    } catch {
      errors[action] = `Invalid shortcut "${normalized}".`;
    }
  }

  hotkeyStatus = { enabled: true, errors };
  broadcastHotkeyStatus();
}

function emitChime(event: ChimeEvent): void {
  const s = store.get();
  if (isDndNow()) return;
  if (s.chimeStyle === 'silent' || s.chimeVolume <= 0) return;
  const isPomodoroEvent =
    event === 'pomodoro-start' || event === 'pomodoro-break' || event === 'pomodoro-complete';
  if (isPomodoroEvent && !s.chimePomodoroEnabled) return;
  if (event === 'todo-reminder' && !s.chimeTodoEnabled) return;
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send('pet:chime', event);
  }
}

let lastBroadcastPomoRunning: boolean | null = null;
let lastBroadcastPomoMode: PomodoroState['mode'] | null = null;

function broadcastPomodoroState(): void {
  if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.webContents.send('pomodoro:stateChanged', pomodoroState);
  }
  if (
    petWindow &&
    !petWindow.isDestroyed() &&
    (lastBroadcastPomoRunning !== pomodoroState.running || lastBroadcastPomoMode !== pomodoroState.mode)
  ) {
    lastBroadcastPomoRunning = pomodoroState.running;
    lastBroadcastPomoMode = pomodoroState.mode;
    petWindow.webContents.send('pet:stateChanged', buildPetState());
  }
  syncTrayMenu();
}

function resetPomodoro(mode?: 'focus' | 'break' | 'longBreak'): PomodoroState {
  if (pomodoroTimer) {
    clearInterval(pomodoroTimer);
    pomodoroTimer = null;
  }
  const s = store.get();
  const nextMode = mode ?? pomodoroState.mode;
  const durationMinutes =
    nextMode === 'focus' ? s.focusMinutes : nextMode === 'longBreak' ? s.longBreakMinutes : s.focusBreakMinutes;
  const totalSeconds = durationMinutes * 60;
  pomodoroState = {
    mode: nextMode,
    running: false,
    remainingSeconds: totalSeconds,
    totalSeconds,
    completedSessionsToday: pomodoroState.completedSessionsToday,
  };
  broadcastPomodoroState();
  return pomodoroState;
}

function startPausePomodoro(): PomodoroState {
  if (pomodoroState.running) {
    if (pomodoroTimer) {
      clearInterval(pomodoroTimer);
      pomodoroTimer = null;
    }
    pomodoroState = { ...pomodoroState, running: false };
    broadcastPomodoroState();
    return pomodoroState;
  }

  pomodoroState = { ...pomodoroState, running: true };
  broadcastPomodoroState();
  emitChime(pomodoroState.mode === 'focus' ? 'pomodoro-start' : 'pomodoro-break');
  pomodoroTimer = setInterval(() => {
    const nextRem = Math.max(0, pomodoroState.remainingSeconds - 1);
    if (nextRem === 0) {
      if (pomodoroTimer) {
        clearInterval(pomodoroTimer);
        pomodoroTimer = null;
      }
      const wasFocus = pomodoroState.mode === 'focus';
      const locale = store.get().locale;
      emitChime('pomodoro-complete');
      triggerWalkReminder(
        translate(locale, wasFocus ? 'ui.focusDone' : 'ui.breakFinished'),
        wasFocus ? 'stretch' : 'happy',
        wasFocus ? 25000 : 5500,
        null,
        wasFocus ? 'pomodoro-break' : null,
        null
      );
      const sessionResult = wasFocus
        ? activityDb?.recordPomodoroFocusSession(pomodoroState.totalSeconds)
        : undefined;
      const completedSessionsToday =
        sessionResult?.completedSessionsToday ?? pomodoroState.completedSessionsToday;
      const nextMode: PomodoroState['mode'] = wasFocus
        ? sessionResult?.shouldTakeLongBreak
          ? 'longBreak'
          : 'break'
        : 'focus';
      const s = store.get();
      const durationMinutes =
        nextMode === 'focus' ? s.focusMinutes : nextMode === 'longBreak' ? s.longBreakMinutes : s.focusBreakMinutes;
      const totalSeconds = durationMinutes * 60;
      pomodoroState = {
        mode: nextMode,
        running: false,
        remainingSeconds: totalSeconds,
        totalSeconds,
        completedSessionsToday,
      };
    } else {
      pomodoroState = { ...pomodoroState, remainingSeconds: nextRem };
    }
    broadcastPomodoroState();
    if (nextRem === 0 && store.get().autoStartNextPhase) {
      startPausePomodoro();
    }
  }, 1000);
  return pomodoroState;
}

function getCustomRulesPath(): string {
  return path.join(app.getPath('userData'), 'custom-rules.json');
}

function loadActiveRules(): ReactionRule[] {
  const customPath = getCustomRulesPath();
  if (fs.existsSync(customPath)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(customPath, 'utf-8'));
      const res = validateRules(parsed);
      if (res.valid) return res.rules;
    } catch {
      // Fallback to bundled rules.
    }
  }
  const bundled = [
    path.join(process.resourcesPath ?? '', 'data', 'rules.json'),
    path.resolve(__dirname, '../../data/rules.json'),
    path.resolve(process.cwd(), 'data/rules.json'),
  ];
  for (const filePath of bundled) {
    try {
      if (!filePath || !fs.existsSync(filePath)) continue;
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const res = validateRules(parsed);
      if (res.valid) return res.rules;
    } catch {
      // Try next candidate.
    }
  }
  return [];
}

function saveCustomRules(raw: unknown): { ok: boolean; errors?: string[]; rules?: ReactionRule[] } {
  const res = validateRules(raw);
  if (!res.valid) {
    return { ok: false, errors: res.errors };
  }
  try {
    fs.mkdirSync(path.dirname(getCustomRulesPath()), { recursive: true });
    fs.writeFileSync(getCustomRulesPath(), JSON.stringify(res.rules, null, 2), 'utf-8');
    ruleEngine = new RuleEngine({
      rules: res.rules,
      initialCooldowns: activityDb?.getReactionCooldowns() ?? {},
      getSettings: () => store.get(),
      isFocusActive: () => pomodoroState.running && pomodoroState.mode === 'focus',
    });
    return { ok: true, rules: res.rules };
  } catch {
    return { ok: false, errors: ['Failed to save custom rules to disk.'] };
  }
}

async function attachFileIcons(results: FileSearchResult[]): Promise<FileSearchResult[]> {
  return Promise.all(
    results.map(async (item) => {
      if (item.isDirectory) return item;
      const cacheKey = path.extname(item.path).toLowerCase() || item.path.toLowerCase();
      // For executables/shortcuts, key by full path so each app gets its own real icon.
      const key =
        cacheKey === '.exe' || cacheKey === '.lnk' || cacheKey === '.url'
          ? item.path.toLowerCase()
          : cacheKey;
      const cached = fileIconCache.get(key);
      if (cached) {
        return { ...item, iconDataUrl: cached };
      }
      try {
        const icon = await app.getFileIcon(item.path, { size: 'small' });
        const dataUrl = icon.toDataURL();
        if (dataUrl) {
          if (fileIconCache.size < 400) fileIconCache.set(key, dataUrl);
          return { ...item, iconDataUrl: dataUrl };
        }
      } catch {
        // Fallback to built-in SVG file icon.
      }
      return item;
    })
  );
}

function buildPetState(): PetState {
  const s = store.get();
  return {
    animation: s.trackingPaused
      ? 'sleepy'
      : s.musicBopEnabled && mediaTracker?.getState().playbackStatus === 'playing'
        ? 'music-bop'
        : currentAnimation,
    bubbleText: currentBubbleText,
    muted: s.muted,
    scale: s.petScale,
    opacity: s.petOpacity,
    hoverOpacity: s.petHoverOpacity,
    positionLocked: s.petPositionLocked,
    ghostMode: s.petGhostMode,
    roamingEnabled: s.idleRoamingEnabled,
    trackingConsent: s.trackingConsent,
    trackingPaused: s.trackingPaused,
    consentPromptDismissed: s.consentPromptDismissed,
    selectedPet: s.selectedPet,
    customPetDataUrl,
    customPetDataUrls: { ...customPetDataUrls },
    stickerPack: s.stickerPack,
    stickerPosition: s.stickerPosition,
    stickerSize: s.stickerSize,
    walkPhase,
    activeTodoReminderId,
    hideUntilReminder: s.hideUntilReminder,
    todos: activityDb?.listTodos() ?? [],
    todoStreak: activityDb?.getTodoStreak() ?? 0,
    petVisible,
    theme: s.theme,
    effectiveTheme: getEffectiveTheme(),
    customAccentColor: s.customAccentColor,
    glassyUi: s.glassyUi,
    uiFontScale: s.uiFontScale,
    speechBubbleDurationSeconds: s.speechBubbleDurationSeconds,
    speechBubbleHighContrast: s.speechBubbleHighContrast,
    avatarConfig: s.avatarConfig,
    cozyAccessories: s.cozyAccessories,
    cozyAccessoryColors: s.cozyAccessoryColors,
    seasonalMood: s.seasonalMood,
    reducedMotion: s.reducedMotion,
    ambientSound: s.ambientSound,
    ambientVolume: s.ambientVolume,
    ambientMuted: s.ambientMuted,
    chimeVolume: s.chimeVolume,
    chimeStyle: s.chimeStyle,
    chimePomodoroEnabled: s.chimePomodoroEnabled,
    chimeTodoEnabled: s.chimeTodoEnabled,
    ambientAutoFadeIdle: s.ambientAutoFadeIdle,
    ambientAutoFadeMedia: s.ambientAutoFadeMedia,
    ambientSleepTimer: s.ambientSleepTimer,
    systemMediaPlaying: mediaTracker?.getState().playbackStatus === 'playing',
    pomodoroRunning: pomodoroState.running,
    pomodoroMode: pomodoroState.mode,
    isSystemIdle: lastCategory === 'idle',
    activeBreakKind,
    activeBreakRuleId,
    breathingPattern: s.breathingPattern,
    wellnessStats: getWellnessToday(),
    dailyBreaksGoal: s.dailyBreaksGoal,
    dailyHydrationGoal: s.dailyHydrationGoal,
  };
}

function broadcastPetState(): void {
  const state = buildPetState();
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send('pet:stateChanged', state);
  }
  if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.webContents.send('pet:stateChanged', state);
  }
  syncTrayMenu();
}

function broadcastSettings(): void {
  const settings = store.get();
  for (const win of [petWindow, islandWindow, settingsWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('settings:changed', settings);
    }
  }
  syncTrayMenu();
}

function getDisplayOptions(): DisplayOption[] {
  const primaryId = screen.getPrimaryDisplay().id;
  return screen.getAllDisplays().map((display, index) => ({
    id: String(display.id),
    label: display.id === primaryId ? 'Primary display' : `Display ${index + 1}`,
    isPrimary: display.id === primaryId,
    scaleFactor: display.scaleFactor,
  }));
}

function broadcastDisplayOptions(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('displays:changed', getDisplayOptions());
  }
}

function broadcastMediaState(state: MediaState): void {
  if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.webContents.send('media:stateChanged', state);
  }
  const s = store.get();
  if (s.musicBopEnabled || (s.ambientAutoFadeMedia && s.ambientSound !== 'off')) {
    broadcastPetState();
  }
}

function broadcastUpdaterState(state: UpdaterState): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('updater:stateChanged', state);
  }
  if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.webContents.send('updater:stateChanged', state);
  }
}

function resolveBreakKind(ruleId: string): BreakReminderKind | null {
  if (ruleId === 'take-a-break') return 'stretch';
  if (ruleId === 'eye-rest-reminder') return 'eye-rest';
  if (ruleId === 'hydration-reminder') return 'hydration';
  if (ruleId === 'posture-reminder') return 'posture';
  return null;
}

function getWellnessToday(): WellnessDailyStats {
  return activityDb?.getWellnessStats() ?? {
    day: new Date().toISOString().slice(0, 10),
    breaksTaken: 0,
    hydrationGlasses: 0,
  };
}

function broadcastWellnessStats(stats: WellnessDailyStats): void {
  for (const win of [petWindow, islandWindow, settingsWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('wellness:statsChanged', stats);
    }
  }
}

function maybeCelebrateWellnessGoal(before: WellnessDailyStats, after: WellnessDailyStats): void {
  const s = store.get();
  const wasDone = before.breaksTaken >= s.dailyBreaksGoal && before.hydrationGlasses >= s.dailyHydrationGoal;
  const isNowDone = after.breaksTaken >= s.dailyBreaksGoal && after.hydrationGlasses >= s.dailyHydrationGoal;
  if (!wasDone && isNowDone) {
    clearBriefExpressionTimer();
    currentAnimation = 'celebrate';
    showBubble('Daily wellness goal complete! Nice work!', STATUS_BUBBLE_MS, 'idle');
    broadcastPetState();
  }
}

function dismissActiveBreak(): void {
  activeBreakKind = null;
  activeBreakRuleId = null;
  currentBubbleText = null;
  clearBubbleTimer();
  if (walkPhase !== 'none') {
    stopWalkAnimation();
    if (store.get().hideUntilReminder && petWindow && !petWindow.isDestroyed()) {
      petWindow.hide();
      petVisible = false;
    }
  }
  currentAnimation = 'idle';
  broadcastPetState();
}

function stopWalkAnimation(): void {
  if (walkInterval) {
    clearInterval(walkInterval);
    walkInterval = null;
  }
  if (walkTimer) {
    clearTimeout(walkTimer);
    walkTimer = null;
  }
  walkPhase = 'none';
  activeTodoReminderId = null;
  activeBreakKind = null;
  activeBreakRuleId = null;
}

function ensurePetWindow(): BrowserWindow {
  if (!petWindow || petWindow.isDestroyed()) {
    const settings = store.get();
    petWindow = createPetWindow(settings.petPosition, settings.petDisplayId);
    petWindow.on('closed', () => {
      petWindow = null;
    });
  }
  return petWindow;
}

function showPet(): void {
  hiddenByFullscreen = false;
  stopWalkAnimation();
  const win = ensurePetWindow();
  const settings = store.get();
  const saved = settings.petPosition;
  if (saved.x !== null && saved.y !== null) {
    const clamped = clampPositionToDisplay(saved.x, saved.y, resolveDisplay(settings.petDisplayId));
    win.setPosition(clamped.x, clamped.y, false);
  }
  win.showInactive();
  petVisible = true;
  broadcastPetState();
}

function hidePet(): void {
  hiddenByFullscreen = false;
  stopWalkAnimation();
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.hide();
  }
  petVisible = false;
  broadcastPetState();
}

function checkFullscreenVisibility(): void {
  if (fullscreenPollPending || !store.get().hideOnFullscreen) return;
  fullscreenPollPending = true;
  void getForegroundWindowFullscreen()
    .then((fullscreen) => {
      if (!store.get().hideOnFullscreen) return;
      if (fullscreen && petVisible) {
        stopWalkAnimation();
        petWindow?.hide();
        petVisible = false;
        hiddenByFullscreen = true;
        broadcastPetState();
      } else if (!fullscreen && hiddenByFullscreen) {
        showPet();
      }
    })
    .catch((error: unknown) => {
      console.warn('[DeskSprout] Fullscreen detection failed:', error);
    })
    .finally(() => {
      fullscreenPollPending = false;
    });
}

function syncFullscreenAutoHide(settings: AppSettings = store.get()): void {
  if (fullscreenPollTimer) {
    clearInterval(fullscreenPollTimer);
    fullscreenPollTimer = null;
  }
  if (!settings.hideOnFullscreen || process.platform !== 'win32') {
    if (hiddenByFullscreen) showPet();
    return;
  }
  checkFullscreenVisibility();
  fullscreenPollTimer = setInterval(checkFullscreenVisibility, 3000);
}

function syncIdleRoaming(settings: AppSettings = store.get()): void {
  if (roamingTimer) {
    clearInterval(roamingTimer);
    roamingTimer = null;
  }
  if (!settings.idleRoamingEnabled) return;

  roamingDirection = 1;
  roamingLastTick = Date.now();
  roamingTimer = setInterval(() => {
    const now = Date.now();
    const elapsedSeconds = Math.min(0.5, Math.max(0, now - roamingLastTick) / 1000);
    roamingLastTick = now;
    if (
      !petWindow ||
      petWindow.isDestroyed() ||
      !petVisible ||
      petDragging ||
      walkPhase !== 'none' ||
      currentBubbleText !== null ||
      (currentAnimation !== 'idle' && currentAnimation !== 'sleepy') ||
      elapsedSeconds === 0
    ) {
      return;
    }

    const currentSettings = store.get();
    const display = resolveDisplay(currentSettings.petDisplayId);
    const area = display.workArea;
    const maxPositionX = Math.max(area.x, area.x + area.width - PET_WIDTH);
    const usableWidth = maxPositionX - area.x;
    const minX = area.x + usableWidth * currentSettings.idleRoamingBounds.left / 100;
    const maxX = area.x + usableWidth * currentSettings.idleRoamingBounds.right / 100;
    const [currentX, currentY] = petWindow.getPosition();
    const startX = Math.max(minX, Math.min(currentX, maxX));
    let nextX = startX + roamingDirection * currentSettings.idleRoamingSpeed * elapsedSeconds;
    if (nextX >= maxX) {
      nextX = maxX;
      roamingDirection = -1;
    } else if (nextX <= minX) {
      nextX = minX;
      roamingDirection = 1;
    }
    if (Math.round(nextX) !== currentX) {
      petWindow.setPosition(Math.round(nextX), currentY, false);
    }
  }, 100);
}

function syncIslandWindow(): void {
  const s = store.get();
  if (s.islandEnabled) {
    if (!islandWindow || islandWindow.isDestroyed()) {
      islandWindow = createIslandWindow(s.islandPosition, s.islandDisplayId);
      islandWindow.on('closed', () => {
        islandWindow = null;
      });
    } else {
      setIslandExpandedBounds(
        islandWindow,
        islandExpandedState || s.islandPinnedExpanded,
        s.islandPosition,
        s.islandDisplayId
      );
      islandWindow.showInactive();
    }
  } else if (islandWindow && !islandWindow.isDestroyed()) {
    islandWindow.hide();
  }
}

function animateWindowX(
  win: BrowserWindow,
  fromX: number,
  toX: number,
  y: number,
  durationMs: number,
  onDone: () => void
): void {
  if (walkInterval) {
    clearInterval(walkInterval);
    walkInterval = null;
  }
  const startAt = Date.now();
  const stepMs = 16;
  win.setPosition(Math.round(fromX), Math.round(y), false);
  walkInterval = setInterval(() => {
    if (win.isDestroyed()) {
      if (walkInterval) clearInterval(walkInterval);
      walkInterval = null;
      return;
    }
    const elapsed = Date.now() - startAt;
    const t = Math.min(1, elapsed / durationMs);
    // Smooth ease-in-out
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const curX = fromX + (toX - fromX) * eased;
    win.setPosition(Math.round(curX), Math.round(y), false);
    if (t >= 1) {
      if (walkInterval) clearInterval(walkInterval);
      walkInterval = null;
      onDone();
    }
  }, stepMs);
}

/**
 * Walks the pet onto the screen from the left edge, pauses to display the
 * reminder bubble, then walks out to the right edge and hides again if
 * `hideUntilReminder` is active.
 */
function triggerWalkReminder(
  text: string,
  animation: PetState['animation'],
  stayMs = 4500,
  todoReminderId: number | null = null,
  breakKind: BreakReminderKind | null = null,
  breakRuleId: string | null = null
): void {
  if (isDndNow()) return;
  const win = ensurePetWindow();
  stopWalkAnimation();

  const activeDisplay = resolveDisplay(store.get().petDisplayId);
  const area = activeDisplay.workArea;
  const startX = area.x - PET_WIDTH;
  const restX = Math.round(area.x + (area.width - PET_WIDTH) / 2);
  const exitX = area.x + area.width + 20;
  const y = Math.round(area.y + area.height - PET_HEIGHT - 24);

  currentAnimation = animation;
  currentBubbleText = text;
  activeTodoReminderId = todoReminderId;
  activeBreakKind = breakKind;
  activeBreakRuleId = breakRuleId;
  walkPhase = 'in';
  petVisible = true;
  win.setPosition(startX, y, false);
  win.showInactive();
  broadcastPetState();

  animateWindowX(win, startX, restX, y, 1600, () => {
    walkPhase = 'stay';
    broadcastPetState();
    walkTimer = setTimeout(() => {
      walkTimer = null;
      walkPhase = 'out';
      broadcastPetState();
      animateWindowX(win, restX, exitX, y, 1600, () => {
        walkPhase = 'none';
        currentBubbleText = null;
        activeTodoReminderId = null;
        activeBreakKind = null;
        activeBreakRuleId = null;
        currentAnimation = 'idle';
        if (store.get().hideUntilReminder) {
          win.hide();
          petVisible = false;
        } else {
          const saved = store.get().petPosition;
          const fallbackX = Math.round(area.x + area.width - PET_WIDTH - 24);
          const pos =
            saved.x !== null && saved.y !== null
              ? clampPositionToDisplay(saved.x, saved.y, activeDisplay)
              : { x: fallbackX, y };
          win.setPosition(pos.x, pos.y, false);
          petVisible = true;
        }
        broadcastPetState();
      });
    }, stayMs);
  });
}

function openSettings(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }
  settingsWindow = createSettingsWindow();
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function clearBriefExpressionTimer(): void {
  if (briefExpressionTimer) {
    clearTimeout(briefExpressionTimer);
    briefExpressionTimer = null;
  }
}

function clearBubbleTimer(): void {
  if (bubbleTimer) {
    clearTimeout(bubbleTimer);
    bubbleTimer = null;
  }
}

function clearDbFlushTimer(): void {
  if (dbFlushTimer) {
    clearInterval(dbFlushTimer);
    dbFlushTimer = null;
  }
}

function clearTodoCheckTimer(): void {
  if (todoCheckTimer) {
    clearInterval(todoCheckTimer);
    todoCheckTimer = null;
  }
  if (fullscreenPollTimer) {
    clearInterval(fullscreenPollTimer);
    fullscreenPollTimer = null;
  }
  if (roamingTimer) {
    clearInterval(roamingTimer);
    roamingTimer = null;
  }
}

function showBubble(text: string | null, durationMs: number, settleAnimation?: PetState['animation']): void {
  clearBubbleTimer();
  if (isDndNow()) {
    currentBubbleText = null;
    return;
  }
  currentBubbleText = text;
  if (!text) return;
  bubbleTimer = setTimeout(() => {
    bubbleTimer = null;
    currentBubbleText = null;
    activeBreakKind = null;
    activeBreakRuleId = null;
    if (settleAnimation) {
      currentAnimation = settleAnimation;
    }
    broadcastPetState();
  }, durationMs);
}

function animationForCategory(category: ActivityCategory): PetState['animation'] {
  if (category === 'coding') return 'glasses';
  if (category === 'design') return 'thinking';
  if (category === 'writing') return 'reading';
  if (category === 'communication') return 'wave';
  if (category === 'media') return 'music-bop';
  if (category === 'research') return 'glasses';
  if (category === 'idle') return 'sleepy';
  return 'idle';
}

function checkDueTodos(): void {
  if (!activityDb || walkPhase !== 'none' || isDndNow()) return;
  const due = activityDb.getDueTodos(Date.now());
  if (due.length === 0) return;
  const next = due[0];
  activityDb.markTodoReminded(next.id, Date.now());
  emitChime('todo-reminder');
  triggerWalkReminder(translate(store.get().locale, 'ui.todoReminder', { text: next.text }), 'wave', 5000, next.id);
}

function handleObservation(observation: ActivityObservation): void {
  setPrivacyLiveState(computeBasePrivacyState(store.get()));
  const s = store.get();
  if (!s.trackingConsent || s.trackingPaused) return;

  const pollIntervalSeconds = (tracker?.getActivePollIntervalMs() ?? DEFAULT_POLL_INTERVAL_MS) / 1000;
  const maxStepSeconds = Math.max(10, Math.round(pollIntervalSeconds * 3));
  const elapsedSeconds =
    lastObservationAt !== null
      ? Math.min(maxStepSeconds, Math.max(1, Math.round((observation.timestamp - lastObservationAt) / 1000)))
      : Math.round(pollIntervalSeconds);
  lastObservationAt = observation.timestamp;
  activityDb?.addActivitySeconds(observation.category, elapsedSeconds);

  if (
    observation.category === 'general' &&
    observation.processName &&
    !isExplicitlyCategorized(observation.processName, { userOverrides: categoryOverrides })
  ) {
    activityDb?.recordUncategorizedProcess(observation.processName, observation.timestamp);
  }

  const prevCategory = lastCategory;
  lastCategory = observation.category;
  const steadyAnimation = animationForCategory(observation.category);

  if (s.reactionCategories[observation.category] === false || isDndNow()) {
    if (prevCategory !== observation.category || currentAnimation !== steadyAnimation) {
      clearBriefExpressionTimer();
      currentAnimation = steadyAnimation;
      broadcastPetState();
    }
    return;
  }

  const reaction = ruleEngine?.evaluate(observation) ?? null;
  if (reaction) {
    activityDb?.setReactionCooldown(reaction.ruleId, reaction.triggeredAt);
    clearBriefExpressionTimer();
    const say = reaction.sayKey
      ? translate(s.locale, reaction.sayKey)
      : reaction.say ?? '';
    const breakKind = resolveBreakKind(reaction.ruleId);
    const reactionDurationMs = s.speechBubbleDurationSeconds * 1000;
    const bubbleDuration = breakKind ? 25000 : reactionDurationMs;
    if (s.hideUntilReminder || !petVisible) {
      triggerWalkReminder(
        s.muted ? '' : say,
        reaction.animation,
        bubbleDuration,
        null,
        breakKind,
        breakKind ? reaction.ruleId : null
      );
      return;
    }
    activeBreakKind = breakKind;
    activeBreakRuleId = breakKind ? reaction.ruleId : null;
    currentAnimation = reaction.animation;
    if (s.muted) {
      clearBubbleTimer();
      currentBubbleText = null;
      briefExpressionTimer = setTimeout(() => {
        briefExpressionTimer = null;
        const latest = store.get();
        if (!latest.trackingConsent || latest.trackingPaused) return;
        currentAnimation = steadyAnimation;
        broadcastPetState();
      }, reactionDurationMs);
    } else {
      showBubble(say, reactionDurationMs, steadyAnimation);
    }
    broadcastPetState();
    return;
  }

  if (bubbleTimer || walkPhase !== 'none') {
    return;
  }

  if (prevCategory !== null && prevCategory !== observation.category && observation.category !== 'idle') {
    clearBriefExpressionTimer();
    currentAnimation = observation.category === 'coding' ? 'happy' : 'wave';
    broadcastPetState();
    briefExpressionTimer = setTimeout(() => {
      briefExpressionTimer = null;
      const latest = store.get();
      if (!latest.trackingConsent || latest.trackingPaused) return;
      currentAnimation = steadyAnimation;
      broadcastPetState();
    }, 1800);
    return;
  }

  if (prevCategory !== observation.category || currentAnimation !== steadyAnimation) {
    clearBriefExpressionTimer();
    currentAnimation = steadyAnimation;
    broadcastPetState();
  }
}

function handleExcludedApp(): void {
  setPrivacyLiveState(store.get().trackingConsent && !store.get().trackingPaused ? 'excluded' : computeBasePrivacyState(store.get()));
  clearBriefExpressionTimer();
  lastObservationAt = null;
  ruleEngine?.resetSession();
  if (lastCategory !== null || currentAnimation !== 'idle') {
    lastCategory = null;
    currentAnimation = 'idle';
    broadcastPetState();
  }
}

function togglePause(): boolean {
  const current = store.get();
  const next = store.update({ trackingPaused: !current.trackingPaused });
  clearBriefExpressionTimer();
  if (next.trackingPaused) {
    lastCategory = null;
    lastObservationAt = null;
    ruleEngine?.resetSession();
    activityDb?.flushIfDirty();
  }
  showBubble(translate(next.locale, next.trackingPaused ? 'reactions.paused' : 'reactions.resumed'), STATUS_BUBBLE_MS);
  broadcastPetState();
  broadcastSettings();
  return next.trackingPaused;
}

function syncPollingSettings(settings: AppSettings = store.get()): void {
  const intervalMs = settings.adaptivePollingIntervalSeconds * 1000;
  tracker?.setPollIntervalMs(intervalMs);
  tracker?.setOnBatteryPower(onBatteryPower);
  mediaTracker?.setPollIntervalMs(intervalMs);
  mediaTracker?.setOnBatteryPower(onBatteryPower);
  mediaTracker?.setEnabled(settings.islandEnabled || settings.musicBopEnabled);
}

function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const prev = store.get();
  let settingsPatch = patch;
  if (patch.petDisplayId !== undefined && patch.petDisplayId !== prev.petDisplayId) {
    settingsPatch = {
      ...patch,
      petPosition: getDefaultPetPosition(resolveDisplay(patch.petDisplayId)),
    };
  }
  const updated = store.update(settingsPatch);
  setPrivacyLiveState(computeBasePrivacyState(updated));
  syncPollingSettings(updated);
  if (patch.petGhostMode !== undefined && patch.petGhostMode !== prev.petGhostMode) {
    petDragging = false;
    setPetIgnoreMouseEvents(true);
  }
  if (
    patch.idleRoamingEnabled !== undefined ||
    patch.idleRoamingSpeed !== undefined ||
    patch.idleRoamingBounds !== undefined ||
    (patch.petDisplayId !== undefined && patch.petDisplayId !== prev.petDisplayId)
  ) {
    syncIdleRoaming(updated);
  }
  if (patch.hideOnFullscreen !== undefined && patch.hideOnFullscreen !== prev.hideOnFullscreen) {
    syncFullscreenAutoHide(updated);
  }
  if (patch.petDisplayId !== undefined && patch.petDisplayId !== prev.petDisplayId) {
    const position = updated.petPosition;
    if (petWindow && !petWindow.isDestroyed() && position.x !== null && position.y !== null) {
      petWindow.setPosition(position.x, position.y, false);
    }
  }
  if (!updated.trackingConsent || updated.trackingPaused) {
    clearBriefExpressionTimer();
    lastCategory = null;
    lastObservationAt = null;
    ruleEngine?.resetSession();
    activityDb?.flushIfDirty();
  }
  if (updated.muted) {
    clearBubbleTimer();
    currentBubbleText = null;
  }
  if (patch.dndUntil !== undefined) {
    if (isDndActive(updated.dndUntil)) {
      clearBubbleTimer();
      currentBubbleText = null;
      if (walkPhase !== 'none') {
        stopWalkAnimation();
        if (updated.hideUntilReminder && petWindow && !petWindow.isDestroyed()) {
          petWindow.hide();
          petVisible = false;
        }
      }
    }
    scheduleDndExpiry();
  }
  if (patch.searchFolders !== undefined) {
    fileSearch?.invalidate();
  }
  if (
    patch.fileSearchExcludeGlobs !== undefined ||
    patch.fileSearchMaxDepth !== undefined
  ) {
    fileSearch?.invalidate();
  }
  if (patch.islandPinnedExpanded !== undefined && updated.islandPinnedExpanded) {
    islandExpandedState = true;
    if (islandWindow && !islandWindow.isDestroyed()) {
      setIslandExpandedBounds(
        islandWindow,
        true,
        updated.islandPosition,
        updated.islandDisplayId
      );
    }
  }
  if (patch.islandEnabled !== undefined && patch.islandEnabled !== prev.islandEnabled) {
    syncIslandWindow();
  }
  if (
    (patch.islandPosition !== undefined && patch.islandPosition !== prev.islandPosition) ||
    (patch.islandDisplayId !== undefined && patch.islandDisplayId !== prev.islandDisplayId)
  ) {
    syncIslandWindow();
  }
  if (patch.theme !== undefined || patch.customAccentColor !== undefined || patch.glassyUi !== undefined) {
    broadcastTheme();
  }
  if (
    patch.dataRetentionDays !== undefined &&
    patch.dataRetentionDays > 0 &&
    patch.dataRetentionDays !== prev.dataRetentionDays
  ) {
    activityDb?.pruneOldData(patch.dataRetentionDays);
  }
  if (patch.launchAtStartup !== undefined && patch.launchAtStartup !== prev.launchAtStartup) {
    applyStartupSetting();
  }
  if (
    (patch.hotkeysEnabled !== undefined && patch.hotkeysEnabled !== prev.hotkeysEnabled) ||
    patch.hotkeys !== undefined
  ) {
    syncGlobalHotkeys();
  }
  if (
    (
      patch.focusMinutes !== undefined ||
      patch.focusBreakMinutes !== undefined ||
      patch.longBreakMinutes !== undefined
    ) &&
    !pomodoroState.running
  ) {
    resetPomodoro(pomodoroState.mode);
  }
  if (patch.hideUntilReminder === false && !petVisible) {
    showPet();
  }
  broadcastPetState();
  broadcastSettings();
  return updated;
}

function readCustomPetFile(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== '.svg' && ext !== '.png') {
    throw new Error(`${path.basename(filePath)}: only SVG and PNG files are supported.`);
  }
  const stat = fs.statSync(filePath);
  if (stat.size > MAX_CUSTOM_PET_BYTES) {
    throw new Error(`${path.basename(filePath)}: image must be 2 MB or smaller.`);
  }
  let buffer = fs.readFileSync(filePath);
  if (ext === '.svg') {
    const source = buffer.toString('utf8');
    if (!Buffer.from(source, 'utf8').equals(buffer)) {
      throw new Error(`${path.basename(filePath)}: SVG must be valid UTF-8 text.`);
    }
    const sanitized = sanitizeCustomPetSvg(source);
    if (!sanitized.ok) throw new Error(`${path.basename(filePath)}: ${sanitized.error}`);
    buffer = Buffer.from(sanitized.svg, 'utf8');
  } else if (buffer.length < PNG_SIGNATURE.length || !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error(`${path.basename(filePath)}: selected file is not a valid PNG image.`);
  }
  const mime = ext === '.svg' ? 'image/svg+xml' : 'image/png';
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

async function importCustomPet(mode: 'file' | 'folder'): Promise<{
  ok: boolean;
  dataUrl?: string;
  dataUrls?: Partial<Record<AnimationState, string>>;
  error?: string;
}> {
  const result = await dialog.showOpenDialog({
    title: mode === 'folder' ? 'Choose Custom Pet State Folder' : 'Choose Custom Pet Image (SVG or PNG)',
    properties: mode === 'folder' ? ['openDirectory'] : ['openFile'],
    ...(mode === 'file' ? { filters: [{ name: 'Pet Images', extensions: ['svg', 'png'] }] } : {}),
  });
  if (result.canceled || result.filePaths.length === 0) {
    return { ok: false };
  }
  try {
    const dataUrls: Partial<Record<AnimationState, string>> = {};
    if (mode === 'file') {
      dataUrls.idle = readCustomPetFile(result.filePaths[0]);
    } else {
      const folderPath = result.filePaths[0];
      let totalBytes = 0;
      for (const fileName of fs.readdirSync(folderPath)) {
        const match = /^([a-z0-9-]+)\.(svg|png)$/i.exec(fileName);
        if (!match) continue;
        const state = match[1].toLowerCase() as AnimationState;
        if (!ANIMATION_STATES.includes(state)) continue;
        if (dataUrls[state]) throw new Error(`Folder contains more than one file for "${state}". Keep one SVG or PNG per state.`);
        const filePath = path.join(folderPath, fileName);
        totalBytes += fs.statSync(filePath).size;
        if (totalBytes > 10 * 1024 * 1024) throw new Error('State folder exceeds the 10 MB total import limit.');
        dataUrls[state] = readCustomPetFile(filePath);
      }
      if (!dataUrls.idle) {
        throw new Error('State folder needs an idle.svg or idle.png file; other states fall back to idle.');
      }
    }

    saveCustomPetToDisk(dataUrls);
    customPetDataUrls = dataUrls;
    customPetDataUrl = dataUrls.idle ?? null;
    broadcastPetState();
    return { ok: true, dataUrl: customPetDataUrl ?? undefined, dataUrls };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not validate or save the image files.' };
  }
}

async function exportAppearancePack(): Promise<{ ok: boolean; path?: string; error?: string }> {
  const result = await dialog.showSaveDialog({
    title: 'Export Appearance Pack',
    defaultPath: 'desksprout-appearance.json',
    filters: [{ name: 'DeskSprout Appearance Pack', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePath) return { ok: false };
  const settings = store.get();
  const pack: AppearancePack = {
    formatVersion: 1,
    name: 'My DeskSprout Appearance',
    theme: settings.theme,
    customAccentColor: settings.customAccentColor,
    stickerPack: settings.stickerPack,
    stickerPosition: settings.stickerPosition,
    stickerSize: settings.stickerSize,
  };
  fs.writeFileSync(result.filePath, JSON.stringify(pack, null, 2), 'utf-8');
  return { ok: true, path: result.filePath };
}

async function importAppearancePack(): Promise<{ ok: boolean; error?: string }> {
  const result = await dialog.showOpenDialog({
    title: 'Import Appearance Pack',
    properties: ['openFile'],
    filters: [{ name: 'DeskSprout Appearance Pack', extensions: ['json'] }],
  });
  if (result.canceled || result.filePaths.length === 0) return { ok: false };
  try {
    const stat = fs.statSync(result.filePaths[0]);
    if (stat.size > 64 * 1024) return { ok: false, error: 'Appearance pack must be 64 KB or smaller.' };
    const parsed: unknown = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf-8'));
    const validated = validateAppearancePack(parsed);
    if (!validated.valid) return { ok: false, error: validated.errors.join(' ') };
    updateSettings({
      theme: validated.pack.theme,
      customAccentColor: validated.pack.customAccentColor,
      stickerPack: validated.pack.stickerPack,
      stickerPosition: validated.pack.stickerPosition,
      stickerSize: validated.pack.stickerSize,
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? `Could not import appearance pack: ${error.message}` : 'Could not import appearance pack.' };
  }
}

async function initApp(): Promise<void> {
  store = new SettingsStore();
  categoryOverrides = loadUserCategoryOverrides(getUserCategoriesPath());
  customPetDataUrls = loadCustomPetFromDisk();
  customPetDataUrl = customPetDataUrls.idle ?? null;
  fileSearch = new LocalFileSearch();

  const databasePath = path.join(app.getPath('userData'), 'desksprout.db');
  activityDb = new ActivityDatabase({ dbPath: databasePath });
  await activityDb.init();
  const startupRetentionDays = store.get().dataRetentionDays;
  if (startupRetentionDays > 0) {
    activityDb.pruneOldData(startupRetentionDays);
  }
  pomodoroState = {
    ...pomodoroState,
    completedSessionsToday: activityDb.getTodayPomodoroSessions(),
  };

  ruleEngine = new RuleEngine({
    rules: loadActiveRules(),
    initialCooldowns: activityDb.getReactionCooldowns(),
    getSettings: () => store.get(),
    isFocusActive: () => pomodoroState.running && pomodoroState.mode === 'focus',
  });
  resetPomodoro('focus');
  applyStartupSetting();
  syncGlobalHotkeys();
  nativeTheme.on('updated', () => {
    if (store.get().theme === 'system') {
      broadcastTheme();
      broadcastPetState();
    }
  });

  appUpdater = new AppUpdater({
    isEnabled: () => store.get().autoUpdateEnabled,
    onStateChange: broadcastUpdaterState,
  });

  dbFlushTimer = setInterval(() => {
    activityDb?.flushIfDirty();
  }, DB_FLUSH_INTERVAL_MS);

  todoCheckTimer = setInterval(() => {
    checkDueTodos();
  }, TODO_CHECK_INTERVAL_MS);

  registerIpcHandlers({
    getSettings: () => store.get(),
    getDisplays: getDisplayOptions,
    updateSettings,
    getPetState: buildPetState,
    setIgnoreMouseEvents: (ignore: boolean) => {
      setPetIgnoreMouseEvents(ignore);
    },
    setPetDragging: (dragging: boolean) => {
      petDragging = dragging && !store.get().petPositionLocked && !store.get().petGhostMode;
    },
    movePetBy: (dx: number, dy: number) => {
      if (!petWindow || petWindow.isDestroyed() || store.get().petPositionLocked || store.get().petGhostMode) return;
      const [x, y] = petWindow.getPosition();
      const clamped = clampPositionToDisplays(x + dx, y + dy);
      petWindow.setPosition(clamped.x, clamped.y, false);
    },
    savePetPosition: (x: number, y: number) => {
      if (!petWindow || petWindow.isDestroyed() || store.get().petPositionLocked || store.get().petGhostMode) return;
      let clamped = clampPositionToDisplays(x, y);
      let display = screen.getDisplayMatching({
        x: clamped.x,
        y: clamped.y,
        width: PET_WIDTH,
        height: PET_HEIGHT,
      });
      if (store.get().petSnapToEdge) {
        clamped = snapPositionToDisplay(clamped.x, clamped.y, display);
        display = screen.getDisplayMatching({
          x: clamped.x,
          y: clamped.y,
          width: PET_WIDTH,
          height: PET_HEIGHT,
        });
      }
      petWindow.setPosition(clamped.x, clamped.y, false);
      store.update({
        petPosition: clamped,
        petDisplayId: display.id === screen.getPrimaryDisplay().id ? 'primary' : String(display.id),
      });
      broadcastSettings();
    },
    resetPetPosition: (displayId: string) => {
      const display = displayId === 'primary'
        ? screen.getPrimaryDisplay()
        : screen.getAllDisplays().find((item) => String(item.id) === displayId);
      if (!display) throw new Error(`Display ${displayId} is no longer connected.`);
      const position = getDefaultPetPosition(display);
      const savedDisplayId = display.id === screen.getPrimaryDisplay().id ? 'primary' : String(display.id);
      store.update({ petPosition: position, petDisplayId: savedDisplayId });
      const win = ensurePetWindow();
      win.setPosition(position.x, position.y, false);
      syncIdleRoaming(store.get());
      broadcastSettings();
    },
    setConsent: (accepted: boolean) => {
      store.update({
        trackingConsent: accepted,
        consentPromptDismissed: true,
        trackingPaused: !accepted,
      });
      if (!accepted) {
        lastCategory = null;
        lastObservationAt = null;
        ruleEngine?.resetSession();
      }
      currentAnimation = accepted ? 'happy' : 'wave';
      showBubble(
        accepted ? 'Yay! Tracking on.' : 'Okay, staying idle!',
        STATUS_BUBBLE_MS,
        accepted ? 'idle' : 'sleepy'
      );
      broadcastPetState();
      broadcastSettings();
      return buildPetState();
    },
    showPet,
    hidePet,
    importCustomPet,
    clearCustomPet: () => {
      saveCustomPetToDisk(null);
      customPetDataUrls = {};
      customPetDataUrl = null;
      if (store.get().selectedPet === 'custom') {
        store.update({ selectedPet: 'sprout' });
      }
      broadcastPetState();
      broadcastSettings();
    },
    triggerWalkPreview: () => {
      triggerWalkReminder(translate(store.get().locale, 'ui.walkPreview'), 'happy', 3500);
    },
    showPetContextMenu,
    getHotkeyStatus: () => hotkeyStatus,
    listTodos: () => activityDb?.listTodos() ?? [],
    addTodo: (text: string, dueAt: number | null, recurrence, priority, tag = '', parentId = null) => {
      const item = activityDb!.addTodo(text, dueAt, recurrence, priority, Date.now(), tag, parentId);
      broadcastPetState();
      return item;
    },
    toggleTodo: (id: number) => {
      const item = activityDb?.toggleTodo(id) ?? null;
      if (item && item.done && item.priority === 'high') {
        clearBriefExpressionTimer();
        currentAnimation = 'celebrate';
        showBubble('High-priority task done! Way to go!', STATUS_BUBBLE_MS, 'idle');
      }
      broadcastPetState();
      return item;
    },
    updateTodo: (id, text, dueAt, recurrence, priority, tag) => {
      const item = activityDb?.updateTodo(id, text, dueAt, recurrence, priority, tag) ?? null;
      broadcastPetState();
      return item;
    },
    snoozeTodo: (id, duration) => {
      const snoozed = activityDb?.snoozeTodo(id, duration) ?? false;
      if (snoozed && activeTodoReminderId === id) {
        activeTodoReminderId = null;
      }
      broadcastPetState();
      return snoozed;
    },
    deleteTodo: (id: number) => {
      const ok = activityDb?.deleteTodo(id) ?? false;
      broadcastPetState();
      return ok;
    },
    clearCompletedTodos: () => {
      const removed = activityDb?.clearCompletedTodos() ?? 0;
      broadcastPetState();
      return removed;
    },
    reorderTodos: (orderedIds: number[]) => {
      activityDb?.reorderTodos(orderedIds);
      broadcastPetState();
    },
    getTodoStreak: () => activityDb?.getTodoStreak() ?? 0,
    setIslandIgnoreMouseEvents: (ignore: boolean) => {
      if (islandWindow && !islandWindow.isDestroyed()) {
        islandWindow.setIgnoreMouseEvents(ignore, { forward: true });
      }
    },
    setIslandExpanded: (expanded: boolean) => {
      if (!expanded && store.get().islandPinnedExpanded) {
        islandExpandedState = true;
        return;
      }
      islandExpandedState = expanded;
      if (islandWindow && !islandWindow.isDestroyed()) {
        const settings = store.get();
        setIslandExpandedBounds(
          islandWindow,
          expanded || settings.islandPinnedExpanded,
          settings.islandPosition,
          settings.islandDisplayId
        );
      }
    },
    searchFiles: async (term: string) => {
      const settings = store.get();
      const raw = fileSearch?.query(term, settings.searchFolders, 16, {
        extensions: settings.fileSearchExtensions,
        excludeGlobs: settings.fileSearchExcludeGlobs,
        maxDepth: settings.fileSearchMaxDepth,
      }) ?? [];
      return attachFileIcons(raw);
    },
    getRecentFiles: async () => attachFileIcons(recentFiles),
    getScratchpad: () => activityDb?.getScratchpad() ?? '',
    saveScratchpad: (markdown: string) => activityDb!.saveScratchpad(markdown),
    getPomodoroState: () => pomodoroState,
    startPausePomodoro,
    resetPomodoro,
    listRules: loadActiveRules,
    saveRules: saveCustomRules,
    previewRule: (rawRule: unknown) => {
      const validated = validateRules([rawRule]);
      if (!validated.valid || validated.rules.length === 0) return false;
      const rule = validated.rules[0];
      const s = store.get();
      const rawSay = Array.isArray(rule.then.say)
        ? rule.then.say[Math.floor(Math.random() * rule.then.say.length)]
        : rule.then.say;
      const say = rule.then.sayKey
        ? translate(s.locale, rule.then.sayKey)
        : rawSay ?? '';
      if (s.hideUntilReminder || !petVisible) {
        triggerWalkReminder(s.muted ? '' : say, rule.then.animation, REACTION_BUBBLE_MS);
        return true;
      }
      clearBriefExpressionTimer();
      currentAnimation = rule.then.animation;
      if (!s.muted) {
        showBubble(say, REACTION_BUBBLE_MS, 'idle');
      } else {
        briefExpressionTimer = setTimeout(() => {
          briefExpressionTimer = null;
          currentAnimation = 'idle';
          broadcastPetState();
        }, REACTION_BUBBLE_MS);
      }
      broadcastPetState();
      return true;
    },
    exportRulesJson: async () => {
      const res = await dialog.showSaveDialog({
        title: 'Export Reaction Rules JSON',
        defaultPath: 'desksprout-rules.json',
        filters: [{ name: 'JSON Files', extensions: ['json'] }],
      });
      if (res.canceled || !res.filePath) return { ok: false };
      try {
        fs.writeFileSync(res.filePath, JSON.stringify(loadActiveRules(), null, 2), 'utf-8');
        return { ok: true, path: res.filePath };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to export rules.' };
      }
    },
    importRulesJson: async () => {
      const res = await dialog.showOpenDialog({
        title: 'Import Reaction Rules JSON',
        properties: ['openFile'],
        filters: [{ name: 'JSON Files', extensions: ['json'] }],
      });
      if (res.canceled || res.filePaths.length === 0) return { ok: false, canceled: true };
      try {
        const rawText = fs.readFileSync(res.filePaths[0], 'utf-8');
        const parsed: unknown = JSON.parse(rawText);
        const validated = validateRules(parsed);
        if (!validated.valid) {
          return { ok: false, errors: validated.errors };
        }
        return { ok: true, rules: validated.rules };
      } catch (err) {
        return {
          ok: false,
          errors: [err instanceof Error ? `Invalid JSON file: ${err.message}` : 'Invalid JSON file.'],
        };
      }
    },
    exportDataJson: async () => {
      const res = await dialog.showSaveDialog({
        title: 'Export DeskSprout Local Data',
        defaultPath: 'desksprout-export.json',
        filters: [{ name: 'JSON Files', extensions: ['json'] }],
      });
      if (res.canceled || !res.filePath) return { ok: false };
      const payload = {
        exportedAt: new Date().toISOString(),
        version: app.getVersion(),
        todos: activityDb?.listTodos() ?? [],
        summaries: activityDb?.getRecentSummaries(90) ?? [],
        rules: loadActiveRules(),
      };
      fs.writeFileSync(res.filePath, JSON.stringify(payload, null, 2), 'utf-8');
      return { ok: true, path: res.filePath };
    },
    exportDataCsv: async () => {
      const res = await dialog.showSaveDialog({
        title: 'Export Activity Summary CSV',
        defaultPath: 'desksprout-activity-summary.csv',
        filters: [{ name: 'CSV Files', extensions: ['csv'] }],
      });
      if (res.canceled || !res.filePath) return { ok: false };
      const csv = formatActivitySummaryCsv(activityDb?.getRecentSummaries(90) ?? []);
      fs.writeFileSync(res.filePath, csv, 'utf-8');
      return { ok: true, path: res.filePath };
    },
    exportProfile: async () => {
      const res = await dialog.showSaveDialog({
        title: 'Export Full DeskSprout Profile',
        defaultPath: 'desksprout-profile.json',
        filters: [{ name: 'DeskSprout Profile JSON', extensions: ['json'] }],
      });
      if (res.canceled || !res.filePath) return { ok: false };
      try {
        const profile: FullProfileExport = {
          formatVersion: 1,
          exportedAt: new Date().toISOString(),
          version: app.getVersion(),
          settings: store.get(),
          rules: loadActiveRules(),
          todos: activityDb?.listTodos() ?? [],
        };
        fs.writeFileSync(res.filePath, JSON.stringify(profile, null, 2), 'utf-8');
        return { ok: true, path: res.filePath };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to export profile.' };
      }
    },
    importProfile: async () => {
      const res = await dialog.showOpenDialog({
        title: 'Import Full DeskSprout Profile',
        properties: ['openFile'],
        filters: [{ name: 'DeskSprout Profile JSON', extensions: ['json'] }],
      });
      if (res.canceled || res.filePaths.length === 0) return { ok: false, canceled: true };
      try {
        const stat = fs.statSync(res.filePaths[0]);
        if (stat.size > 5 * 1024 * 1024) {
          return { ok: false, error: 'Profile file must be 5 MB or smaller.' };
        }
        const parsed: unknown = JSON.parse(fs.readFileSync(res.filePaths[0], 'utf-8'));
        const validated = validateFullProfile(parsed);
        if (!validated.valid) {
          return { ok: false, error: validated.errors.slice(0, 5).join(' ') };
        }
        const { settings, rules, todos } = validated.profile;
        const savedRules = saveCustomRules(rules);
        if (!savedRules.ok) {
          return { ok: false, error: savedRules.errors?.join(' ') ?? 'Failed to save imported rules.' };
        }
        activityDb?.replaceTodos(todos);
        updateSettings(settings);
        return { ok: true, counts: { rules: rules.length, todos: todos.length } };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? `Invalid profile file: ${err.message}` : 'Invalid profile file.' };
      }
    },
    exportAppearancePack,
    importAppearancePack,
    clearHistory: () => {
      activityDb?.clearActivityHistory();
      pomodoroState = { ...pomodoroState, completedSessionsToday: 0 };
      broadcastPomodoroState();
      ruleEngine?.resetSession();
      ruleEngine?.clearCooldowns();
      return true;
    },
    clearHistoryOnly: () => {
      activityDb?.clearActivityHistoryOnly();
      return true;
    },
    clearPomodoroLogs: () => {
      activityDb?.clearPomodoroLogs();
      pomodoroState = { ...pomodoroState, completedSessionsToday: 0 };
      broadcastPomodoroState();
      return true;
    },
    resetCooldowns: () => {
      activityDb?.resetReactionCooldowns();
      ruleEngine?.clearCooldowns();
      return true;
    },
    resetSettings: (keepTodos: boolean) => {
      const defaults = store.resetToDefaults();
      const customRulesPath = getCustomRulesPath();
      if (fs.existsSync(customRulesPath)) {
        try {
          fs.unlinkSync(customRulesPath);
        } catch {
          // Ignore custom rules removal failure.
        }
      }
      ruleEngine = new RuleEngine({
        rules: loadActiveRules(),
        initialCooldowns: activityDb?.getReactionCooldowns() ?? {},
        getSettings: () => store.get(),
        isFocusActive: () => pomodoroState.running && pomodoroState.mode === 'focus',
      });
      if (!keepTodos) {
        activityDb?.clearAllTodos();
      }
      clearDndExpiryTimer();
      syncPollingSettings(defaults);
      syncIdleRoaming(defaults);
      syncFullscreenAutoHide(defaults);
      syncIslandWindow();
      applyStartupSetting();
      syncGlobalHotkeys();
      resetPomodoro('focus');
      broadcastTheme();
      broadcastPetState();
      broadcastSettings();
      return defaults;
    },
    getEffectiveTheme,
    openFile: async (filePath: string) => {
      const err = await shell.openPath(filePath);
      if (err !== '') return false;
      try {
        const stats = fs.statSync(filePath);
        const recent: FileSearchResult = {
          name: path.basename(filePath),
          path: filePath,
          dir: path.dirname(filePath),
          isDirectory: stats.isDirectory(),
          sizeBytes: stats.size,
          modifiedAt: stats.mtimeMs,
        };
        recentFiles = [
          recent,
          ...recentFiles.filter((item) => item.path.toLowerCase() !== filePath.toLowerCase()),
        ].slice(0, 8);
      } catch {
        // A path may disappear between opening it and recording it as recent.
      }
      return true;
    },
    revealFile: (filePath: string) => {
      shell.showItemInFolder(filePath);
      return true;
    },
    pickSearchFolder: async () => {
      const result = await dialog.showOpenDialog({
        title: 'Add Folder to File Search',
        properties: ['openDirectory'],
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      return result.filePaths[0];
    },
    getDefaultSearchFolders: () => getDefaultSearchFolders(),
    getMediaState: () => mediaTracker?.getState() ?? { ...EMPTY_MEDIA_STATE },
    controlMedia: (command: MediaCommand) => mediaTracker?.control(command) ?? Promise.resolve(),
    getUpdaterState: () => appUpdater?.getState() ?? { status: 'dev', currentVersion: app.getVersion() },
    checkUpdatesNow: () =>
      appUpdater?.checkNow() ?? Promise.resolve({ status: 'dev', currentVersion: app.getVersion() }),
    installUpdateNow: () => appUpdater?.installNow(),
    openSettings,
    togglePause,
    getRecentSummary: (days: number) => activityDb?.getRecentSummaries(days) ?? [],
    getActivityInsights: () =>
      activityDb?.getActivityInsights() ?? {
        heatmap30: [],
        heatmap90: [],
        weeklyComparison: {
          thisWeek: { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 },
          lastWeek: { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 },
        },
        streaks: { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 },
      },
    getCategoryOverrides: () => ({ ...categoryOverrides }),
    saveCategoryOverrides: (overrides: unknown) => {
      categoryOverrides = saveUserCategoryOverrides(getUserCategoriesPath(), overrides);
      for (const processName of Object.keys(categoryOverrides)) {
        activityDb?.removeUncategorizedProcess(processName);
      }
      return { ...categoryOverrides };
    },
    getQuickClassify: (limit: number) => activityDb?.getUncategorizedCounts(limit) ?? [],
    dismissUncategorized: (processName: string) =>
      activityDb?.removeUncategorizedProcess(processName) ?? false,
    getDefaultExclusions: () => getDefaultExcludedApps(undefined, store.get().enabledExclusionGroups),
    getExclusionPresets: () => getExclusionPresets(),
    getPrivacyStatus: () => privacyLiveState,
    listRunningApps: () => listRunningProcessNames(),
    getPrivacySelfAudit: () => buildPrivacySelfAudit(),
    getChangelogEntries: () => loadChangelog(),
    getAppVersion: () => app.getVersion(),
    getResourceDiagnostics: (): ResourceDiagnostics => ({
      activePollingIntervalMs:
        tracker?.getActivePollIntervalMs() ??
        store.get().adaptivePollingIntervalSeconds * 1000 * (onBatteryPower ? 2 : 1),
      databaseSizeBytes: fs.existsSync(databasePath) ? fs.statSync(databasePath).size : 0,
      fileSearchCacheEntries: fileSearch?.getCacheCount() ?? 0,
      appMemoryBytes: app.getAppMetrics().reduce((total, metric) => total + metric.memory.workingSetSize * 1024, 0),
    }),
    getWellnessToday: () => getWellnessToday(),
    logWellnessBreak: () => {
      const before = getWellnessToday();
      const after = activityDb?.incrementBreaksTaken(1) ?? before;
      dismissActiveBreak();
      broadcastWellnessStats(after);
      maybeCelebrateWellnessGoal(before, after);
      return after;
    },
    logWellnessHydration: () => {
      const before = getWellnessToday();
      const after = activityDb?.incrementHydrationGlasses(1) ?? before;
      broadcastWellnessStats(after);
      broadcastPetState();
      maybeCelebrateWellnessGoal(before, after);
      return after;
    },
    snoozeBreak: (ruleId: string | null) => {
      if (ruleId) {
        ruleEngine?.snoozeRule(ruleId, 5 * 60 * 1000);
      }
      dismissActiveBreak();
    },
    skipBreak: () => {
      dismissActiveBreak();
    },
    getContributors: () => loadContributors(),
    openExternalLink: (key: ExternalLinkKey) => {
      void shell.openExternal(COMMUNITY_LINKS[key]);
    },
  });

  petWindow = createPetWindow(store.get().petPosition, store.get().petDisplayId);
  petWindow.on('closed', () => {
    petWindow = null;
  });

  // In v0.2.1 hide-until-reminder mode, hide the pet after first-run consent is settled.
  if (store.get().hideUntilReminder && store.get().consentPromptDismissed) {
    petVisible = false;
    petWindow.once('ready-to-show', () => {
      petWindow?.hide();
    });
  }
  syncFullscreenAutoHide();
  syncIdleRoaming();

  syncIslandWindow();

  const recoverWindowPlacement = () => {
    const settings = store.get();
    if (petWindow && !petWindow.isDestroyed()) {
      if (walkPhase !== 'none') {
        stopWalkAnimation();
        currentBubbleText = null;
        currentAnimation = 'idle';
      }
      const target = resolveDisplay(settings.petDisplayId);
      const targetIsConnected =
        settings.petDisplayId === 'primary' ||
        screen.getAllDisplays().some((display) => String(display.id) === settings.petDisplayId);
      const saved = settings.petPosition;
      const pos =
        targetIsConnected && saved.x !== null && saved.y !== null
          ? clampPositionToDisplay(saved.x, saved.y, target)
          : getDefaultPetPosition(target);
      petWindow.setPosition(pos.x, pos.y, false);
      stripWin32TitleBar(petWindow);
      if (targetIsConnected && (pos.x !== saved.x || pos.y !== saved.y)) {
        store.update({ petPosition: pos });
      }
      if (petVisible && !petWindow.isVisible()) petWindow.showInactive();
      broadcastPetState();
    }
    if (islandWindow && !islandWindow.isDestroyed()) {
      setIslandExpandedBounds(
        islandWindow,
        islandExpandedState,
        settings.islandPosition,
        settings.islandDisplayId
      );
    }
    broadcastDisplayOptions();
  };
  screen.on('display-added', recoverWindowPlacement);
  screen.on('display-removed', recoverWindowPlacement);
  screen.on('display-metrics-changed', recoverWindowPlacement);

  appTray = new AppTray(
    {
      onShow: showPet,
      onHide: hidePet,
      onTogglePause: () => {
        togglePause();
      },
      onTogglePomodoro: startPausePomodoro,
      onToggleGhostMode: toggleGhostMode,
      onToggleMute: toggleMute,
      onSelectPet: (selectedPet) => {
        updateSettings({ selectedPet });
      },
      onSelectTheme: (theme) => {
        updateSettings({ theme });
      },
      onSetDnd: setDnd,
      onOpenIsland: openIsland,
      onStartFocus25m: startFocus25m,
      onResetPetPosition: resetPetToDefaultPosition,
      onCheckUpdates: () => {
        void appUpdater?.checkNow();
      },
      onSetDoubleClickAction: (trayDoubleClickAction) => {
        updateSettings({ trayDoubleClickAction });
      },
      onDoubleClick: handleTrayDoubleClick,
      onOpenSettings: openSettings,
      onQuit: () => {
        app.quit();
      },
    },
    buildTrayState()
  );
  scheduleDndExpiry();

  tracker = new ActivityTracker({
    getSettings: () => store.get(),
    getCategoryOverrides: () => categoryOverrides,
    onObservation: handleObservation,
    onExcluded: handleExcludedApp,
    pollIntervalMs: store.get().adaptivePollingIntervalSeconds * 1000,
  });
  mediaTracker = new MediaTracker(broadcastMediaState);
  onBatteryPower = powerMonitor.isOnBatteryPower();
  syncPollingSettings();
  tracker.start();
  mediaTracker.start();

  powerMonitor.on('on-battery', () => {
    onBatteryPower = true;
    syncPollingSettings();
  });
  powerMonitor.on('on-ac', () => {
    onBatteryPower = false;
    syncPollingSettings();
  });
  powerMonitor.on('suspend', () => {
    tracker?.stop();
    mediaTracker?.stop();
    stopPowerShellWorker();
    activityDb?.flushIfDirty();
  });
  powerMonitor.on('resume', () => {
    syncPollingSettings();
    tracker?.start();
    mediaTracker?.start();
  });

  appUpdater.checkOnLaunch();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showPet();
  });

  app.whenReady().then(() => {
    void initApp();
  });

  app.on('window-all-closed', () => {
    // Keep DeskSprout running in the system tray when windows are hidden/closed.
  });

  app.on('before-quit', () => {
    globalShortcut.unregisterAll();
    if (pomodoroTimer) {
      clearInterval(pomodoroTimer);
      pomodoroTimer = null;
    }
    stopWalkAnimation();
    clearBriefExpressionTimer();
    clearBubbleTimer();
    clearDbFlushTimer();
    clearTodoCheckTimer();
    clearDndExpiryTimer();
    tracker?.stop();
    tracker = null;
    mediaTracker?.stop();
    mediaTracker = null;
    stopPowerShellWorker();
    ruleEngine = null;
    activityDb?.close();
    activityDb = null;
    appTray?.destroy();
    appTray = null;
  });
}
