import React from 'react';
import { AppSettings, UpdaterState } from '../../../shared/types';
import { HotkeysPanel } from '../HotkeysPanel';
import { SettingsCard, SettingRow, ToggleSwitch } from '../components/SettingsPrimitives';

export interface GeneralTabProps {
  active: boolean;
  settings: AppSettings;
  updater: UpdaterState | null;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  setUpdater: (next: UpdaterState) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const GeneralTab: React.FC<GeneralTabProps> = ({
  active,
  settings,
  updater,
  update,
  setUpdater,
  t,
}) => (
  <>
    <SettingsCard id="settings-general" hidden={!active}>
      <h2>{t('ui.startupHotkeys')}</h2>
      <SettingRow
        title="Launch on Windows startup"
        description={t('ui.startupDescription')}
      >
        <ToggleSwitch
          checked={settings.launchAtStartup}
          onChange={(checked) => void update({ launchAtStartup: checked })}
        />
      </SettingRow>
      <SettingRow
        title="Enable global hotkeys"
        description="Register customizable desktop shortcuts for DeskSprout actions."
      >
        <ToggleSwitch
          checked={settings.hotkeysEnabled}
          onChange={(checked) => void update({ hotkeysEnabled: checked })}
        />
      </SettingRow>
      <SettingRow
        title="Right-click pet context menu"
        description="Show quick actions (Quick Todo, Focus Timer, Switch Pet, Mute, Hide, Settings) when right-clicking the pet."
      >
        <ToggleSwitch
          checked={settings.petContextMenuEnabled}
          onChange={(checked) => void update({ petContextMenuEnabled: checked })}
        />
      </SettingRow>
      <HotkeysPanel
        hotkeysEnabled={settings.hotkeysEnabled}
        hotkeys={settings.hotkeys}
        onUpdateHotkeys={async (next) => {
          await update({ hotkeys: next });
        }}
      />
    </SettingsCard>

    <SettingsCard id="settings-updates" hidden={!active}>
      <h2>{t('ui.updatesTitle')}</h2>
      <SettingRow
        title={t('ui.autoUpdates')}
        description={
          <>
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
          </>
        }
      >
        <ToggleSwitch
          checked={settings.autoUpdateEnabled}
          onChange={(checked) => void update({ autoUpdateEnabled: checked })}
        />
      </SettingRow>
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
    </SettingsCard>
  </>
);
