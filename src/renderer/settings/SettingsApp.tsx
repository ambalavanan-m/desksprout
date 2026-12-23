import React, { useEffect, useState } from 'react';
import { AppSettings, COMMUNITY_LINKS } from '../../shared/types';

export const SettingsApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    window.deskSprout.settings.get().then(setSettings);
  }, []);

  const update = async (patch: Partial<AppSettings>) => {
    const next = await window.deskSprout.settings.update(patch);
    setSettings(next);
  };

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
          <p className="subtitle">100% offline desktop pet &bull; Phase 1</p>
        </div>
        <span className="privacy-badge">Local Only</span>
      </header>

      <section className="card">
        <h2>Privacy &amp; Tracking</h2>
        <div className="row">
          <div>
            <strong>Opt-in tracking</strong>
            <p className="muted">Reads active process name &amp; idle time only. Never captures titles or keystrokes.</p>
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
            <p className="muted">Temporarily sleep your sprout (also available in the system tray).</p>
          </div>
          <button
            type="button"
            className={`pill-btn ${settings.trackingPaused ? 'active' : ''}`}
            onClick={() => update({ trackingPaused: !settings.trackingPaused })}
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
        <h2>Community</h2>
        <div className="row">
          <div>
            <strong>Discord</strong>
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
        Full exclusions, break reminders, and local activity summaries arrive in Phase 4.
      </p>
    </div>
  );
};
