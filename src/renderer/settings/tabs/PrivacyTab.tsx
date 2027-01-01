import React, { useMemo, useState } from 'react';
import {
  AppSettings,
  ExclusionGroupId,
  ExclusionPresetGroup,
  PrivacyLiveState,
  PrivacySelfAudit,
} from '../../../shared/types';
import { SettingsCard, SettingRow, ToggleSwitch } from '../components/SettingsPrimitives';
import { formatBytes, normalizeExclusionInput } from '../utils';

export const PRIVACY_STATUS_META: Record<PrivacyLiveState, { label: string; tone: string }> = {
  off: { label: 'Tracking Off', tone: 'is-off' },
  paused: { label: 'Paused', tone: 'is-paused' },
  excluded: { label: 'Excluded App Active', tone: 'is-excluded' },
  active: { label: 'Active — Process Name Only', tone: 'is-active' },
};

export interface PrivacyTabProps {
  active: boolean;
  settings: AppSettings;
  privacyStatus: PrivacyLiveState;
  exclusionPresets: ExclusionPresetGroup[];
  privacyAudit: PrivacySelfAudit | null;
  onRefreshAudit: () => Promise<void>;
  newApp: string;
  setNewApp: (val: string) => void;
  handleAddExclusion: (e: React.FormEvent) => Promise<void>;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const PrivacyTab: React.FC<PrivacyTabProps> = ({
  active,
  settings,
  privacyStatus,
  exclusionPresets,
  privacyAudit,
  onRefreshAudit,
  newApp,
  setNewApp,
  handleAddExclusion,
  update,
  t,
}) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [runningApps, setRunningApps] = useState<string[]>([]);
  const [pickerQuery, setPickerQuery] = useState('');

  const statusMeta = PRIVACY_STATUS_META[privacyStatus];

  const openPicker = async () => {
    setPickerOpen(true);
    setPickerLoading(true);
    setPickerQuery('');
    try {
      const names = await window.deskSprout.privacy.listRunningApps();
      setRunningApps(names);
    } catch {
      setRunningApps([]);
    } finally {
      setPickerLoading(false);
    }
  };

  const filteredRunningApps = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return runningApps;
    return runningApps.filter((name) => name.includes(q));
  }, [runningApps, pickerQuery]);

  const activePresetApps = useMemo(() => {
    const set = new Set<string>();
    for (const group of exclusionPresets) {
      if (settings.enabledExclusionGroups.includes(group.id)) {
        for (const app of group.apps) set.add(normalizeExclusionInput(app));
      }
    }
    return set;
  }, [exclusionPresets, settings.enabledExclusionGroups]);

  const toggleGroup = (id: ExclusionGroupId, enabled: boolean) => {
    const next = enabled
      ? Array.from(new Set([...settings.enabledExclusionGroups, id]))
      : settings.enabledExclusionGroups.filter((g) => g !== id);
    void update({ enabledExclusionGroups: next });
  };

  const excludeFromPicker = async (appName: string) => {
    const normalized = normalizeExclusionInput(appName);
    if (!normalized || settings.excludedApps.includes(normalized)) return;
    await update({ excludedApps: [...settings.excludedApps, normalized] });
  };

  return (
    <>
      <SettingsCard id="settings-privacy" hidden={!active}>
        <div className="card-head-row">
          <h2>{t('ui.privacyTracking')}</h2>
          <span className={`privacy-status-pill ${statusMeta.tone}`} role="status" aria-live="polite">
            <span className="privacy-status-dot" aria-hidden="true" />
            {statusMeta.label}
          </span>
        </div>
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
        <div className="card-head-row">
          <h2>{t('ui.excludedApps')}</h2>
          <button type="button" className="pill-btn small" onClick={() => void openPicker()}>
            Pick Running App
          </button>
        </div>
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
          <span className="group-label">Exclusion Presets</span>
          <div className="preset-groups">
            {exclusionPresets.map((group) => {
              const enabled = settings.enabledExclusionGroups.includes(group.id);
              const expanded = Boolean(expandedGroups[group.id]);
              return (
                <div key={group.id} className={`preset-group-card ${enabled ? 'is-enabled' : ''}`}>
                  <div className="preset-group-head">
                    <button
                      type="button"
                      className="preset-expand-btn"
                      aria-expanded={expanded}
                      onClick={() =>
                        setExpandedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                      }
                    >
                      <span className="preset-caret" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
                      <div>
                        <strong>{group.label}</strong>
                        <p className="muted">{group.description}</p>
                      </div>
                    </button>
                    <div className="preset-group-actions">
                      <span className="muted preset-count">{group.apps.length}</span>
                      <ToggleSwitch
                        ariaLabel={`Exclude ${group.label}`}
                        checked={enabled}
                        onChange={(checked) => toggleGroup(group.id, checked)}
                      />
                    </div>
                  </div>
                  {expanded && (
                    <div className="chips preset-group-chips">
                      {group.apps.map((appName) => (
                        <span key={appName} className={`chip ${enabled ? 'protected' : ''}`}>
                          {appName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </SettingsCard>

      <SettingsCard id="settings-privacy-audit" hidden={!active}>
        <div className="card-head-row">
          <div>
            <h2>Privacy Self-Audit</h2>
            <p className="muted">Verify exactly what DeskSprout stores locally on this device.</p>
          </div>
          <button type="button" className="pill-btn small" onClick={() => void onRefreshAudit()}>
            Refresh
          </button>
        </div>
        {privacyAudit ? (
          <>
            <div className="audit-summary-row">
              <div className="audit-stat">
                <span className="muted">Total local storage</span>
                <strong>{formatBytes(privacyAudit.totalBytes)}</strong>
              </div>
              <div className="audit-stat">
                <span className="muted">Outbound activity endpoints</span>
                <strong>{privacyAudit.outboundActivityEndpoints}</strong>
              </div>
            </div>
            <div className="audit-file-list">
              {privacyAudit.files.map((file) => (
                <div key={file.path} className="audit-file-row">
                  <div className="audit-file-info">
                    <strong>{file.name}</strong>
                    <code className="audit-path">{file.path}</code>
                  </div>
                  <span className="muted">
                    {file.exists ? formatBytes(file.sizeBytes) : 'Not created yet'}
                  </span>
                </div>
              ))}
            </div>
            <p className="muted" style={{ marginTop: 8 }}>
              {privacyAudit.updateCheckNote}
            </p>
          </>
        ) : (
          <p className="muted">Loading local audit...</p>
        )}
      </SettingsCard>

      {pickerOpen && (
        <div className="modal-backdrop" role="presentation" onClick={() => setPickerOpen(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pick-running-app-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-head-row">
              <div>
                <h3 id="pick-running-app-title" style={{ margin: 0 }}>Pick Running App</h3>
                <p className="muted" style={{ marginTop: 2 }}>
                  Shows active process names only — no window titles read, never saved unless you click Exclude.
                </p>
              </div>
              <button type="button" className="pill-btn small" onClick={() => setPickerOpen(false)}>
                Close
              </button>
            </div>
            <input
              type="search"
              className="text-input"
              placeholder="Filter process names..."
              aria-label="Filter running process names"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              style={{ width: '100%', marginBottom: 10 }}
            />
            {pickerLoading ? (
              <p className="muted">Reading active process names...</p>
            ) : filteredRunningApps.length === 0 ? (
              <p className="muted">No matching running processes found.</p>
            ) : (
              <div className="running-app-list">
                {filteredRunningApps.map((appName) => {
                  const isCustomExcluded = settings.excludedApps.includes(appName);
                  const isPresetExcluded = activePresetApps.has(appName);
                  const excluded = isCustomExcluded || isPresetExcluded;
                  return (
                    <div key={appName} className="running-app-row">
                      <span>{appName}</span>
                      <button
                        type="button"
                        className={`pill-btn small ${excluded ? '' : 'active'}`}
                        disabled={excluded}
                        onClick={() => void excludeFromPicker(appName)}
                      >
                        {isPresetExcluded ? 'Preset' : isCustomExcluded ? 'Excluded' : 'Exclude'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
