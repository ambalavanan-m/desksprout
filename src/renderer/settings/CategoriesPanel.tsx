import React, { useCallback, useEffect, useState } from 'react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  CategoryOverrides,
  ReactionCategoryFilters,
  UncategorizedCountEntry,
} from '../../shared/types';

export const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  coding: 'Coding',
  design: 'Design',
  writing: 'Writing',
  communication: 'Communication',
  media: 'Media',
  research: 'Research',
  general: 'General',
  idle: 'Idle',
};

const ASSIGNABLE_CATEGORIES = ACTIVITY_CATEGORIES.filter((c) => c !== 'idle');

interface CategoriesPanelProps {
  reactionCategories: ReactionCategoryFilters;
  onUpdateReactionCategories: (next: ReactionCategoryFilters) => Promise<void>;
}

export const CategoriesPanel: React.FC<CategoriesPanelProps> = ({
  reactionCategories,
  onUpdateReactionCategories,
}) => {
  const [overrides, setOverrides] = useState<CategoryOverrides>({});
  const [quickClassify, setQuickClassify] = useState<UncategorizedCountEntry[]>([]);
  const [processInput, setProcessInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<ActivityCategory>('coding');
  const [draftSelections, setDraftSelections] = useState<Record<string, ActivityCategory>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [loadedOverrides, loadedSuggestions] = await Promise.all([
        window.deskSprout.categories.getOverrides(),
        window.deskSprout.categories.getQuickClassify(15),
      ]);
      setOverrides(loadedOverrides);
      setQuickClassify(loadedSuggestions);
    } catch {
      setStatusMessage('Could not load local category settings.');
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveOverride = async (processName: string, category: ActivityCategory) => {
    const normalized = processName.trim().toLowerCase().split(/[\\/]/).pop()?.replace(/\.exe\.*$/i, '') ?? '';
    if (!normalized) {
      setStatusMessage('Enter a process name such as "figma" or "notion.exe".');
      return;
    }
    const nextOverrides: CategoryOverrides = { ...overrides, [normalized]: category };
    const saved = await window.deskSprout.categories.saveOverrides(nextOverrides);
    setOverrides(saved);
    setProcessInput('');
    setStatusMessage(`Mapped "${normalized}" to ${CATEGORY_LABELS[category]}.`);
    const refreshed = await window.deskSprout.categories.getQuickClassify(15);
    setQuickClassify(refreshed);
  };

  const handleRemoveOverride = async (processName: string) => {
    const nextOverrides: CategoryOverrides = { ...overrides };
    delete nextOverrides[processName];
    const saved = await window.deskSprout.categories.saveOverrides(nextOverrides);
    setOverrides(saved);
    setStatusMessage(`Removed custom mapping for "${processName}".`);
  };

  const handleDismissSuggestion = async (processName: string) => {
    await window.deskSprout.categories.dismissUncategorized(processName);
    setQuickClassify((prev) => prev.filter((item) => item.processName !== processName));
  };

  const overrideEntries = Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="categories-panel">
      <div className="categories-section">
        <div className="categories-section-head">
          <div>
            <strong>Category Reaction Filters</strong>
            <p className="muted">Choose which activity categories can trigger pet reactions.</p>
          </div>
        </div>
        <div className="category-toggle-grid">
          {ACTIVITY_CATEGORIES.map((category) => (
            <label key={category} className="category-toggle-chip">
              <span className="category-toggle-label">
                <i className={`dot ${category}`} />
                {CATEGORY_LABELS[category]}
              </span>
              <input
                type="checkbox"
                checked={reactionCategories[category] !== false}
                onChange={(e) => {
                  void onUpdateReactionCategories({
                    ...reactionCategories,
                    [category]: e.target.checked,
                  });
                }}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="categories-section">
        <strong>Custom Process-to-Category Mappings</strong>
        <p className="muted">
          Add or override mappings stored locally in <code>userData/categories.json</code>. Process names only &mdash; window titles are never stored.
        </p>
        <div className="category-add-row">
          <input
            type="text"
            className="text-input"
            placeholder="e.g. figma, notion, slack.exe"
            value={processInput}
            onChange={(e) => setProcessInput(e.target.value)}
            aria-label="Process name to categorize"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSaveOverride(processInput, categoryInput);
              }
            }}
          />
          <select
            className="text-input category-select"
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value as ActivityCategory)}
            aria-label="Category"
          >
            {ASSIGNABLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="pill-btn active"
            onClick={() => void handleSaveOverride(processInput, categoryInput)}
          >
            Save
          </button>
        </div>

        {statusMessage && <p className="muted category-status">{statusMessage}</p>}

        {overrideEntries.length === 0 ? (
          <p className="muted category-empty">No custom category overrides yet. Bundled defaults are active.</p>
        ) : (
          <div className="override-list">
            {overrideEntries.map(([processName, category]) => (
              <div key={processName} className="override-item">
                <span className="override-name">{processName}</span>
                <span className="override-meta">
                  <span className="override-badge">
                    <i className={`dot ${category}`} />
                    {CATEGORY_LABELS[category]}
                  </span>
                  <button
                    type="button"
                    className="pill-btn small"
                    onClick={() => void handleRemoveOverride(processName)}
                  >
                    Remove
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="categories-section">
        <div className="categories-section-head">
          <div>
            <strong>Quick Classify Suggestions</strong>
            <p className="muted">
              Only uncategorized process counts are kept locally (no raw timeline or window titles).
            </p>
          </div>
          <button type="button" className="pill-btn small" onClick={() => void loadData()}>
            Refresh
          </button>
        </div>
        {quickClassify.length === 0 ? (
          <p className="muted category-empty">No uncategorized apps waiting to be classified.</p>
        ) : (
          <div className="override-list">
            {quickClassify.map((entry) => {
              const selected = draftSelections[entry.processName] ?? 'research';
              return (
                <div key={entry.processName} className="override-item">
                  <span className="override-name">
                    {entry.processName}
                    <span className="muted count-pill">{entry.count}x</span>
                  </span>
                  <span className="override-meta">
                    <select
                      className="text-input category-select small"
                      value={selected}
                      onChange={(e) => {
                        setDraftSelections((prev) => ({
                          ...prev,
                          [entry.processName]: e.target.value as ActivityCategory,
                        }));
                      }}
                      aria-label={`Category for ${entry.processName}`}
                    >
                      {ASSIGNABLE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="pill-btn small active"
                      onClick={() => void handleSaveOverride(entry.processName, selected)}
                    >
                      Assign
                    </button>
                    <button
                      type="button"
                      className="pill-btn small"
                      onClick={() => void handleDismissSuggestion(entry.processName)}
                    >
                      Dismiss
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
