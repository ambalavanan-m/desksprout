import React from 'react';
import { COMMUNITY_LINKS, Contributor, ResourceDiagnostics } from '../../../shared/types';
import { SettingsCard, SettingRow } from '../components/SettingsPrimitives';
import { formatBytes } from '../utils';

export interface AboutTabProps {
  active: boolean;
  contributors: Contributor[];
  resourceDiagnostics: ResourceDiagnostics | null;
  resourceDiagnosticsError: boolean;
  locale: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const AboutTab: React.FC<AboutTabProps> = ({
  active,
  contributors,
  resourceDiagnostics,
  resourceDiagnosticsError,
  locale,
  t,
}) => (
  <SettingsCard id="settings-about" hidden={!active}>
    <h2>{t('ui.aboutContributors')}</h2>
    <div className="resource-diagnostics">
      <h3>{t('ui.resourceDiagnostics')}</h3>
      {resourceDiagnosticsError ? (
        <p className="muted">{t('ui.diagnosticsUnavailable')}</p>
      ) : resourceDiagnostics ? (
        <div className="diagnostics-grid">
          <div>
            <span className="muted">{t('ui.activePollingInterval')}</span>
            <strong>{Math.round(resourceDiagnostics.activePollingIntervalMs / 1000)} s</strong>
          </div>
          <div>
            <span className="muted">{t('ui.databaseSize')}</span>
            <strong>{formatBytes(resourceDiagnostics.databaseSizeBytes)}</strong>
          </div>
          <div>
            <span className="muted">{t('ui.fileSearchCache')}</span>
            <strong>{resourceDiagnostics.fileSearchCacheEntries.toLocaleString(locale)}</strong>
          </div>
          <div>
            <span className="muted">{t('ui.appMemory')}</span>
            <strong>{formatBytes(resourceDiagnostics.appMemoryBytes)}</strong>
          </div>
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
    <SettingRow
      title={t('ui.communityDiscord')}
      description={<span className="link-url">{COMMUNITY_LINKS.discord}</span>}
    >
      <button
        type="button"
        className="pill-btn"
        onClick={() => void window.deskSprout.links.openExternal('discord')}
      >
        {t('ui.joinDiscord')}
      </button>
    </SettingRow>
  </SettingsCard>
);
