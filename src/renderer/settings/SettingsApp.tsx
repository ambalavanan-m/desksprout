import React, { useEffect, useMemo, useState } from 'react';
import { AppSettings, COMMUNITY_LINKS, Contributor, DailySummaryEntry } from '../../shared/types';

function formatDuration(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  if (mins < 60) {
    return `${mins}m`;
  }
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

function formatDayLabel(day: string): string {
  const parts = day.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return day;
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function normalizeExclusionInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .split(/[\\/]/)
    .pop()!
    .replace(/\.exe$/i, '');
}

export const SettingsApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [defaultExclusions, setDefaultExclusions] = useState<string[]>([]);
  const [summaries, setSummaries] = useState<DailySummaryEntry[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [newApp, setNewApp] = useState('');

  useEffect(() => {
    void Promise.all([
      window.deskSprout.settings.get(),
      window.deskSprout.exclusions.getDefaults(),
      window.deskSprout.summary.getRecent(7),
      window.deskSprout.contributors.get(),
    ]).then(([s, defaults, recent, contribs]) => {
      setSettings(s);
      setDefaultExclusions(defaults);
      setSummaries(recent);
      setContributors(contribs);
    });

    const unsubscribe = window.deskSprout.settings.onChanged((next) => {
      setSettings(next);
    });
    return unsubscribe;
  }, []);

  const update = async (patch: Partial<AppSettings>) => {
    const next = await window.deskSprout.settings.update(patch);
    setSettings(next);
  };

  const handleTogglePause = async () => {
    await window.deskSprout.tracking.togglePause();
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

  const handleRemoveExclusion = async (appName: string) => {
    if (!settings) return;
    await update({ excludedApps: settings.excludedApps.filter((item) => item !== appName) });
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
    <div className="settings-shell">
      <header className="settings-header">
        <div>
          <h1>DeskSprout</h1>
          <p className="subtitle">100% offline desktop pet &bull; v0.1.0</p>
        </div>
        <span className="privacy-badge">Local Only</span>
      </header>

      <section className="card">
        <h2>Privacy &amp; Tracking</h2>
        <div className="row">
          <div>
            <strong>Opt-in tracking</strong>
            <p className="muted">
              Reads active process name &amp; idle time only. Never captures window titles or keystrokes.
            </p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.trackingConsent}
              onChange={(e) =>
                update({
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
            <p className="muted">Temporarily sleep your sprout (synced with the system tray).</p>
          </div>
          <button
            type="button"
            className={`pill-btn ${settings.trackingPaused ? 'active' : ''}`}
            onClick={handleTogglePause}
          >
            {settings.trackingPaused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Appearance</h2>
        <div className="row">
          <div>
            <strong>Pet size ({settings.petScale.toFixed(1)}x)</strong>
            <p className="muted">Scale your sprout from 0.7x to 1.6x.</p>
          </div>
          <input
            type="range"
            min="0.7"
            max="1.6"
            step="0.1"
            value={settings.petScale}
            onChange={(e) => update({ petScale: parseFloat(e.target.value) })}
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
              onChange={(e) => update({ muted: e.target.checked })}
            />
            <span className="slider" />
          </label>
        </div>
      </section>

      <section className="card">
        <h2>Session &amp; Break Reminders</h2>
        <div className="row">
          <div>
            <strong>Long session stretch ({settings.longSessionMinutes} min)</strong>
            <p className="muted">Remind you to stretch after continuous active work.</p>
          </div>
          <input
            type="number"
            className="number-input"
            min={10}
            max={240}
            value={settings.longSessionMinutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) void update({ longSessionMinutes: val });
            }}
          />
        </div>

        <div className="row">
          <div>
            <strong>Idle yawn reminder ({settings.breakReminderMinutes} min)</strong>
            <p className="muted">Yawn after resting idle for this many minutes.</p>
          </div>
          <input
            type="number"
            className="number-input"
            min={1}
            max={120}
            value={settings.breakReminderMinutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) void update({ breakReminderMinutes: val });
            }}
          />
        </div>

        <div className="row">
          <div>
            <strong>Idle threshold ({settings.idleThresholdSeconds} s)</strong>
            <p className="muted">Seconds without input before counting as idle.</p>
          </div>
          <input
            type="number"
            className="number-input"
            min={30}
            max={3600}
            step={15}
            value={settings.idleThresholdSeconds}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) void update({ idleThresholdSeconds: val });
            }}
          />
        </div>
      </section>

      <section className="card">
        <h2>Excluded Apps</h2>
        <p className="muted section-desc">
          Process names excluded from observation (case-insensitive, <code>.exe</code> optional).
          Protected defaults cover password managers and finance tools.
        </p>

        <form className="inline-form" onSubmit={handleAddExclusion}>
          <input
            type="text"
            className="text-input"
            placeholder="Add app name (e.g. mybankapp)"
            value={newApp}
            onChange={(e) => setNewApp(e.target.value)}
            maxLength={100}
          />
          <button type="submit" className="pill-btn">
            Add
          </button>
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
                    aria-label={`Remove ${appName}`}
                    onClick={() => handleRemoveExclusion(appName)}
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
              <span key={appName} className="chip protected">
                {appName}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head-row">
          <h2>Local Activity Summary (Last 7 Days)</h2>
          <button type="button" className="pill-btn small" onClick={refreshSummary}>
            Refresh
          </button>
        </div>
        <p className="muted section-desc">
          Aggregated daily category totals stored locally in SQLite &mdash; never process names or titles.
        </p>

        <div className="summary-legend">
          <span><i className="dot coding" /> Coding</span>
          <span><i className="dot general" /> General</span>
          <span><i className="dot idle" /> Idle</span>
        </div>

        <div className="summary-list">
          {summaries.map((row) => {
            const total = row.coding + row.general + row.idle;
            const codingPct = (row.coding / maxTotalSeconds) * 100;
            const generalPct = (row.general / maxTotalSeconds) * 100;
            const idlePct = (row.idle / maxTotalSeconds) * 100;
            return (
              <div key={row.day} className="summary-row">
                <span className="summary-day">{formatDayLabel(row.day)}</span>
                <div className="bar-track" aria-label={`Activity for ${row.day}`}>
                  {codingPct > 0 && <div className="bar-seg coding" style={{ width: `${codingPct}%` }} />}
                  {generalPct > 0 && <div className="bar-seg general" style={{ width: `${generalPct}%` }} />}
                  {idlePct > 0 && <div className="bar-seg idle" style={{ width: `${idlePct}%` }} />}
                </div>
                <span className="summary-total">{formatDuration(total)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card">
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
            <p className="muted">
              Optional link (opens in your browser only if clicked):{' '}
              <span className="link-url">{COMMUNITY_LINKS.discord}</span>
            </p>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => window.deskSprout.links.openExternal('discord')}
          >
            Join Discord
          </button>
        </div>
      </section>

      <p className="footer-note">
        DeskSprout &bull; MIT License &bull; All data stays on your device.
      </p>
    </div>
  );
};
