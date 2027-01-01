import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACTIVITY_CATEGORIES,
  ActivityInsights,
  AMBIENT_SLEEP_TIMERS,
  AMBIENT_SOUNDS,
  AmbientSleepTimer,
  AmbientSound,
  AnimationState,
  AppSettings,
  BREATHING_PATTERNS,
  BreathingPattern,
  ChangelogEntry,
  CHIME_STYLES,
  ChimeStyle,
  Contributor,
  DailySummaryEntry,
  DEFAULT_WELLNESS_PRESETS,
  DisplayOption,
  ExclusionPresetGroup,
  PrivacyLiveState,
  PrivacySelfAudit,
  ReactionRule,
  ResourceDiagnostics,
  ThemeId,
  UpdaterState,
  WELLNESS_PRESET_KEYS,
  WellnessDailyStats,
  WellnessPresetKey,
} from '../../shared/types';
import { SearchIcon, SproutLogoIcon } from '../components/Icons';
import { WellnessGoalRing } from '../pet/WellnessGoalRing';
import {
  AMBIENT_SOUND_LABELS,
  CHIME_STYLE_LABELS,
  SLEEP_TIMER_LABELS,
  previewChime,
} from '../shared/audioEngine';
import {
  applyAccentTokens,
  applyFontScale,
  applyReducedMotionOverride,
  deriveAccentTokens,
} from '../shared/accentColors';
import '../shared/themes.css';
import { useTranslation } from '../shared/useTranslation';
import { normalizeLocale, translate } from '../../shared/i18n';
import { SettingsCard, SettingRow, ToggleSwitch } from './components/SettingsPrimitives';
import { normalizeExclusionInput } from './utils';
import { GeneralTab } from './tabs/GeneralTab';
import { AppearanceTab } from './tabs/AppearanceTab';
import { IslandTab } from './tabs/IslandTab';
import { PrivacyTab, PRIVACY_STATUS_META } from './tabs/PrivacyTab';
import { RulesTab } from './tabs/RulesTab';
import { ActivityTab } from './tabs/ActivityTab';
import { AboutTab } from './tabs/AboutTab';

const PET_OPTIONS: Array<{ id: PetId; labelKey: string }> = [
  { id: 'sprout', labelKey: 'ui.petSprout' },
  { id: 'kitty', labelKey: 'ui.petKitty' },
  { id: 'bunny', labelKey: 'ui.petBunny' },
  { id: 'robot', labelKey: 'ui.petRobot' },
  { id: 'male', labelKey: 'ui.petMale' },
  { id: 'female', labelKey: 'ui.petFemale' },
  { id: 'fox', labelKey: 'ui.petFox' },
  { id: 'frog', labelKey: 'ui.petFrog' },
  { id: 'panda', labelKey: 'ui.petPanda' },
  { id: 'ghost', labelKey: 'ui.petGhost' },
  { id: 'owlet', labelKey: 'ui.petOwlet' },
  { id: 'cactus', labelKey: 'ui.petCactus' },
];

const PET_GALLERY_STATES: AnimationState[] = [
  'idle',
  'celebrate',
  'focus-flame',
  'hydrate',
  'thinking',
  'music-bop',
  'meditate',
];

const SKIN_TONES = ['#f9d8c0', '#f1c29b', '#d9a074', '#b0764f', '#6e472f'];
const HAIR_COLORS = ['#1f1612', '#4a2e1d', '#8c3b24', '#d4a657', '#94a3b8', '#0d9488'];
const OUTFIT_COLORS = ['#10b981', '#0ea5e9', '#ec4899', '#8b5cf6', '#f59e0b', '#475569', '#0f172a', '#f8fafc'];
const EYE_COLORS = ['#1e293b', '#0f172a', '#7c2d12', '#1d4ed8', '#f8fafc'];
const HAIR_STYLES: Array<{ id: AvatarConfig['hairStyle']; labelKey: string }> = [
  { id: 'short', labelKey: 'ui.hairShort' },
  { id: 'quiff', labelKey: 'ui.hairQuiff' },
  { id: 'curly', labelKey: 'ui.hairCurly' },
  { id: 'bob', labelKey: 'ui.hairBob' },
  { id: 'bun', labelKey: 'ui.hairBun' },
  { id: 'long', labelKey: 'ui.hairLong' },
  { id: 'ponytail', labelKey: 'ui.hairPonytail' },
  { id: 'buzz', labelKey: 'ui.hairBuzz' },
  { id: 'braids', labelKey: 'ui.hairBraids' },
  { id: 'afro', labelKey: 'ui.hairAfro' },
];
const ACCESSORIES: Array<{ id: AvatarConfig['accessory']; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'headphones', label: 'Headphones' },
];
const EYE_SHAPES: Array<{ id: AvatarConfig['eyeShape']; label: string }> = [
  { id: 'round', label: 'Round' },
  { id: 'almond', label: 'Almond' },
  { id: 'wide', label: 'Wide' },
];
const FACIAL_HAIR: Array<{ id: AvatarConfig['facialHair']; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Beard' },
  { id: 'mustache', label: 'Mustache' },
];
const OUTFIT_STYLES: Array<{ id: AvatarConfig['outfitStyle']; label: string }> = [
  { id: 'tee', label: 'T-shirt' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'sweater', label: 'Sweater' },
  { id: 'blazer', label: 'Blazer' },
];
const GLASSES_FRAMES: Array<{ id: AvatarConfig['glassesFrame']; label: string }> = [
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
  { id: 'aviator', label: 'Aviator' },
];

function relativeLuminance(hex: string): number {
  const channels = hex.slice(1).match(/.{2}/g)!.map((channel) => parseInt(channel, 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first: string, second: string): number {
  const luminances = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
}

function randomAccessibleColor(candidates: string[], against: string): string {
  const accessible = candidates.filter((color) => contrastRatio(color, against) >= 3);
  return accessible[Math.floor(Math.random() * accessible.length)];
}

const STICKER_OPTIONS: Array<{ id: StickerPack; label: string }> = [
  { id: 'botanical', label: 'Botanical' },
  { id: 'cozy', label: 'Cozy' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'retro-pixel', label: 'Retro Pixel' },
  { id: 'weather', label: 'Weather' },
  { id: 'minimal-mono', label: 'Minimal Mono' },
  { id: 'none', label: 'Off' },
];
const STICKER_POSITION_OPTIONS: Array<{ id: StickerPosition; label: string }> = [
  { id: 'top-right', label: 'Top-right' },
  { id: 'top-left', label: 'Top-left' },
  { id: 'floating-above', label: 'Floating above' },
];

const COZY_ACCESSORY_OPTIONS: Array<{ id: CozyAccessory; labelKey: string }> = [
  { id: 'beanie', labelKey: 'ui.accessoryBeanie' },
  { id: 'scarf', labelKey: 'ui.accessoryScarf' },
  { id: 'headphones', labelKey: 'ui.accessoryHeadphones' },
  { id: 'coffee-mug', labelKey: 'ui.accessoryCoffeeMug' },
  { id: 'sunhat', labelKey: 'ui.accessorySunhat' },
  { id: 'wizard-hat', labelKey: 'ui.accessoryWizardHat' },
  { id: 'bow-tie', labelKey: 'ui.accessoryBowTie' },
  { id: 'leaf-crown', labelKey: 'ui.accessoryLeafCrown' },
  { id: 'winter-earmuffs', labelKey: 'ui.accessoryWinterEarmuffs' },
  { id: 'bandana', labelKey: 'ui.accessoryBandana' },
];

const SEASONAL_MOOD_OPTIONS: Array<{ id: SeasonalMood; labelKey: string }> = [
  { id: 'off', labelKey: 'ui.moodOff' },
  { id: 'rainy-window', labelKey: 'ui.moodRainyWindow' },
  { id: 'hot-cocoa', labelKey: 'ui.moodHotCocoa' },
  { id: 'lamp-glow', labelKey: 'ui.moodLampGlow' },
  { id: 'snowflake', labelKey: 'ui.moodSnowflakes' },
  { id: 'autumn-leaves', labelKey: 'ui.moodAutumnLeaves' },
  { id: 'cherry-blossoms', labelKey: 'ui.moodCherryBlossoms' },
  { id: 'fireflies', labelKey: 'ui.moodFireflies' },
  { id: 'rainbow-mist', labelKey: 'ui.moodRainbowMist' },
];

const COZY_TINT_DEFAULTS: Record<CozyAccessory, string> = {
  beanie: '#f97316',
  scarf: '#ef4444',
  headphones: '#64748b',
  'coffee-mug': '#f8fafc',
  sunhat: '#fbbf24',
  'wizard-hat': '#8b5cf6',
  'bow-tie': '#ef4444',
  'leaf-crown': '#22c55e',
  'winter-earmuffs': '#60a5fa',
  bandana: '#f43f5e',
};

const CUSTOM_PET_PREVIEW_STATES: AnimationState[] = [
  'idle',
  'coding',
  'glasses',
  'sleepy',
  'yawn',
  'stretch',
  'wave',
  'happy',
  'half-awake',
  'proud',
  'cozy-smile',
  'squint',
  'shy',
  'blanket-tuck',
  'reading',
  'mug-sip',
  'tail-flick',
];

const THEME_OPTIONS: Array<{ id: ThemeId; labelKey?: string; label?: string; swatch: string }> = [
  { id: 'system', labelKey: 'ui.themeSystem', swatch: 'linear-gradient(135deg, #10b981 50%, #f3f7f4 50%)' },
  { id: 'emerald-dark', labelKey: 'ui.themeEmeraldDark', swatch: '#10b981' },
  { id: 'daylight-light', labelKey: 'ui.themeDaylightLight', swatch: '#f3f7f4' },
  { id: 'ocean-dusk', labelKey: 'ui.themeOceanDusk', swatch: '#0ea5e9' },
  { id: 'sunset-blossom', labelKey: 'ui.themeSunsetBlossom', swatch: '#ec4899' },
  { id: 'midnight-slate', labelKey: 'ui.themeMidnightSlate', swatch: '#8b5cf6' },
  { id: 'nordic-frost', label: 'Nordic Frost', swatch: '#5e81ac' },
  { id: 'solarized-warm', label: 'Solarized Warm', swatch: '#b58900' },
  { id: 'high-contrast', label: 'High Contrast', swatch: '#ffff00' },
];

const ISLAND_POS_OPTIONS: Array<{ id: IslandPosition; labelKey: string }> = [
  { id: 'top-left', labelKey: 'ui.islandTopLeft' },
  { id: 'top-center', labelKey: 'ui.islandTopCenter' },
  { id: 'top-right', labelKey: 'ui.islandTopRight' },
];

type SettingsTabId =
  | 'general'
  | 'appearance'
  | 'island'
  | 'sound'
  | 'wellness'
  | 'privacy'
  | 'rules'
  | 'activity'
  | 'about';

const SETTINGS_TABS: Array<{ id: SettingsTabId; label: string; icon: React.ReactNode }> = [
  {
    id: 'general',
    label: 'General',
    icon: <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="8" cy="6" r="2" /><circle cx="16" cy="12" r="2" /><circle cx="10" cy="18" r="2" /></>,
  },
  {
    id: 'appearance',
    label: 'Appearance & Pet',
    icon: <><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.1-2.5H18a3 3 0 0 0 3-3c0-5.1-4-9.2-9-9.2Z" /><circle cx="7.5" cy="11" r=".8" /><circle cx="10" cy="7.5" r=".8" /><circle cx="15" cy="8" r=".8" /></>,
  },
  {
    id: 'island',
    label: 'Floating Island',
    icon: <><rect x="3" y="6" width="18" height="12" rx="5" /><path d="M8 12h8" /></>,
  },
  {
    id: 'sound',
    label: 'Sound & Audio',
    icon: <><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></>,
  },
  {
    id: 'wellness',
    label: 'Wellness & Breaks',
    icon: <><path d="M12 21c-4.5-3-8-6.4-8-10.5A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8 3.3c0 4.1-3.5 7.5-8 10.5Z" /></>,
  },
  {
    id: 'privacy',
    label: 'Privacy & Exclusions',
    icon: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  },
  {
    id: 'rules',
    label: 'Rules',
    icon: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2" /></>,
  },
  {
    id: 'activity',
    label: 'Activity & Data',
    icon: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 5-7" /></>,
  },
  {
    id: 'about',
    label: 'About',
    icon: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  },
];

const TAB_LABEL_KEYS: Record<SettingsTabId, string> = {
  general: 'ui.tabGeneral',
  appearance: 'ui.tabAppearance',
  island: 'ui.tabIsland',
  sound: 'ui.tabSound',
  wellness: 'ui.tabWellness',
  privacy: 'ui.tabPrivacy',
  rules: 'ui.tabRules',
  activity: 'ui.tabActivity',
  about: 'ui.tabAbout',
};

const SETTINGS_SEARCH_ENTRIES: Array<{
  label: string;
  labelKey: string;
  keywords: string;
  tab: SettingsTabId;
  target: string;
}> = [
  { label: 'Theme and Glassy UI', labelKey: 'ui.searchTheme', keywords: 'theme color appearance glass blur', tab: 'appearance', target: 'settings-themes' },
  { label: 'Settings spacing', labelKey: 'ui.settingsDensity', keywords: 'compact comfortable spacing density layout', tab: 'appearance', target: 'settings-density' },
  { label: 'Pet, avatar and stickers', labelKey: 'ui.searchPets', keywords: 'pet character avatar skin hair outfit accessories stickers import image gallery preview', tab: 'appearance', target: 'settings-pet' },
  { label: 'Pet size, mute and visibility', labelKey: 'ui.searchPetOptions', keywords: 'scale size speech mute hide reminder walk opacity hover lock ghost click-through snap edge fullscreen roam patrol bounds monitor reset', tab: 'appearance', target: 'settings-pet' },
  { label: 'Floating island position', labelKey: 'ui.searchIsland', keywords: 'top island position minimize delay', tab: 'island', target: 'settings-island' },
  { label: 'Focus timer and search folders', labelKey: 'ui.searchFocus', keywords: 'pomodoro focus break folders file search extensions filters exclude depth recent', tab: 'island', target: 'settings-island' },
  { label: 'Ambient soundscapes, volume and chimes', labelKey: 'ui.searchSound', keywords: 'audio sound ambient rain brown pink wind cafe volume mute chime bell marimba pop sleep timer preview fade', tab: 'sound', target: 'settings-sound' },
  { label: 'Wellness breaks, hydration and breathing', labelKey: 'ui.searchWellness', keywords: 'wellness break breathing box 4-7-8 eye rest 20-20-20 hydration water posture stretch goal snooze', tab: 'wellness', target: 'settings-wellness' },
  { label: 'Startup and keyboard shortcuts', labelKey: 'ui.searchStartup', keywords: 'launch login startup hotkey shortcut alt space', tab: 'general', target: 'settings-general' },
  { label: 'Automatic updates', labelKey: 'ui.searchUpdates', keywords: 'update github releases version', tab: 'general', target: 'settings-updates' },
  { label: 'Tracking consent and pause', labelKey: 'ui.searchTracking', keywords: 'privacy tracking opt in pause resume', tab: 'privacy', target: 'settings-privacy' },
  { label: 'Adaptive polling interval', labelKey: 'ui.adaptivePolling', keywords: 'polling interval battery performance power', tab: 'privacy', target: 'settings-privacy' },
  { label: 'Excluded apps', labelKey: 'ui.searchExclusions', keywords: 'privacy process password banking exclusion', tab: 'privacy', target: 'settings-exclusions' },
  { label: 'Custom reaction rules', labelKey: 'ui.searchRules', keywords: 'rule reaction message animation cooldown', tab: 'rules', target: 'settings-rules' },
  { label: 'Activity summary and data controls', labelKey: 'ui.searchActivity', keywords: 'activity history export clear database summary heatmap streak retention', tab: 'activity', target: 'settings-activity' },
  { label: 'Contributors and community', labelKey: 'ui.searchCommunity', keywords: 'about contributors discord community', tab: 'about', target: 'settings-about' },
];

export const SettingsApp: React.FC = () => {
  const { t, locale } = useTranslation();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [effectiveTheme, setEffectiveTheme] = useState<Exclude<ThemeId, 'system'>>('emerald-dark');
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [localLoadError, setLocalLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [pendingSettingsPatch, setPendingSettingsPatch] = useState<Partial<AppSettings> | null>(null);
  const [defaultExclusions, setDefaultExclusions] = useState<string[]>([]);
  const [exclusionPresets, setExclusionPresets] = useState<ExclusionPresetGroup[]>([]);
  const [privacyStatus, setPrivacyStatus] = useState<PrivacyLiveState>('off');
  const [privacyAudit, setPrivacyAudit] = useState<PrivacySelfAudit | null>(null);
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>([]);
  const [appVersion, setAppVersion] = useState<string>('1.2.3');
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [summaries, setSummaries] = useState<DailySummaryEntry[]>([]);
  const [summaryDays, setSummaryDays] = useState<7 | 14 | 30 | 90>(7);
  const [heatmapRange, setHeatmapRange] = useState<30 | 90>(90);
  const [insights, setInsights] = useState<ActivityInsights | null>(null);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [resourceDiagnostics, setResourceDiagnostics] = useState<ResourceDiagnostics | null>(null);
  const [resourceDiagnosticsError, setResourceDiagnosticsError] = useState(false);
  const [defaultFolders, setDefaultFolders] = useState<string[]>([]);
  const [displays, setDisplays] = useState<DisplayOption[]>([]);
  const [rules, setRules] = useState<ReactionRule[]>([]);
  const [updater, setUpdater] = useState<UpdaterState | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [customPetDataUrl, setCustomPetDataUrl] = useState<string | null>(null);
  const [customPetDataUrls, setCustomPetDataUrls] = useState<Partial<Record<AnimationState, string>>>({});
  const [customPetPreviewState, setCustomPetPreviewState] = useState<AnimationState>('idle');
  const [appearancePackStatus, setAppearancePackStatus] = useState<string | null>(null);
  const [petGalleryState, setPetGalleryState] = useState<AnimationState>('idle');
  const [dataStatus, setDataStatus] = useState<string | null>(null);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [keepTodosOnReset, setKeepTodosOnReset] = useState(true);
  const [positionStatus, setPositionStatus] = useState<string | null>(null);
  const [newApp, setNewApp] = useState('');
  const [fileExtensionDraft, setFileExtensionDraft] = useState('');
  const [fileExcludeGlobDraft, setFileExcludeGlobDraft] = useState('');
  const [avatarPresetSlot, setAvatarPresetSlot] = useState(0);
  const [avatarPresetStatus, setAvatarPresetStatus] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SettingsTabId>('general');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [pendingSearchTarget, setPendingSearchTarget] = useState<string | null>(null);
  const [compactNav, setCompactNav] = useState(() => window.matchMedia('(max-width: 820px)').matches);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [wellnessStats, setWellnessStats] = useState<WellnessDailyStats>({
    day: '',
    breaksTaken: 0,
    hydrationGlasses: 0,
  });

  useEffect(() => {
    if (!settings) return;
    setFileExtensionDraft(settings.fileSearchExtensions.map((extension) => `*.${extension}`).join(', '));
    setFileExcludeGlobDraft(settings.fileSearchExcludeGlobs.join(', '));
  }, [settings?.fileSearchExtensions, settings?.fileSearchExcludeGlobs]);

  useEffect(() => {
    if (!settings) return;
    applyAccentTokens(document.documentElement, settings.customAccentColor, effectiveTheme);
    applyFontScale(document.documentElement, settings.uiFontScale);
    applyReducedMotionOverride(document.documentElement, settings.reducedMotion);
  }, [settings?.customAccentColor, settings?.uiFontScale, settings?.reducedMotion, effectiveTheme]);

  const accentDerivation = useMemo(() => {
    if (!settings?.customAccentColor) return null;
    return deriveAccentTokens(settings.customAccentColor, effectiveTheme);
  }, [settings?.customAccentColor, effectiveTheme]);

  const loadInitialData = useCallback(async () => {
    setSettingsLoading(true);
    setLocalLoadError(false);
    let loadedSettings: AppSettings;
    try {
      loadedSettings = await window.deskSprout.settings.get();
      setSettings(loadedSettings);
    } catch {
      setLocalLoadError(true);
      setSettingsLoading(false);
      return;
    }

    const results = await Promise.allSettled([
      window.deskSprout.theme.getEffective().then((resolvedTheme) => {
        setEffectiveTheme(resolvedTheme);
        document.documentElement.setAttribute('data-theme', resolvedTheme);
        document.documentElement.setAttribute('data-glass', String(loadedSettings.glassyUi));
        applyAccentTokens(document.documentElement, loadedSettings.customAccentColor, resolvedTheme);
        applyFontScale(document.documentElement, loadedSettings.uiFontScale);
        applyReducedMotionOverride(document.documentElement, loadedSettings.reducedMotion);
      }),
      window.deskSprout.exclusions.getDefaults().then(setDefaultExclusions),
      window.deskSprout.exclusions.getPresets().then(setExclusionPresets),
      window.deskSprout.privacy.getStatus().then(setPrivacyStatus),
      window.deskSprout.privacy.getSelfAudit().then(setPrivacyAudit),
      Promise.all([
        window.deskSprout.changelog.getEntries(),
        window.deskSprout.changelog.getCurrentVersion(),
      ]).then(([entries, version]) => {
        setChangelogEntries(entries);
        setAppVersion(version);
        if (entries.length > 0 && loadedSettings.lastSeenVersion !== version) {
          setWhatsNewOpen(true);
        }
      }),
      window.deskSprout.contributors.get().then(setContributors),
      window.deskSprout.search.getDefaultFolders().then(setDefaultFolders),
      window.deskSprout.updater.getState().then(setUpdater),
      window.deskSprout.rules.list().then(setRules),
      window.deskSprout.settings.getDisplays().then(setDisplays),
      window.deskSprout.pet.getState().then((petState) => {
        setCustomPetDataUrl(petState.customPetDataUrl);
        setCustomPetDataUrls(petState.customPetDataUrls);
      }),
    ]);
    setLocalLoadError(results.some((result) => result.status === 'rejected'));
    setSettingsLoading(false);
  }, []);

  const searchResults = useMemo(() => {
    const terms = settingsSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return SETTINGS_SEARCH_ENTRIES.filter((entry) => {
      const searchableText = `${entry.label} ${entry.keywords}`.toLowerCase();
      return terms.every((term) => searchableText.includes(term));
    });
  }, [settingsSearch]);

  useEffect(() => {
    void loadInitialData();
    const unsubSettings = window.deskSprout.settings.onChanged((next) => setSettings(next));
    const unsubUpdater = window.deskSprout.updater.onStateChange((next) => setUpdater(next));
    const unsubTheme = window.deskSprout.theme.onChanged((tPayload) => {
      setEffectiveTheme(tPayload.effectiveTheme);
      document.documentElement.setAttribute('data-theme', tPayload.effectiveTheme);
      document.documentElement.setAttribute('data-glass', String(tPayload.glassyUi));
      applyAccentTokens(document.documentElement, tPayload.customAccentColor, tPayload.effectiveTheme);
    });
    const unsubDisplays = window.deskSprout.settings.onDisplaysChanged(setDisplays);
    const unsubPrivacy = window.deskSprout.privacy.onStatusChanged(setPrivacyStatus);
    return () => {
      unsubSettings();
      unsubUpdater();
      unsubTheme();
      unsubDisplays();
      unsubPrivacy();
    };
  }, [loadInitialData]);

  useEffect(() => {
    let active = true;
    Promise.all([
      window.deskSprout.summary.getRecent(summaryDays),
      window.deskSprout.summary.getInsights(),
    ]).then(([recent, nextInsights]) => {
      if (active) {
        setSummaries(recent);
        setInsights(nextInsights);
      }
    }).catch(() => {
      if (active) setDataStatus(translate(locale, 'ui.localActionError'));
    });
    return () => {
      active = false;
    };
  }, [summaryDays, locale]);

  useEffect(() => {
    let active = true;
    void window.deskSprout.wellness.getToday().then((stats) => {
      if (active) setWellnessStats(stats);
    }).catch(() => {
      // Optional wellness stats remain zeroed if unavailable.
    });
    const unsubWellness = window.deskSprout.wellness.onStatsChanged((stats) => {
      if (active) setWellnessStats(stats);
    });
    return () => {
      active = false;
      unsubWellness();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'about') return;
    let active = true;
    const refreshDiagnostics = () => {
      window.deskSprout.diagnostics.getResources().then((diagnostics) => {
        if (active) {
          setResourceDiagnostics(diagnostics);
          setResourceDiagnosticsError(false);
        }
      }).catch(() => {
        if (active) setResourceDiagnosticsError(true);
      });
    };
    refreshDiagnostics();
    const timer = window.setInterval(refreshDiagnostics, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeTab]);

  useEffect(() => {
    if (!pendingSearchTarget) return;
    const target = document.getElementById(pendingSearchTarget);
    if (!target) return;
    const reducedMotion = Boolean(settings?.reducedMotion) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    setPendingSearchTarget(null);
  }, [activeTab, pendingSearchTarget, settings?.reducedMotion]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 820px)');
    const updateCompactNav = () => setCompactNav(mediaQuery.matches);
    mediaQuery.addEventListener('change', updateCompactNav);
    return () => mediaQuery.removeEventListener('change', updateCompactNav);
  }, []);

  const selectTab = (tab: SettingsTabId, focus = false) => {
    setActiveTab(tab);
    if (focus) {
      const index = SETTINGS_TABS.findIndex((item) => item.id === tab);
      requestAnimationFrame(() => tabRefs.current[index]?.focus());
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (index + 1) % SETTINGS_TABS.length;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextIndex = (index - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = SETTINGS_TABS.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      selectTab(SETTINGS_TABS[nextIndex].id, true);
    }
  };

  const update = async (patch: Partial<AppSettings>) => {
    setSaveError(false);
    setSettings((current) => current ? { ...current, ...patch } : current);
    try {
      const next = await window.deskSprout.settings.update(patch);
      setSettings(next);
      setPendingSettingsPatch(null);
      return true;
    } catch {
      setPendingSettingsPatch(patch);
      setSaveError(true);
      return false;
    }
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const normalized = normalizeExclusionInput(newApp);
    if (!normalized) return;
    if (defaultExclusions.includes(normalized) || settings.excludedApps.includes(normalized)) {
      setNewApp('');
      return;
    }
    if (await update({ excludedApps: [...settings.excludedApps, normalized] })) {
      setNewApp('');
    }
  };

  const refreshSummary = async () => {
    try {
      const [recent, nextInsights] = await Promise.all([
        window.deskSprout.summary.getRecent(summaryDays),
        window.deskSprout.summary.getInsights(),
      ]);
      setSummaries(recent);
      setInsights(nextInsights);
      return true;
    } catch {
      setDataStatus(t('ui.localActionError'));
      return false;
    }
  };

  const maxTotalSeconds = useMemo(() => {
    let max = 0;
    for (const row of summaries) {
      const total = ACTIVITY_CATEGORIES.reduce((sum, cat) => sum + (row[cat] ?? 0), 0);
      if (total > max) max = total;
    }
    return Math.max(max, 60);
  }, [summaries]);

  if (!settings) {
    return (
      <div className="settings-shell min-h-screen w-full">
        <div className="settings-loading" role={localLoadError ? 'alert' : 'status'}>
          <SproutLogoIcon size={42} />
          <div>
            <h1>DeskSprout</h1>
            <p className="muted">{localLoadError ? t('ui.localDataLoadError') : t('ui.loadingSettings')}</p>
            {localLoadError && (
              <button type="button" className="pill-btn" onClick={() => void loadInitialData()} disabled={settingsLoading}>
                {t('ui.retry')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-shell themed-shell min-h-screen w-full" data-density={settings.settingsDensity}>
      <header className="settings-header">
        <div className="brand-lockup">
          <SproutLogoIcon size={40} />
          <div>
            <p className="brand-kicker">DESKSPROUT <span>/</span> {t('ui.settings')}</p>
            <h1>{t('ui.settings')}</h1>
            <p className="subtitle">{t('app.tagline')} &bull; v1.2.3</p>
          </div>
        </div>
        <div className="settings-header-actions">
          <span
            className={`privacy-status-pill ${PRIVACY_STATUS_META[privacyStatus].tone}`}
            role="status"
            aria-live="polite"
            title="Live local privacy state"
          >
            <span className="privacy-status-dot" aria-hidden="true" />
            {PRIVACY_STATUS_META[privacyStatus].label}
          </span>
          <span className="privacy-badge"><span aria-hidden="true" />{t('ui.localFirst')}</span>
          <label className="language-picker">
            <span>{t('ui.language')}</span>
            <select
              className="text-input"
              aria-label={t('ui.language')}
              value={settings.locale}
              onChange={(event) => void update({ locale: normalizeLocale(event.target.value) })}
            >
              <option value="system">{t('ui.systemLanguage')}</option>
              <option value="en">{t('ui.english')}</option>
              <option value="hi">{t('ui.hindi')}</option>
              <option value="gu">{t('ui.gujarati')}</option>
              <option value="es">{t('ui.spanish')}</option>
              <option value="fr">{t('ui.french')}</option>
              <option value="ja">{t('ui.japanese')}</option>
            </select>
          </label>
        </div>
      </header>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <div className="settings-search-wrap">
            <label className="settings-search">
              <SearchIcon size={16} />
              <input
                type="search"
                value={settingsSearch}
                onChange={(event) => setSettingsSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setSettingsSearch('');
                  if (event.key === 'Enter' && searchResults[0]) {
                    event.preventDefault();
                    setPendingSearchTarget(searchResults[0].target);
                    selectTab(searchResults[0].tab);
                    setSettingsSearch('');
                  }
                }}
                placeholder={t('ui.findSetting')}
                aria-label={t('ui.findSetting')}
                aria-controls="settings-search-results"
              />
            </label>
            {settingsSearch.trim() && (
              <div className="settings-search-results" id="settings-search-results" role="group" aria-label={t('ui.settingsSearchResults')}>
                {searchResults.length > 0 ? searchResults.map((result) => (
                  <button
                    type="button"
                    className="settings-search-result"
                    key={result.label}
                    onClick={() => {
                      setPendingSearchTarget(result.target);
                      selectTab(result.tab);
                      setSettingsSearch('');
                    }}
                  >
                    <span>{t(result.labelKey)}</span>
                    <small>{t(TAB_LABEL_KEYS[result.tab])}</small>
                  </button>
                )) : <p className="settings-search-empty">{t('ui.noMatchingSettings')}</p>}
              </div>
            )}
          </div>
          <nav
            className="settings-tabs"
            role="tablist"
            aria-label={t('ui.settingsSections')}
            aria-orientation={compactNav ? 'horizontal' : 'vertical'}
          >
            {SETTINGS_TABS.map((tab, index) => (
              <button
                key={tab.id}
                ref={(element) => { tabRefs.current[index] = element; }}
                type="button"
                role="tab"
                id={`settings-tab-${tab.id}`}
                aria-selected={activeTab === tab.id}
                aria-controls="settings-panel"
                tabIndex={activeTab === tab.id ? 0 : -1}
                className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => selectTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">{tab.icon}</svg>
                <span>{t(TAB_LABEL_KEYS[tab.id])}</span>
              </button>
            ))}
          </nav>
          <p className="sidebar-note">{t('ui.yourSettingsStayLocal')}</p>
        </aside>

        <main
          className="settings-content"
          id="settings-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeTab}`}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && event.target !== event.currentTarget) {
              const activeIndex = SETTINGS_TABS.findIndex((item) => item.id === activeTab);
              tabRefs.current[activeIndex]?.focus();
            }
          }}
        >
          <div className="settings-page-heading">
            <div>
              <p className="brand-kicker">{t('ui.settings')}</p>
              <h2>{t(TAB_LABEL_KEYS[activeTab])}</h2>
            </div>
            <span className="page-status">{t('ui.yourSettingsStayLocal')}</span>
          </div>

          {localLoadError && (
            <div className="settings-notice" role="alert">
              <p>{t('ui.localDataLoadError')}</p>
              <button type="button" className="pill-btn small" onClick={() => void loadInitialData()} disabled={settingsLoading}>
                {t('ui.retry')}
              </button>
            </div>
          )}

          {saveError && (
            <div className="settings-notice settings-notice-error" role="alert">
              <p>{t('ui.settingsSaveError')}</p>
              <button
                type="button"
                className="pill-btn small"
                disabled={!pendingSettingsPatch}
                onClick={() => pendingSettingsPatch && void update(pendingSettingsPatch)}
              >
                {t('ui.retry')}
              </button>
            </div>
          )}

          <GeneralTab
            active={activeTab === 'general'}
            settings={settings}
            updater={updater}
            update={update}
            setUpdater={setUpdater}
            t={t}
          />

          <AppearanceTab
            active={activeTab === 'appearance'}
            settings={settings}
            displays={displays}
            accentDerivation={accentDerivation}
            appearancePackStatus={appearancePackStatus}
            setAppearancePackStatus={setAppearancePackStatus}
            importStatus={importStatus}
            setImportStatus={setImportStatus}
            customPetDataUrl={customPetDataUrl}
            setCustomPetDataUrl={setCustomPetDataUrl}
            customPetDataUrls={customPetDataUrls}
            setCustomPetDataUrls={setCustomPetDataUrls}
            customPetPreviewState={customPetPreviewState}
            setCustomPetPreviewState={setCustomPetPreviewState}
            petGalleryState={petGalleryState}
            setPetGalleryState={setPetGalleryState}
            positionStatus={positionStatus}
            setPositionStatus={setPositionStatus}
            avatarPresetSlot={avatarPresetSlot}
            setAvatarPresetSlot={setAvatarPresetSlot}
            avatarPresetStatus={avatarPresetStatus}
            setAvatarPresetStatus={setAvatarPresetStatus}
            update={update}
            t={t}
          />

          <IslandTab
            active={activeTab === 'island'}
            settings={settings}
            displays={displays}
            defaultFolders={defaultFolders}
            fileExtensionDraft={fileExtensionDraft}
            setFileExtensionDraft={setFileExtensionDraft}
            fileExcludeGlobDraft={fileExcludeGlobDraft}
            setFileExcludeGlobDraft={setFileExcludeGlobDraft}
            update={update}
            t={t}
          />

          <SettingsCard id="settings-sound" hidden={activeTab !== 'sound'}>
            <h2>Sound &amp; Ambient Audio</h2>
            <p className="muted" style={{ marginTop: -4 }}>
              100% offline procedural Web Audio synthesis — zero bundled MP3s or network calls.
            </p>
            <SettingRow title="Ambient soundscape" description="Choose a synthesized background soundscape.">
              <select
                className="text-input"
                aria-label="Ambient soundscape"
                style={{ width: 170 }}
                value={settings.ambientSound}
                onChange={(e) => void update({ ambientSound: e.target.value as AmbientSound })}
              >
                {AMBIENT_SOUNDS.map((sound) => (
                  <option key={sound} value={sound}>{AMBIENT_SOUND_LABELS[sound]}</option>
                ))}
              </select>
            </SettingRow>
            <SettingRow title="Mute ambient sound" description="Quickly silence ambient audio without clearing your soundscape.">
              <ToggleSwitch
                checked={settings.ambientMuted}
                onChange={(checked) => void update({ ambientMuted: checked })}
              />
            </SettingRow>
            <SettingRow title={`Ambient Volume (${settings.ambientVolume}%)`} description="Independent volume level for procedural soundscapes.">
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label="Ambient Volume"
                value={settings.ambientVolume}
                onChange={(e) => void update({ ambientVolume: Number(e.target.value) })}
              />
            </SettingRow>
            <SettingRow title="Sleep / Stop timer" description="Automatically fade out ambient audio after a set duration or follow the Focus timer.">
              <select
                className="text-input"
                aria-label="Sleep or stop timer"
                style={{ width: 170 }}
                value={settings.ambientSleepTimer}
                onChange={(e) => void update({ ambientSleepTimer: e.target.value as AmbientSleepTimer })}
              >
                {AMBIENT_SLEEP_TIMERS.map((timer) => (
                  <option key={timer} value={timer}>{SLEEP_TIMER_LABELS[timer]}</option>
                ))}
              </select>
            </SettingRow>
            <SettingRow title="Auto-fade during idle or pause" description="Gently fade out ambient audio when tracking is paused or you step away.">
              <ToggleSwitch
                checked={settings.ambientAutoFadeIdle}
                onChange={(checked) => void update({ ambientAutoFadeIdle: checked })}
              />
            </SettingRow>
            <SettingRow title="Auto-fade when system media plays" description="Gently fade out ambient audio while music or video plays on Windows.">
              <ToggleSwitch
                checked={settings.ambientAutoFadeMedia}
                onChange={(checked) => void update({ ambientAutoFadeMedia: checked })}
              />
            </SettingRow>
            <SettingRow title={`Chime Volume (${settings.chimeVolume}%)`} description="Independent volume level for gentle Pomodoro and Todo chimes.">
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label="Chime Volume"
                value={settings.chimeVolume}
                onChange={(e) => void update({ chimeVolume: Number(e.target.value) })}
              />
            </SettingRow>
            <div className="chip-group">
              <span className="group-label">Chime style</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {CHIME_STYLES.map((style) => {
                  const selected = settings.chimeStyle === style;
                  return (
                    <div key={style} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <button
                        type="button"
                        className={`pill-btn ${selected ? 'active' : ''}`}
                        style={{ flex: 1, textAlign: 'left' }}
                        aria-pressed={selected}
                        onClick={() => void update({ chimeStyle: style as ChimeStyle })}
                      >
                        {CHIME_STYLE_LABELS[style]}
                      </button>
                      <button
                        type="button"
                        className="pill-btn small"
                        disabled={style === 'silent' || settings.chimeVolume <= 0}
                        onClick={() => previewChime(style, settings.chimeVolume)}
                        aria-label={`Preview ${CHIME_STYLE_LABELS[style]} chime`}
                      >
                        Preview
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <SettingRow title="Pomodoro chimes" description="Play gentle cues on focus start, break start, and session complete.">
              <ToggleSwitch
                checked={settings.chimePomodoroEnabled}
                onChange={(checked) => void update({ chimePomodoroEnabled: checked })}
              />
            </SettingRow>
            <SettingRow title="Todo reminder chimes" description="Play a gentle cue when a scheduled todo reminder appears.">
              <ToggleSwitch
                checked={settings.chimeTodoEnabled}
                onChange={(checked) => void update({ chimeTodoEnabled: checked })}
              />
            </SettingRow>
          </SettingsCard>

          <SettingsCard id="settings-wellness" hidden={activeTab !== 'wellness'}>
            <h2>Wellness &amp; Break Reminders</h2>
            <p className="muted" style={{ marginTop: -4 }}>
              Tracked locally in SQLite on this device — zero external sync.
            </p>
            <div className="row" style={{ alignItems: 'center' }}>
              <WellnessGoalRing
                stats={wellnessStats}
                breaksGoal={settings.dailyBreaksGoal}
                hydrationGoal={settings.dailyHydrationGoal}
                size={62}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="pill-btn small" onClick={() => void window.deskSprout.wellness.logBreak().then(setWellnessStats)}>
                  +1 Break
                </button>
                <button type="button" className="pill-btn small" onClick={() => void window.deskSprout.wellness.logHydration().then(setWellnessStats)}>
                  +1 Water
                </button>
              </div>
            </div>
            <SettingRow title="Daily breaks goal" description="Target breaks to take each day.">
              <input
                type="number"
                className="text-input"
                aria-label="Daily breaks goal"
                style={{ width: 80 }}
                min={1}
                max={30}
                value={settings.dailyBreaksGoal}
                onChange={(e) => void update({ dailyBreaksGoal: Number(e.target.value) })}
              />
            </SettingRow>
            <SettingRow title="Daily hydration goal (glasses)" description="Target glasses of water each day.">
              <input
                type="number"
                className="text-input"
                aria-label="Daily hydration goal"
                style={{ width: 80 }}
                min={1}
                max={30}
                value={settings.dailyHydrationGoal}
                onChange={(e) => void update({ dailyHydrationGoal: Number(e.target.value) })}
              />
            </SettingRow>
            <SettingRow title="Breathing companion" description="Animated SVG ring shown inside break bubbles.">
              <select
                className="text-input"
                aria-label="Breathing companion pattern"
                style={{ width: 175 }}
                value={settings.breathingPattern}
                onChange={(e) => void update({ breathingPattern: e.target.value as BreathingPattern })}
              >
                {BREATHING_PATTERNS.map((pattern) => (
                  <option key={pattern} value={pattern}>
                    {pattern === 'box'
                      ? 'Box Breathing (4-4-4-4)'
                      : pattern === '4-7-8'
                        ? '4-7-8 Breathing'
                        : 'Off'}
                  </option>
                ))}
              </select>
            </SettingRow>
            <div className="chip-group">
              <span className="group-label">Reminder presets</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                {(WELLNESS_PRESET_KEYS as readonly WellnessPresetKey[]).map((key) => {
                  const preset = settings.wellnessPresets?.[key] ?? DEFAULT_WELLNESS_PRESETS[key];
                  const meta: Record<WellnessPresetKey, { title: string; desc: string }> = {
                    eyeRest: { title: '20-20-20 Eye Rest', desc: 'Look 20 ft away for 20s to relax eyes.' },
                    hydration: { title: 'Hydration', desc: 'Gentle sip-of-water reminder.' },
                    posture: { title: 'Posture', desc: 'Unclench shoulders and sit tall.' },
                    deskStretch: { title: 'Desk Stretch', desc: 'Illustrated neck, shoulder & wrist stretches.' },
                  };
                  return (
                    <div key={key} className="row" style={{ padding: '6px 0' }}>
                      <div>
                        <strong>{meta[key].title}</strong>
                        <p className="muted">{meta[key].desc}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input
                          type="number"
                          className="text-input"
                          aria-label={`${meta[key].title} interval minutes`}
                          style={{ width: 72 }}
                          min={5}
                          max={240}
                          value={preset.intervalMinutes}
                          onChange={(e) =>
                            void update({
                              wellnessPresets: {
                                ...settings.wellnessPresets,
                                [key]: { ...preset, intervalMinutes: Number(e.target.value) },
                              },
                            })
                          }
                        />
                        <span className="muted" style={{ fontSize: 12 }}>min</span>
                        <ToggleSwitch
                          checked={preset.enabled}
                          onChange={(checked) =>
                            void update({
                              wellnessPresets: {
                                ...settings.wellnessPresets,
                                [key]: { ...preset, enabled: checked },
                              },
                            })
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </SettingsCard>

          <PrivacyTab
            active={activeTab === 'privacy'}
            settings={settings}
            privacyStatus={privacyStatus}
            exclusionPresets={exclusionPresets}
            privacyAudit={privacyAudit}
            onRefreshAudit={async () => {
              const audit = await window.deskSprout.privacy.getSelfAudit();
              setPrivacyAudit(audit);
            }}
            newApp={newApp}
            setNewApp={setNewApp}
            handleAddExclusion={handleAddExclusion}
            update={update}
            t={t}
          />

          <RulesTab active={activeTab === 'rules'} rules={rules} setRules={setRules} />

          <ActivityTab
            active={activeTab === 'activity'}
            settings={settings}
            locale={locale}
            summaries={summaries}
            setSummaries={setSummaries}
            summaryDays={summaryDays}
            setSummaryDays={setSummaryDays}
            heatmapRange={heatmapRange}
            setHeatmapRange={setHeatmapRange}
            insights={insights}
            maxTotalSeconds={maxTotalSeconds}
            dataStatus={dataStatus}
            setDataStatus={setDataStatus}
            showResetDialog={showResetDialog}
            setShowResetDialog={setShowResetDialog}
            keepTodosOnReset={keepTodosOnReset}
            setKeepTodosOnReset={setKeepTodosOnReset}
            refreshSummary={refreshSummary}
            update={update}
            setSettings={setSettings}
            setRules={setRules}
            t={t}
          />

          <AboutTab
            active={activeTab === 'about'}
            contributors={contributors}
            resourceDiagnostics={resourceDiagnostics}
            resourceDiagnosticsError={resourceDiagnosticsError}
            onOpenChangelog={() => setWhatsNewOpen(true)}
            locale={locale}
            t={t}
          />

          <p className="footer-note">{t('ui.footer')}</p>
        </main>
      </div>

      {whatsNewOpen && changelogEntries.length > 0 && (
        <div className="modal-backdrop" role="presentation" onClick={() => {
          setWhatsNewOpen(false);
          if (settings.lastSeenVersion !== appVersion) {
            void update({ lastSeenVersion: appVersion });
          }
        }}>
          <div
            className="modal-card whats-new-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="whats-new-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-head-row">
              <div>
                <p className="brand-kicker">LOCAL RELEASE NOTES</p>
                <h2 id="whats-new-title" style={{ margin: 0 }}>What&apos;s New in v{appVersion}</h2>
              </div>
              <button
                type="button"
                className="pill-btn active small"
                onClick={() => {
                  setWhatsNewOpen(false);
                  if (settings.lastSeenVersion !== appVersion) {
                    void update({ lastSeenVersion: appVersion });
                  }
                }}
              >
                Got it
              </button>
            </div>
            <div className="changelog-list">
              {changelogEntries.map((entry) => (
                <div key={entry.version} className="changelog-entry">
                  <div className="changelog-entry-head">
                    <strong>v{entry.version}</strong>
                    <span className="muted">{entry.date}</span>
                  </div>
                  <ul>
                    {entry.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="muted" style={{ marginTop: 8 }}>
              Read offline from bundled release notes — zero network calls.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
