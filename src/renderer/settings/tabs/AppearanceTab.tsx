import React from 'react';
import {
  AnimationState,
  AppSettings,
  AvatarConfig,
  AVATAR_PRESET_SLOTS,
  CozyAccessory,
  DisplayOption,
  PetId,
  SeasonalMood,
  StickerPack,
  StickerPosition,
  ThemeId,
  UI_FONT_SCALES,
  UiFontScale,
} from '../../../shared/types';
import { UploadIcon } from '../../components/Icons';
import { HumanAvatarSvg } from '../../pet/pets/HumanAvatarSvg';
import { PetCharacter } from '../../pet/pets/PetCharacter';
import { DerivedAccentTokens } from '../../shared/accentColors';
import { SettingsCard, SettingRow, ToggleSwitch } from '../components/SettingsPrimitives';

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

const PetPreview: React.FC<{ id: PetId; avatarConfig: AvatarConfig }> = ({ id, avatarConfig }) => (
  <PetCharacter
    petId={id}
    customPetDataUrl={null}
    animation="idle"
    stickerPack="none"
    avatarConfig={avatarConfig}
  />
);

export interface AppearanceTabProps {
  active: boolean;
  settings: AppSettings;
  displays: DisplayOption[];
  accentDerivation: DerivedAccentTokens | null;
  appearancePackStatus: string | null;
  setAppearancePackStatus: (msg: string | null) => void;
  importStatus: string | null;
  setImportStatus: (msg: string | null) => void;
  customPetDataUrl: string | null;
  setCustomPetDataUrl: (url: string | null) => void;
  customPetDataUrls: Partial<Record<AnimationState, string>>;
  setCustomPetDataUrls: (urls: Partial<Record<AnimationState, string>>) => void;
  customPetPreviewState: AnimationState;
  setCustomPetPreviewState: (state: AnimationState) => void;
  petGalleryState: AnimationState;
  setPetGalleryState: (state: AnimationState) => void;
  positionStatus: string | null;
  setPositionStatus: (msg: string | null) => void;
  avatarPresetSlot: number;
  setAvatarPresetSlot: (slot: number) => void;
  avatarPresetStatus: string | null;
  setAvatarPresetStatus: (msg: string | null) => void;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const AppearanceTab: React.FC<AppearanceTabProps> = ({
  active,
  settings,
  displays,
  accentDerivation,
  appearancePackStatus,
  setAppearancePackStatus,
  importStatus,
  setImportStatus,
  customPetDataUrl,
  setCustomPetDataUrl,
  customPetDataUrls,
  setCustomPetDataUrls,
  customPetPreviewState,
  setCustomPetPreviewState,
  petGalleryState,
  setPetGalleryState,
  positionStatus,
  setPositionStatus,
  avatarPresetSlot,
  setAvatarPresetSlot,
  avatarPresetStatus,
  setAvatarPresetStatus,
  update,
  t,
}) => {
  const saveAvatarPreset = async () => {
    const avatarPresets = [...settings.avatarPresets];
    avatarPresets[avatarPresetSlot] = { ...settings.avatarConfig };
    if (await update({ avatarPresets })) {
      setAvatarPresetStatus(`Preset ${avatarPresetSlot + 1} saved.`);
    }
  };

  const loadAvatarPreset = async () => {
    const preset = settings.avatarPresets[avatarPresetSlot];
    if (preset && await update({ avatarConfig: { ...preset } })) {
      setAvatarPresetStatus(`Preset ${avatarPresetSlot + 1} loaded.`);
    }
  };

  const randomizeAvatar = async () => {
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

  return (
    <>
      <SettingsCard id="settings-themes" hidden={!active}>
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
        <SettingRow
          title="Glassy UI"
          description={t('ui.glassyDescription')}
          style={{ marginTop: 12 }}
        >
          <ToggleSwitch
            checked={settings.glassyUi}
            onChange={(checked) => void update({ glassyUi: checked })}
          />
        </SettingRow>
        <SettingRow
          title="Local appearance packs"
          description="Export or import a validated JSON pack with your theme and sticker settings."
          style={{ marginTop: 12 }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={async () => {
                try {
                  const result = await window.deskSprout.appearancePack.export();
                  setAppearancePackStatus(result.ok ? `Saved to ${result.path}` : result.error ?? 'Export canceled.');
                } catch {
                  setAppearancePackStatus(t('ui.localActionError'));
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
                  setAppearancePackStatus(t('ui.localActionError'));
                }
              }}
            >
              Import JSON
            </button>
          </div>
        </SettingRow>
        {appearancePackStatus && <p className="muted" role="status" aria-live="polite">{appearancePackStatus}</p>}
      </SettingsCard>

      <SettingsCard id="settings-density" hidden={!active}>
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
        <SettingRow
          title="UI font size"
          description="Scale interface text across Settings, Island, and Pet speech bubbles."
          style={{ marginTop: 12 }}
        >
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
        </SettingRow>
        <SettingRow
          title="Reduced motion override"
          description="Stop UI, pet, and seasonal FX animations independently of your OS setting."
          style={{ marginTop: 12 }}
        >
          <ToggleSwitch
            ariaLabel="Reduced motion override"
            checked={settings.reducedMotion}
            onChange={(checked) => void update({ reducedMotion: checked })}
          />
        </SettingRow>
      </SettingsCard>

      <SettingsCard id="settings-pet" hidden={!active}>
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
                setImportStatus(t('ui.localActionError'));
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
                setImportStatus(t('ui.localActionError'));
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
                    setImportStatus(t('ui.localActionError'));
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
                      onClick={() => void update({ avatarConfig: { ...settings.avatarConfig, skinTone: tone } })}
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
                      avatarConfig: { ...settings.avatarConfig, hairStyle: e.target.value as AvatarConfig['hairStyle'] },
                    })
                  }
                >
                  {HAIR_STYLES.map((hs) => <option key={hs.id} value={hs.id}>{t(hs.labelKey)}</option>)}
                </select>
                <div className="swatch-row">
                  {HAIR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-dot ${settings.avatarConfig.hairColor === color ? 'active' : ''}`}
                      style={{ background: color }}
                      aria-label={`Hair color ${color}`}
                      onClick={() => void update({ avatarConfig: { ...settings.avatarConfig, hairColor: color } })}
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
                      onClick={() => void update({ avatarConfig: { ...settings.avatarConfig, outfitColor: color } })}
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
                      avatarConfig: { ...settings.avatarConfig, accessory: e.target.value as AvatarConfig['accessory'] },
                    })
                  }
                >
                  {ACCESSORIES.map((acc) => <option key={acc.id} value={acc.id}>{acc.label}</option>)}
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
                    onChange={(e) => void update({ avatarConfig: { ...settings.avatarConfig, freckles: e.target.checked } })}
                  />
                  Freckles
                </label>
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={settings.avatarConfig.mole}
                    onChange={(e) => void update({ avatarConfig: { ...settings.avatarConfig, mole: e.target.checked } })}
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

        <SettingRow
          title={t('ui.petDisplay')}
          description={t('ui.petDisplayDescription')}
        >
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
        </SettingRow>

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

        <SettingRow
          title={t('ui.stickerPack')}
          description={t('ui.stickerDescription')}
          style={{ marginTop: 12 }}
        >
          <select
            className="text-input"
            style={{ width: 'auto' }}
            value={settings.stickerPack}
            onChange={(e) => void update({ stickerPack: e.target.value as StickerPack })}
          >
            {STICKER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
        </SettingRow>

        <SettingRow
          title="Sticker position"
          description="Choose where the reaction sticker appears around your pet."
          style={{ marginTop: 12 }}
        >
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
        </SettingRow>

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

        <SettingRow
          title="Cozy accessories"
          description="Equip tiny local SVG accessories on every pet."
          style={{ marginTop: 12 }}
        >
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
        </SettingRow>

        <SettingRow
          title="Accessory colors"
          description="Set a local hex tint for each SVG accessory."
          style={{ marginTop: 12, alignItems: 'flex-start' }}
        >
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
        </SettingRow>

        <SettingRow
          title="Seasonal mood"
          description="Add a cozy visual mood; no online assets or tracking."
          style={{ marginTop: 12 }}
        >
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
        </SettingRow>

        <SettingRow
          title={t('ui.petSize', { scale: settings.petScale.toFixed(1) })}
          description={t('ui.scaleDescription')}
        >
          <input
            type="range"
            min="0.7"
            max="1.6"
            step="0.1"
            value={settings.petScale}
            onChange={(e) => void update({ petScale: parseFloat(e.target.value) })}
          />
        </SettingRow>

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
          <ToggleSwitch
            checked={settings.petPositionLocked}
            onChange={(checked) => void update({ petPositionLocked: checked })}
          />
        </div>

        <SettingRow
          title={t('ui.ghostMode')}
          description={t('ui.ghostModeDescription')}
        >
          <ToggleSwitch
            checked={settings.petGhostMode}
            onChange={(checked) => void update({ petGhostMode: checked })}
          />
        </SettingRow>

        <div className="row">
          <strong>{t('ui.snapToEdge')}</strong>
          <ToggleSwitch
            checked={settings.petSnapToEdge}
            onChange={(checked) => void update({ petSnapToEdge: checked })}
          />
        </div>

        <SettingRow
          title={t('ui.hideOnFullscreen')}
          description={t('ui.hideOnFullscreenDescription')}
        >
          <ToggleSwitch
            checked={settings.hideOnFullscreen}
            onChange={(checked) => void update({ hideOnFullscreen: checked })}
          />
        </SettingRow>

        <SettingRow
          title={t('ui.idleRoaming')}
          description={t('ui.idleRoamingDescription')}
        >
          <ToggleSwitch
            checked={settings.idleRoamingEnabled}
            onChange={(checked) => void update({ idleRoamingEnabled: checked })}
          />
        </SettingRow>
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

        <SettingRow
          title={t('ui.muteSpeech')}
          description={t('ui.muteDescription')}
        >
          <ToggleSwitch
            checked={settings.muted}
            onChange={(checked) => void update({ muted: checked })}
          />
        </SettingRow>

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

        <SettingRow
          title="Speech bubble high contrast"
          description="Boost bubble background, border, and text weight for readability."
        >
          <ToggleSwitch
            ariaLabel="Speech bubble high contrast"
            checked={settings.speechBubbleHighContrast}
            onChange={(checked) => void update({ speechBubbleHighContrast: checked })}
          />
        </SettingRow>

        <SettingRow
          title="Music-bop reaction"
          description="Let your pet bop while local Windows media playback is active. Off by default."
        >
          <ToggleSwitch
            checked={settings.musicBopEnabled}
            onChange={(checked) => void update({ musicBopEnabled: checked })}
          />
        </SettingRow>

        <SettingRow
          title={t('ui.hideUntilReminder')}
          description={t('ui.hideReminderDescription')}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="pill-btn small"
              onClick={() => void window.deskSprout.pet.triggerWalkPreview()}
            >
              {t('ui.previewWalkIn')}
            </button>
            <ToggleSwitch
              checked={settings.hideUntilReminder}
              onChange={(checked) => void update({ hideUntilReminder: checked })}
            />
          </div>
        </SettingRow>
      </SettingsCard>
    </>
  );
};
