import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  AMBIENT_SLEEP_TIMERS,
  AMBIENT_SOUNDS,
  AmbientSleepTimer,
  AmbientSound,
  ANIMATION_STATES,
  AnimationState,
  AppSettings,
  AppearancePack,
  FullProfileExport,
  AvatarConfig,
  TodoItem,
  TodoPriority,
  TodoRecurrence,
  AVATAR_EYE_SHAPES,
  AVATAR_FACIAL_HAIR,
  AVATAR_GLASSES_FRAMES,
  AVATAR_HAIR_STYLES,
  AVATAR_OUTFIT_STYLES,
  AVATAR_PRESET_SLOTS,
  BREATHING_PATTERNS,
  BreathingPattern,
  CategoryOverrides,
  CHIME_STYLES,
  ChimeStyle,
  DATA_RETENTION_OPTIONS,
  DataRetentionDays,
  DEFAULT_WELLNESS_PRESETS,
  EXCLUSION_GROUP_IDS,
  ExclusionGroupId,
  WELLNESS_PRESET_KEYS,
  WellnessPresets,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_HOTKEY_BINDINGS,
  DEFAULT_REACTION_CATEGORY_FILTERS,
  DEFAULT_SETTINGS,
  HOTKEY_ACTIONS,
  HotkeyAction,
  HotkeyBindings,
  ISLAND_COMPACT_MODES,
  ISLAND_POSITIONS,
  IslandCompactMode,
  IslandPosition,
  PET_IDS,
  PetId,
  PetPosition,
  RULE_CATEGORIES,
  RULE_TRIGGERS,
  ReactionCategoryFilters,
  ReactionRule,
  RuleCategory,
  RuleHoursWindow,
  RuleTrigger,
  SETTINGS_DENSITIES,
  SettingsDensity,
  TRAY_DOUBLE_CLICK_ACTIONS,
  TrayDoubleClickAction,
  SUPPORTED_LOCALES,
  STICKER_PACKS,
  StickerPack,
  STICKER_POSITIONS,
  StickerPosition,
  THEME_IDS,
  ThemeId,
  UI_FONT_SCALES,
  UiFontScale,
  Locale,
  COZY_ACCESSORIES,
  CozyAccessory,
  SEASONAL_MOODS,
  SeasonalMood,
} from './types';

const RULE_ID_REGEX = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const MAX_RULE_SAY_LENGTH = 160;
const MAX_RULE_SAY_MESSAGES = 20;
const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const ALLOWED_RULE_KEYS = new Set(['id', 'enabled', 'priority', 'when', 'then', 'cooldownMinutes']);
const ALLOWED_WHEN_KEYS = new Set(['category', 'minutes', 'onChange', 'trigger', 'days', 'hours', 'duringFocus']);
const ALLOWED_THEN_KEYS = new Set(['animation', 'say', 'sayKey']);
const ANIMATION_SET: ReadonlySet<string> = new Set(ANIMATION_STATES);
const ACTIVITY_CATEGORY_SET: ReadonlySet<string> = new Set(ACTIVITY_CATEGORIES);
const RULE_CATEGORY_SET: ReadonlySet<string> = new Set(RULE_CATEGORIES);
const RULE_TRIGGER_SET: ReadonlySet<string> = new Set(RULE_TRIGGERS);
const PET_ID_SET: ReadonlySet<string> = new Set(PET_IDS);
const STICKER_PACK_SET: ReadonlySet<string> = new Set(STICKER_PACKS);
const STICKER_POSITION_SET: ReadonlySet<string> = new Set(STICKER_POSITIONS);
const THEME_ID_SET: ReadonlySet<string> = new Set(THEME_IDS);
const ISLAND_POS_SET: ReadonlySet<string> = new Set(ISLAND_POSITIONS);
const ISLAND_COMPACT_MODE_SET: ReadonlySet<string> = new Set(ISLAND_COMPACT_MODES);
const LOCALE_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);
const COZY_ACCESSORY_SET: ReadonlySet<string> = new Set(COZY_ACCESSORIES);
const SEASONAL_MOOD_SET: ReadonlySet<string> = new Set(SEASONAL_MOODS);
const AMBIENT_SOUND_SET: ReadonlySet<string> = new Set(AMBIENT_SOUNDS);
const CHIME_STYLE_SET: ReadonlySet<string> = new Set(CHIME_STYLES);
const AMBIENT_SLEEP_TIMER_SET: ReadonlySet<string> = new Set(AMBIENT_SLEEP_TIMERS);
const BREATHING_PATTERN_SET: ReadonlySet<string> = new Set(BREATHING_PATTERNS);
const AVATAR_HAIR_STYLE_SET: ReadonlySet<string> = new Set(AVATAR_HAIR_STYLES);
const AVATAR_EYE_SHAPE_SET: ReadonlySet<string> = new Set(AVATAR_EYE_SHAPES);
const AVATAR_FACIAL_HAIR_SET: ReadonlySet<string> = new Set(AVATAR_FACIAL_HAIR);
const AVATAR_OUTFIT_STYLE_SET: ReadonlySet<string> = new Set(AVATAR_OUTFIT_STYLES);
const AVATAR_GLASSES_FRAME_SET: ReadonlySet<string> = new Set(AVATAR_GLASSES_FRAMES);

const MODIFIER_ALIASES: Record<string, string> = {
  commandorcontrol: 'CmdOrCtrl',
  cmdorctrl: 'CmdOrCtrl',
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: 'Alt',
  option: 'Alt',
  shift: 'Shift',
  super: 'Super',
  meta: 'Super',
  command: 'Cmd',
  cmd: 'Cmd',
};

const MODIFIER_ORDER = ['CmdOrCtrl', 'Ctrl', 'Cmd', 'Alt', 'Shift', 'Super'];

const NAMED_KEYS = new Map<string, string>([
  ['space', 'Space'],
  ['tab', 'Tab'],
  ['enter', 'Enter'],
  ['return', 'Enter'],
  ['escape', 'Escape'],
  ['esc', 'Escape'],
  ['backspace', 'Backspace'],
  ['delete', 'Delete'],
  ['del', 'Delete'],
  ['insert', 'Insert'],
  ['ins', 'Insert'],
  ['home', 'Home'],
  ['end', 'End'],
  ['pageup', 'PageUp'],
  ['pagedown', 'PageDown'],
  ['up', 'Up'],
  ['arrowup', 'Up'],
  ['down', 'Down'],
  ['arrowdown', 'Down'],
  ['left', 'Left'],
  ['arrowleft', 'Left'],
  ['right', 'Right'],
  ['arrowright', 'Right'],
  ['plus', 'Plus'],
  ['comma', ','],
  ['period', '.'],
  ['slash', '/'],
  ['backslash', '\\'],
  ['semicolon', ';'],
  ['quote', "'"],
  ['bracketleft', '['],
  ['bracketright', ']'],
  ['minus', '-'],
  ['equal', '='],
  ['backquote', '`'],
]);

const SINGLE_KEY_REGEX = /^[A-Z0-9,./;'[\]\\\-=`]$/;
const FUNCTION_KEY_REGEX = /^F([1-9]|1[0-9]|2[0-4])$/i;

export function normalizeHotkeyAccelerator(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 64) return null;

  const parts = trimmed.split('+').map((part) => part.trim());
  if (parts.some((part) => part.length === 0)) return null;

  const modifiers = new Set<string>();
  let key: string | null = null;

  for (let i = 0; i < parts.length; i += 1) {
    const token = parts[i];
    const lower = token.toLowerCase();
    const isLast = i === parts.length - 1;
    const mod = MODIFIER_ALIASES[lower];

    if (mod && !isLast) {
      if (modifiers.has(mod)) return null;
      modifiers.add(mod);
      continue;
    }

    if (!isLast) return null;

    if (NAMED_KEYS.has(lower)) {
      key = NAMED_KEYS.get(lower)!;
    } else if (FUNCTION_KEY_REGEX.test(token)) {
      key = token.toUpperCase();
    } else if (token.length === 1 && SINGLE_KEY_REGEX.test(token.toUpperCase())) {
      key = token.toUpperCase();
    } else {
      return null;
    }
  }

  if (!key) return null;
  const isFunctionKey = FUNCTION_KEY_REGEX.test(key);
  if (modifiers.size === 0 && !isFunctionKey) return null;

  const orderedMods = MODIFIER_ORDER.filter((mod) => modifiers.has(mod));
  return orderedMods.length > 0 ? `${orderedMods.join('+')}+${key}` : key;
}

export function getHotkeyCanonicalKey(accelerator: string): string {
  const normalized = normalizeHotkeyAccelerator(accelerator);
  return (normalized ?? accelerator.trim()).toLowerCase();
}

export function detectHotkeyConflicts(bindings: HotkeyBindings): Partial<Record<HotkeyAction, string>> {
  const byAccelerator = new Map<string, HotkeyAction[]>();
  for (const action of HOTKEY_ACTIONS) {
    const raw = bindings[action];
    if (!raw || !raw.trim()) continue;
    const key = getHotkeyCanonicalKey(raw);
    const list = byAccelerator.get(key) ?? [];
    list.push(action);
    byAccelerator.set(key, list);
  }

  const conflicts: Partial<Record<HotkeyAction, string>> = {};
  for (const [, actions] of byAccelerator) {
    if (actions.length < 2) continue;
    for (const action of actions) {
      conflicts[action] = `Conflicts with another shortcut (${bindings[action]}).`;
    }
  }
  return conflicts;
}

function sanitizeHotkeyBindings(value: unknown): HotkeyBindings {
  const clean: HotkeyBindings = { ...DEFAULT_HOTKEY_BINDINGS };
  if (!isRecord(value)) return clean;
  for (const action of HOTKEY_ACTIONS) {
    const raw = value[action];
    if (typeof raw !== 'string') continue;
    const normalized = normalizeHotkeyAccelerator(raw);
    if (normalized !== null) {
      clean[action] = normalized;
    }
  }
  return clean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function sanitizePosition(value: unknown): PetPosition {
  if (!isRecord(value)) {
    return { ...DEFAULT_SETTINGS.petPosition };
  }
  const x = typeof value.x === 'number' && Number.isFinite(value.x) ? Math.round(value.x) : null;
  const y = typeof value.y === 'number' && Number.isFinite(value.y) ? Math.round(value.y) : null;
  return { x, y };
}

export function sanitizeCategoryOverrides(raw: unknown): CategoryOverrides {
  if (!isRecord(raw)) return {};
  const clean: CategoryOverrides = {};
  for (const [key, value] of Object.entries(raw)) {
    const normalized = key.trim().toLowerCase().split(/[\\/]/).pop()?.replace(/\.exe\.*$/i, '') ?? '';
    if (!normalized || normalized.length > 100) continue;
    if (typeof value === 'string' && ACTIVITY_CATEGORY_SET.has(value)) {
      clean[normalized] = value as ActivityCategory;
    }
  }
  return clean;
}

function sanitizeReactionCategoryFilters(raw: unknown): ReactionCategoryFilters {
  const clean: ReactionCategoryFilters = { ...DEFAULT_REACTION_CATEGORY_FILTERS };
  if (!isRecord(raw)) return clean;
  for (const category of ACTIVITY_CATEGORIES) {
    if (typeof raw[category] === 'boolean') {
      clean[category] = raw[category] as boolean;
    }
  }
  return clean;
}

function sanitizeExcludedApps(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase().replace(/\.exe$/i, '');
    if (!normalized || normalized.length > 100 || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

function sanitizeAvatarConfig(value: unknown): AvatarConfig | null {
  if (!isRecord(value)) return null;
  const hexRegex = /^#[0-9a-fA-F]{6}$/;
  const validAccessories = new Set<AvatarConfig['accessory']>(['none', 'glasses', 'headphones']);
  return {
    skinTone: typeof value.skinTone === 'string' && hexRegex.test(value.skinTone) ? value.skinTone : DEFAULT_AVATAR_CONFIG.skinTone,
    hairStyle: typeof value.hairStyle === 'string' && AVATAR_HAIR_STYLE_SET.has(value.hairStyle)
      ? value.hairStyle as AvatarConfig['hairStyle']
      : DEFAULT_AVATAR_CONFIG.hairStyle,
    hairColor: typeof value.hairColor === 'string' && hexRegex.test(value.hairColor) ? value.hairColor : DEFAULT_AVATAR_CONFIG.hairColor,
    outfitColor: typeof value.outfitColor === 'string' && hexRegex.test(value.outfitColor) ? value.outfitColor : DEFAULT_AVATAR_CONFIG.outfitColor,
    accessory: typeof value.accessory === 'string' && validAccessories.has(value.accessory as AvatarConfig['accessory'])
      ? value.accessory as AvatarConfig['accessory']
      : DEFAULT_AVATAR_CONFIG.accessory,
    eyeShape: typeof value.eyeShape === 'string' && AVATAR_EYE_SHAPE_SET.has(value.eyeShape)
      ? value.eyeShape as AvatarConfig['eyeShape']
      : DEFAULT_AVATAR_CONFIG.eyeShape,
    eyeColor: typeof value.eyeColor === 'string' && hexRegex.test(value.eyeColor) ? value.eyeColor : DEFAULT_AVATAR_CONFIG.eyeColor,
    facialHair: typeof value.facialHair === 'string' && AVATAR_FACIAL_HAIR_SET.has(value.facialHair)
      ? value.facialHair as AvatarConfig['facialHair']
      : DEFAULT_AVATAR_CONFIG.facialHair,
    outfitStyle: typeof value.outfitStyle === 'string' && AVATAR_OUTFIT_STYLE_SET.has(value.outfitStyle)
      ? value.outfitStyle as AvatarConfig['outfitStyle']
      : DEFAULT_AVATAR_CONFIG.outfitStyle,
    glassesFrame: typeof value.glassesFrame === 'string' && AVATAR_GLASSES_FRAME_SET.has(value.glassesFrame)
      ? value.glassesFrame as AvatarConfig['glassesFrame']
      : DEFAULT_AVATAR_CONFIG.glassesFrame,
    blushIntensity: typeof value.blushIntensity === 'number' && Number.isFinite(value.blushIntensity)
      ? Number(clamp(value.blushIntensity, 0, 1).toFixed(2))
      : DEFAULT_AVATAR_CONFIG.blushIntensity,
    freckles: typeof value.freckles === 'boolean' ? value.freckles : DEFAULT_AVATAR_CONFIG.freckles,
    mole: typeof value.mole === 'boolean' ? value.mole : DEFAULT_AVATAR_CONFIG.mole,
  };
}

export function sanitizeSettingsPatch(patch: unknown): Partial<AppSettings> {
  if (!isRecord(patch)) {
    return {};
  }
  const clean: Partial<AppSettings> = {};

  if (typeof patch.trackingConsent === 'boolean') {
    clean.trackingConsent = patch.trackingConsent;
  }
  if (typeof patch.trackingPaused === 'boolean') {
    clean.trackingPaused = patch.trackingPaused;
  }
  if (typeof patch.consentPromptDismissed === 'boolean') {
    clean.consentPromptDismissed = patch.consentPromptDismissed;
  }
  if (typeof patch.muted === 'boolean') {
    clean.muted = patch.muted;
  }
  if (typeof patch.petScale === 'number' && Number.isFinite(patch.petScale)) {
    clean.petScale = Number(clamp(patch.petScale, 0.7, 1.6).toFixed(2));
  }
  if (typeof patch.petOpacity === 'number' && Number.isFinite(patch.petOpacity)) {
    clean.petOpacity = Math.round(clamp(patch.petOpacity, 30, 100));
  }
  if (typeof patch.petHoverOpacity === 'number' && Number.isFinite(patch.petHoverOpacity)) {
    clean.petHoverOpacity = Math.round(clamp(patch.petHoverOpacity, 30, 100));
  }
  if (typeof patch.petPositionLocked === 'boolean') {
    clean.petPositionLocked = patch.petPositionLocked;
  }
  if (typeof patch.petGhostMode === 'boolean') {
    clean.petGhostMode = patch.petGhostMode;
  }
  if (typeof patch.petSnapToEdge === 'boolean') {
    clean.petSnapToEdge = patch.petSnapToEdge;
  }
  if (typeof patch.hideOnFullscreen === 'boolean') {
    clean.hideOnFullscreen = patch.hideOnFullscreen;
  }
  if (typeof patch.idleRoamingEnabled === 'boolean') {
    clean.idleRoamingEnabled = patch.idleRoamingEnabled;
  }
  if (typeof patch.idleRoamingSpeed === 'number' && Number.isFinite(patch.idleRoamingSpeed)) {
    clean.idleRoamingSpeed = Math.round(clamp(patch.idleRoamingSpeed, 5, 60));
  }
  if (isRecord(patch.idleRoamingBounds)) {
    let left = typeof patch.idleRoamingBounds.left === 'number' && Number.isFinite(patch.idleRoamingBounds.left)
      ? Math.round(clamp(patch.idleRoamingBounds.left, 0, 100))
      : DEFAULT_SETTINGS.idleRoamingBounds.left;
    let right = typeof patch.idleRoamingBounds.right === 'number' && Number.isFinite(patch.idleRoamingBounds.right)
      ? Math.round(clamp(patch.idleRoamingBounds.right, 0, 100))
      : DEFAULT_SETTINGS.idleRoamingBounds.right;
    if (right - left < 10) {
      if (left <= 90) right = left + 10;
      else {
        left = 90;
        right = 100;
      }
    }
    clean.idleRoamingBounds = { left, right };
  }
  if (patch.petPosition !== undefined) {
    clean.petPosition = sanitizePosition(patch.petPosition);
  }
  if (typeof patch.petDisplayId === 'string' && (patch.petDisplayId === 'primary' || /^-?\d+$/.test(patch.petDisplayId))) {
    clean.petDisplayId = patch.petDisplayId;
  }
  if (typeof patch.idleThresholdSeconds === 'number' && Number.isFinite(patch.idleThresholdSeconds)) {
    clean.idleThresholdSeconds = Math.round(clamp(patch.idleThresholdSeconds, 30, 3600));
  }
  if (typeof patch.adaptivePollingIntervalSeconds === 'number' && Number.isFinite(patch.adaptivePollingIntervalSeconds)) {
    clean.adaptivePollingIntervalSeconds = Math.round(clamp(patch.adaptivePollingIntervalSeconds, 3, 15));
  }
  if (typeof patch.longSessionMinutes === 'number' && Number.isFinite(patch.longSessionMinutes)) {
    clean.longSessionMinutes = Math.round(clamp(patch.longSessionMinutes, 10, 240));
  }
  if (typeof patch.breakReminderMinutes === 'number' && Number.isFinite(patch.breakReminderMinutes)) {
    clean.breakReminderMinutes = Math.round(clamp(patch.breakReminderMinutes, 1, 120));
  }
  if (patch.excludedApps !== undefined) {
    clean.excludedApps = sanitizeExcludedApps(patch.excludedApps);
  }
  if (isRecord(patch.reactionCategories)) {
    clean.reactionCategories = sanitizeReactionCategoryFilters(patch.reactionCategories);
  }
  if (typeof patch.locale === 'string') {
    const locale = patch.locale.trim();
    if (LOCALE_SET.has(locale)) {
      clean.locale = locale as Locale;
    }
  }
  if (typeof patch.hideUntilReminder === 'boolean') {
    clean.hideUntilReminder = patch.hideUntilReminder;
  }
  if (typeof patch.selectedPet === 'string' && PET_ID_SET.has(patch.selectedPet)) {
    clean.selectedPet = patch.selectedPet as PetId;
  }
  if (typeof patch.stickerPack === 'string' && STICKER_PACK_SET.has(patch.stickerPack)) {
    clean.stickerPack = patch.stickerPack as StickerPack;
  }
  if (typeof patch.stickerPosition === 'string' && STICKER_POSITION_SET.has(patch.stickerPosition)) {
    clean.stickerPosition = patch.stickerPosition as StickerPosition;
  }
  if (typeof patch.stickerSize === 'number' && Number.isFinite(patch.stickerSize)) {
    clean.stickerSize = Math.round(clamp(patch.stickerSize, 16, 48));
  }
  if (typeof patch.islandEnabled === 'boolean') {
    clean.islandEnabled = patch.islandEnabled;
  }
  if (Array.isArray(patch.searchFolders)) {
    const seen = new Set<string>();
    const folders: string[] = [];
    for (const item of patch.searchFolders) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 512 || seen.has(trimmed.toLowerCase())) continue;
      seen.add(trimmed.toLowerCase());
      folders.push(trimmed);
      if (folders.length >= 20) break;
    }
    clean.searchFolders = folders;
  }
  if (typeof patch.autoUpdateEnabled === 'boolean') {
    clean.autoUpdateEnabled = patch.autoUpdateEnabled;
  }
  if (typeof patch.theme === 'string' && THEME_ID_SET.has(patch.theme)) {
    clean.theme = patch.theme as ThemeId;
  }
  if (patch.customAccentColor === null) {
    clean.customAccentColor = null;
  } else if (typeof patch.customAccentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.customAccentColor)) {
    clean.customAccentColor = patch.customAccentColor;
  }
  if (typeof patch.glassyUi === 'boolean') {
    clean.glassyUi = patch.glassyUi;
  }
  if (
    typeof patch.uiFontScale === 'number' &&
    UI_FONT_SCALES.includes(patch.uiFontScale as UiFontScale)
  ) {
    clean.uiFontScale = patch.uiFontScale as UiFontScale;
  }
  if (
    typeof patch.speechBubbleDurationSeconds === 'number' &&
    Number.isFinite(patch.speechBubbleDurationSeconds)
  ) {
    clean.speechBubbleDurationSeconds = Math.round(clamp(patch.speechBubbleDurationSeconds, 3, 15));
  }
  if (typeof patch.speechBubbleHighContrast === 'boolean') {
    clean.speechBubbleHighContrast = patch.speechBubbleHighContrast;
  }
  if (typeof patch.settingsDensity === 'string' && SETTINGS_DENSITIES.includes(patch.settingsDensity as SettingsDensity)) {
    clean.settingsDensity = patch.settingsDensity as SettingsDensity;
  }
  if (
    typeof patch.trayDoubleClickAction === 'string' &&
    TRAY_DOUBLE_CLICK_ACTIONS.includes(patch.trayDoubleClickAction as TrayDoubleClickAction)
  ) {
    clean.trayDoubleClickAction = patch.trayDoubleClickAction as TrayDoubleClickAction;
  }
  if (patch.dndUntil === null) {
    clean.dndUntil = null;
  } else if (typeof patch.dndUntil === 'number' && Number.isFinite(patch.dndUntil) && patch.dndUntil > 0) {
    clean.dndUntil = Math.round(patch.dndUntil);
  }
  if (typeof patch.islandPosition === 'string' && ISLAND_POS_SET.has(patch.islandPosition)) {
    clean.islandPosition = patch.islandPosition as IslandPosition;
  }
  if (typeof patch.islandDisplayId === 'string' && (patch.islandDisplayId === 'primary' || /^-?\d+$/.test(patch.islandDisplayId))) {
    clean.islandDisplayId = patch.islandDisplayId;
  }
  if (typeof patch.islandAutoMinimizeMs === 'number' && Number.isFinite(patch.islandAutoMinimizeMs)) {
    clean.islandAutoMinimizeMs = Math.round(clamp(patch.islandAutoMinimizeMs, 500, 10000));
  }
  if (typeof patch.islandHoverExpandMs === 'number' && Number.isFinite(patch.islandHoverExpandMs)) {
    clean.islandHoverExpandMs = Math.round(clamp(patch.islandHoverExpandMs, 0, 3000));
  }
  if (typeof patch.islandPinnedExpanded === 'boolean') {
    clean.islandPinnedExpanded = patch.islandPinnedExpanded;
  }
  if (typeof patch.islandCompactMode === 'string' && ISLAND_COMPACT_MODE_SET.has(patch.islandCompactMode)) {
    clean.islandCompactMode = patch.islandCompactMode as IslandCompactMode;
  }
  if (Array.isArray(patch.fileSearchExtensions)) {
    const seen = new Set<string>();
    const extensions: string[] = [];
    for (const item of patch.fileSearchExtensions) {
      if (typeof item !== 'string') continue;
      const extension = item.trim().toLowerCase().replace(/^\*?\./, '').replace(/^\./, '');
      if (!/^[a-z0-9][a-z0-9._+-]{0,15}$/.test(extension) || seen.has(extension)) continue;
      seen.add(extension);
      extensions.push(extension);
      if (extensions.length >= 40) break;
    }
    clean.fileSearchExtensions = extensions;
  }
  if (Array.isArray(patch.fileSearchExcludeGlobs)) {
    const seen = new Set<string>();
    const patterns: string[] = [];
    for (const item of patch.fileSearchExcludeGlobs) {
      if (typeof item !== 'string') continue;
      const pattern = item.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
      if (!pattern || pattern.length > 200 || seen.has(pattern.toLowerCase())) continue;
      seen.add(pattern.toLowerCase());
      patterns.push(pattern);
      if (patterns.length >= 40) break;
    }
    clean.fileSearchExcludeGlobs = patterns;
  }
  if (typeof patch.fileSearchMaxDepth === 'number' && Number.isFinite(patch.fileSearchMaxDepth)) {
    clean.fileSearchMaxDepth = Math.round(clamp(patch.fileSearchMaxDepth, 1, 10));
  }
  if (typeof patch.launchAtStartup === 'boolean') {
    clean.launchAtStartup = patch.launchAtStartup;
  }
  if (typeof patch.hotkeysEnabled === 'boolean') {
    clean.hotkeysEnabled = patch.hotkeysEnabled;
  }
  if (isRecord(patch.hotkeys)) {
    clean.hotkeys = sanitizeHotkeyBindings(patch.hotkeys);
  }
  if (typeof patch.petContextMenuEnabled === 'boolean') {
    clean.petContextMenuEnabled = patch.petContextMenuEnabled;
  }
  if (typeof patch.focusMinutes === 'number' && Number.isFinite(patch.focusMinutes)) {
    clean.focusMinutes = Math.round(clamp(patch.focusMinutes, 5, 120));
  }
  if (typeof patch.focusBreakMinutes === 'number' && Number.isFinite(patch.focusBreakMinutes)) {
    clean.focusBreakMinutes = Math.round(clamp(patch.focusBreakMinutes, 1, 60));
  }
  if (typeof patch.longBreakMinutes === 'number' && Number.isFinite(patch.longBreakMinutes)) {
    clean.longBreakMinutes = Math.round(clamp(patch.longBreakMinutes, 1, 60));
  }
  if (typeof patch.autoStartNextPhase === 'boolean') {
    clean.autoStartNextPhase = patch.autoStartNextPhase;
  }
  if (typeof patch.dailyFocusGoalMinutes === 'number' && Number.isFinite(patch.dailyFocusGoalMinutes)) {
    clean.dailyFocusGoalMinutes = Math.round(clamp(patch.dailyFocusGoalMinutes, 30, 720));
  }
  if (isRecord(patch.avatarConfig)) {
    clean.avatarConfig = sanitizeAvatarConfig(patch.avatarConfig) ?? { ...DEFAULT_AVATAR_CONFIG };
  }
  const rawAvatarPresets = patch.avatarPresets;
  if (Array.isArray(rawAvatarPresets)) {
    clean.avatarPresets = Array.from({ length: AVATAR_PRESET_SLOTS }, (_, index) =>
      sanitizeAvatarConfig(rawAvatarPresets[index]),
    );
  }
  if (Array.isArray(patch.cozyAccessories)) {
    const seen = new Set<CozyAccessory>();
    for (const item of patch.cozyAccessories) {
      if (typeof item === 'string' && COZY_ACCESSORY_SET.has(item)) {
        seen.add(item as CozyAccessory);
      }
    }
    clean.cozyAccessories = [...seen];
  }
  if (isRecord(patch.cozyAccessoryColors)) {
    const colors: Partial<Record<CozyAccessory, string>> = {};
    const hexRegex = /^#[0-9a-fA-F]{6}$/;
    for (const accessory of COZY_ACCESSORIES) {
      const value = patch.cozyAccessoryColors[accessory];
      if (typeof value === 'string' && hexRegex.test(value)) {
        colors[accessory] = value;
      }
    }
    clean.cozyAccessoryColors = colors;
  }
  if (typeof patch.seasonalMood === 'string' && SEASONAL_MOOD_SET.has(patch.seasonalMood)) {
    clean.seasonalMood = patch.seasonalMood as SeasonalMood;
  }
  if (typeof patch.reducedMotion === 'boolean') {
    clean.reducedMotion = patch.reducedMotion;
  }
  if (typeof patch.musicBopEnabled === 'boolean') {
    clean.musicBopEnabled = patch.musicBopEnabled;
  }
  if (typeof patch.ambientSound === 'string' && AMBIENT_SOUND_SET.has(patch.ambientSound)) {
    clean.ambientSound = patch.ambientSound as AmbientSound;
  }
  if (typeof patch.ambientVolume === 'number' && Number.isFinite(patch.ambientVolume)) {
    clean.ambientVolume = Math.round(clamp(patch.ambientVolume, 0, 100));
  }
  if (typeof patch.ambientMuted === 'boolean') {
    clean.ambientMuted = patch.ambientMuted;
  }
  if (typeof patch.chimeVolume === 'number' && Number.isFinite(patch.chimeVolume)) {
    clean.chimeVolume = Math.round(clamp(patch.chimeVolume, 0, 100));
  }
  if (typeof patch.chimeStyle === 'string' && CHIME_STYLE_SET.has(patch.chimeStyle)) {
    clean.chimeStyle = patch.chimeStyle as ChimeStyle;
  }
  if (typeof patch.chimePomodoroEnabled === 'boolean') {
    clean.chimePomodoroEnabled = patch.chimePomodoroEnabled;
  }
  if (typeof patch.chimeTodoEnabled === 'boolean') {
    clean.chimeTodoEnabled = patch.chimeTodoEnabled;
  }
  if (typeof patch.ambientAutoFadeIdle === 'boolean') {
    clean.ambientAutoFadeIdle = patch.ambientAutoFadeIdle;
  }
  if (typeof patch.ambientAutoFadeMedia === 'boolean') {
    clean.ambientAutoFadeMedia = patch.ambientAutoFadeMedia;
  }
  if (typeof patch.ambientSleepTimer === 'string' && AMBIENT_SLEEP_TIMER_SET.has(patch.ambientSleepTimer)) {
    clean.ambientSleepTimer = patch.ambientSleepTimer as AmbientSleepTimer;
  }
  if (typeof patch.breathingPattern === 'string' && BREATHING_PATTERN_SET.has(patch.breathingPattern)) {
    clean.breathingPattern = patch.breathingPattern as BreathingPattern;
  }
  if (isRecord(patch.wellnessPresets)) {
    const cleanPresets: WellnessPresets = {
      eyeRest: { ...DEFAULT_WELLNESS_PRESETS.eyeRest },
      hydration: { ...DEFAULT_WELLNESS_PRESETS.hydration },
      posture: { ...DEFAULT_WELLNESS_PRESETS.posture },
      deskStretch: { ...DEFAULT_WELLNESS_PRESETS.deskStretch },
    };
    for (const key of WELLNESS_PRESET_KEYS) {
      const rawEntry = patch.wellnessPresets[key];
      if (!isRecord(rawEntry)) continue;
      if (typeof rawEntry.enabled === 'boolean') {
        cleanPresets[key].enabled = rawEntry.enabled;
      }
      if (typeof rawEntry.intervalMinutes === 'number' && Number.isFinite(rawEntry.intervalMinutes)) {
        cleanPresets[key].intervalMinutes = Math.round(clamp(rawEntry.intervalMinutes, 5, 240));
      }
    }
    clean.wellnessPresets = cleanPresets;
  }
  if (typeof patch.dailyBreaksGoal === 'number' && Number.isFinite(patch.dailyBreaksGoal)) {
    clean.dailyBreaksGoal = Math.round(clamp(patch.dailyBreaksGoal, 1, 30));
  }
  if (typeof patch.dailyHydrationGoal === 'number' && Number.isFinite(patch.dailyHydrationGoal)) {
    clean.dailyHydrationGoal = Math.round(clamp(patch.dailyHydrationGoal, 1, 30));
  }
  if (
    typeof patch.dataRetentionDays === 'number' &&
    DATA_RETENTION_OPTIONS.includes(patch.dataRetentionDays as DataRetentionDays)
  ) {
    clean.dataRetentionDays = patch.dataRetentionDays as DataRetentionDays;
  }
  if (Array.isArray(patch.enabledExclusionGroups)) {
    const validGroups = new Set<string>(EXCLUSION_GROUP_IDS);
    const seen = new Set<ExclusionGroupId>();
    for (const item of patch.enabledExclusionGroups) {
      if (typeof item === 'string' && validGroups.has(item)) {
        seen.add(item as ExclusionGroupId);
      }
    }
    clean.enabledExclusionGroups = [...seen];
  }
  if (typeof patch.lastSeenVersion === 'string') {
    const trimmed = patch.lastSeenVersion.trim();
    if (trimmed.length <= 32) {
      clean.lastSeenVersion = trimmed;
    }
  }

  return clean;
}

export function mergeWithDefaults(raw: unknown): AppSettings {
  const patch = sanitizeSettingsPatch(raw);
  return {
    ...DEFAULT_SETTINGS,
    ...patch,
    petPosition: patch.petPosition ?? { ...DEFAULT_SETTINGS.petPosition },
    idleRoamingBounds: patch.idleRoamingBounds ?? { ...DEFAULT_SETTINGS.idleRoamingBounds },
    excludedApps: patch.excludedApps ?? [...DEFAULT_SETTINGS.excludedApps],
    enabledExclusionGroups: patch.enabledExclusionGroups
      ? [...patch.enabledExclusionGroups]
      : [...DEFAULT_SETTINGS.enabledExclusionGroups],
    reactionCategories: patch.reactionCategories
      ? { ...patch.reactionCategories }
      : { ...DEFAULT_REACTION_CATEGORY_FILTERS },
    searchFolders: patch.searchFolders ?? [...DEFAULT_SETTINGS.searchFolders],
    fileSearchExtensions: patch.fileSearchExtensions ?? [...DEFAULT_SETTINGS.fileSearchExtensions],
    fileSearchExcludeGlobs: patch.fileSearchExcludeGlobs ?? [...DEFAULT_SETTINGS.fileSearchExcludeGlobs],
    avatarConfig: patch.avatarConfig ?? { ...DEFAULT_AVATAR_CONFIG },
    avatarPresets: patch.avatarPresets ?? [...DEFAULT_SETTINGS.avatarPresets],
    cozyAccessories: patch.cozyAccessories ?? [...DEFAULT_SETTINGS.cozyAccessories],
    cozyAccessoryColors: patch.cozyAccessoryColors ? { ...patch.cozyAccessoryColors } : {},
    seasonalMood: patch.seasonalMood ?? DEFAULT_SETTINGS.seasonalMood,
    reducedMotion: patch.reducedMotion ?? DEFAULT_SETTINGS.reducedMotion,
    hotkeys: patch.hotkeys ? { ...patch.hotkeys } : { ...DEFAULT_HOTKEY_BINDINGS },
    petContextMenuEnabled: patch.petContextMenuEnabled ?? DEFAULT_SETTINGS.petContextMenuEnabled,
  };
}

export type RulesValidationResult =
  | { valid: true; rules: ReactionRule[] }
  | { valid: false; errors: string[] };

export type AppearancePackValidationResult =
  | { valid: true; pack: AppearancePack }
  | { valid: false; errors: string[] };

export function validateAppearancePack(raw: unknown): AppearancePackValidationResult {
  if (!isRecord(raw)) {
    return { valid: false, errors: ['Appearance pack must be a JSON object.'] };
  }
  const allowedKeys = new Set([
    'formatVersion',
    'name',
    'theme',
    'customAccentColor',
    'stickerPack',
    'stickerPosition',
    'stickerSize',
  ]);
  const errors = findUnknownKeys(raw, allowedKeys).map((key) => `Unknown appearance pack field "${key}".`);
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (raw.formatVersion !== 1) errors.push('formatVersion must be 1.');
  if (!name || name.length > 64) errors.push('name must contain 1-64 characters.');
  if (typeof raw.theme !== 'string' || !THEME_ID_SET.has(raw.theme)) {
    errors.push(`theme must be one of ${THEME_IDS.join(', ')}.`);
  }
  if (raw.customAccentColor !== null && (
    typeof raw.customAccentColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(raw.customAccentColor)
  )) {
    errors.push('customAccentColor must be null or a six-digit hex color.');
  }
  if (typeof raw.stickerPack !== 'string' || !STICKER_PACK_SET.has(raw.stickerPack)) {
    errors.push(`stickerPack must be one of ${STICKER_PACKS.join(', ')}.`);
  }
  if (typeof raw.stickerPosition !== 'string' || !STICKER_POSITION_SET.has(raw.stickerPosition)) {
    errors.push(`stickerPosition must be one of ${STICKER_POSITIONS.join(', ')}.`);
  }
  if (
    typeof raw.stickerSize !== 'number' ||
    !Number.isInteger(raw.stickerSize) ||
    raw.stickerSize < 16 ||
    raw.stickerSize > 48
  ) {
    errors.push('stickerSize must be an integer from 16 to 48.');
  }
  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    pack: {
      formatVersion: 1,
      name,
      theme: raw.theme as AppearancePack['theme'],
      customAccentColor: raw.customAccentColor as string | null,
      stickerPack: raw.stickerPack as StickerPack,
      stickerPosition: raw.stickerPosition as StickerPosition,
      stickerSize: raw.stickerSize as number,
    },
  };
}

function findUnknownKeys(obj: Record<string, unknown>, allowed: ReadonlySet<string>): string[] {
  return Object.keys(obj).filter((key) => !allowed.has(key));
}

function validateSingleRule(raw: unknown, index: number): { rule?: ReactionRule; errors: string[] } {
  const prefix = `rules[${index}]`;
  const errors: string[] = [];

  if (!isRecord(raw)) {
    return { errors: [`${prefix}: rule must be an object`] };
  }

  for (const key of findUnknownKeys(raw, ALLOWED_RULE_KEYS)) {
    errors.push(`${prefix}: unknown key "${key}"`);
  }

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!RULE_ID_REGEX.test(id)) {
    errors.push(`${prefix}.id: must be a lowercase slug (a-z, 0-9, -, _)`);
  }

  if (typeof raw.cooldownMinutes !== 'number' || !Number.isFinite(raw.cooldownMinutes) || raw.cooldownMinutes < 0) {
    errors.push(`${prefix}.cooldownMinutes: must be a non-negative finite number`);
  }

  if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') {
    errors.push(`${prefix}.enabled: must be a boolean if provided`);
  }

  if (raw.priority !== undefined && (typeof raw.priority !== 'number' || !Number.isFinite(raw.priority))) {
    errors.push(`${prefix}.priority: must be a finite number if provided`);
  }

  let validatedWhen: ReactionRule['when'] | null = null;
  if (!isRecord(raw.when)) {
    errors.push(`${prefix}.when: must be an object`);
  } else {
    for (const key of findUnknownKeys(raw.when, ALLOWED_WHEN_KEYS)) {
      errors.push(`${prefix}.when: unknown key "${key}"`);
    }

    const category = raw.when.category;
    if (typeof category !== 'string' || !RULE_CATEGORY_SET.has(category)) {
      errors.push(`${prefix}.when.category: must be one of ${RULE_CATEGORIES.join(', ')}`);
    }

    const minutes = raw.when.minutes;
    if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
      errors.push(`${prefix}.when.minutes: must be a positive finite number`);
    }

    if (raw.when.onChange !== undefined && typeof raw.when.onChange !== 'boolean') {
      errors.push(`${prefix}.when.onChange: must be a boolean if provided`);
    }

    let validatedTrigger: RuleTrigger | undefined;
    if (raw.when.trigger !== undefined) {
      if (typeof raw.when.trigger !== 'string' || !RULE_TRIGGER_SET.has(raw.when.trigger)) {
        errors.push(`${prefix}.when.trigger: must be one of ${RULE_TRIGGERS.join(', ')}`);
      } else {
        validatedTrigger = raw.when.trigger as RuleTrigger;
      }
    }

    let validatedDays: number[] | undefined;
    if (raw.when.days !== undefined) {
      if (!Array.isArray(raw.when.days) || raw.when.days.length === 0) {
        errors.push(`${prefix}.when.days: must be a non-empty array of weekday numbers (0-6)`);
      } else {
        const seen = new Set<number>();
        const cleanDays: number[] = [];
        for (const day of raw.when.days) {
          if (typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6) {
            errors.push(`${prefix}.when.days: each day must be an integer from 0 (Sun) to 6 (Sat)`);
            break;
          }
          if (!seen.has(day)) {
            seen.add(day);
            cleanDays.push(day);
          }
        }
        validatedDays = cleanDays;
      }
    }

    let validatedHours: RuleHoursWindow | undefined;
    if (raw.when.hours !== undefined) {
      if (
        !isRecord(raw.when.hours) ||
        typeof raw.when.hours.start !== 'string' ||
        typeof raw.when.hours.end !== 'string' ||
        !HH_MM_REGEX.test(raw.when.hours.start) ||
        !HH_MM_REGEX.test(raw.when.hours.end)
      ) {
        errors.push(`${prefix}.when.hours: must have valid "start" and "end" in HH:MM (24-hour) format`);
      } else {
        const unknownHoursKeys = findUnknownKeys(raw.when.hours, new Set(['start', 'end']));
        for (const key of unknownHoursKeys) {
          errors.push(`${prefix}.when.hours: unknown key "${key}"`);
        }
        validatedHours = { start: raw.when.hours.start, end: raw.when.hours.end };
      }
    }

    if (raw.when.duringFocus !== undefined && typeof raw.when.duringFocus !== 'boolean') {
      errors.push(`${prefix}.when.duringFocus: must be a boolean if provided`);
    }

    if (
      typeof category === 'string' &&
      RULE_CATEGORY_SET.has(category) &&
      typeof minutes === 'number' &&
      Number.isFinite(minutes) &&
      minutes > 0 &&
      (raw.when.onChange === undefined || typeof raw.when.onChange === 'boolean') &&
      (raw.when.duringFocus === undefined || typeof raw.when.duringFocus === 'boolean')
    ) {
      validatedWhen = {
        category: category as RuleCategory,
        minutes,
        ...(raw.when.onChange !== undefined ? { onChange: raw.when.onChange } : {}),
        ...(validatedTrigger !== undefined ? { trigger: validatedTrigger } : {}),
        ...(validatedDays !== undefined ? { days: validatedDays } : {}),
        ...(validatedHours !== undefined ? { hours: validatedHours } : {}),
        ...(raw.when.duringFocus !== undefined ? { duringFocus: raw.when.duringFocus } : {}),
      };
    }
  }

  let validatedThen: ReactionRule['then'] | null = null;
  if (!isRecord(raw.then)) {
    errors.push(`${prefix}.then: must be an object`);
  } else {
    for (const key of findUnknownKeys(raw.then, ALLOWED_THEN_KEYS)) {
      errors.push(`${prefix}.then: unknown key "${key}"`);
    }

    const animation = raw.then.animation;
    if (typeof animation !== 'string' || !ANIMATION_SET.has(animation)) {
      errors.push(`${prefix}.then.animation: must be one of ${ANIMATION_STATES.join(', ')}`);
    }

    let validatedSay: string | string[] | undefined;
    if (raw.then.say !== undefined) {
      if (typeof raw.then.say === 'string') {
        const trimmed = raw.then.say.trim();
        if (trimmed.length > 0 && trimmed.length <= MAX_RULE_SAY_LENGTH) {
          validatedSay = trimmed;
        }
      } else if (Array.isArray(raw.then.say)) {
        if (raw.then.say.length === 0 || raw.then.say.length > MAX_RULE_SAY_MESSAGES) {
          errors.push(`${prefix}.then.say: array must contain 1 to ${MAX_RULE_SAY_MESSAGES} messages`);
        } else {
          const cleanMessages: string[] = [];
          let badMessage = false;
          for (const item of raw.then.say) {
            if (typeof item !== 'string') {
              badMessage = true;
              break;
            }
            const trimmed = item.trim();
            if (trimmed.length === 0 || trimmed.length > MAX_RULE_SAY_LENGTH) {
              badMessage = true;
              break;
            }
            cleanMessages.push(trimmed);
          }
          if (badMessage) {
            errors.push(`${prefix}.then.say: every message must be 1 to ${MAX_RULE_SAY_LENGTH} characters`);
          } else {
            validatedSay = cleanMessages;
          }
        }
      } else {
        errors.push(`${prefix}.then.say: must be a string or an array of strings`);
      }
    }

    const sayKey = typeof raw.then.sayKey === 'string' ? raw.then.sayKey.trim() : '';
    const hasSay = validatedSay !== undefined;
    const hasSayKey = /^[a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*)+$/.test(sayKey) &&
      sayKey.length <= MAX_RULE_SAY_LENGTH;
    if (hasSay && hasSayKey) {
      errors.push(`${prefix}.then: provide either "say" or "sayKey", not both`);
    } else if (!hasSay && !hasSayKey) {
      errors.push(`${prefix}.then: provide a non-empty "say" or valid "sayKey"`);
    }

    if (
      typeof animation === 'string' &&
      ANIMATION_SET.has(animation) &&
      (hasSay || hasSayKey)
    ) {
      validatedThen = {
        animation: animation as AnimationState,
        ...(hasSay ? { say: validatedSay } : {}),
        ...(hasSayKey ? { sayKey } : {}),
      };
    }
  }

  if (errors.length > 0 || !validatedWhen || !validatedThen) {
    return { errors };
  }

  return {
    rule: {
      id,
      ...(raw.enabled !== undefined ? { enabled: raw.enabled as boolean } : {}),
      ...(raw.priority !== undefined ? { priority: raw.priority as number } : {}),
      when: validatedWhen,
      then: validatedThen,
      cooldownMinutes: raw.cooldownMinutes as number,
    },
    errors: [],
  };
}

/**
 * Strictly validates a parsed JSON array of data-only reaction rules.
 * Rejects unknown keys, invalid types, non-enum animations, duplicate IDs,
 * and negative cooldowns. Never executes code or shell commands.
 */
export function validateRules(raw: unknown): RulesValidationResult {
  if (!Array.isArray(raw)) {
    return { valid: false, errors: ['rules: root value must be an array'] };
  }

  const errors: string[] = [];
  const rules: ReactionRule[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < raw.length; i += 1) {
    const result = validateSingleRule(raw[i], i);
    if (result.errors.length > 0) {
      errors.push(...result.errors);
      continue;
    }
    if (result.rule) {
      if (seenIds.has(result.rule.id)) {
        errors.push(`rules[${i}].id: duplicate rule id "${result.rule.id}"`);
        continue;
      }
      seenIds.add(result.rule.id);
      rules.push(result.rule);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, rules };
}

export type FullProfileValidationResult =
  | { valid: true; profile: FullProfileExport }
  | { valid: false; errors: string[] };

const ALLOWED_PROFILE_KEYS = new Set(['formatVersion', 'exportedAt', 'version', 'settings', 'rules', 'todos']);
const MAX_PROFILE_TODOS = 1000;

export function validateFullProfile(raw: unknown): FullProfileValidationResult {
  if (!isRecord(raw)) {
    return { valid: false, errors: ['Profile must be a JSON object.'] };
  }

  const errors = findUnknownKeys(raw, ALLOWED_PROFILE_KEYS).map((key) => `Unknown profile field "${key}".`);

  if (raw.formatVersion !== 1) {
    errors.push('formatVersion must be 1.');
  }
  if (!isRecord(raw.settings)) {
    errors.push('settings must be a JSON object.');
  }

  const rulesResult = validateRules(raw.rules);
  if (!rulesResult.valid) {
    errors.push(...rulesResult.errors);
  }

  const todos: TodoItem[] = [];
  if (!Array.isArray(raw.todos)) {
    errors.push('todos must be an array.');
  } else if (raw.todos.length > MAX_PROFILE_TODOS) {
    errors.push(`todos must not exceed ${MAX_PROFILE_TODOS} items.`);
  } else {
    for (let i = 0; i < raw.todos.length; i += 1) {
      const entry = raw.todos[i];
      if (!isRecord(entry)) {
        errors.push(`todos[${i}] must be an object.`);
        continue;
      }
      const text = typeof entry.text === 'string' ? entry.text.trim() : '';
      if (!text || text.length > 160) {
        errors.push(`todos[${i}].text must be a non-empty string up to 160 characters.`);
        continue;
      }
      const id = typeof entry.id === 'number' && Number.isInteger(entry.id) && entry.id >= 0 ? entry.id : i + 1;
      const dueAt = entry.dueAt === null || entry.dueAt === undefined
        ? null
        : (typeof entry.dueAt === 'number' && Number.isFinite(entry.dueAt) ? Math.round(entry.dueAt) : null);
      const done = typeof entry.done === 'boolean' ? entry.done : false;
      const remindedAt = entry.remindedAt === null || entry.remindedAt === undefined
        ? null
        : (typeof entry.remindedAt === 'number' && Number.isFinite(entry.remindedAt) ? Math.round(entry.remindedAt) : null);
      const createdAt = typeof entry.createdAt === 'number' && Number.isFinite(entry.createdAt)
        ? Math.round(entry.createdAt)
        : Date.now();
      const completedAt = entry.completedAt === null || entry.completedAt === undefined
        ? null
        : (typeof entry.completedAt === 'number' && Number.isFinite(entry.completedAt) ? Math.round(entry.completedAt) : null);
      const recurrence: TodoRecurrence =
        entry.recurrence === 'daily' || entry.recurrence === 'weekdays' || entry.recurrence === 'weekly'
          ? entry.recurrence
          : 'none';
      const priority: TodoPriority = entry.priority === 'high' ? 'high' : 'normal';
      const tag = typeof entry.tag === 'string' ? entry.tag.trim().toLowerCase().replace(/^#+/, '').slice(0, 24) : '';
      const parentId = entry.parentId === null || entry.parentId === undefined
        ? null
        : (typeof entry.parentId === 'number' && Number.isInteger(entry.parentId) && entry.parentId > 0 ? entry.parentId : null);
      const sortOrder = typeof entry.sortOrder === 'number' && Number.isFinite(entry.sortOrder)
        ? Math.round(entry.sortOrder)
        : i + 1;

      todos.push({
        id,
        text,
        dueAt,
        done,
        remindedAt,
        createdAt,
        completedAt,
        recurrence,
        priority,
        tag,
        parentId,
        sortOrder,
      });
    }
  }

  if (errors.length > 0 || !rulesResult.valid) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    profile: {
      formatVersion: 1,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
      version: typeof raw.version === 'string' ? raw.version : '1.0.0',
      settings: mergeWithDefaults(raw.settings),
      rules: rulesResult.rules,
      todos,
    },
  };
}
