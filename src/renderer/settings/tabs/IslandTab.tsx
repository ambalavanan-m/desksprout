import React from 'react';
import { AppSettings, DisplayOption, IslandPosition } from '../../../shared/types';
import { SettingsCard, SettingRow, ToggleSwitch } from '../components/SettingsPrimitives';

const ISLAND_POS_OPTIONS: Array<{ id: IslandPosition; labelKey: string }> = [
  { id: 'top-left', labelKey: 'ui.islandTopLeft' },
  { id: 'top-center', labelKey: 'ui.islandTopCenter' },
  { id: 'top-right', labelKey: 'ui.islandTopRight' },
];

export interface IslandTabProps {
  active: boolean;
  settings: AppSettings;
  displays: DisplayOption[];
  defaultFolders: string[];
  fileExtensionDraft: string;
  setFileExtensionDraft: (val: string) => void;
  fileExcludeGlobDraft: string;
  setFileExcludeGlobDraft: (val: string) => void;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const IslandTab: React.FC<IslandTabProps> = ({
  active,
  settings,
  displays,
  defaultFolders,
  fileExtensionDraft,
  setFileExtensionDraft,
  fileExcludeGlobDraft,
  setFileExcludeGlobDraft,
  update,
  t,
}) => (
  <SettingsCard id="settings-island" hidden={!active}>
    <h2>{t('ui.floatingIsland')}</h2>
    <SettingRow
      title="Show top quick-access island"
      description={t('ui.islandDescription')}
    >
      <ToggleSwitch
        checked={settings.islandEnabled}
        onChange={(checked) => void update({ islandEnabled: checked })}
      />
    </SettingRow>

    <SettingRow
      title="Island position"
      description={t('ui.islandPositionDescription')}
    >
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
    </SettingRow>

    <SettingRow
      title={t('ui.islandDisplay')}
      description={t('ui.islandDisplayDescription')}
    >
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
    </SettingRow>

    <SettingRow
      title={`Auto-minimize delay (${(settings.islandAutoMinimizeMs / 1000).toFixed(1)}s)`}
      description={t('ui.autoMinimizeDescription')}
    >
      <input
        type="range"
        min="500"
        max="5000"
        step="250"
        value={settings.islandAutoMinimizeMs}
        onChange={(e) => void update({ islandAutoMinimizeMs: Number(e.target.value) })}
      />
    </SettingRow>

    <SettingRow
      title={t('ui.islandPinned')}
      description={t('ui.islandPinnedDescription')}
    >
      <ToggleSwitch
        checked={settings.islandPinnedExpanded}
        onChange={(checked) => void update({ islandPinnedExpanded: checked })}
      />
    </SettingRow>

    <SettingRow
      title={t('ui.hoverExpandDelay', { seconds: (settings.islandHoverExpandMs / 1000).toFixed(1) })}
      description={t('ui.hoverExpandDescription')}
    >
      <input
        type="range"
        min="0"
        max="2000"
        step="100"
        value={settings.islandHoverExpandMs}
        onChange={(e) => void update({ islandHoverExpandMs: Number(e.target.value) })}
      />
    </SettingRow>

    <SettingRow
      title={t('ui.islandCompactMode')}
      description={t('ui.islandCompactModeDescription')}
    >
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
    </SettingRow>

    <SettingRow
      title={t('ui.pomodoroDurations')}
      description={t('ui.pomodoroDescription')}
    >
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
    </SettingRow>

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

    <SettingRow
      title={t('ui.autoStartNextPhase')}
      description={t('ui.autoStartNextPhaseDescription')}
    >
      <input
        type="checkbox"
        checked={settings.autoStartNextPhase}
        onChange={(e) => void update({ autoStartNextPhase: e.target.checked })}
        aria-label={t('ui.autoStartNextPhase')}
      />
    </SettingRow>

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

    <SettingRow
      title={t('ui.fileSearchDepth', { depth: settings.fileSearchMaxDepth })}
      description={t('ui.fileSearchDepthDescription')}
    >
      <input
        type="range"
        min="1"
        max="10"
        step="1"
        value={settings.fileSearchMaxDepth}
        onChange={(e) => void update({ fileSearchMaxDepth: Number(e.target.value) })}
      />
    </SettingRow>
  </SettingsCard>
);
