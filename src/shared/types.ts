export const ANIMATION_STATES = [
  'idle',
  'coding',
  'glasses',
  'sleepy',
  'yawn',
  'half-awake',
  'proud',
  'cozy-smile',
  'squint',
  'shy',
  'sleepy-left',
  'sleepy-right',
  'blanket-tuck',
  'reading',
  'mug-sip',
  'tail-flick',
  'low-battery',
  'stretch',
  'wave',
  'happy',
  'celebrate',
  'focus-flame',
  'hydrate',
  'thinking',
  'music-bop',
  'meditate',
] as const;

export type AnimationState = (typeof ANIMATION_STATES)[number];

export const ACTIVITY_CATEGORIES = [
  'coding',
  'design',
  'writing',
  'communication',
  'media',
  'research',
  'general',
  'idle',
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const RULE_CATEGORIES = [
  'coding',
  'design',
  'writing',
  'communication',
  'media',
  'research',
  'general',
  'idle',
  'any',
] as const;

export type RuleCategory = (typeof RULE_CATEGORIES)[number];

export type ReactionCategoryFilters = Record<ActivityCategory, boolean>;

export const DEFAULT_REACTION_CATEGORY_FILTERS: ReactionCategoryFilters = {
  coding: true,
  design: true,
  writing: true,
  communication: true,
  media: true,
  research: true,
  general: true,
  idle: true,
};

export type CategoryOverrides = Record<string, ActivityCategory>;

export interface UncategorizedCountEntry {
  processName: string;
  count: number;
  lastSeenAt: number;
}

export const PET_IDS = [
  'sprout',
  'kitty',
  'bunny',
  'robot',
  'male',
  'female',
  'fox',
  'frog',
  'panda',
  'ghost',
  'owlet',
  'cactus',
  'custom',
] as const;

export type PetId = (typeof PET_IDS)[number];

export const COZY_ACCESSORIES = [
  'beanie',
  'scarf',
  'headphones',
  'coffee-mug',
  'sunhat',
  'wizard-hat',
  'bow-tie',
  'leaf-crown',
  'winter-earmuffs',
  'bandana',
] as const;
export type CozyAccessory = (typeof COZY_ACCESSORIES)[number];

export const AMBIENT_SOUNDS = [
  'off',
  'soft-rain',
  'brown-noise',
  'pink-noise',
  'gentle-wind',
  'cafe-hum',
] as const;

export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];

export const CHIME_STYLES = ['bell', 'marimba', 'soft-pop', 'silent'] as const;

export type ChimeStyle = (typeof CHIME_STYLES)[number];

export const CHIME_EVENTS = [
  'pomodoro-start',
  'pomodoro-break',
  'pomodoro-complete',
  'todo-reminder',
] as const;

export type ChimeEvent = (typeof CHIME_EVENTS)[number];

export const AMBIENT_SLEEP_TIMERS = ['off', '15m', '30m', '60m', 'follow-focus'] as const;

export type AmbientSleepTimer = (typeof AMBIENT_SLEEP_TIMERS)[number];

export const BREATHING_PATTERNS = ['box', '4-7-8', 'off'] as const;

export type BreathingPattern = (typeof BREATHING_PATTERNS)[number];

export const WELLNESS_PRESET_KEYS = [
  'eyeRest',
  'hydration',
  'posture',
  'deskStretch',
] as const;

export type WellnessPresetKey = (typeof WELLNESS_PRESET_KEYS)[number];

export interface WellnessPresetConfig {
  enabled: boolean;
  intervalMinutes: number;
}

export type WellnessPresets = Record<WellnessPresetKey, WellnessPresetConfig>;

export const DEFAULT_WELLNESS_PRESETS: WellnessPresets = {
  eyeRest: { enabled: true, intervalMinutes: 20 },
  hydration: { enabled: true, intervalMinutes: 60 },
  posture: { enabled: true, intervalMinutes: 45 },
  deskStretch: { enabled: true, intervalMinutes: 50 },
};

export interface WellnessDailyStats {
  day: string;
  breaksTaken: number;
  hydrationGlasses: number;
}

export type BreakReminderKind = 'stretch' | 'eye-rest' | 'hydration' | 'posture' | 'pomodoro-break';

export const SEASONAL_MOODS = [
  'off',
  'rainy-window',
  'hot-cocoa',
  'lamp-glow',
  'snowflake',
  'autumn-leaves',
  'cherry-blossoms',
  'fireflies',
  'rainbow-mist',
] as const;
export type SeasonalMood = (typeof SEASONAL_MOODS)[number];

export const AVATAR_HAIR_STYLES = ['short', 'quiff', 'curly', 'long', 'bob', 'bun', 'ponytail', 'buzz', 'braids', 'afro'] as const;
export const AVATAR_EYE_SHAPES = ['round', 'almond', 'wide'] as const;
export const AVATAR_FACIAL_HAIR = ['none', 'stubble', 'beard', 'mustache'] as const;
export const AVATAR_OUTFIT_STYLES = ['tee', 'hoodie', 'sweater', 'blazer'] as const;
export const AVATAR_GLASSES_FRAMES = ['round', 'square', 'aviator'] as const;

export interface AvatarConfig {
  skinTone: string;
  hairStyle: (typeof AVATAR_HAIR_STYLES)[number];
  hairColor: string;
  outfitColor: string;
  accessory: 'none' | 'glasses' | 'headphones';
  eyeShape: (typeof AVATAR_EYE_SHAPES)[number];
  eyeColor: string;
  facialHair: (typeof AVATAR_FACIAL_HAIR)[number];
  outfitStyle: (typeof AVATAR_OUTFIT_STYLES)[number];
  glassesFrame: (typeof AVATAR_GLASSES_FRAMES)[number];
  blushIntensity: number;
  freckles: boolean;
  mole: boolean;
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinTone: '#f1c29b',
  hairStyle: 'short',
  hairColor: '#2c1e16',
  outfitColor: '#10b981',
  accessory: 'none',
  eyeShape: 'round',
  eyeColor: '#1e293b',
  facialHair: 'none',
  outfitStyle: 'tee',
  glassesFrame: 'round',
  blushIntensity: 0.35,
  freckles: false,
  mole: false,
};

export const AVATAR_PRESET_SLOTS = 6;

export const STICKER_PACKS = [
  'botanical',
  'cozy',
  'sparkle',
  'retro-pixel',
  'weather',
  'minimal-mono',
  'none',
] as const;

export type StickerPack = (typeof STICKER_PACKS)[number];

export const STICKER_POSITIONS = ['top-right', 'top-left', 'floating-above'] as const;
export type StickerPosition = (typeof STICKER_POSITIONS)[number];

export interface AppearancePack {
  formatVersion: 1;
  name: string;
  theme: ThemeId;
  customAccentColor: string | null;
  stickerPack: StickerPack;
  stickerPosition: StickerPosition;
  stickerSize: number;
}

export interface FullProfileExport {
  formatVersion: 1;
  exportedAt: string;
  version: string;
  settings: AppSettings;
  rules: ReactionRule[];
  todos: TodoItem[];
}

export const THEME_IDS = [
  'system',
  'emerald-dark',
  'daylight-light',
  'ocean-dusk',
  'sunset-blossom',
  'midnight-slate',
  'nordic-frost',
  'solarized-warm',
  'high-contrast',
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const UI_FONT_SCALES = [90, 100, 110, 120] as const;

export type UiFontScale = (typeof UI_FONT_SCALES)[number];

export const SETTINGS_DENSITIES = ['comfortable', 'compact'] as const;

export type SettingsDensity = (typeof SETTINGS_DENSITIES)[number];

export const TRAY_DOUBLE_CLICK_ACTIONS = [
  'toggle-pet',
  'open-settings',
  'toggle-focus',
  'open-island',
] as const;

export type TrayDoubleClickAction = (typeof TRAY_DOUBLE_CLICK_ACTIONS)[number];

export const SUPPORTED_LOCALES = ['system', 'en', 'hi', 'gu', 'es', 'fr', 'ja'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const ISLAND_POSITIONS = ['top-left', 'top-center', 'top-right'] as const;

export type IslandPosition = (typeof ISLAND_POSITIONS)[number];

export const ISLAND_COMPACT_MODES = [
  'clock-pomodoro',
  'media-marquee',
  'pet-status',
  'minimal',
] as const;
export type IslandCompactMode = (typeof ISLAND_COMPACT_MODES)[number];

export type WalkPhase = 'none' | 'in' | 'stay' | 'out';

export const RULE_TRIGGERS = ['duration', 'return-from-idle', 'category-change'] as const;

export type RuleTrigger = (typeof RULE_TRIGGERS)[number];

export interface RuleHoursWindow {
  start: string;
  end: string;
}

export interface RuleCondition {
  category: RuleCategory;
  minutes: number;
  onChange?: boolean;
  trigger?: RuleTrigger;
  days?: number[];
  hours?: RuleHoursWindow;
  duringFocus?: boolean;
}

export interface RuleAction {
  animation: AnimationState;
  say?: string | string[];
  sayKey?: string;
}

export interface ReactionRule {
  id: string;
  enabled?: boolean;
  priority?: number;
  when: RuleCondition;
  then: RuleAction;
  cooldownMinutes: number;
}

export interface TriggeredReaction {
  ruleId: string;
  animation: AnimationState;
  say?: string;
  sayKey?: string;
  triggeredAt: number;
}

export type PrivacySkipReason = 'no-consent' | 'paused' | 'excluded' | 'empty';

export const EXCLUSION_GROUP_IDS = [
  'passwordManagers',
  'cryptoWallets',
  'finance',
  'privateBrowsers',
  'remoteVpn',
] as const;

export type ExclusionGroupId = (typeof EXCLUSION_GROUP_IDS)[number];

export const DEFAULT_ENABLED_EXCLUSION_GROUPS: ExclusionGroupId[] = [
  'passwordManagers',
  'finance',
];

export interface ExclusionPresetGroup {
  id: ExclusionGroupId;
  label: string;
  description: string;
  apps: string[];
}

export type PrivacyLiveState = 'off' | 'paused' | 'excluded' | 'active';

export interface PrivacyAuditFile {
  name: string;
  path: string;
  exists: boolean;
  sizeBytes: number;
}

export interface PrivacySelfAudit {
  userDataPath: string;
  files: PrivacyAuditFile[];
  totalBytes: number;
  outboundActivityEndpoints: number;
  updateCheckNote: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  highlights: string[];
}

export interface ActivityObservation {
  category: ActivityCategory;
  processName: string | null;
  idleSeconds: number;
  timestamp: number;
}

export interface DailySummaryEntry {
  day: string;
  coding: number;
  design: number;
  writing: number;
  communication: number;
  media: number;
  research: number;
  general: number;
  idle: number;
  focusSeconds: number;
  completedSessions: number;
}

export const DATA_RETENTION_OPTIONS = [0, 30, 90, 365] as const;

export type DataRetentionDays = (typeof DATA_RETENTION_OPTIONS)[number];

export interface HeatmapDayEntry {
  day: string;
  focusSeconds: number;
  completedSessions: number;
  activitySeconds: number;
  intensitySeconds: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface WeeklyBucketStats {
  focusSeconds: number;
  completedSessions: number;
  breaksTaken: number;
}

export interface WeeklyComparisonStats {
  thisWeek: WeeklyBucketStats;
  lastWeek: WeeklyBucketStats;
}

export interface FocusStreakStats {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
}

export interface ActivityInsights {
  heatmap30: HeatmapDayEntry[];
  heatmap90: HeatmapDayEntry[];
  weeklyComparison: WeeklyComparisonStats;
  streaks: FocusStreakStats;
}

export interface Contributor {
  name: string;
  role: string;
  note?: string;
  url?: string;
}

export const DEFAULT_TODO_TAGS = ['work', 'personal', 'focus'] as const;

export type TodoSortMode = 'due' | 'priority' | 'created' | 'manual';

export interface TodoItem {
  id: number;
  text: string;
  dueAt: number | null;
  done: boolean;
  remindedAt: number | null;
  createdAt: number;
  completedAt: number | null;
  recurrence: TodoRecurrence;
  priority: TodoPriority;
  tag: string;
  parentId: number | null;
  sortOrder: number;
}

export type TodoRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly';
export type TodoPriority = 'normal' | 'high';
export type TodoSnooze = '10m' | '1h' | 'tomorrow';

export interface FileSearchResult {
  name: string;
  path: string;
  dir: string;
  isDirectory: boolean;
  sizeBytes: number;
  modifiedAt: number;
  iconDataUrl?: string;
}

export interface MediaState {
  available: boolean;
  title: string;
  artist: string;
  album: string;
  playbackStatus: 'playing' | 'paused' | 'stopped' | 'unknown';
  appName: string;
}

export type MediaCommand = 'playPause' | 'next' | 'previous';

export interface PomodoroState {
  mode: 'focus' | 'break' | 'longBreak';
  running: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  completedSessionsToday: number;
}

export interface UpdaterState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'downloaded'
    | 'up-to-date'
    | 'error'
    | 'dev';
  currentVersion: string;
  latestVersion?: string;
  progress?: number;
  error?: string;
}

export interface PetPosition {
  x: number | null;
  y: number | null;
}

export interface PetRoamingBounds {
  left: number;
  right: number;
}

export interface DisplayOption {
  id: string;
  label: string;
  isPrimary: boolean;
  scaleFactor: number;
}

export const HOTKEY_ACTIONS = [
  'openIsland',
  'togglePet',
  'toggleGhostMode',
  'toggleMute',
  'toggleFocusTimer',
  'quickAddTodo',
  'triggerPetWave',
  'openSettings',
] as const;

export type HotkeyAction = (typeof HOTKEY_ACTIONS)[number];

export type HotkeyBindings = Record<HotkeyAction, string>;

export const DEFAULT_HOTKEY_BINDINGS: HotkeyBindings = {
  openIsland: 'Alt+Space',
  togglePet: 'Alt+P',
  toggleGhostMode: 'Alt+G',
  toggleMute: 'Alt+M',
  toggleFocusTimer: 'Alt+F',
  quickAddTodo: 'Alt+T',
  triggerPetWave: 'Alt+W',
  openSettings: 'Alt+,',
};

export interface HotkeyStatus {
  enabled: boolean;
  errors: Partial<Record<HotkeyAction, string>>;
}

export interface ResourceDiagnostics {
  activePollingIntervalMs: number;
  databaseSizeBytes: number;
  fileSearchCacheEntries: number;
  appMemoryBytes: number;
}

export interface AppSettings {
  trackingConsent: boolean;
  trackingPaused: boolean;
  consentPromptDismissed: boolean;
  muted: boolean;
  petScale: number;
  petOpacity: number;
  petHoverOpacity: number;
  petPosition: PetPosition;
  petDisplayId: string;
  petPositionLocked: boolean;
  petGhostMode: boolean;
  petSnapToEdge: boolean;
  hideOnFullscreen: boolean;
  idleRoamingEnabled: boolean;
  idleRoamingSpeed: number;
  idleRoamingBounds: PetRoamingBounds;
  idleThresholdSeconds: number;
  adaptivePollingIntervalSeconds: number;
  longSessionMinutes: number;
  breakReminderMinutes: number;
  excludedApps: string[];
  reactionCategories: ReactionCategoryFilters;
  locale: Locale;
  hideUntilReminder: boolean;
  selectedPet: PetId;
  stickerPack: StickerPack;
  stickerPosition: StickerPosition;
  stickerSize: number;
  islandEnabled: boolean;
  islandPosition: IslandPosition;
  islandDisplayId: string;
  islandAutoMinimizeMs: number;
  islandHoverExpandMs: number;
  islandPinnedExpanded: boolean;
  islandCompactMode: IslandCompactMode;
  searchFolders: string[];
  fileSearchExtensions: string[];
  fileSearchExcludeGlobs: string[];
  fileSearchMaxDepth: number;
  autoUpdateEnabled: boolean;
  theme: ThemeId;
  customAccentColor: string | null;
  glassyUi: boolean;
  uiFontScale: UiFontScale;
  speechBubbleDurationSeconds: number;
  speechBubbleHighContrast: boolean;
  settingsDensity: SettingsDensity;
  trayDoubleClickAction: TrayDoubleClickAction;
  dndUntil: number | null;
  launchAtStartup: boolean;
  hotkeysEnabled: boolean;
  hotkeys: HotkeyBindings;
  petContextMenuEnabled: boolean;
  focusMinutes: number;
  focusBreakMinutes: number;
  longBreakMinutes: number;
  autoStartNextPhase: boolean;
  dailyFocusGoalMinutes: number;
  avatarConfig: AvatarConfig;
  avatarPresets: Array<AvatarConfig | null>;
  cozyAccessories: CozyAccessory[];
  cozyAccessoryColors: Partial<Record<CozyAccessory, string>>;
  seasonalMood: SeasonalMood;
  reducedMotion: boolean;
  musicBopEnabled: boolean;
  ambientSound: AmbientSound;
  ambientVolume: number;
  ambientMuted: boolean;
  chimeVolume: number;
  chimeStyle: ChimeStyle;
  chimePomodoroEnabled: boolean;
  chimeTodoEnabled: boolean;
  ambientAutoFadeIdle: boolean;
  ambientAutoFadeMedia: boolean;
  ambientSleepTimer: AmbientSleepTimer;
  breathingPattern: BreathingPattern;
  wellnessPresets: WellnessPresets;
  dailyBreaksGoal: number;
  dailyHydrationGoal: number;
  dataRetentionDays: DataRetentionDays;
  enabledExclusionGroups: ExclusionGroupId[];
  lastSeenVersion: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  trackingConsent: false,
  trackingPaused: false,
  consentPromptDismissed: false,
  muted: false,
  petScale: 1.0,
  petOpacity: 100,
  petHoverOpacity: 100,
  petPosition: { x: null, y: null },
  petDisplayId: 'primary',
  petPositionLocked: false,
  petGhostMode: false,
  petSnapToEdge: false,
  hideOnFullscreen: false,
  idleRoamingEnabled: false,
  idleRoamingSpeed: 18,
  idleRoamingBounds: { left: 10, right: 90 },
  idleThresholdSeconds: 180,
  adaptivePollingIntervalSeconds: 5,
  longSessionMinutes: 50,
  breakReminderMinutes: 5,
  excludedApps: [],
  reactionCategories: { ...DEFAULT_REACTION_CATEGORY_FILTERS },
  locale: 'en',
  hideUntilReminder: true,
  selectedPet: 'sprout',
  stickerPack: 'botanical',
  stickerPosition: 'top-right',
  stickerSize: 26,
  islandEnabled: true,
  islandPosition: 'top-center',
  islandDisplayId: 'primary',
  islandAutoMinimizeMs: 1500,
  islandHoverExpandMs: 350,
  islandPinnedExpanded: false,
  islandCompactMode: 'clock-pomodoro',
  searchFolders: [],
  fileSearchExtensions: [],
  fileSearchExcludeGlobs: [],
  fileSearchMaxDepth: 4,
  autoUpdateEnabled: true,
  theme: 'emerald-dark',
  customAccentColor: null,
  glassyUi: true,
  uiFontScale: 100,
  speechBubbleDurationSeconds: 6,
  speechBubbleHighContrast: false,
  settingsDensity: 'comfortable',
  trayDoubleClickAction: 'toggle-pet',
  dndUntil: null,
  launchAtStartup: false,
  hotkeysEnabled: true,
  hotkeys: { ...DEFAULT_HOTKEY_BINDINGS },
  petContextMenuEnabled: true,
  focusMinutes: 25,
  focusBreakMinutes: 5,
  longBreakMinutes: 15,
  autoStartNextPhase: false,
  dailyFocusGoalMinutes: 120,
  avatarConfig: DEFAULT_AVATAR_CONFIG,
  avatarPresets: Array.from({ length: AVATAR_PRESET_SLOTS }, () => null),
  cozyAccessories: [],
  cozyAccessoryColors: {},
  seasonalMood: 'off',
  reducedMotion: false,
  musicBopEnabled: false,
  ambientSound: 'off',
  ambientVolume: 50,
  ambientMuted: false,
  chimeVolume: 65,
  chimeStyle: 'bell',
  chimePomodoroEnabled: true,
  chimeTodoEnabled: true,
  ambientAutoFadeIdle: true,
  ambientAutoFadeMedia: true,
  ambientSleepTimer: 'off',
  breathingPattern: 'box',
  wellnessPresets: {
    eyeRest: { ...DEFAULT_WELLNESS_PRESETS.eyeRest },
    hydration: { ...DEFAULT_WELLNESS_PRESETS.hydration },
    posture: { ...DEFAULT_WELLNESS_PRESETS.posture },
    deskStretch: { ...DEFAULT_WELLNESS_PRESETS.deskStretch },
  },
  dailyBreaksGoal: 6,
  dailyHydrationGoal: 8,
  dataRetentionDays: 0,
  enabledExclusionGroups: [...DEFAULT_ENABLED_EXCLUSION_GROUPS],
  lastSeenVersion: '',
};

export interface PetState {
  animation: AnimationState;
  bubbleText: string | null;
  muted: boolean;
  scale: number;
  opacity: number;
  hoverOpacity: number;
  positionLocked: boolean;
  ghostMode: boolean;
  roamingEnabled: boolean;
  trackingConsent: boolean;
  trackingPaused: boolean;
  consentPromptDismissed: boolean;
  selectedPet: PetId;
  customPetDataUrl: string | null;
  customPetDataUrls: Partial<Record<AnimationState, string>>;
  stickerPack: StickerPack;
  stickerPosition: StickerPosition;
  stickerSize: number;
  walkPhase: WalkPhase;
  activeTodoReminderId: number | null;
  hideUntilReminder: boolean;
  todos: TodoItem[];
  todoStreak: number;
  petVisible: boolean;
  theme: ThemeId;
  effectiveTheme: Exclude<ThemeId, 'system'>;
  customAccentColor: string | null;
  glassyUi: boolean;
  uiFontScale: UiFontScale;
  speechBubbleDurationSeconds: number;
  speechBubbleHighContrast: boolean;
  avatarConfig: AvatarConfig;
  cozyAccessories: CozyAccessory[];
  cozyAccessoryColors: Partial<Record<CozyAccessory, string>>;
  seasonalMood: SeasonalMood;
  reducedMotion: boolean;
  ambientSound: AmbientSound;
  ambientVolume: number;
  ambientMuted: boolean;
  chimeVolume: number;
  chimeStyle: ChimeStyle;
  chimePomodoroEnabled: boolean;
  chimeTodoEnabled: boolean;
  ambientAutoFadeIdle: boolean;
  ambientAutoFadeMedia: boolean;
  ambientSleepTimer: AmbientSleepTimer;
  systemMediaPlaying: boolean;
  pomodoroRunning: boolean;
  pomodoroMode: PomodoroState['mode'];
  isSystemIdle: boolean;
  activeBreakKind: BreakReminderKind | null;
  activeBreakRuleId: string | null;
  breathingPattern: BreathingPattern;
  wellnessStats: WellnessDailyStats;
  dailyBreaksGoal: number;
  dailyHydrationGoal: number;
}

export const COMMUNITY_LINKS = {
  discord: 'https://discord.gg/6cZUxZyX25',
} as const;

export type ExternalLinkKey = keyof typeof COMMUNITY_LINKS;

export interface DeskSproutAPI {
  pet: {
    setIgnoreMouseEvents: (ignore: boolean) => void;
    setDragging: (dragging: boolean) => void;
    savePosition: (x: number, y: number) => Promise<void>;
    moveBy: (dx: number, dy: number) => void;
    resetPosition: (displayId: string) => Promise<void>;
    getState: () => Promise<PetState>;
    onStateChange: (cb: (state: PetState) => void) => () => void;
    setConsent: (accepted: boolean) => Promise<PetState>;
    show: () => Promise<void>;
    hide: () => Promise<void>;
    importCustomPet: (mode: 'file' | 'folder') => Promise<{
      ok: boolean;
      dataUrl?: string;
      dataUrls?: Partial<Record<AnimationState, string>>;
      error?: string;
    }>;
    clearCustomPet: () => Promise<void>;
    triggerWalkPreview: () => Promise<void>;
    showContextMenu: () => void;
    onOpenQuickTodo: (cb: () => void) => () => void;
    onChime: (cb: (event: ChimeEvent) => void) => () => void;
  };
  todos: {
    list: () => Promise<TodoItem[]>;
    add: (
      text: string,
      dueAt: number | null,
      recurrence: TodoRecurrence,
      priority: TodoPriority,
      tag?: string,
      parentId?: number | null
    ) => Promise<TodoItem>;
    toggle: (id: number) => Promise<TodoItem | null>;
    remove: (id: number) => Promise<boolean>;
    update: (
      id: number,
      text: string,
      dueAt: number | null,
      recurrence: TodoRecurrence,
      priority: TodoPriority,
      tag?: string
    ) => Promise<TodoItem | null>;
    snooze: (id: number, duration: TodoSnooze) => Promise<boolean>;
    clearCompleted: () => Promise<number>;
    reorder: (orderedIds: number[]) => Promise<void>;
    getStreak: () => Promise<number>;
  };
  island: {
    setIgnoreMouseEvents: (ignore: boolean) => void;
    setExpanded: (expanded: boolean) => void;
    onRequestCollapse: (cb: () => void) => () => void;
  };
  scratchpad: {
    get: () => Promise<string>;
    save: (markdown: string) => Promise<void>;
  };
  pomodoro: {
    getState: () => Promise<PomodoroState>;
    onStateChange: (cb: (state: PomodoroState) => void) => () => void;
    startPause: () => Promise<PomodoroState>;
    reset: (mode?: 'focus' | 'break' | 'longBreak') => Promise<PomodoroState>;
  };
  rules: {
    list: () => Promise<ReactionRule[]>;
    save: (rules: ReactionRule[]) => Promise<{ ok: boolean; errors?: string[]; rules?: ReactionRule[] }>;
    preview: (rule: ReactionRule) => Promise<boolean>;
    exportJson: () => Promise<{ ok: boolean; path?: string; error?: string }>;
    importJson: () => Promise<{ ok: boolean; rules?: ReactionRule[]; errors?: string[]; canceled?: boolean }>;
  };
  data: {
    exportJson: () => Promise<{ ok: boolean; path?: string }>;
    exportCsv: () => Promise<{ ok: boolean; path?: string }>;
    exportProfile: () => Promise<{ ok: boolean; path?: string; error?: string }>;
    importProfile: () => Promise<{ ok: boolean; error?: string; canceled?: boolean; counts?: { rules: number; todos: number } }>;
    clearHistory: () => Promise<boolean>;
    clearHistoryOnly: () => Promise<boolean>;
    clearPomodoroLogs: () => Promise<boolean>;
    resetCooldowns: () => Promise<boolean>;
    resetSettings: (keepTodos: boolean) => Promise<AppSettings>;
  };
  appearancePack: {
    export: () => Promise<{ ok: boolean; path?: string; error?: string }>;
    import: () => Promise<{ ok: boolean; error?: string }>;
  };
  search: {
    query: (term: string) => Promise<FileSearchResult[]>;
    getRecentFiles: () => Promise<FileSearchResult[]>;
    openFile: (filePath: string) => Promise<boolean>;
    revealFile: (filePath: string) => Promise<boolean>;
    pickFolder: () => Promise<string | null>;
    getDefaultFolders: () => Promise<string[]>;
  };
  media: {
    getState: () => Promise<MediaState>;
    onStateChange: (cb: (state: MediaState) => void) => () => void;
    control: (command: MediaCommand) => Promise<void>;
  };
  updater: {
    getState: () => Promise<UpdaterState>;
    onStateChange: (cb: (state: UpdaterState) => void) => () => void;
    checkNow: () => Promise<UpdaterState>;
    installNow: () => Promise<void>;
  };
  settings: {
    get: () => Promise<AppSettings>;
    getDisplays: () => Promise<DisplayOption[]>;
    onDisplaysChanged: (cb: (displays: DisplayOption[]) => void) => () => void;
    update: (patch: Partial<AppSettings>) => Promise<AppSettings>;
    onChanged: (cb: (settings: AppSettings) => void) => () => void;
    open: () => Promise<void>;
  };
  hotkeys: {
    getStatus: () => Promise<HotkeyStatus>;
    onStatusChanged: (cb: (status: HotkeyStatus) => void) => () => void;
  };
  theme: {
    getEffective: () => Promise<Exclude<ThemeId, 'system'>>;
    onChanged: (cb: (payload: {
      theme: ThemeId;
      effectiveTheme: Exclude<ThemeId, 'system'>;
      customAccentColor: string | null;
      glassyUi: boolean;
    }) => void) => () => void;
  };
  tracking: {
    togglePause: () => Promise<boolean>;
  };
  summary: {
    getRecent: (days?: number) => Promise<DailySummaryEntry[]>;
    getInsights: () => Promise<ActivityInsights>;
  };
  categories: {
    getOverrides: () => Promise<CategoryOverrides>;
    saveOverrides: (overrides: CategoryOverrides) => Promise<CategoryOverrides>;
    getQuickClassify: (limit?: number) => Promise<UncategorizedCountEntry[]>;
    dismissUncategorized: (processName: string) => Promise<boolean>;
  };
  exclusions: {
    getDefaults: () => Promise<string[]>;
    getPresets: () => Promise<ExclusionPresetGroup[]>;
  };
  privacy: {
    getStatus: () => Promise<PrivacyLiveState>;
    onStatusChanged: (cb: (status: PrivacyLiveState) => void) => () => void;
    listRunningApps: () => Promise<string[]>;
    getSelfAudit: () => Promise<PrivacySelfAudit>;
  };
  changelog: {
    getEntries: () => Promise<ChangelogEntry[]>;
    getCurrentVersion: () => Promise<string>;
  };
  diagnostics: {
    getResources: () => Promise<ResourceDiagnostics>;
  };
  wellness: {
    getToday: () => Promise<WellnessDailyStats>;
    logBreak: () => Promise<WellnessDailyStats>;
    logHydration: () => Promise<WellnessDailyStats>;
    snoozeBreak: (ruleId: string | null) => Promise<void>;
    skipBreak: () => Promise<void>;
    onStatsChanged: (cb: (stats: WellnessDailyStats) => void) => () => void;
  };
  contributors: {
    get: () => Promise<Contributor[]>;
  };
  links: {
    openExternal: (key: ExternalLinkKey) => Promise<void>;
  };
}
