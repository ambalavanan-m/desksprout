import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACTIVITY_CATEGORIES,
  ActivityInsights,
  AMBIENT_SLEEP_TIMERS,
  AMBIENT_SOUNDS,
  AmbientSleepTimer,
  AmbientSound,
  ANIMATION_STATES,
  AnimationState,
  AppSettings,
  AvatarConfig,
  AVATAR_PRESET_SLOTS,
  BREATHING_PATTERNS,
  BreathingPattern,
  CHIME_STYLES,
  ChimeStyle,
  COMMUNITY_LINKS,
  Contributor,
  DailySummaryEntry,
  DATA_RETENTION_OPTIONS,
  DataRetentionDays,
  DEFAULT_WELLNESS_PRESETS,
  DisplayOption,
  HeatmapDayEntry,
  IslandPosition,
  PetId,
  RULE_CATEGORIES,
  ReactionRule,
  ResourceDiagnostics,
  RuleCategory,
  StickerPack,
  StickerPosition,
  ThemeId,
  UI_FONT_SCALES,
  UiFontScale,
  UpdaterState,
  WELLNESS_PRESET_KEYS,
  WellnessDailyStats,
  WellnessPresetKey,
  CozyAccessory,
  SeasonalMood,
} from '../../shared/types';
import { SearchIcon, SproutLogoIcon, UploadIcon } from '../components/Icons';
import { HumanAvatarSvg } from '../pet/pets/HumanAvatarSvg';
import { PetCharacter } from '../pet/pets/PetCharacter';
import { WellnessGoalRing } from '../pet/WellnessGoalRing';
import { CategoriesPanel, CATEGORY_LABELS } from './CategoriesPanel';
import { HotkeysPanel } from './HotkeysPanel';
import { RulesPanel } from './RulesPanel';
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
  scarf: '#38bdf8',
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
  { label: 'Activity summary and data controls', labelKey: 'ui.searchActivity', keywords: 'activity history export clear database summary', tab: 'activity', target: 'settings-activity' },
  { label: 'Contributors and community', labelKey: 'ui.searchCommunity', keywords: 'about contributors discord community', tab: 'about', target: 'settings-about' },
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

function formatDayLabel(day: string, locale: string): string {
  const parts = day.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return day;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString(locale === 'system' ? undefined : locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function normalizeExclusionInput(raw: string): string {
  return raw.trim().toLowerCase().split(/[\\/]/).pop()!.replace(/\.exe$/i, '');
}

const SUMMARY_RANGE_OPTIONS: ReadonlyArray<7 | 14 | 30 | 90> = [7, 14, 30, 90];

const RETENTION_LABELS: Record<DataRetentionDays, string> = {
  0: 'Keep forever',
  30: 'Keep 30 days',
  90: 'Keep 90 days',
  365: 'Keep 365 days',
};

const STREAK_MILESTONES: Array<{ days: number; label: string; desc: string; icon: React.ReactNode }> = [
  {
    days: 3,
    label: 'Spark',
    desc: '3-day streak',
    icon: <path d="M13 2 4.5 13H11l-1 9 8.5-11H12l1-9Z" />,
  },
  {
    days: 7,
    label: 'Sprout',
    desc: '7-day streak',
    icon: <><path d="M12 21v-9" /><path d="M12 12c0-4 3-7 7-7 0 4-3 7-7 7Z" /><path d="M12 15c0-3.2-2.4-5.5-6-5.5 0 3.2 2.4 5.5 6 5.5Z" /></>,
  },
  {
    days: 14,
    label: 'Bloom',
    desc: '14-day streak',
    icon: <><circle cx="12" cy="12" r="2.5" /><path d="M12 3.5a2.5 2.5 0 0 1 2.2 3.7 2.5 2.5 0 0 1 4.1 2.8 2.5 2.5 0 0 1-.8 4.9 2.5 2.5 0 0 1-3.3 3.7 2.5 2.5 0 0 1-4.4 0 2.5 2.5 0 0 1-3.3-3.7 2.5 2.5 0 0 1-.8-4.9 2.5 2.5 0 0 1 4.1-2.8A2.5 2.5 0 0 1 12 3.5Z" /></>,
  },
  {
    days: 30,
    label: 'Grove',
    desc: '30-day streak',
    icon: <><path d="M12 3 5 12h4l-3 5h12l-3-5h4L12 3Z" /><path d="M12 17v4" /></>,
  },
  {
    days: 90,
    label: 'Canopy',
    desc: '90-day streak',
    icon: <><path d="M12 3 4 9h3l-3 5h16l-3-5h3L12 3Z" /><path d="M12 14v7" /><path d="M8.5 21h7" /></>,
  },
];

function computeDeltaLabel(current: number, previous: number): { text: string; tone: 'up' | 'down' | 'flat' } {
  if (current === 0 && previous === 0) return { text: '—', tone: 'flat' };
  if (previous === 0) return { text: 'New', tone: 'up' };
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { text: '0%', tone: 'flat' };
  return { text: pct > 0 ? `+${pct}%` : `${pct}%`, tone: pct > 0 ? 'up' : 'down' };
}

const FocusHeatmapSvg: React.FC<{ days: HeatmapDayEntry[]; locale: string }> = ({ days, locale }) => {
  if (days.length === 0) {
    return <p className="empty-state">No local activity yet.</p>;
  }
  const cellSize = 12;
  const gap = 3;
  const step = cellSize + gap;
  const labelOffsetX = 24;
  const topOffsetY = 8;

  const firstParts = days[0].day.split('-').map(Number);
  const startDow = firstParts.length === 3 ? new Date(firstParts[0], firstParts[1] - 1, firstParts[2]).getDay() : 0;

  const totalSlots = startDow + days.length;
  const weeks = Math.ceil(totalSlots / 7);
  const width = labelOffsetX + weeks * step + 4;
  const height = topOffsetY + 7 * step + 4;

  const rowLabels: Array<{ row: number; text: string }> = [
    { row: 1, text: 'M' },
    { row: 3, text: 'W' },
    { row: 5, text: 'F' },
  ];

  return (
    <div className="heatmap-scroll">
      <svg
        className="focus-heatmap-svg"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${days.length}-day focus heatmap computed from local data`}
      >
        {rowLabels.map((item) => (
          <text
            key={item.row}
            x={0}
            y={topOffsetY + item.row * step + cellSize - 2}
            className="heatmap-axis-label"
          >
            {item.text}
          </text>
        ))}
        {days.map((entry, idx) => {
          const slot = startDow + idx;
          const col = Math.floor(slot / 7);
          const row = slot % 7;
          const x = labelOffsetX + col * step;
          const y = topOffsetY + row * step;
          const title = `${formatDayLabel(entry.day, locale)} · Focus: ${formatDuration(entry.focusSeconds)} · Sessions: ${entry.completedSessions} · Active: ${formatDuration(entry.activitySeconds)}`;
          return (
            <rect
              key={entry.day}
              x={x}
              y={y}
              width={cellSize}
              height={cellSize}
              rx={2.5}
              className={`heatmap-cell level-${entry.level}`}
            >
              <title>{title}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
};

const PetPreview: React.FC<{ id: PetId; avatarConfig: AvatarConfig }> = ({ id, avatarConfig }) => {
  return (
    <PetCharacter
      petId={id}
      customPetDataUrl={null}
      animation="idle"
      stickerPack="none"
      avatarConfig={avatarConfig}
    />
  );
};

export const SettingsApp: React.FC = () => {
  const { t, locale } = useTranslation();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [effectiveTheme, setEffectiveTheme] = useState<Exclude<ThemeId, 'system'>>('emerald-dark');
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [localLoadError, setLocalLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [pendingSettingsPatch, setPendingSettingsPatch] = useState<Partial<AppSettings> | null>(null);
  const [defaultExclusions, setDefaultExclusions] = useState<string[]>([]);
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
  const [ruleStatus, setRuleStatus] = useState<string | null>(null);
  const [newApp, setNewApp] = useState('');
  const [fileExtensionDraft, setFileExtensionDraft] = useState('');
  const [fileExcludeGlobDraft, setFileExcludeGlobDraft] = useState('');
  const [avatarPresetSlot, setAvatarPresetSlot] = useState(0);
  const [avatarPresetStatus, setAvatarPresetStatus] = useState<string | null>(null);

  // Custom rule draft
  const [ruleId, setRuleId] = useState('');
  const [ruleCategory, setRuleCategory] = useState<RuleCategory>('coding');
  const [ruleMinutes, setRuleMinutes] = useState(25);
  const [ruleAnimation, setRuleAnimation] = useState<AnimationState>('happy');
  const [ruleSay, setRuleSay] = useState('');
  const [ruleCooldown, setRuleCooldown] = useState(60);
  const [activeTab, setActiveTab] = useState<SettingsTabId>('general');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [pendingSearchTarget, setPendingSearchTarget] = useState<string | null>(null);
  const [compactNav, setCompactNav] = useState(() => window.matchMedia('(max-width: 820px)').matches);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
    const unsubTheme = window.deskSprout.theme.onChanged((t) => {
      setEffectiveTheme(t.effectiveTheme);
      document.documentElement.setAttribute('data-theme', t.effectiveTheme);
      document.documentElement.setAttribute('data-glass', String(t.glassyUi));
      applyAccentTokens(document.documentElement, t.customAccentColor, t.effectiveTheme);
    });
    const unsubDisplays = window.deskSprout.settings.onDisplaysChanged(setDisplays);
    return () => {
      unsubSettings();
      unsubUpdater();
      unsubTheme();
      unsubDisplays();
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

  const [wellnessStats, setWellnessStats] = useState<WellnessDailyStats>({
    day: '',
    breaksTaken: 0,
    hydrationGlasses: 0,
  });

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

  const saveAvatarPreset = async () => {
    if (!settings) return;
    const avatarPresets = [...settings.avatarPresets];
    avatarPresets[avatarPresetSlot] = { ...settings.avatarConfig };
    if (await update({ avatarPresets })) {
      setAvatarPresetStatus(`Preset ${avatarPresetSlot + 1} saved.`);
    }
  };

  const loadAvatarPreset = async () => {
    const preset = settings?.avatarPresets[avatarPresetSlot];
    if (preset && await update({ avatarConfig: { ...preset } })) {
      setAvatarPresetStatus(`Preset ${avatarPresetSlot + 1} loaded.`);
    }
  };

  const randomizeAvatar = async () => {
    if (!settings) return;
    const skinTone = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const choose = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
    if (await update({
      avatarConfig: {
        ...settings.avatarConfig,
        skinTone,
        hairStyle: choose(HAIR_STYLES.map(({ id }) => id)),
        hairColor: randomAccessibleColor([...HAIR_COLORS, '#000000', '#ffffff'], skinTone),
        outfitColor: randomAccessibleColor(OUTFIT_COLORS, skinTone),
        accessory: choose(ACCESSORIES.map(({ id }) => id)),
        eyeShape: choose(EYE_SHAPES.map(({ id }) => id)),
        eyeColor: randomAccessibleColor(EYE_COLORS, skinTone),
        facialHair: choose(FACIAL_HAIR.map(({ id }) => id)),
        outfitStyle: choose(OUTFIT_STYLES.map(({ id }) => id)),
        glassesFrame: choose(GLASSES_FRAMES.map(({ id }) => id)),
        blushIntensity: Math.round(Math.random() * 100) / 100,
        freckles: Math.random() < 0.35,
        mole: Math.random() < 0.2,
      },
    })) {
      setAvatarPresetStatus('Randomized with at least 3:1 WCAG contrast against skin.');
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

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = ruleId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug || !ruleSay.trim()) {
      setRuleStatus(t('ui.ruleNameMessageRequired'));
      return;
    }
    const nextRules: ReactionRule[] = [
      ...rules,
      {
        id: slug,
        when: { category: ruleCategory, minutes: ruleMinutes },
        then: { animation: ruleAnimation, say: ruleSay.trim() },
        cooldownMinutes: ruleCooldown,
      },
    ];
    try {
      const res = await window.deskSprout.rules.save(nextRules);
      if (res.ok && res.rules) {
        setRules(res.rules);
        setRuleId('');
        setRuleSay('');
        setRuleStatus(t('ui.ruleSaved'));
      } else {
        setRuleStatus(res.errors?.join('; ') ?? t('ui.couldNotSaveRule'));
      }
    } catch {
      setRuleStatus(t('ui.localActionError'));
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const nextRules = rules.filter((r) => r.id !== id);
      const res = await window.deskSprout.rules.save(nextRules);
      if (res.ok && res.rules) {
        setRules(res.rules);
        setRuleStatus(t('ui.ruleRemoved'));
      } else {
        setRuleStatus(res.errors?.join('; ') ?? t('ui.couldNotSaveRule'));
      }
    } catch {
      setRuleStatus(t('ui.localActionError'));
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
            <p className="subtitle">{t('app.tagline')} &bull; v1.2.1</p>
          </div>
        </div>
        <div className="settings-header-actions">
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
      <section className="card" id="settings-themes" hidden={activeTab !== 'appearance'}>
        <h2>{t('ui.themesGlassy')}</h2>
        <div className="theme-grid" role="group" aria-label={t('ui.themesGlassy')}>
          {THEME_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={settings.theme === option.id}
              className={`theme-chip ${settings.theme === option.id ? 'active' : ''}`}
              onClick={() => void update({ theme: option.id })}
            >
              <span className="theme-swatch" style={{ background: option.swatch }} />
              <span>{option.labelKey ? t(option.labelKey) : option.label}</span>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Custom theme accent</strong>
            <p className="muted">Derives hover, tint, and text ink locally or restores the selected theme's default.</p>
            {accentDerivation && (
              <div className="accent-derived-preview" aria-live="polite">
                <span className="accent-sample">Accent</span>
                <span className="accent-sample is-hover">Hover</span>
                <span className="accent-sample is-tint">Tint</span>
                <span className="muted">Surface contrast: {accentDerivation.surfaceContrast.toFixed(1)}:1</span>
              </div>
            )}
            {accentDerivation?.contrastWarning && (
              <p className="contrast-warning" role="status" aria-live="polite">
                {accentDerivation.contrastWarning}
              </p>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="color"
              aria-label="Custom theme accent"
              value={settings.customAccentColor ?? '#10b981'}
              onChange={(event) => void update({ customAccentColor: event.target.value })}
            />
            {settings.customAccentColor && (
              <button type="button" className="pill-btn small" onClick={() => void update({ customAccentColor: null })}>
                Reset
              </button>
            )}
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Glassy UI</strong>
            <p className="muted">{t('ui.glassyDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.glassyUi}
              onChange={(e) => void update({ glassyUi: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Local appearance packs</strong>
            <p className="muted">Export or import a validated JSON pack with your theme and sticker settings.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const result = await window.deskSprout.appearancePack.export();
                  setAppearancePackStatus(result.ok ? `Saved to ${result.path}` : result.error ?? 'Export canceled.');
                } catch {
                  setAppearancePackStatus(translate(locale, 'ui.localActionError'));
                }
              }}
            >
              Export JSON
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const result = await window.deskSprout.appearancePack.import();
                  setAppearancePackStatus(result.ok ? 'Appearance pack imported.' : result.error ?? 'Import canceled.');
                } catch {
                  setAppearancePackStatus(translate(locale, 'ui.localActionError'));
                }
              }}
            >
              Import JSON
            </button>
          </div>
        </div>
        {appearancePackStatus && <p className="muted" role="status" aria-live="polite">{appearancePackStatus}</p>}
      </section>

      <section className="card" id="settings-density" hidden={activeTab !== 'appearance'}>
        <div className="card-head-row">
          <div>
            <h2>{t('ui.settingsDensity')}</h2>
            <p className="muted">{t('ui.densityDescription')}</p>
          </div>
          <select
            className="text-input density-control"
            aria-label={t('ui.settingsDensity')}
            value={settings.settingsDensity}
            onChange={(event) => void update({ settingsDensity: event.target.value as AppSettings['settingsDensity'] })}
          >
            <option value="comfortable">{t('ui.densityComfortable')}</option>
            <option value="compact">{t('ui.densityCompact')}</option>
          </select>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>UI font size</strong>
            <p className="muted">Scale interface text across Settings, Island, and Pet speech bubbles.</p>
          </div>
          <div className="font-scale-group" role="group" aria-label="UI font size">
            {UI_FONT_SCALES.map((scale: UiFontScale) => (
              <button
                key={scale}
                type="button"
                aria-pressed={settings.uiFontScale === scale}
                className={`pill-btn small ${settings.uiFontScale === scale ? 'active' : ''}`}
                onClick={() => void update({ uiFontScale: scale })}
              >
                {scale}%
              </button>
            ))}
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Reduced motion override</strong>
            <p className="muted">Stop UI, pet, and seasonal FX animations independently of your OS setting.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              aria-label="Reduced motion override"
              checked={settings.reducedMotion}
              onChange={(event) => void update({ reducedMotion: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
      </section>

      <section className="card" id="settings-pet" hidden={activeTab !== 'appearance'}>
        <h2>{t('ui.customPetsStickers')}</h2>
        <div className="pet-grid">
          {PET_OPTIONS.map((pet) => (
            <button
              key={pet.id}
              type="button"
              className={`pet-option ${settings.selectedPet === pet.id ? 'active' : ''}`}
              onClick={() => void update({ selectedPet: pet.id })}
            >
              <span className="pet-thumb">
                <PetPreview id={pet.id} avatarConfig={settings.avatarConfig} />
              </span>
              <span>{t(pet.labelKey)}</span>
            </button>
          ))}
          <button
            type="button"
            className={`pet-option ${settings.selectedPet === 'custom' ? 'active' : ''}`}
            onClick={async () => {
              try {
                const res = await window.deskSprout.pet.importCustomPet('file');
                if (res.ok && res.dataUrl) {
                  setCustomPetDataUrl(res.dataUrl);
                  setCustomPetDataUrls(res.dataUrls ?? { idle: res.dataUrl });
                  setCustomPetPreviewState('idle');
                  setImportStatus(t('ui.customPetImported'));
                } else if (res.error) {
                  setImportStatus(res.error);
                }
              } catch {
                setImportStatus(translate(locale, 'ui.localActionError'));
              }
            }}
          >
            <span className={`pet-thumb ${customPetDataUrl ? '' : 'upload-thumb'}`}>
              {customPetDataUrl
                ? <img src={customPetDataUrl} alt="" className="custom-pet-thumbnail" />
                : <UploadIcon size={24} />}
            </span>
            <span>{customPetDataUrl ? 'Replace custom pet' : 'Import SVG/PNG'}</span>
          </button>
          <button
            type="button"
            className="pet-option"
            onClick={async () => {
              try {
                const res = await window.deskSprout.pet.importCustomPet('folder');
                if (res.ok && res.dataUrl) {
                  setCustomPetDataUrl(res.dataUrl);
                  setCustomPetDataUrls(res.dataUrls ?? { idle: res.dataUrl });
                  setCustomPetPreviewState('idle');
                  setImportStatus('Imported state-mapped pet folder. Missing states use idle.');
                } else if (res.error) {
                  setImportStatus(res.error);
                }
              } catch {
                setImportStatus(translate(locale, 'ui.localActionError'));
              }
            }}
          >
            <span className="pet-thumb upload-thumb"><UploadIcon size={24} /></span>
            <span>Import state folder</span>
          </button>
        </div>
        <div className="pet-gallery-heading">
          <div>
            <strong>Pet Preview Gallery</strong>
            <p className="muted">See every built-in pet in the same animated expression.</p>
          </div>
          <label className="pet-gallery-state">
            <span>Expression</span>
            <select
              className="text-input"
              aria-label="Pet gallery expression"
              value={petGalleryState}
              onChange={(event) => setPetGalleryState(event.target.value as AnimationState)}
            >
              {PET_GALLERY_STATES.map((state) => (
                <option key={state} value={state}>{state.replace('-', ' ')}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="pet-gallery" aria-label="Animated built-in pet previews">
          {PET_OPTIONS.map((pet) => (
            <div className="pet-gallery-item" key={pet.id}>
              <div className="pet-gallery-character">
                <PetCharacter
                  petId={pet.id}
                  customPetDataUrl={null}
                  animation={petGalleryState}
                  stickerPack="none"
                  avatarConfig={settings.avatarConfig}
                  reducedMotion={settings.reducedMotion}
                />
              </div>
              <span>{t(pet.labelKey)}</span>
            </div>
          ))}
        </div>
        {importStatus && <p className="muted" role="status" aria-live="polite" style={{ marginTop: 8 }}>{importStatus}</p>}
        {customPetDataUrl && (
          <div className="custom-pet-preview-panel">
            <div className="custom-pet-preview-heading">
              <div>
                <strong>{t('ui.customPetPreview')}</strong>
                <p className="muted">{t('ui.customPetPreviewDescription')}</p>
              </div>
              <div className={`custom-pet-state-preview state-${customPetPreviewState}`}>
                <img
                  src={customPetDataUrls[customPetPreviewState] ?? customPetDataUrls.idle ?? customPetDataUrl}
                  alt={`${customPetPreviewState} custom pet preview`}
                />
              </div>
            </div>
            <div className="custom-pet-state-list" aria-label={t('ui.previewState')}>
              {CUSTOM_PET_PREVIEW_STATES.map((state) => (
                <button
                  key={state}
                  type="button"
                  className={`pill-btn small ${customPetPreviewState === state ? 'active' : ''}`}
                  aria-pressed={customPetPreviewState === state}
                  onClick={() => setCustomPetPreviewState(state)}
                >
                  {state.replace('-', ' ')}
                </button>
              ))}
            </div>
            <div className="custom-pet-preview-actions">
              <button
                type="button"
                className="pill-btn small"
                onClick={() => void update({ selectedPet: 'custom' })}
              >
                {t('ui.activateCustomPet')}
              </button>
              <button
                type="button"
                className="pill-btn small"
                onClick={async () => {
                  try {
                    await window.deskSprout.pet.clearCustomPet();
                    setCustomPetDataUrl(null);
                    setCustomPetDataUrls({});
                    setImportStatus(t('ui.customPetRemoved'));
                  } catch {
                    setImportStatus(translate(locale, 'ui.localActionError'));
                  }
                }}
              >
                {t('ui.removeCustomPet')}
              </button>
            </div>
          </div>
        )}
        {(settings.selectedPet === 'male' || settings.selectedPet === 'female') && (
          <div className="avatar-customizer">
            <div className="avatar-live-preview">
              <HumanAvatarSvg
                animation="wave"
                variant={settings.selectedPet}
                config={settings.avatarConfig}
              />
            </div>
            <div className="avatar-controls">
              <div className="avatar-row">
                <span className="group-label">{t('ui.skin')}</span>
                <div className="swatch-row">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      className={`color-dot ${settings.avatarConfig.skinTone === tone ? 'active' : ''}`}
                      style={{ background: tone }}
                      aria-label={`Skin tone ${tone}`}
                      onClick={() =>
                        void update({ avatarConfig: { ...settings.avatarConfig, skinTone: tone } })
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="avatar-row">
                <span className="group-label">{t('ui.hair')}</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  value={settings.avatarConfig.hairStyle}
                  onChange={(e) =>
                    void update({
                      avatarConfig: {
                        ...settings.avatarConfig,
                        hairStyle: e.target.value as AvatarConfig['hairStyle'],
                      },
                    })
                  }
                >
                  {HAIR_STYLES.map((hs) => (
                    <option key={hs.id} value={hs.id}>{t(hs.labelKey)}</option>
                  ))}
                </select>
                <div className="swatch-row">
                  {HAIR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-dot ${settings.avatarConfig.hairColor === color ? 'active' : ''}`}
                      style={{ background: color }}
                      aria-label={`Hair color ${color}`}
                      onClick={() =>
                        void update({ avatarConfig: { ...settings.avatarConfig, hairColor: color } })
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="avatar-row">
                <span className="group-label">{t('ui.outfit')}</span>
                <div className="swatch-row">
                  {OUTFIT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-dot ${settings.avatarConfig.outfitColor === color ? 'active' : ''}`}
                      style={{ background: color }}
                      aria-label={`Outfit color ${color}`}
                      onClick={() =>
                        void update({ avatarConfig: { ...settings.avatarConfig, outfitColor: color } })
                      }
                    />
                  ))}
                </div>
              </div>
              <div className="avatar-row">
                <span className="group-label">{t('ui.gear')}</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  value={settings.avatarConfig.accessory}
                  onChange={(e) =>
                    void update({
                      avatarConfig: {
                        ...settings.avatarConfig,
                        accessory: e.target.value as AvatarConfig['accessory'],
                      },
                    })
                  }
                >
                  {ACCESSORIES.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.label}</option>
                  ))}
                </select>
              </div>
              <div className="avatar-row">
                <span className="group-label">Outfit style</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  aria-label="Outfit style"
                  value={settings.avatarConfig.outfitStyle}
                  onChange={(e) => void update({
                    avatarConfig: { ...settings.avatarConfig, outfitStyle: e.target.value as AvatarConfig['outfitStyle'] },
                  })}
                >
                  {OUTFIT_STYLES.map((style) => <option key={style.id} value={style.id}>{style.label}</option>)}
                </select>
              </div>
              <div className="avatar-row">
                <span className="group-label">Eyes</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  aria-label="Eye shape"
                  value={settings.avatarConfig.eyeShape}
                  onChange={(e) => void update({
                    avatarConfig: { ...settings.avatarConfig, eyeShape: e.target.value as AvatarConfig['eyeShape'] },
                  })}
                >
                  {EYE_SHAPES.map((shape) => <option key={shape.id} value={shape.id}>{shape.label}</option>)}
                </select>
                <div className="swatch-row">
                  {EYE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-dot ${settings.avatarConfig.eyeColor === color ? 'active' : ''}`}
                      style={{ background: color }}
                      aria-label={`Eye color ${color}`}
                      onClick={() => void update({ avatarConfig: { ...settings.avatarConfig, eyeColor: color } })}
                    />
                  ))}
                </div>
              </div>
              <div className="avatar-row">
                <span className="group-label">Facial hair</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  aria-label="Facial hair"
                  value={settings.avatarConfig.facialHair}
                  onChange={(e) => void update({
                    avatarConfig: { ...settings.avatarConfig, facialHair: e.target.value as AvatarConfig['facialHair'] },
                  })}
                >
                  {FACIAL_HAIR.map((style) => <option key={style.id} value={style.id}>{style.label}</option>)}
                </select>
              </div>
              <div className="avatar-row">
                <span className="group-label">Glasses</span>
                <select
                  className="text-input"
                  style={{ width: 'auto' }}
                  aria-label="Glasses frame"
                  value={settings.avatarConfig.glassesFrame}
                  onChange={(e) => void update({
                    avatarConfig: { ...settings.avatarConfig, glassesFrame: e.target.value as AvatarConfig['glassesFrame'] },
                  })}
                >
                  {GLASSES_FRAMES.map((frame) => <option key={frame.id} value={frame.id}>{frame.label}</option>)}
                </select>
              </div>
              <div className="avatar-row">
                <label className="group-label" htmlFor="avatar-blush">Cheek blush</label>
                <input
                  id="avatar-blush"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.avatarConfig.blushIntensity}
                  aria-label="Cheek blush intensity"
                  onChange={(e) => void update({
                    avatarConfig: { ...settings.avatarConfig, blushIntensity: Number(e.target.value) },
                  })}
                />
                <span className="muted">{Math.round(settings.avatarConfig.blushIntensity * 100)}%</span>
              </div>
              <div className="avatar-row">
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={settings.avatarConfig.freckles}
                    onChange={(e) => void update({
                      avatarConfig: { ...settings.avatarConfig, freckles: e.target.checked },
                    })}
                  />
                  Freckles
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={settings.avatarConfig.mole}
                    onChange={(e) => void update({
                      avatarConfig: { ...settings.avatarConfig, mole: e.target.checked },
                    })}
                  />
                  Mole
                </label>
              </div>
              <div className="avatar-row">
                <label className="group-label" htmlFor="avatar-preset-slot">Preset slot</label>
                <select
                  id="avatar-preset-slot"
                  className="text-input"
                  style={{ width: 'auto' }}
                  value={avatarPresetSlot}
                  onChange={(e) => {
                    setAvatarPresetSlot(Number(e.target.value));
                    setAvatarPresetStatus(null);
                  }}
                >
                  {Array.from({ length: AVATAR_PRESET_SLOTS }, (_, slot) => (
                    <option key={slot} value={slot}>
                      {settings.avatarPresets[slot] ? `Slot ${slot + 1} (saved)` : `Slot ${slot + 1} (empty)`}
                    </option>
                  ))}
                </select>
                <button type="button" className="pill-btn small" onClick={() => void saveAvatarPreset()}>
                  Save
                </button>
                <button
                  type="button"
                  className="pill-btn small"
                  disabled={!settings.avatarPresets[avatarPresetSlot]}
                  onClick={() => void loadAvatarPreset()}
                >
                  Load
                </button>
                <button type="button" className="pill-btn small" onClick={() => void randomizeAvatar()}>
                  Randomize Avatar
                </button>
              </div>
              <div className="avatar-row">
                <span className="muted" aria-live="polite">
                  {avatarPresetStatus ?? 'Random colors keep at least 3:1 WCAG contrast against skin.'}
                </span>
              </div>
            </div>
          </div>
        )}
        <div className="row">
          <div>
            <strong>{t('ui.petDisplay')}</strong>
            <p className="muted">{t('ui.petDisplayDescription')}</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.petDisplayId}
            onChange={(e) => void update({ petDisplayId: e.target.value })}
          >
            <option value="primary">{t('ui.primaryDisplay')}</option>
            {settings.petDisplayId !== 'primary' && !displays.some((display) => display.id === settings.petDisplayId) && (
              <option value={settings.petDisplayId}>{t('ui.disconnectedDisplay')}</option>
            )}
            {displays.filter((display) => !display.isPrimary).map((display) => (
              <option key={display.id} value={display.id}>
                {display.label} ({Math.round(display.scaleFactor * 100)}%)
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.resetPetPosition')}</strong>
            <p className="muted">{t('ui.resetPositionDescription')}</p>
          </div>
          <div className="chips">
            {displays.map((display) => (
              <button
                key={display.id}
                type="button"
                className="pill-btn small"
                onClick={async () => {
                  try {
                    await window.deskSprout.pet.resetPosition(display.id);
                    setPositionStatus(null);
                  } catch {
                    setPositionStatus(t('ui.localActionError'));
                  }
                }}
              >
                {t('ui.resetPositionForDisplay', {
                  display: display.isPrimary ? t('ui.primaryDisplay') : display.label,
                })}
              </button>
            ))}
          </div>
          {positionStatus && <p className="muted" role="status" aria-live="polite">{positionStatus}</p>}
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>{t('ui.stickerPack')}</strong>
            <p className="muted">{t('ui.stickerDescription')}</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.stickerPack}
            onChange={(e) => void update({ stickerPack: e.target.value as StickerPack })}
          >
            {STICKER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Sticker position</strong>
            <p className="muted">Choose where the reaction sticker appears around your pet.</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.stickerPosition}
            onChange={(event) => void update({ stickerPosition: event.target.value as StickerPosition })}
          >
            {STICKER_POSITION_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <span>
            <strong>Sticker size</strong>
            <small className="muted">Current size: {settings.stickerSize}px</small>
          </span>
          <input
            type="range"
            min="16"
            max="48"
            step="1"
            value={settings.stickerSize}
            onChange={(event) => void update({ stickerSize: Number(event.target.value) })}
          />
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Cozy accessories</strong>
            <p className="muted">Equip tiny local SVG accessories on every pet.</p>
          </div>
          <div className="cozy-setting-options">
            {COZY_ACCESSORY_OPTIONS.map((option) => {
              const equipped = settings.cozyAccessories.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`pill-btn small ${equipped ? 'active' : ''}`}
                  aria-pressed={equipped}
                  onClick={() => {
                    const next = equipped
                      ? settings.cozyAccessories.filter((id) => id !== option.id)
                      : [...settings.cozyAccessories, option.id];
                    void update({ cozyAccessories: next });
                  }}
                >
                  {t(option.labelKey)}
                </button>
              );
            })}
          </div>
        </div>
        <div className="row" style={{ marginTop: 12, alignItems: 'flex-start' }}>
          <div>
            <strong>Accessory colors</strong>
            <p className="muted">Set a local hex tint for each SVG accessory.</p>
          </div>
          <div className="cozy-color-options">
            {COZY_ACCESSORY_OPTIONS.map((option) => (
              <label key={option.id} className="cozy-color-control">
                <span>{t(option.labelKey)}</span>
                <input
                  type="color"
                  value={settings.cozyAccessoryColors[option.id] ?? COZY_TINT_DEFAULTS[option.id]}
                  onChange={(event) => void update({
                    cozyAccessoryColors: {
                      ...settings.cozyAccessoryColors,
                      [option.id]: event.target.value,
                    },
                  })}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Seasonal mood</strong>
            <p className="muted">Add a cozy visual mood; no online assets or tracking.</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.seasonalMood}
            onChange={(e) => void update({ seasonalMood: e.target.value as SeasonalMood })}
          >
            {SEASONAL_MOOD_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>{t(option.labelKey)}</option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.petSize', { scale: settings.petScale.toFixed(1) })}</strong>
            <p className="muted">{t('ui.scaleDescription')}</p>
          </div>
          <input
            type="range"
            min="0.7"
            max="1.6"
            step="0.1"
            value={settings.petScale}
            onChange={(e) => void update({ petScale: parseFloat(e.target.value) })}
          />
        </div>

        <div className="row">
          <label htmlFor="pet-opacity">
            <strong>{t('ui.petOpacity', { value: settings.petOpacity })}</strong>
          </label>
          <input
            id="pet-opacity"
            type="range"
            min="30"
            max="100"
            step="1"
            value={settings.petOpacity}
            onChange={(event) => void update({ petOpacity: Number(event.target.value) })}
          />
        </div>

        <div className="row">
          <label htmlFor="pet-hover-opacity">
            <strong>{t('ui.petHoverOpacity', { value: settings.petHoverOpacity })}</strong>
          </label>
          <input
            id="pet-hover-opacity"
            type="range"
            min="30"
            max="100"
            step="1"
            value={settings.petHoverOpacity}
            onChange={(event) => void update({ petHoverOpacity: Number(event.target.value) })}
          />
        </div>

        <div className="row">
          <strong>{t('ui.lockPosition')}</strong>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.petPositionLocked}
              onChange={(event) => void update({ petPositionLocked: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.ghostMode')}</strong>
            <p className="muted">{t('ui.ghostModeDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.petGhostMode}
              onChange={(event) => void update({ petGhostMode: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <strong>{t('ui.snapToEdge')}</strong>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.petSnapToEdge}
              onChange={(event) => void update({ petSnapToEdge: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.hideOnFullscreen')}</strong>
            <p className="muted">{t('ui.hideOnFullscreenDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.hideOnFullscreen}
              onChange={(event) => void update({ hideOnFullscreen: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.idleRoaming')}</strong>
            <p className="muted">{t('ui.idleRoamingDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.idleRoamingEnabled}
              onChange={(event) => void update({ idleRoamingEnabled: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        {settings.idleRoamingEnabled && (
          <>
            <div className="row">
              <label htmlFor="idle-roaming-speed">
                <strong>{t('ui.roamingSpeed', { value: settings.idleRoamingSpeed })}</strong>
              </label>
              <input
                id="idle-roaming-speed"
                type="range"
                min="5"
                max="60"
                step="1"
                value={settings.idleRoamingSpeed}
                onChange={(event) => void update({ idleRoamingSpeed: Number(event.target.value) })}
              />
            </div>
            <div className="row">
              <label htmlFor="idle-roaming-left">
                <strong>{t('ui.roamingLeftBound', { value: settings.idleRoamingBounds.left })}</strong>
              </label>
              <input
                id="idle-roaming-left"
                type="range"
                min="0"
                max={Math.max(0, settings.idleRoamingBounds.right - 10)}
                step="1"
                value={settings.idleRoamingBounds.left}
                onChange={(event) => void update({
                  idleRoamingBounds: {
                    left: Number(event.target.value),
                    right: settings.idleRoamingBounds.right,
                  },
                })}
              />
            </div>
            <div className="row">
              <label htmlFor="idle-roaming-right">
                <strong>{t('ui.roamingRightBound', { value: settings.idleRoamingBounds.right })}</strong>
              </label>
              <input
                id="idle-roaming-right"
                type="range"
                min={Math.min(100, settings.idleRoamingBounds.left + 10)}
                max="100"
                step="1"
                value={settings.idleRoamingBounds.right}
                onChange={(event) => void update({
                  idleRoamingBounds: {
                    left: settings.idleRoamingBounds.left,
                    right: Number(event.target.value),
                  },
                })}
              />
            </div>
          </>
        )}

        <div className="row">
          <div>
            <strong>{t('ui.muteSpeech')}</strong>
            <p className="muted">{t('ui.muteDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => void update({ muted: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <label htmlFor="speech-bubble-duration">
              <strong>Speech bubble duration ({settings.speechBubbleDurationSeconds}s)</strong>
            </label>
            <p className="muted">How long reaction speech bubbles stay visible (3s–15s).</p>
          </div>
          <input
            id="speech-bubble-duration"
            type="range"
            min="3"
            max="15"
            step="1"
            value={settings.speechBubbleDurationSeconds}
            onChange={(event) => void update({ speechBubbleDurationSeconds: Number(event.target.value) })}
          />
        </div>

        <div className="row">
          <div>
            <strong>Speech bubble high contrast</strong>
            <p className="muted">Boost bubble background, border, and text weight for readability.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              aria-label="Speech bubble high contrast"
              checked={settings.speechBubbleHighContrast}
              onChange={(event) => void update({ speechBubbleHighContrast: event.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Music-bop reaction</strong>
            <p className="muted">Let your pet bop while local Windows media playback is active. Off by default.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.musicBopEnabled}
              onChange={(e) => void update({ musicBopEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.hideUntilReminder')}</strong>
            <p className="muted">{t('ui.hideReminderDescription')}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={() => void window.deskSprout.pet.triggerWalkPreview()}
            >
              {t('ui.previewWalkIn')}
            </button>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.hideUntilReminder}
                onChange={(e) => void update({ hideUntilReminder: e.target.checked })}
              />
              <span className="slider" />
            </label>
          </div>
        </div>
      </section>

      <section className="card" id="settings-island" hidden={activeTab !== 'island'}>
        <h2>{t('ui.floatingIsland')}</h2>
        <div className="row">
          <div>
            <strong>Show top quick-access island</strong>
            <p className="muted">{t('ui.islandDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.islandEnabled}
              onChange={(e) => void update({ islandEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Island position</strong>
            <p className="muted">{t('ui.islandPositionDescription')}</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.islandPosition}
            onChange={(e) => void update({ islandPosition: e.target.value as IslandPosition })}
          >
            {ISLAND_POS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.islandDisplay')}</strong>
            <p className="muted">{t('ui.islandDisplayDescription')}</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.islandDisplayId}
            onChange={(e) => void update({ islandDisplayId: e.target.value })}
          >
            <option value="primary">{t('ui.primaryDisplay')}</option>
            {settings.islandDisplayId !== 'primary' && !displays.some((display) => display.id === settings.islandDisplayId) && (
              <option value={settings.islandDisplayId}>{t('ui.disconnectedDisplay')}</option>
            )}
            {displays.filter((display) => !display.isPrimary).map((display) => (
              <option key={display.id} value={display.id}>
                {display.label} ({Math.round(display.scaleFactor * 100)}%)
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>Auto-minimize delay ({(settings.islandAutoMinimizeMs / 1000).toFixed(1)}s)</strong>
            <p className="muted">{t('ui.autoMinimizeDescription')}</p>
          </div>
          <input
            type="range"
            min="500"
            max="5000"
            step="250"
            value={settings.islandAutoMinimizeMs}
            onChange={(e) => void update({ islandAutoMinimizeMs: Number(e.target.value) })}
          />
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.islandPinned')}</strong>
            <p className="muted">{t('ui.islandPinnedDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.islandPinnedExpanded}
              onChange={(e) => void update({ islandPinnedExpanded: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.hoverExpandDelay', { seconds: (settings.islandHoverExpandMs / 1000).toFixed(1) })}</strong>
            <p className="muted">{t('ui.hoverExpandDescription')}</p>
          </div>
          <input
            type="range"
            min="0"
            max="2000"
            step="100"
            value={settings.islandHoverExpandMs}
            onChange={(e) => void update({ islandHoverExpandMs: Number(e.target.value) })}
          />
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.islandCompactMode')}</strong>
            <p className="muted">{t('ui.islandCompactModeDescription')}</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.islandCompactMode}
            onChange={(e) => void update({ islandCompactMode: e.target.value as AppSettings['islandCompactMode'] })}
          >
            <option value="clock-pomodoro">{t('ui.compactClockPomodoro')}</option>
            <option value="media-marquee">{t('ui.compactMediaMarquee')}</option>
            <option value="pet-status">{t('ui.compactPetStatus')}</option>
            <option value="minimal">{t('ui.compactMinimal')}</option>
          </select>
        </div>

        <div className="row">
          <div>
            <strong>{t('ui.pomodoroDurations')}</strong>
            <p className="muted">{t('ui.pomodoroDescription')}</p>
          </div>
          <div className="pomodoro-duration-inputs">
            <input
              type="number"
              className="number-input"
              min={5}
              max={120}
              value={settings.focusMinutes}
              onChange={(e) => void update({ focusMinutes: Number(e.target.value) })}
              title={t('ui.focusMinutes')}
              aria-label={t('ui.focusMinutes')}
            />
            <input
              type="number"
              className="number-input"
              min={1}
              max={60}
              value={settings.focusBreakMinutes}
              onChange={(e) => void update({ focusBreakMinutes: Number(e.target.value) })}
              title={t('ui.shortBreakMinutes')}
              aria-label={t('ui.shortBreakMinutes')}
            />
            <input
              type="number"
              className="number-input"
              min={1}
              max={60}
              value={settings.longBreakMinutes}
              onChange={(e) => void update({ longBreakMinutes: Number(e.target.value) })}
              title={t('ui.longBreakMinutes')}
              aria-label={t('ui.longBreakMinutes')}
            />
          </div>
        </div>
        <div className="chip-group">
          <span className="group-label">{t('ui.quickPresets')}</span>
          <div className="chips">
            {[
              { label: '25 / 5', focusMinutes: 25, focusBreakMinutes: 5, longBreakMinutes: 15 },
              { label: '50 / 10', focusMinutes: 50, focusBreakMinutes: 10, longBreakMinutes: 20 },
              { label: '90 / 15', focusMinutes: 90, focusBreakMinutes: 15, longBreakMinutes: 30 },
            ].map((preset) => (
              <button
                type="button"
                key={preset.label}
                className="pill-btn small"
                onClick={() =>
                  void update({
                    focusMinutes: preset.focusMinutes,
                    focusBreakMinutes: preset.focusBreakMinutes,
                    longBreakMinutes: preset.longBreakMinutes,
                  })
                }
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <div>
            <strong>{t('ui.autoStartNextPhase')}</strong>
            <p className="muted">{t('ui.autoStartNextPhaseDescription')}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoStartNextPhase}
            onChange={(e) => void update({ autoStartNextPhase: e.target.checked })}
            aria-label={t('ui.autoStartNextPhase')}
          />
        </div>

        <div className="chip-group">
          <div className="card-head-row">
            <span className="group-label">{t('ui.searchFolders')}</span>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                const picked = await window.deskSprout.search.pickFolder();
                if (!picked || settings.searchFolders.includes(picked)) return;
                await update({ searchFolders: [...settings.searchFolders, picked] });
              }}
            >
              {t('ui.addFolder')}
            </button>
          </div>
          <div className="chips">
            {(settings.searchFolders.length > 0 ? settings.searchFolders : defaultFolders).map((folder) => (
              <span key={folder} className="chip">
                {folder}
                {settings.searchFolders.length > 0 && (
                  <button
                    type="button"
                    className="chip-remove"
                    onClick={() =>
                      void update({
                        searchFolders: settings.searchFolders.filter((f) => f !== folder),
                      })
                    }
                  >
                    &times;
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
        <div className="chip-group">
          <label className="group-label" htmlFor="file-search-extensions">{t('ui.fileSearchExtensions')}</label>
          <input
            id="file-search-extensions"
            className="text-input"
            value={fileExtensionDraft}
            placeholder={t('ui.fileSearchExtensionsPlaceholder')}
            onChange={(e) => setFileExtensionDraft(e.target.value)}
            onBlur={() => void update({
              fileSearchExtensions: fileExtensionDraft.split(',').map((extension) => extension.trim()).filter(Boolean),
            })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
          <p className="muted">{t('ui.fileSearchExtensionsHint')}</p>
        </div>
        <div className="chip-group">
          <label className="group-label" htmlFor="file-search-excludes">{t('ui.fileSearchExcludeGlobs')}</label>
          <input
            id="file-search-excludes"
            className="text-input"
            value={fileExcludeGlobDraft}
            placeholder={t('ui.fileSearchExcludePlaceholder')}
            onChange={(e) => setFileExcludeGlobDraft(e.target.value)}
            onBlur={() => void update({
              fileSearchExcludeGlobs: fileExcludeGlobDraft.split(',').map((glob) => glob.trim()).filter(Boolean),
            })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        </div>
        <div className="row">
          <div>
            <strong>{t('ui.fileSearchDepth', { depth: settings.fileSearchMaxDepth })}</strong>
            <p className="muted">{t('ui.fileSearchDepthDescription')}</p>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            step="1"
            value={settings.fileSearchMaxDepth}
            onChange={(e) => void update({ fileSearchMaxDepth: Number(e.target.value) })}
          />
        </div>
      </section>

      <section className="card" id="settings-sound" hidden={activeTab !== 'sound'}>
        <h2>Sound &amp; Ambient Audio</h2>
        <p className="muted" style={{ marginTop: -4 }}>
          100% offline procedural Web Audio synthesis — zero bundled MP3s or network calls.
        </p>

        <div className="row">
          <div>
            <strong>Ambient soundscape</strong>
            <p className="muted">Choose a synthesized background soundscape.</p>
          </div>
          <select
            className="text-input"
            aria-label="Ambient soundscape"
            style={{ width: 170 }}
            value={settings.ambientSound}
            onChange={(e) => void update({ ambientSound: e.target.value as AmbientSound })}
          >
            {AMBIENT_SOUNDS.map((sound) => (
              <option key={sound} value={sound}>
                {AMBIENT_SOUND_LABELS[sound]}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>Mute ambient sound</strong>
            <p className="muted">Quickly silence ambient audio without clearing your soundscape.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.ambientMuted}
              onChange={(e) => void update({ ambientMuted: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Ambient Volume ({settings.ambientVolume}%)</strong>
            <p className="muted">Independent volume level for procedural soundscapes.</p>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            aria-label="Ambient Volume"
            value={settings.ambientVolume}
            onChange={(e) => void update({ ambientVolume: Number(e.target.value) })}
          />
        </div>

        <div className="row">
          <div>
            <strong>Sleep / Stop timer</strong>
            <p className="muted">Automatically fade out ambient audio after a set duration or follow the Focus timer.</p>
          </div>
          <select
            className="text-input"
            aria-label="Sleep or stop timer"
            style={{ width: 170 }}
            value={settings.ambientSleepTimer}
            onChange={(e) => void update({ ambientSleepTimer: e.target.value as AmbientSleepTimer })}
          >
            {AMBIENT_SLEEP_TIMERS.map((timer) => (
              <option key={timer} value={timer}>
                {SLEEP_TIMER_LABELS[timer]}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>Auto-fade during idle or pause</strong>
            <p className="muted">Gently fade out ambient audio when tracking is paused or you step away.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.ambientAutoFadeIdle}
              onChange={(e) => void update({ ambientAutoFadeIdle: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Auto-fade when system media plays</strong>
            <p className="muted">Gently fade out ambient audio while music or video plays on Windows.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.ambientAutoFadeMedia}
              onChange={(e) => void update({ ambientAutoFadeMedia: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Chime Volume ({settings.chimeVolume}%)</strong>
            <p className="muted">Independent volume level for gentle Pomodoro and Todo chimes.</p>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            aria-label="Chime Volume"
            value={settings.chimeVolume}
            onChange={(e) => void update({ chimeVolume: Number(e.target.value) })}
          />
        </div>

        <div className="chip-group">
          <span className="group-label">Chime style</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
            {CHIME_STYLES.map((style) => {
              const selected = settings.chimeStyle === style;
              return (
                <div
                  key={style}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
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

        <div className="row">
          <div>
            <strong>Pomodoro chimes</strong>
            <p className="muted">Play gentle cues on focus start, break start, and session complete.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.chimePomodoroEnabled}
              onChange={(e) => void update({ chimePomodoroEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>

        <div className="row">
          <div>
            <strong>Todo reminder chimes</strong>
            <p className="muted">Play a gentle cue when a scheduled todo reminder appears.</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.chimeTodoEnabled}
              onChange={(e) => void update({ chimeTodoEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
      </section>

      <section className="card" id="settings-wellness" hidden={activeTab !== 'wellness'}>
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
            <button
              type="button"
              className="pill-btn small"
              onClick={() => void window.deskSprout.wellness.logBreak().then(setWellnessStats)}
            >
              +1 Break
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={() => void window.deskSprout.wellness.logHydration().then(setWellnessStats)}
            >
              +1 Water
            </button>
          </div>
        </div>

        <div className="row">
          <div>
            <strong>Daily breaks goal</strong>
            <p className="muted">Target breaks to take each day.</p>
          </div>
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
        </div>

        <div className="row">
          <div>
            <strong>Daily hydration goal (glasses)</strong>
            <p className="muted">Target glasses of water each day.</p>
          </div>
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
        </div>

        <div className="row">
          <div>
            <strong>Breathing companion</strong>
            <p className="muted">Animated SVG ring shown inside break bubbles.</p>
          </div>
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
        </div>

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
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={preset.enabled}
                        onChange={(e) =>
                          void update({
                            wellnessPresets: {
                              ...settings.wellnessPresets,
                              [key]: { ...preset, enabled: e.target.checked },
                            },
                          })
                        }
                      />
                      <span className="slider" />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="card" id="settings-general" hidden={activeTab !== 'general'}>
        <h2>{t('ui.startupHotkeys')}</h2>
        <div className="row">
          <div>
            <strong>Launch on Windows startup</strong>
            <p className="muted">{t('ui.startupDescription')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.launchAtStartup}
              onChange={(e) => void update({ launchAtStartup: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        <div className="row">
          <div>
            <strong>Enable global hotkeys</strong>
            <p className="muted">
              Register customizable desktop shortcuts for DeskSprout actions.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.hotkeysEnabled}
              onChange={(e) => void update({ hotkeysEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        <div className="row">
          <div>
            <strong>Right-click pet context menu</strong>
            <p className="muted">
              Show quick actions (Quick Todo, Focus Timer, Switch Pet, Mute, Hide, Settings) when right-clicking the pet.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.petContextMenuEnabled}
              onChange={(e) => void update({ petContextMenuEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        <HotkeysPanel
          hotkeysEnabled={settings.hotkeysEnabled}
          hotkeys={settings.hotkeys}
          onUpdateHotkeys={async (next) => {
            await update({ hotkeys: next });
          }}
        />
      </section>

      <section className="card" id="settings-privacy" hidden={activeTab !== 'privacy'}>
        <h2>{t('ui.privacyTracking')}</h2>
        <div className="row">
          <div>
            <strong>{t('ui.trackingConsent')}</strong>
            <p className="muted">{t('ui.localOnlyTracking')}</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.trackingConsent}
              onChange={(e) =>
                void update({
                  trackingConsent: e.target.checked,
                  consentPromptDismissed: true,
                  trackingPaused: !e.target.checked ? true : settings.trackingPaused,
                })
              }
            />
            <span className="slider" />
          </label>
        </div>
        <div className="row">
          <div>
            <strong>{t('ui.pauseReactions')}</strong>
            <p className="muted">{t('ui.pauseDescription')}</p>
          </div>
          <button
            type="button"
            className={`pill-btn ${settings.trackingPaused ? 'active' : ''}`}
            onClick={() => void window.deskSprout.tracking.togglePause()}
          >
            {settings.trackingPaused ? t('ui.resume') : t('ui.pause')}
          </button>
        </div>
        <div className="row">
          <div>
            <strong>{t('ui.adaptivePolling')}</strong>
            <p className="muted">{t('ui.adaptivePollingDescription')}</p>
          </div>
          <select
            className="text-input density-control"
            aria-label={t('ui.adaptivePolling')}
            value={settings.adaptivePollingIntervalSeconds}
            onChange={(event) => void update({ adaptivePollingIntervalSeconds: Number(event.target.value) })}
          >
            {Array.from({ length: 13 }, (_, index) => index + 3).map((seconds) => (
              <option key={seconds} value={seconds}>{seconds} s</option>
            ))}
          </select>
        </div>
      </section>

      <section className="card" id="settings-rules" hidden={activeTab !== 'rules'}>
        <RulesPanel
          rules={rules}
          onSaveRules={async (nextRules) => {
            const res = await window.deskSprout.rules.save(nextRules);
            if (res.ok && res.rules) setRules(res.rules);
            return res;
          }}
        />
      </section>

      <section className="card" id="settings-exclusions" hidden={activeTab !== 'privacy'}>
        <h2>{t('ui.excludedApps')}</h2>
        <form className="inline-form" onSubmit={(e) => void handleAddExclusion(e)}>
          <input
            type="text"
            className="text-input"
            placeholder={t('ui.addAppPlaceholder')}
            value={newApp}
            onChange={(e) => setNewApp(e.target.value)}
            maxLength={100}
          />
          <button type="submit" className="pill-btn">{t('ui.add')}</button>
        </form>
        <div className="chip-group">
          <span className="group-label">{t('ui.yourExclusions')}</span>
          {settings.excludedApps.length === 0 ? (
            <p className="muted">{t('ui.noExclusions')}</p>
          ) : (
            <div className="chips">
              {settings.excludedApps.map((appName) => (
                <span key={appName} className="chip">
                  {appName}
                  <button
                    type="button"
                    className="chip-remove"
                    onClick={() =>
                      void update({ excludedApps: settings.excludedApps.filter((i) => i !== appName) })
                    }
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="chip-group">
          <span className="group-label">{t('ui.protectedDefaults')}</span>
          <div className="chips">
            {defaultExclusions.map((appName) => (
              <span key={appName} className="chip protected">{appName}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="card" id="settings-activity" hidden={activeTab !== 'activity'}>
        <div className="card-head-row">
          <h2>{t('ui.localActivitySummary')}</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {SUMMARY_RANGE_OPTIONS.map((range) => (
              <button
                key={range}
                type="button"
                className={`pill-btn small ${summaryDays === range ? 'active' : ''}`}
                aria-pressed={summaryDays === range}
                onClick={() => setSummaryDays(range)}
              >
                {range}d
              </button>
            ))}
            <button type="button" className="pill-btn small" onClick={() => void refreshSummary()}>
              {t('ui.refresh')}
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const res = await window.deskSprout.data.exportJson();
                  if (res.ok && res.path) setDataStatus(`Exported JSON to ${res.path}`);
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              {t('ui.exportJson')}
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const res = await window.deskSprout.data.exportCsv();
                  if (res.ok && res.path) setDataStatus(`Exported CSV to ${res.path}`);
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Export CSV
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                if (!window.confirm(t('ui.clearHistoryConfirm'))) return;
                try {
                  const cleared = await window.deskSprout.data.clearHistory();
                  if (!cleared) {
                    setDataStatus(t('ui.localActionError'));
                    return;
                  }
                  setSummaries([]);
                  if (await refreshSummary()) setDataStatus(t('ui.activityHistoryCleared'));
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              {t('ui.clearHistory')}
            </button>
          </div>
        </div>
        {dataStatus && <p className="muted" role="status" aria-live="polite" style={{ marginTop: 6 }}>{dataStatus}</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Full profile backup</strong>
            <p className="muted">Export or import settings, custom rules, and todos as one validated JSON file.</p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const res = await window.deskSprout.data.exportProfile();
                  if (res.ok && res.path) setDataStatus(`Exported full profile to ${res.path}`);
                  else if (res.error) setDataStatus(res.error);
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Export Profile
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const res = await window.deskSprout.data.importProfile();
                  if (res.ok) {
                    const updatedRules = await window.deskSprout.rules.list();
                    setRules(updatedRules);
                    setDataStatus(
                      `Imported profile (${res.counts?.rules ?? 0} rules, ${res.counts?.todos ?? 0} todos).`
                    );
                  } else if (!res.canceled && res.error) {
                    setDataStatus(res.error);
                  }
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Import Profile
            </button>
          </div>
        </div>
        <div className="row">
          <div>
            <strong>Granular data clearing</strong>
            <p className="muted">Clear specific local records without affecting everything else. Automatic rolling backups keep the last 3 copies in userData/backups.</p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                if (!window.confirm('Clear activity summary history only?')) return;
                try {
                  await window.deskSprout.data.clearHistoryOnly();
                  if (await refreshSummary()) setDataStatus('Activity summary history cleared.');
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Clear Activity
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                if (!window.confirm('Clear all Pomodoro session logs?')) return;
                try {
                  await window.deskSprout.data.clearPomodoroLogs();
                  if (await refreshSummary()) setDataStatus('Pomodoro logs cleared.');
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Clear Pomodoro Logs
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                if (!window.confirm('Remove all completed todos?')) return;
                try {
                  const removed = await window.deskSprout.todos.clearCompleted();
                  setDataStatus(`Cleared ${removed} completed todo${removed === 1 ? '' : 's'}.`);
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Clear Completed Todos
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                if (!window.confirm('Reset all reaction cooldown timers?')) return;
                try {
                  await window.deskSprout.data.resetCooldowns();
                  setDataStatus('Reaction cooldowns reset.');
                } catch {
                  setDataStatus(t('ui.localActionError'));
                }
              }}
            >
              Reset Cooldowns
            </button>
          </div>
        </div>
        <div className="row">
          <div>
            <strong>Reset settings to defaults</strong>
            <p className="muted">Restore default settings and bundled rules. A rolling backup is saved first.</p>
          </div>
          <button
            type="button"
            className="pill-btn small"
            onClick={() => {
              setKeepTodosOnReset(true);
              setShowResetDialog(true);
            }}
          >
            Reset Settings to Defaults
          </button>
        </div>
        {showResetDialog && (
          <div
            className="settings-notice"
            role="alertdialog"
            aria-modal="false"
            aria-labelledby="reset-settings-title"
            aria-describedby="reset-settings-desc"
            style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}
          >
            <div>
              <strong id="reset-settings-title">Reset all settings to defaults?</strong>
              <p id="reset-settings-desc" className="muted">
                This restores default preferences and reaction rules. Your existing settings are backed up automatically.
              </p>
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={keepTodosOnReset}
                onChange={(event) => setKeepTodosOnReset(event.target.checked)}
              />
              Keep my todos
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pill-btn small active"
                onClick={async () => {
                  try {
                    const fresh = await window.deskSprout.data.resetSettings(keepTodosOnReset);
                    setSettings(fresh);
                    setRules(await window.deskSprout.rules.list());
                    setShowResetDialog(false);
                    setDataStatus(
                      keepTodosOnReset
                        ? 'Settings reset to defaults (todos kept).'
                        : 'Settings reset to defaults and todos cleared.'
                    );
                  } catch {
                    setDataStatus(t('ui.localActionError'));
                  }
                }}
              >
                Confirm Reset
              </button>
              <button
                type="button"
                className="pill-btn small"
                onClick={() => setShowResetDialog(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        <div className="row">
          <div>
            <strong>{t('ui.dailyFocusGoal')}</strong>
            <p className="muted">{t('ui.dailyFocusGoalDescription')}</p>
          </div>
          <input
            type="number"
            className="number-input"
            min={30}
            max={720}
            value={settings.dailyFocusGoalMinutes}
            onChange={(e) => void update({ dailyFocusGoalMinutes: Number(e.target.value) })}
            aria-label={t('ui.dailyFocusGoal')}
          />
        </div>
        <div className="row">
          <div>
            <strong>Auto-prune old data</strong>
            <p className="muted">
              Automatically remove local aggregated summaries older than the selected window on startup and when saved.
            </p>
          </div>
          <select
            className="text-input retention-select"
            aria-label="Auto-prune old data retention"
            value={settings.dataRetentionDays}
            onChange={async (event) => {
              const nextRetention = Number(event.target.value) as DataRetentionDays;
              if (await update({ dataRetentionDays: nextRetention })) {
                if (nextRetention > 0) {
                  await refreshSummary();
                  setDataStatus(`Retention set to keep ${nextRetention} days. Older local summaries pruned.`);
                } else {
                  setDataStatus('Retention set to keep local summaries forever.');
                }
              }
            }}
          >
            {DATA_RETENTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{RETENTION_LABELS[opt]}</option>
            ))}
          </select>
        </div>

        {/* Weekly Comparison Card */}
        <div className="insights-panel">
          <div className="insights-card">
            <div className="insights-card-head">
              <h3>Weekly comparison</h3>
              <span className="muted">This 7d vs prior 7d</span>
            </div>
            <div className="weekly-grid">
              {(() => {
                const thisWeek = insights?.weeklyComparison.thisWeek ?? { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 };
                const lastWeek = insights?.weeklyComparison.lastWeek ?? { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 };
                const metrics = [
                  {
                    label: 'Focus time',
                    current: formatDuration(thisWeek.focusSeconds),
                    previous: formatDuration(lastWeek.focusSeconds),
                    delta: computeDeltaLabel(thisWeek.focusSeconds, lastWeek.focusSeconds),
                  },
                  {
                    label: 'Sessions',
                    current: String(thisWeek.completedSessions),
                    previous: String(lastWeek.completedSessions),
                    delta: computeDeltaLabel(thisWeek.completedSessions, lastWeek.completedSessions),
                  },
                  {
                    label: 'Breaks taken',
                    current: String(thisWeek.breaksTaken),
                    previous: String(lastWeek.breaksTaken),
                    delta: computeDeltaLabel(thisWeek.breaksTaken, lastWeek.breaksTaken),
                  },
                ];
                return metrics.map((m) => (
                  <div key={m.label} className="weekly-metric">
                    <div className="weekly-metric-top">
                      <span className="muted">{m.label}</span>
                      <span className={`delta-pill is-${m.delta.tone}`}>{m.delta.text}</span>
                    </div>
                    <strong className="weekly-metric-val">{m.current}</strong>
                    <span className="muted weekly-metric-prev">Prev: {m.previous}</span>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Daily Focus Streak & Milestone Badges */}
          <div className="insights-card">
            <div className="insights-card-head">
              <h3>Focus streaks & milestones</h3>
              <span className="muted">Local aggregated days only</span>
            </div>
            <div className="streak-stats-row">
              <div className="streak-stat">
                <span className="muted">Current streak</span>
                <strong>{insights?.streaks.currentStreak ?? 0}d</strong>
              </div>
              <div className="streak-stat">
                <span className="muted">Longest streak</span>
                <strong>{insights?.streaks.longestStreak ?? 0}d</strong>
              </div>
              <div className="streak-stat">
                <span className="muted">Active days</span>
                <strong>{insights?.streaks.totalActiveDays ?? 0}</strong>
              </div>
            </div>
            <div className="milestone-badges" role="list" aria-label="Streak milestones">
              {STREAK_MILESTONES.map((milestone) => {
                const longest = insights?.streaks.longestStreak ?? 0;
                const unlocked = longest >= milestone.days;
                return (
                  <div
                    key={milestone.days}
                    role="listitem"
                    className={`milestone-badge ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                    title={`${milestone.label} (${milestone.desc}) — ${unlocked ? 'Unlocked' : `${milestone.days - longest}d to go`}`}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">{milestone.icon}</svg>
                    <span className="milestone-label">{milestone.label}</span>
                    <small className="muted">{milestone.days}d</small>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inline SVG 30-day & 90-day Focus Heatmap */}
        <div className="insights-card heatmap-card">
          <div className="insights-card-head">
            <div>
              <h3>Focus heatmap</h3>
              <p className="muted">Computed 100% locally from Pomodoro sessions and non-idle category totals.</p>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`pill-btn small ${heatmapRange === 30 ? 'active' : ''}`}
                aria-pressed={heatmapRange === 30}
                onClick={() => setHeatmapRange(30)}
              >
                30d
              </button>
              <button
                type="button"
                className={`pill-btn small ${heatmapRange === 90 ? 'active' : ''}`}
                aria-pressed={heatmapRange === 90}
                onClick={() => setHeatmapRange(90)}
              >
                90d
              </button>
            </div>
          </div>
          <FocusHeatmapSvg
            days={(heatmapRange === 30 ? insights?.heatmap30 : insights?.heatmap90) ?? []}
            locale={locale}
          />
          <div className="heatmap-legend" aria-hidden="true">
            <span className="muted">Less</span>
            <span className="heatmap-legend-box level-0" />
            <span className="heatmap-legend-box level-1" />
            <span className="heatmap-legend-box level-2" />
            <span className="heatmap-legend-box level-3" />
            <span className="heatmap-legend-box level-4" />
            <span className="muted">More</span>
          </div>
        </div>
        <div className="summary-legend" style={{ marginTop: 8 }}>
          {ACTIVITY_CATEGORIES.map((category) => (
            <span key={category}>
              <i className={`dot ${category}`} /> {CATEGORY_LABELS[category]}
            </span>
          ))}
        </div>
        {summaries.length === 0 ? (
          <p className="empty-state">{t('ui.noActivityData')}</p>
        ) : (
          <div className="summary-list">
            {summaries.map((row) => {
              const total = ACTIVITY_CATEGORIES.reduce((sum, cat) => sum + (row[cat] ?? 0), 0);
              const focusProgress = Math.min(100, (row.focusSeconds / (settings.dailyFocusGoalMinutes * 60)) * 100);
              const breakdown = ACTIVITY_CATEGORIES
                .filter((cat) => (row[cat] ?? 0) > 0)
                .map((cat) => `${CATEGORY_LABELS[cat]}: ${formatDuration(row[cat])}`)
                .join(' · ');
              const tooltip = `${formatDayLabel(row.day, locale)} · ${t('ui.focusGoalTooltip', {
                focus: formatDuration(row.focusSeconds),
                goal: settings.dailyFocusGoalMinutes,
                sessions: row.completedSessions,
              })} · ${t('ui.activityTooltip', { duration: formatDuration(total) })}${breakdown ? ` (${breakdown})` : ''}`;
              return (
                <div key={row.day} className="summary-row" title={tooltip}>
                  <span className="summary-day">{formatDayLabel(row.day, locale)}</span>
                  <div className="bar-track">
                    {ACTIVITY_CATEGORIES.map((cat) =>
                      row[cat] > 0 ? (
                        <div
                          key={cat}
                          className={`bar-seg ${cat}`}
                          style={{ width: `${(row[cat] / maxTotalSeconds) * 100}%` }}
                        />
                      ) : null
                    )}
                  </div>
                  <span className="summary-total">{formatDuration(total)}</span>
                  <div
                    className="summary-focus-goal"
                    role="progressbar"
                    aria-label={tooltip}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(focusProgress)}
                  >
                    <div className="summary-focus-goal-value" style={{ width: `${focusProgress}%` }} />
                  </div>
                  <span className="summary-focus-label">
                    {formatDuration(row.focusSeconds)} / {settings.dailyFocusGoalMinutes}m ·{' '}
                    {t('ui.sessionsCount', { count: row.completedSessions })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <CategoriesPanel
          reactionCategories={settings.reactionCategories}
          onUpdateReactionCategories={async (next) => {
            await update({ reactionCategories: next });
          }}
        />
      </section>

      <section className="card" id="settings-updates" hidden={activeTab !== 'general'}>
        <h2>{t('ui.updatesTitle')}</h2>
        <div className="row">
          <div>
            <strong>{t('ui.autoUpdates')}</strong>
            <p className="muted">
              {t('ui.currentVersion', { version: updater?.currentVersion ?? '1.2.1' })}{' '}
              {updater?.status === 'dev'
                ? t('ui.disabledDevMode')
                : updater?.status === 'downloaded'
                  ? `v${updater.latestVersion} ready`
                  : updater?.status === 'downloading'
                    ? `Downloading (${updater.progress ?? 0}%)`
                    : updater?.status === 'up-to-date'
                      ? t('ui.upToDate')
                      : updater?.status === 'checking'
                        ? t('ui.checking')
                        : updater?.status === 'error'
                          ? updater.error ?? t('ui.error')
                          : t('ui.idle')}
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.autoUpdateEnabled}
              onChange={(e) => void update({ autoUpdateEnabled: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
        <div className="row">
          <span className="muted">{t('ui.source')} github.com/ambalavanan-m/desksprout</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => setUpdater(await window.deskSprout.updater.checkNow())}
            >
              {t('ui.checkNow')}
            </button>
            {updater?.status === 'downloaded' && (
              <button
                type="button"
                className="pill-btn active small"
                onClick={() => void window.deskSprout.updater.installNow()}
              >
                Restart to Update
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="card" id="settings-about" hidden={activeTab !== 'about'}>
        <h2>{t('ui.aboutContributors')}</h2>
        <div className="resource-diagnostics">
          <h3>{t('ui.resourceDiagnostics')}</h3>
          {resourceDiagnosticsError ? (
            <p className="muted">{t('ui.diagnosticsUnavailable')}</p>
          ) : resourceDiagnostics ? (
            <div className="diagnostics-grid">
              <div><span className="muted">{t('ui.activePollingInterval')}</span><strong>{Math.round(resourceDiagnostics.activePollingIntervalMs / 1000)} s</strong></div>
              <div><span className="muted">{t('ui.databaseSize')}</span><strong>{formatBytes(resourceDiagnostics.databaseSizeBytes)}</strong></div>
              <div><span className="muted">{t('ui.fileSearchCache')}</span><strong>{resourceDiagnostics.fileSearchCacheEntries.toLocaleString(locale)}</strong></div>
              <div><span className="muted">{t('ui.appMemory')}</span><strong>{formatBytes(resourceDiagnostics.appMemoryBytes)}</strong></div>
            </div>
          ) : (
            <p className="muted">{t('ui.loadingSettings')}</p>
          )}
        </div>
        <div className="contributors-list">
          {contributors.length === 0 ? (
            <p className="muted">{t('ui.contributorsEmpty')}</p>
          ) : (
            contributors.map((person) => (
              <div key={`${person.name}-${person.role}`} className="contributor-item">
                <strong>{person.name}</strong>
                <span className="contributor-role">{person.role}</span>
                {person.note && <p className="muted">{person.note}</p>}
              </div>
            ))
          )}
        </div>
        <div className="row community-row">
          <div>
            <strong>{t('ui.communityDiscord')}</strong>
            <p className="muted"><span className="link-url">{COMMUNITY_LINKS.discord}</span></p>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => void window.deskSprout.links.openExternal('discord')}
          >
            {t('ui.joinDiscord')}
          </button>
        </div>
      </section>

      <p className="footer-note">{t('ui.footer')}</p>
        </main>
      </div>
    </div>
  );
};
