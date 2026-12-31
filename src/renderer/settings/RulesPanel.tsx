import React, { useMemo, useState } from 'react';
import {
  ANIMATION_STATES,
  AnimationState,
  RULE_CATEGORIES,
  RULE_TRIGGERS,
  ReactionRule,
  RuleCategory,
  RuleTrigger,
} from '../../shared/types';
import { useTranslation } from '../shared/useTranslation';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DiffSummary {
  added: ReactionRule[];
  modified: ReactionRule[];
  removed: ReactionRule[];
  unchanged: ReactionRule[];
}

function computeRulesDiff(current: ReactionRule[], incoming: ReactionRule[]): DiffSummary {
  const currentById = new Map(current.map((r) => [r.id, r]));
  const incomingById = new Map(incoming.map((r) => [r.id, r]));

  const added: ReactionRule[] = [];
  const modified: ReactionRule[] = [];
  const unchanged: ReactionRule[] = [];
  const removed: ReactionRule[] = [];

  for (const rule of incoming) {
    const existing = currentById.get(rule.id);
    if (!existing) {
      added.push(rule);
    } else if (JSON.stringify(existing) !== JSON.stringify(rule)) {
      modified.push(rule);
    } else {
      unchanged.push(rule);
    }
  }

  for (const rule of current) {
    if (!incomingById.has(rule.id)) {
      removed.push(rule);
    }
  }

  return { added, modified, removed, unchanged };
}

function formatSayPreview(rule: ReactionRule): string {
  if (rule.then.sayKey) return rule.then.sayKey;
  if (Array.isArray(rule.then.say)) return rule.then.say.join(' | ');
  return rule.then.say ?? '';
}

interface RulesPanelProps {
  rules: ReactionRule[];
  onSaveRules: (next: ReactionRule[]) => Promise<{ ok: boolean; errors?: string[]; rules?: ReactionRule[] }>;
}

export const RulesPanel: React.FC<RulesPanelProps> = ({ rules, onSaveRules }) => {
  const { t } = useTranslation();
  const [ruleId, setRuleId] = useState('');
  const [ruleCategory, setRuleCategory] = useState<RuleCategory>('coding');
  const [ruleTrigger, setRuleTrigger] = useState<RuleTrigger>('duration');
  const [ruleMinutes, setRuleMinutes] = useState(25);
  const [ruleAnimation, setRuleAnimation] = useState<AnimationState>('wave');
  const [ruleCooldown, setRuleCooldown] = useState(30);
  const [rulePriority, setRulePriority] = useState(0);
  const [ruleDuringFocus, setRuleDuringFocus] = useState(true);
  const [ruleDays, setRuleDays] = useState<number[]>([]);
  const [ruleHoursStart, setRuleHoursStart] = useState('');
  const [ruleHoursEnd, setRuleHoursEnd] = useState('');
  const [ruleSay, setRuleSay] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [pendingImport, setPendingImport] = useState<ReactionRule[] | null>(null);

  const importDiff = useMemo(
    () => (pendingImport ? computeRulesDiff(rules, pendingImport) : null),
    [rules, pendingImport]
  );

  const toggleDay = (day: number) => {
    setRuleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = ruleId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const messages = ruleSay
      .split(/\r?\n|\|/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (!id || messages.length === 0) {
      setStatus('Provide a rule ID and at least one message.');
      return;
    }

    const hasHours = Boolean(ruleHoursStart.trim() && ruleHoursEnd.trim());
    const newRule: ReactionRule = {
      id,
      enabled: true,
      priority: rulePriority,
      when: {
        category: ruleCategory,
        minutes: Math.max(1, ruleMinutes),
        trigger: ruleTrigger,
        ...(ruleDays.length > 0 ? { days: ruleDays } : {}),
        ...(hasHours ? { hours: { start: ruleHoursStart.trim(), end: ruleHoursEnd.trim() } } : {}),
        ...(ruleDuringFocus === false ? { duringFocus: false } : {}),
      },
      then: {
        animation: ruleAnimation,
        say: messages.length === 1 ? messages[0] : messages,
      },
      cooldownMinutes: Math.max(0, ruleCooldown),
    };

    const next = [...rules.filter((r) => r.id !== id), newRule];
    const res = await onSaveRules(next);
    if (!res.ok) {
      setStatus(res.errors?.join('; ') ?? 'Could not save rule.');
      return;
    }
    setRuleId('');
    setRuleSay('');
    setRuleDays([]);
    setRuleHoursStart('');
    setRuleHoursEnd('');
    setStatus(`Saved rule "${id}".`);
  };

  const handleToggleEnabled = async (id: string) => {
    const next = rules.map((r) =>
      r.id === id ? { ...r, enabled: r.enabled === false ? true : false } : r
    );
    const res = await onSaveRules(next);
    setStatus(res.ok ? `Updated rule "${id}".` : res.errors?.join('; ') ?? 'Could not update rule.');
  };

  const handleToggleDuringFocus = async (id: string) => {
    const next = rules.map((r) =>
      r.id === id
        ? {
            ...r,
            when: {
              ...r.when,
              duringFocus: r.when.duringFocus === false ? true : false,
            },
          }
        : r
    );
    await onSaveRules(next);
  };

  const handleDeleteRule = async (id: string) => {
    const res = await onSaveRules(rules.filter((r) => r.id !== id));
    setStatus(res.ok ? `Removed rule "${id}".` : 'Could not remove rule.');
  };

  const handleTestRule = async (rule: ReactionRule) => {
    const ok = await window.deskSprout.rules.preview(rule);
    setStatus(ok ? `Previewing "${rule.id}" (cooldown unchanged).` : `Could not preview "${rule.id}".`);
  };

  const handleExport = async () => {
    const res = await window.deskSprout.rules.exportJson();
    if (res.ok && res.path) {
      setStatus(`Exported rules to ${res.path}.`);
    } else if (res.error) {
      setStatus(res.error);
    }
  };

  const handleImport = async () => {
    setImportErrors([]);
    setPendingImport(null);
    const res = await window.deskSprout.rules.importJson();
    if (res.canceled) return;
    if (!res.ok || !res.rules) {
      setImportErrors(res.errors ?? ['Invalid rules JSON file.']);
      return;
    }
    setPendingImport(res.rules);
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    const res = await onSaveRules(pendingImport);
    if (!res.ok) {
      setImportErrors(res.errors ?? ['Failed to save imported rules.']);
      return;
    }
    setPendingImport(null);
    setImportErrors([]);
    setStatus(`Imported ${res.rules?.length ?? pendingImport.length} rules.`);
  };

  return (
    <div className="rules-panel">
      <div className="card-head-row">
        <h2>Custom Reaction Rules</h2>
        <div className="rules-io-actions">
          <button type="button" className="pill-btn small" onClick={() => void handleImport()}>
            Import JSON
          </button>
          <button type="button" className="pill-btn small" onClick={() => void handleExport()}>
            Export JSON
          </button>
        </div>
      </div>
      <p className="muted section-desc">{t('ui.rulesDescription')}</p>

      {importErrors.length > 0 && (
        <div className="hotkey-alert" role="alert">
          <strong>Import validation failed:</strong>
          <ul className="rules-error-list">
            {importErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {pendingImport && importDiff && (
        <div className="rules-diff-card">
          <strong>Preview Rules Import Diff</strong>
          <p className="muted">
            +{importDiff.added.length} added &bull; ~{importDiff.modified.length} modified &bull; -{importDiff.removed.length} removed &bull; {importDiff.unchanged.length} unchanged
          </p>
          <div className="rules-diff-list">
            {importDiff.added.map((r) => (
              <div key={`add-${r.id}`} className="diff-row is-added">+ {r.id}</div>
            ))}
            {importDiff.modified.map((r) => (
              <div key={`mod-${r.id}`} className="diff-row is-modified">~ {r.id}</div>
            ))}
            {importDiff.removed.map((r) => (
              <div key={`rem-${r.id}`} className="diff-row is-removed">- {r.id}</div>
            ))}
          </div>
          <div className="rules-io-actions" style={{ marginTop: 8 }}>
            <button type="button" className="pill-btn small active" onClick={() => void handleConfirmImport()}>
              Save Imported Rules
            </button>
            <button type="button" className="pill-btn small" onClick={() => setPendingImport(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <form className="rule-form-enhanced" onSubmit={(e) => void handleAddRule(e)}>
        <div className="rule-form-grid">
          <input
            type="text"
            className="text-input"
            placeholder={t('ui.ruleIdPlaceholder')}
            value={ruleId}
            onChange={(e) => setRuleId(e.target.value)}
          />
          <select
            className="text-input"
            value={ruleCategory}
            onChange={(e) => setRuleCategory(e.target.value as RuleCategory)}
            aria-label="Rule category"
          >
            {RULE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            className="text-input"
            value={ruleTrigger}
            onChange={(e) => setRuleTrigger(e.target.value as RuleTrigger)}
            aria-label="Rule trigger"
          >
            {RULE_TRIGGERS.map((tr) => (
              <option key={tr} value={tr}>{tr}</option>
            ))}
          </select>
          <input
            type="number"
            className="number-input"
            min={1}
            max={240}
            value={ruleMinutes}
            onChange={(e) => setRuleMinutes(Number(e.target.value))}
            title={t('ui.minutes')}
            aria-label="Minutes"
          />
          <select
            className="text-input"
            value={ruleAnimation}
            onChange={(e) => setRuleAnimation(e.target.value as AnimationState)}
            aria-label="Animation"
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
            title={t('ui.cooldownMinutes')}
            aria-label="Cooldown minutes"
          />
          <input
            type="number"
            className="number-input"
            min={-100}
            max={100}
            value={rulePriority}
            onChange={(e) => setRulePriority(Number(e.target.value))}
            title="Priority (higher runs first)"
            aria-label="Priority"
          />
        </div>

        <div className="rule-schedule-row">
          <div className="day-pills">
            {DAY_LABELS.map((label, dayIdx) => (
              <button
                key={label}
                type="button"
                className={`pill-btn small ${ruleDays.includes(dayIdx) ? 'active' : ''}`}
                onClick={() => toggleDay(dayIdx)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="hours-window">
            <input
              type="time"
              className="text-input time-input"
              value={ruleHoursStart}
              onChange={(e) => setRuleHoursStart(e.target.value)}
              aria-label="Start hour"
            />
            <span className="muted">&ndash;</span>
            <input
              type="time"
              className="text-input time-input"
              value={ruleHoursEnd}
              onChange={(e) => setRuleHoursEnd(e.target.value)}
              aria-label="End hour"
            />
          </div>
          <label className="focus-aware-check">
            <input
              type="checkbox"
              checked={ruleDuringFocus}
              onChange={(e) => setRuleDuringFocus(e.target.checked)}
            />
            Allow during focus
          </label>
        </div>

        <div className="rule-say-row">
          <input
            type="text"
            className="text-input"
            placeholder='Message (separate rotating messages with "|")'
            value={ruleSay}
            onChange={(e) => setRuleSay(e.target.value)}
          />
          <button type="submit" className="pill-btn small active">{t('ui.addRule')}</button>
        </div>
      </form>

      {status && <p className="muted" style={{ marginTop: 8 }}>{status}</p>}

      <div className="rules-list">
        {rules.map((r) => {
          const isEnabled = r.enabled !== false;
          const trigger = r.when.trigger ?? (r.when.onChange ? 'category-change' : 'duration');
          const daysLabel = r.when.days?.map((d) => DAY_LABELS[d]).join(', ');
          const hoursLabel = r.when.hours ? `${r.when.hours.start}–${r.when.hours.end}` : null;
          return (
            <div key={r.id} className={`rule-card-item ${!isEnabled ? 'is-disabled' : ''}`}>
              <div className="rule-card-main">
                <div className="rule-card-title">
                  <label className="rule-enable-toggle">
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() => void handleToggleEnabled(r.id)}
                      aria-label={`Enable ${r.id}`}
                    />
                    <strong>{r.id}</strong>
                  </label>
                  <span className="count-pill">{r.when.category}</span>
                  <span className="count-pill">{trigger}</span>
                  <span className="count-pill">{r.when.minutes}m</span>
                  <span className="count-pill">P{r.priority ?? 0}</span>
                  {r.when.duringFocus === false && <span className="count-pill quiet-pill">Quiet in Focus</span>}
                  {(daysLabel || hoursLabel) && (
                    <span className="count-pill">
                      {[daysLabel, hoursLabel].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>
                <p className="muted rule-card-say">
                  {r.then.animation} &rarr; &ldquo;{formatSayPreview(r)}&rdquo; (cooldown {r.cooldownMinutes}m)
                </p>
              </div>
              <div className="rule-card-actions">
                <button
                  type="button"
                  className="pill-btn small"
                  onClick={() => void handleToggleDuringFocus(r.id)}
                  title="Toggle whether this rule runs during Pomodoro focus"
                >
                  {r.when.duringFocus === false ? 'Muted in Focus' : 'Focus OK'}
                </button>
                <button
                  type="button"
                  className="pill-btn small"
                  onClick={() => void handleTestRule(r)}
                >
                  Test Rule
                </button>
                <button
                  type="button"
                  className="pill-btn small"
                  aria-label={t('ui.removeRule', { id: r.id })}
                  onClick={() => void handleDeleteRule(r.id)}
                >
                  &times;
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
