import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ANIMATION_STATES,
  AnimationState,
  AppSettings,
  AvatarConfig,
  COMMUNITY_LINKS,
  Contributor,
  DailySummaryEntry,
  IslandPosition,
  PetId,
  RULE_CATEGORIES,
  ReactionRule,
  RuleCategory,
  StickerPack,
  ThemeId,
  UpdaterState,
} from '../../shared/types';
import { SearchIcon, SproutLogoIcon, UploadIcon } from '../components/Icons';
import { BunnySvg } from '../pet/pets/BunnySvg';
import { HumanAvatarSvg } from '../pet/pets/HumanAvatarSvg';
import { KittySvg } from '../pet/pets/KittySvg';
import { RobotSvg } from '../pet/pets/RobotSvg';
import { SproutSvg } from '../pet/SproutSvg';
import '../shared/themes.css';

const PET_OPTIONS: Array<{ id: PetId; label: string }> = [
  { id: 'sprout', label: 'Sprout' },
  { id: 'kitty', label: 'Kitty' },
  { id: 'bunny', label: 'Bunny' },
  { id: 'robot', label: 'Robot' },
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];

const SKIN_TONES = ['#f9d8c0', '#f1c29b', '#d9a074', '#b0764f', '#6e472f'];
const HAIR_COLORS = ['#1f1612', '#4a2e1d', '#8c3b24', '#d4a657', '#94a3b8', '#0d9488'];
const OUTFIT_COLORS = ['#10b981', '#0ea5e9', '#ec4899', '#8b5cf6', '#f59e0b', '#475569'];
const HAIR_STYLES: Array<{ id: AvatarConfig['hairStyle']; label: string }> = [
  { id: 'short', label: 'Short' },
  { id: 'quiff', label: 'Quiff' },
  { id: 'curly', label: 'Curly' },
  { id: 'bob', label: 'Bob' },
  { id: 'bun', label: 'Bun' },
  { id: 'long', label: 'Long' },
];
const ACCESSORIES: Array<{ id: AvatarConfig['accessory']; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'headphones', label: 'Headphones' },
];

const STICKER_OPTIONS: Array<{ id: StickerPack; label: string }> = [
  { id: 'botanical', label: 'Botanical' },
  { id: 'cozy', label: 'Cozy' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'none', label: 'Off' },
];

const THEME_OPTIONS: Array<{ id: ThemeId; label: string; swatch: string }> = [
  { id: 'system', label: 'System', swatch: 'linear-gradient(135deg, #10b981 50%, #f3f7f4 50%)' },
  { id: 'emerald-dark', label: 'Emerald Dark', swatch: '#10b981' },
  { id: 'daylight-light', label: 'Daylight Light', swatch: '#f3f7f4' },
  { id: 'ocean-dusk', label: 'Ocean Dusk', swatch: '#0ea5e9' },
  { id: 'sunset-blossom', label: 'Sunset Blossom', swatch: '#ec4899' },
  { id: 'midnight-slate', label: 'Midnight Slate', swatch: '#8b5cf6' },
];

const ISLAND_POS_OPTIONS: Array<{ id: IslandPosition; label: string }> = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
];

type SettingsTabId =
  | 'general'
  | 'appearance'
  | 'island'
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

const SETTINGS_SEARCH_ENTRIES: Array<{
  label: string;
  keywords: string;
  tab: SettingsTabId;
  target: string;
}> = [
  { label: 'Theme and Glassy UI', keywords: 'theme color appearance glass blur', tab: 'appearance', target: 'settings-themes' },
  { label: 'Pet, avatar and stickers', keywords: 'pet character avatar skin hair outfit accessories stickers import image', tab: 'appearance', target: 'settings-pet' },
  { label: 'Pet size, mute and visibility', keywords: 'scale size speech mute hide reminder walk', tab: 'appearance', target: 'settings-pet' },
  { label: 'Floating island position', keywords: 'top island position minimize delay', tab: 'island', target: 'settings-island' },
  { label: 'Focus timer and search folders', keywords: 'pomodoro focus break folders file search', tab: 'island', target: 'settings-island' },
  { label: 'Startup and keyboard shortcuts', keywords: 'launch login startup hotkey shortcut alt space', tab: 'general', target: 'settings-general' },
  { label: 'Automatic updates', keywords: 'update github releases version', tab: 'general', target: 'settings-updates' },
  { label: 'Tracking consent and pause', keywords: 'privacy tracking opt in pause resume', tab: 'privacy', target: 'settings-privacy' },
  { label: 'Excluded apps', keywords: 'privacy process password banking exclusion', tab: 'privacy', target: 'settings-exclusions' },
  { label: 'Custom reaction rules', keywords: 'rule reaction message animation cooldown', tab: 'rules', target: 'settings-rules' },
  { label: 'Activity summary and data controls', keywords: 'activity history export clear database summary', tab: 'activity', target: 'settings-activity' },
  { label: 'Contributors and community', keywords: 'about contributors discord community', tab: 'about', target: 'settings-about' },
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

function formatDayLabel(day: string): string {
  const parts = day.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return day;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function normalizeExclusionInput(raw: string): string {
  return raw.trim().toLowerCase().split(/[\\/]/).pop()!.replace(/\.exe$/i, '');
}

const PetPreview: React.FC<{ id: PetId; avatarConfig: AvatarConfig }> = ({ id, avatarConfig }) => {
  if (id === 'kitty') return <KittySvg animation="idle" />;
  if (id === 'bunny') return <BunnySvg animation="idle" />;
  if (id === 'robot') return <RobotSvg animation="idle" />;
  if (id === 'male') return <HumanAvatarSvg animation="idle" variant="male" config={avatarConfig} />;
  if (id === 'female') return <HumanAvatarSvg animation="idle" variant="female" config={avatarConfig} />;
  return <SproutSvg animation="idle" />;
};

export const SettingsApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [defaultExclusions, setDefaultExclusions] = useState<string[]>([]);
  const [summaries, setSummaries] = useState<DailySummaryEntry[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [defaultFolders, setDefaultFolders] = useState<string[]>([]);
  const [rules, setRules] = useState<ReactionRule[]>([]);
  const [updater, setUpdater] = useState<UpdaterState | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [dataStatus, setDataStatus] = useState<string | null>(null);
  const [ruleStatus, setRuleStatus] = useState<string | null>(null);
  const [newApp, setNewApp] = useState('');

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
  const [compactNav, setCompactNav] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const searchResults = useMemo(() => {
    const terms = settingsSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return SETTINGS_SEARCH_ENTRIES.filter((entry) => {
      const searchableText = `${entry.label} ${entry.keywords}`.toLowerCase();
      return terms.every((term) => searchableText.includes(term));
    });
  }, [settingsSearch]);

  useEffect(() => {
    const applyTheme = (effectiveTheme: string, glassyUi: boolean) => {
      document.documentElement.setAttribute('data-theme', effectiveTheme);
      document.documentElement.setAttribute('data-glass', String(glassyUi));
    };

    void Promise.all([
      window.deskSprout.settings.get(),
      window.deskSprout.exclusions.getDefaults(),
      window.deskSprout.summary.getRecent(7),
      window.deskSprout.contributors.get(),
      window.deskSprout.search.getDefaultFolders(),
      window.deskSprout.updater.getState(),
      window.deskSprout.rules.list(),
      window.deskSprout.theme.getEffective(),
    ]).then(([s, defaults, recent, contribs, folders, upd, loadedRules, effectiveTheme]) => {
      setSettings(s);
      setDefaultExclusions(defaults);
      setSummaries(recent);
      setContributors(contribs);
      setDefaultFolders(folders);
      setUpdater(upd);
      setRules(loadedRules);
      applyTheme(effectiveTheme, s.glassyUi);
    });

    const unsubSettings = window.deskSprout.settings.onChanged((next) => setSettings(next));
    const unsubUpdater = window.deskSprout.updater.onStateChange((next) => setUpdater(next));
    const unsubTheme = window.deskSprout.theme.onChanged((t) => applyTheme(t.effectiveTheme, t.glassyUi));
    return () => {
      unsubSettings();
      unsubUpdater();
      unsubTheme();
    };
  }, []);

  useEffect(() => {
    if (!pendingSearchTarget) return;
    const target = document.getElementById(pendingSearchTarget);
    if (!target) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    setPendingSearchTarget(null);
  }, [activeTab, pendingSearchTarget]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 700px)');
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
    const next = await window.deskSprout.settings.update(patch);
    setSettings(next);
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
    await update({ excludedApps: [...settings.excludedApps, normalized] });
    setNewApp('');
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = ruleId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!slug || !ruleSay.trim()) {
      setRuleStatus('Please enter a rule name and message.');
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
    const res = await window.deskSprout.rules.save(nextRules);
    if (res.ok && res.rules) {
      setRules(res.rules);
      setRuleId('');
      setRuleSay('');
      setRuleStatus('Rule saved.');
    } else {
      setRuleStatus(res.errors?.join('; ') ?? 'Could not save rule.');
    }
  };

  const handleDeleteRule = async (id: string) => {
    const nextRules = rules.filter((r) => r.id !== id);
    const res = await window.deskSprout.rules.save(nextRules);
    if (res.ok && res.rules) {
      setRules(res.rules);
      setRuleStatus('Rule removed.');
    }
  };

  const refreshSummary = async () => {
    const recent = await window.deskSprout.summary.getRecent(7);
    setSummaries(recent);
  };

  const maxTotalSeconds = useMemo(() => {
    let max = 0;
    for (const row of summaries) {
      const total = row.coding + row.general + row.idle;
      if (total > max) max = total;
    }
    return Math.max(max, 60);
  }, [summaries]);

  if (!settings) {
    return (
      <div className="settings-shell">
        <p className="muted">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="settings-shell themed-shell">
      <header className="settings-header">
        <div className="brand-lockup">
          <SproutLogoIcon size={38} />
          <div>
            <h1>DeskSprout</h1>
            <p className="subtitle">Lightweight desktop pet &bull; v0.2.1</p>
          </div>
        </div>
        <span className="privacy-badge">Local-First</span>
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
                placeholder="Find a setting..."
                aria-label="Find a setting"
                aria-controls="settings-search-results"
              />
            </label>
            {settingsSearch.trim() && (
              <div className="settings-search-results" id="settings-search-results" role="group" aria-label="Settings search results">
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
                    <span>{result.label}</span>
                    <small>{SETTINGS_TABS.find((tab) => tab.id === result.tab)?.label}</small>
                  </button>
                )) : <p className="settings-search-empty">No matching settings</p>}
              </div>
            )}
          </div>
          <nav
            className="settings-tabs"
            role="tablist"
            aria-label="Settings sections"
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
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
          <p className="sidebar-note">Your settings stay on this device.</p>
        </aside>

        <main
          className="settings-content"
          id="settings-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeTab}`}
          tabIndex={0}
        >
      <section className="card" id="settings-themes" hidden={activeTab !== 'appearance'}>
        <h2>Themes &amp; Glassy UI</h2>
        <div className="theme-grid">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-chip ${settings.theme === t.id ? 'active' : ''}`}
              onClick={() => void update({ theme: t.id })}
            >
              <span className="theme-swatch" style={{ background: t.swatch }} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>Glassy UI</strong>
            <p className="muted">Translucent frosted-glass styling across Settings, Island, and Pet bubbles.</p>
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
      </section>

      <section className="card" id="settings-pet" hidden={activeTab !== 'appearance'}>
        <h2>Custom Pets &amp; Stickers</h2>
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
              <span>{pet.label}</span>
            </button>
          ))}
          <button
            type="button"
            className={`pet-option ${settings.selectedPet === 'custom' ? 'active' : ''}`}
            onClick={async () => {
              const res = await window.deskSprout.pet.importCustomPet();
              if (res.ok) setImportStatus('Custom pet imported!');
              else if (res.error) setImportStatus(res.error);
            }}
          >
            <span className="pet-thumb upload-thumb">
              <UploadIcon size={24} />
            </span>
            <span>Import SVG/PNG</span>
          </button>
        </div>
        {importStatus && <p className="muted" style={{ marginTop: 8 }}>{importStatus}</p>}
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
                <span className="group-label">Skin</span>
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
                <span className="group-label">Hair</span>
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
                    <option key={hs.id} value={hs.id}>{hs.label}</option>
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
                <span className="group-label">Outfit</span>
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
                <span className="group-label">Gear</span>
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
            </div>
          </div>
        )}
        {settings.selectedPet === 'custom' && (
          <div className="row">
            <span className="muted">Using your custom imported image.</span>
            <button
              type="button"
              className="pill-btn small"
              onClick={() => {
                setImportStatus(null);
                void window.deskSprout.pet.clearCustomPet();
              }}
            >
              Reset to Sprout
            </button>
          </div>
        )}

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <strong>SVG Sticker Pack</strong>
            <p className="muted">Custom vector mood badges next to your pet during reactions.</p>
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

        <div className="row">
          <div>
            <strong>Pet size ({settings.petScale.toFixed(1)}x)</strong>
            <p className="muted">Scale your pet from 0.7x to 1.6x.</p>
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
          <div>
            <strong>Mute speech bubbles</strong>
            <p className="muted">Hide text popups while keeping animations active.</p>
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
            <strong>Hide pet until reminder</strong>
            <p className="muted">Pet walks in from left to right when a task, focus timer, or rule reminds you.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={() => void window.deskSprout.pet.triggerWalkPreview()}
            >
              Preview Walk-In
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
        <h2>Top Island, Focus Timer &amp; File Search</h2>
        <div className="row">
          <div>
            <strong>Show top quick-access island</strong>
            <p className="muted">Auto-minimizes when you click outside or move your cursor away.</p>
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
            <p className="muted">Choose where the floating pill sits along the top edge.</p>
          </div>
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.islandPosition}
            onChange={(e) => void update({ islandPosition: e.target.value as IslandPosition })}
          >
            {ISLAND_POS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <div>
            <strong>Auto-minimize delay ({(settings.islandAutoMinimizeMs / 1000).toFixed(1)}s)</strong>
            <p className="muted">Time after mouse leaves the expanded island before it collapses.</p>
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
            <strong>Focus / Break minutes</strong>
            <p className="muted">Pomodoro durations shown in the Island Focus tab.</p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="number"
              className="number-input"
              min={5}
              max={120}
              value={settings.focusMinutes}
              onChange={(e) => void update({ focusMinutes: Number(e.target.value) })}
              title="Focus minutes"
            />
            <input
              type="number"
              className="number-input"
              min={1}
              max={60}
              value={settings.focusBreakMinutes}
              onChange={(e) => void update({ focusBreakMinutes: Number(e.target.value) })}
              title="Break minutes"
            />
          </div>
        </div>

        <div className="chip-group">
          <div className="card-head-row">
            <span className="group-label">Search folders</span>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                const picked = await window.deskSprout.search.pickFolder();
                if (!picked || settings.searchFolders.includes(picked)) return;
                await update({ searchFolders: [...settings.searchFolders, picked] });
              }}
            >
              + Add Folder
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
      </section>

      <section className="card" id="settings-general" hidden={activeTab !== 'general'}>
        <h2>Startup &amp; Global Hotkeys</h2>
        <div className="row">
          <div>
            <strong>Launch on Windows startup</strong>
            <p className="muted">Start DeskSprout automatically when you sign in (packaged app).</p>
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
              <code>Alt+Space</code> opens Island &bull; <code>Alt+P</code> toggles Pet.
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
      </section>

      <section className="card" id="settings-privacy" hidden={activeTab !== 'privacy'}>
        <h2>Privacy &amp; Tracking</h2>
        <div className="row">
          <div>
            <strong>Opt-in tracking</strong>
            <p className="muted">Reads active process name &amp; idle time only. Never captures window titles or keystrokes.</p>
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
            <strong>Pause reactions</strong>
            <p className="muted">Temporarily pause activity tracking (synced with system tray).</p>
          </div>
          <button
            type="button"
            className={`pill-btn ${settings.trackingPaused ? 'active' : ''}`}
            onClick={() => void window.deskSprout.tracking.togglePause()}
          >
            {settings.trackingPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </section>

      <section className="card" id="settings-rules" hidden={activeTab !== 'rules'}>
        <h2>Custom Reaction Rules</h2>
        <p className="muted section-desc">Data-only JSON rules stored locally. No scripts or external code allowed.</p>
        <form className="rule-form" onSubmit={(e) => void handleAddRule(e)}>
          <input
            type="text"
            className="text-input"
            placeholder="rule-id (e.g. hydrate)"
            value={ruleId}
            onChange={(e) => setRuleId(e.target.value)}
          />
          <select
            className="text-input"
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value as RuleCategory)}
          >
            {RULE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            className="number-input"
            min={1}
            max={240}
            value={ruleMinutes}
            onChange={(e) => setRuleMinutes(Number(e.target.value))}
            title="Minutes"
          />
          <select
            className="text-input"
            value={ruleAnimation}
            onChange={(e) => setRuleAnimation(e.target.value as AnimationState)}
          >
            {ANIMATION_STATES.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <input
            type="number"
            className="number-input"
            min={0}
            max={720}
            value={ruleCooldown}
            onChange={(e) => setRuleCooldown(Number(e.target.value))}
            title="Cooldown minutes"
          />
          <input
            type="text"
            className="text-input rule-say-input"
            placeholder="Reminder message..."
            value={ruleSay}
            maxLength={160}
            onChange={(e) => setRuleSay(e.target.value)}
          />
          <button type="submit" className="pill-btn small">Add Rule</button>
        </form>
        {ruleStatus && <p className="muted" style={{ marginTop: 6 }}>{ruleStatus}</p>}
        <div className="chips" style={{ marginTop: 8 }}>
          {rules.map((r) => (
            <span key={r.id} className="chip">
              {r.id}: {r.when.category} {r.when.minutes}m &rarr; &ldquo;{r.then.say}&rdquo;
              <button
                type="button"
                className="chip-remove"
                aria-label={`Remove ${r.id}`}
                onClick={() => void handleDeleteRule(r.id)}
              >
                &times;
              </button>
            </span>
          ))}
        </div>
      </section>

      <section className="card" id="settings-exclusions" hidden={activeTab !== 'privacy'}>
        <h2>Excluded Apps</h2>
        <form className="inline-form" onSubmit={(e) => void handleAddExclusion(e)}>
          <input
            type="text"
            className="text-input"
            placeholder="Add app name (e.g. mybankapp)"
            value={newApp}
            onChange={(e) => setNewApp(e.target.value)}
            maxLength={100}
          />
          <button type="submit" className="pill-btn">Add</button>
        </form>
        <div className="chip-group">
          <span className="group-label">Your exclusions</span>
          {settings.excludedApps.length === 0 ? (
            <p className="muted">No custom exclusions added yet.</p>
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
          <span className="group-label">Protected defaults</span>
          <div className="chips">
            {defaultExclusions.map((appName) => (
              <span key={appName} className="chip protected">{appName}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="card" id="settings-activity" hidden={activeTab !== 'activity'}>
        <div className="card-head-row">
          <h2>Local Activity Summary &amp; Data</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="pill-btn small" onClick={() => void refreshSummary()}>
              Refresh
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                const res = await window.deskSprout.data.exportJson();
                if (res.ok && res.path) setDataStatus(`Exported to ${res.path}`);
              }}
            >
              Export JSON
            </button>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                await window.deskSprout.data.clearHistory();
                await refreshSummary();
                setDataStatus('Activity history cleared.');
              }}
            >
              Clear History
            </button>
          </div>
        </div>
        {dataStatus && <p className="muted" style={{ marginTop: 6 }}>{dataStatus}</p>}
        <div className="summary-legend" style={{ marginTop: 8 }}>
          <span><i className="dot coding" /> Coding</span>
          <span><i className="dot general" /> General</span>
          <span><i className="dot idle" /> Idle</span>
        </div>
        <div className="summary-list">
          {summaries.map((row) => {
            const total = row.coding + row.general + row.idle;
            return (
              <div key={row.day} className="summary-row">
                <span className="summary-day">{formatDayLabel(row.day)}</span>
                <div className="bar-track">
                  {row.coding > 0 && <div className="bar-seg coding" style={{ width: `${(row.coding / maxTotalSeconds) * 100}%` }} />}
                  {row.general > 0 && <div className="bar-seg general" style={{ width: `${(row.general / maxTotalSeconds) * 100}%` }} />}
                  {row.idle > 0 && <div className="bar-seg idle" style={{ width: `${(row.idle / maxTotalSeconds) * 100}%` }} />}
                </div>
                <span className="summary-total">{formatDuration(total)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card" id="settings-updates" hidden={activeTab !== 'general'}>
        <h2>Updates (GitHub Releases)</h2>
        <div className="row">
          <div>
            <strong>Automatic update checks on launch</strong>
            <p className="muted">
              Current: v{updater?.currentVersion ?? '0.2.1'} &bull;{' '}
              {updater?.status === 'dev'
                ? 'Disabled in dev mode'
                : updater?.status === 'downloaded'
                  ? `v${updater.latestVersion} ready`
                  : updater?.status === 'downloading'
                    ? `Downloading (${updater.progress ?? 0}%)`
                    : updater?.status === 'up-to-date'
                      ? 'Up to date'
                      : updater?.status === 'checking'
                        ? 'Checking...'
                        : updater?.status === 'error'
                          ? updater.error ?? 'Error'
                          : 'Idle'}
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
          <span className="muted">Source: github.com/ambalavanan-m/desksprout</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => setUpdater(await window.deskSprout.updater.checkNow())}
            >
              Check Now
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
        <h2>About &amp; Contributors</h2>
        <div className="contributors-list">
          {contributors.length === 0 ? (
            <p className="muted">No contributors listed yet.</p>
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
            <strong>Community Discord</strong>
            <p className="muted"><span className="link-url">{COMMUNITY_LINKS.discord}</span></p>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => void window.deskSprout.links.openExternal('discord')}
          >
            Join Discord
          </button>
        </div>
      </section>

      <p className="footer-note">DeskSprout &bull; MIT License &bull; Local-first desktop companion.</p>
        </main>
      </div>
    </div>
  );
};
