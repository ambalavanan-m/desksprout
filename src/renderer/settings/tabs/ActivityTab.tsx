import React from 'react';
import {
  ACTIVITY_CATEGORIES,
  ActivityInsights,
  AppSettings,
  DATA_RETENTION_OPTIONS,
  DataRetentionDays,
  DailySummaryEntry,
  HeatmapDayEntry,
  ReactionRule,
} from '../../../shared/types';
import { CategoriesPanel, CATEGORY_LABELS } from '../CategoriesPanel';
import { SettingsCard, SettingRow } from '../components/SettingsPrimitives';
import { formatDayLabel, formatDuration } from '../utils';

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

export interface ActivityTabProps {
  active: boolean;
  settings: AppSettings;
  locale: string;
  summaries: DailySummaryEntry[];
  setSummaries: (rows: DailySummaryEntry[]) => void;
  summaryDays: 7 | 14 | 30 | 90;
  setSummaryDays: (days: 7 | 14 | 30 | 90) => void;
  heatmapRange: 30 | 90;
  setHeatmapRange: (range: 30 | 90) => void;
  insights: ActivityInsights | null;
  maxTotalSeconds: number;
  dataStatus: string | null;
  setDataStatus: (msg: string | null) => void;
  showResetDialog: boolean;
  setShowResetDialog: (show: boolean) => void;
  keepTodosOnReset: boolean;
  setKeepTodosOnReset: (keep: boolean) => void;
  refreshSummary: () => Promise<boolean>;
  update: (patch: Partial<AppSettings>) => Promise<boolean>;
  setSettings: (next: AppSettings) => void;
  setRules: (rules: ReactionRule[]) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export const ActivityTab: React.FC<ActivityTabProps> = ({
  active,
  settings,
  locale,
  summaries,
  setSummaries,
  summaryDays,
  setSummaryDays,
  heatmapRange,
  setHeatmapRange,
  insights,
  maxTotalSeconds,
  dataStatus,
  setDataStatus,
  showResetDialog,
  setShowResetDialog,
  keepTodosOnReset,
  setKeepTodosOnReset,
  refreshSummary,
  update,
  setSettings,
  setRules,
  t,
}) => {
  const thisWeek = insights?.weeklyComparison.thisWeek ?? { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 };
  const lastWeek = insights?.weeklyComparison.lastWeek ?? { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 };
  const weeklyMetrics = [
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

  return (
    <SettingsCard id="settings-activity" hidden={!active}>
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

      <SettingRow
        title="Full profile backup"
        description="Export or import settings, custom rules, and todos as one validated JSON file."
        style={{ marginTop: 12 }}
      >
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
      </SettingRow>

      <SettingRow
        title="Granular data clearing"
        description="Clear specific local records without affecting everything else. Automatic rolling backups keep the last 3 copies in userData/backups."
      >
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
      </SettingRow>

      <SettingRow
        title="Reset settings to defaults"
        description="Restore default settings and bundled rules. A rolling backup is saved first."
      >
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
      </SettingRow>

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

      <SettingRow
        title={t('ui.dailyFocusGoal')}
        description={t('ui.dailyFocusGoalDescription')}
      >
        <input
          type="number"
          className="number-input"
          min={30}
          max={720}
          value={settings.dailyFocusGoalMinutes}
          onChange={(e) => void update({ dailyFocusGoalMinutes: Number(e.target.value) })}
          aria-label={t('ui.dailyFocusGoal')}
        />
      </SettingRow>

      <SettingRow
        title="Auto-prune old data"
        description="Automatically remove local aggregated summaries older than the selected window on startup and when saved."
      >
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
      </SettingRow>

      <div className="insights-panel">
        <div className="insights-card">
          <div className="insights-card-head">
            <h3>Weekly comparison</h3>
            <span className="muted">This 7d vs prior 7d</span>
          </div>
          <div className="weekly-grid">
            {weeklyMetrics.map((m) => (
              <div key={m.label} className="weekly-metric">
                <div className="weekly-metric-top">
                  <span className="muted">{m.label}</span>
                  <span className={`delta-pill is-${m.delta.tone}`}>{m.delta.text}</span>
                </div>
                <strong className="weekly-metric-val">{m.current}</strong>
                <span className="muted weekly-metric-prev">Prev: {m.previous}</span>
              </div>
            ))}
          </div>
        </div>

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
    </SettingsCard>
  );
};
