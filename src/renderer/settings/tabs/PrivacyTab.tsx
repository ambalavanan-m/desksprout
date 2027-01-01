import React from 'react';
import { AppSettings } from '../../../shared/types';
import { SettingsCard, SettingRow, ToggleSwitch } from '../components/SettingsPrimitives';

export interface PrivacyTabProps {
  active: boolean;
  settings: AppSettings;
  defaultExclusions: string[];
  newApp: string;
  setNewApp: (val: string) => void;
  handleAddExclusion: (e: React.FormEvent) => Promise<void>;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const PrivacyTab: React.FC<PrivacyTabProps> = ({
  active,
  settings,
  defaultExclusions,
  newApp,
  setNewApp,
  handleAddExclusion,
  update,
  t,
}) => (
  <>
    <SettingsCard id="settings-privacy" hidden={!active}>
      <h2>{t('ui.privacyTracking')}</h2>
      <SettingRow
        title={t('ui.trackingConsent')}
        description={t('ui.localOnlyTracking')}
      >
        <ToggleSwitch
          checked={settings.trackingConsent}
          onChange={(checked) =>
            void update({
              trackingConsent: checked,
              consentPromptDismissed: true,
              trackingPaused: !checked ? true : settings.trackingPaused,
            })
          }
        />
      </SettingRow>
      <SettingRow
        title={t('ui.pauseReactions')}
        description={t('ui.pauseDescription')}
      >
        <button
          type="button"
          className={`pill-btn ${settings.trackingPaused ? 'active' : ''}`}
          onClick={() => void window.deskSprout.tracking.togglePause()}
        >
          {settings.trackingPaused ? t('ui.resume') : t('ui.pause')}
        </button>
      </SettingRow>
      <SettingRow
        title={t('ui.adaptivePolling')}
        description={t('ui.adaptivePollingDescription')}
      >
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
      </SettingRow>
    </SettingsCard>

    <SettingsCard id="settings-exclusions" hidden={!active}>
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
    </SettingsCard>
  </>
);
