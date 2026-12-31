import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_HOTKEY_BINDINGS,
  HOTKEY_ACTIONS,
  HotkeyAction,
  HotkeyBindings,
  HotkeyStatus,
} from '../../shared/types';
import {
  detectHotkeyConflicts,
  normalizeHotkeyAccelerator,
} from '../../shared/validation';

interface HotkeyMeta {
  label: string;
  description: string;
}

const HOTKEY_META: Record<HotkeyAction, HotkeyMeta> = {
  openIsland: {
    label: 'Open Floating Island',
    description: 'Show and focus the top floating island.',
  },
  togglePet: {
    label: 'Show / Hide Pet',
    description: 'Toggle desktop pet visibility.',
  },
  toggleGhostMode: {
    label: 'Toggle Ghost Mode',
    description: 'Let mouse clicks pass through the pet.',
  },
  toggleMute: {
    label: 'Toggle Mute',
    description: 'Mute or unmute pet speech bubbles.',
  },
  toggleFocusTimer: {
    label: 'Start / Pause Focus Timer',
    description: 'Toggle the Pomodoro focus timer.',
  },
  quickAddTodo: {
    label: 'Quick Add Todo',
    description: 'Show pet and open the todo composer.',
  },
  triggerPetWave: {
    label: 'Trigger Pet Wave',
    description: 'Make your pet wave and say hello.',
  },
  openSettings: {
    label: 'Open Settings',
    description: 'Bring up the Settings window.',
  },
};

function keyboardEventToAccelerator(e: React.KeyboardEvent<HTMLInputElement>): string | null {
  const key = e.key;
  if (
    key === 'Control' ||
    key === 'Alt' ||
    key === 'Shift' ||
    key === 'Meta'
  ) {
    return null;
  }

  const parts: string[] = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (e.metaKey) parts.push('Super');

  let mappedKey = key;
  if (key === ' ') mappedKey = 'Space';
  else if (key === 'ArrowUp') mappedKey = 'Up';
  else if (key === 'ArrowDown') mappedKey = 'Down';
  else if (key === 'ArrowLeft') mappedKey = 'Left';
  else if (key === 'ArrowRight') mappedKey = 'Right';
  else if (key === 'Escape') mappedKey = 'Escape';
  else if (key === '+') mappedKey = 'Plus';
  else if (key.length === 1) mappedKey = key.toUpperCase();

  parts.push(mappedKey);
  return normalizeHotkeyAccelerator(parts.join('+'));
}

interface HotkeysPanelProps {
  hotkeysEnabled: boolean;
  hotkeys: HotkeyBindings;
  onUpdateHotkeys: (next: HotkeyBindings) => Promise<void>;
}

export const HotkeysPanel: React.FC<HotkeysPanelProps> = ({
  hotkeysEnabled,
  hotkeys,
  onUpdateHotkeys,
}) => {
  const [status, setStatus] = useState<HotkeyStatus>({ enabled: hotkeysEnabled, errors: {} });
  const [drafts, setDrafts] = useState<HotkeyBindings>(hotkeys);
  const [recordingAction, setRecordingAction] = useState<HotkeyAction | null>(null);
  const [inputErrors, setInputErrors] = useState<Partial<Record<HotkeyAction, string>>>({});

  useEffect(() => {
    setDrafts(hotkeys);
  }, [hotkeys]);

  useEffect(() => {
    let active = true;
    void window.deskSprout.hotkeys.getStatus().then((next) => {
      if (active) setStatus(next);
    });
    const unsub = window.deskSprout.hotkeys.onStatusChanged((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const conflicts = useMemo(() => detectHotkeyConflicts(drafts), [drafts]);
  const hasAnyError = useMemo(
    () =>
      HOTKEY_ACTIONS.some(
        (action) =>
          Boolean(inputErrors[action]) ||
          Boolean(conflicts[action]) ||
          Boolean(status.errors[action])
      ),
    [inputErrors, conflicts, status.errors]
  );

  const commitBinding = async (action: HotkeyAction, rawValue: string) => {
    const normalized = normalizeHotkeyAccelerator(rawValue);
    if (normalized === null) {
      setInputErrors((prev) => ({
        ...prev,
        [action]: 'Use a modifier + key (e.g. Alt+Space, Ctrl+Shift+T) or F1–F24.',
      }));
      return;
    }

    setInputErrors((prev) => {
      const next = { ...prev };
      delete next[action];
      return next;
    });

    const nextBindings: HotkeyBindings = { ...hotkeys, [action]: normalized };
    setDrafts(nextBindings);
    await onUpdateHotkeys(nextBindings);
  };

  const handleKeyDown = (action: HotkeyAction, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (recordingAction !== action) return;
    e.preventDefault();
    e.stopPropagation();

    if (e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
      setRecordingAction(null);
      return;
    }

    const acc = keyboardEventToAccelerator(e);
    if (acc === null) {
      // Waiting for non-modifier key or invalid combination.
      return;
    }
    setRecordingAction(null);
    void commitBinding(action, acc);
  };

  const handleRestoreDefaults = async () => {
    setRecordingAction(null);
    setInputErrors({});
    const defaults = { ...DEFAULT_HOTKEY_BINDINGS };
    setDrafts(defaults);
    await onUpdateHotkeys(defaults);
  };

  return (
    <>
      <div className="hotkeys-editor">
        <div className="hotkeys-editor-head">
          <div>
            <strong>Custom Global Hotkeys</strong>
            <p className="muted">
              Click <strong>Record</strong> and press a key combo, or type an accelerator like <code>Ctrl+Shift+M</code>. Leave empty to unbind.
            </p>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => void handleRestoreDefaults()}
          >
            Restore Default Hotkeys
          </button>
        </div>

        {hasAnyError && (
          <div className="hotkey-alert" role="alert">
            Some shortcuts have validation or conflict warnings. Resolve highlighted entries below.
          </div>
        )}

        <div className="hotkeys-list">
          {HOTKEY_ACTIONS.map((action) => {
            const meta = HOTKEY_META[action];
            const errorMsg = inputErrors[action] ?? conflicts[action] ?? (hotkeysEnabled ? status.errors[action] : undefined);
            const isRecording = recordingAction === action;
            return (
              <div key={action} className={`hotkey-row ${errorMsg ? 'has-error' : ''}`}>
                <div className="hotkey-row-info">
                  <span className="hotkey-action-label">{meta.label}</span>
                  <span className="muted hotkey-action-desc">{meta.description}</span>
                  {errorMsg && <span className="hotkey-error-text">{errorMsg}</span>}
                </div>
                <div className="hotkey-row-controls">
                  <input
                    type="text"
                    className={`text-input hotkey-input ${isRecording ? 'is-recording' : ''}`}
                    value={isRecording ? 'Press keys...' : drafts[action]}
                    placeholder="Unbound"
                    aria-label={`${meta.label} shortcut`}
                    readOnly={isRecording}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDrafts((prev) => ({ ...prev, [action]: val }));
                    }}
                    onBlur={() => {
                      if (isRecording) {
                        setRecordingAction(null);
                      } else if (drafts[action] !== hotkeys[action]) {
                        void commitBinding(action, drafts[action]);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (isRecording) {
                        handleKeyDown(action, e);
                      } else if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className={`pill-btn hotkey-btn ${isRecording ? 'active' : ''}`}
                    onClick={() => {
                      setRecordingAction(isRecording ? null : action);
                    }}
                  >
                    {isRecording ? 'Cancel' : 'Record'}
                  </button>
                  {drafts[action] && (
                    <button
                      type="button"
                      className="pill-btn hotkey-btn"
                      onClick={() => {
                        setRecordingAction(null);
                        void commitBinding(action, '');
                      }}
                      title={`Unbind ${meta.label}`}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="cheatsheet-panel">
        <h3>Keyboard Shortcut Cheatsheet</h3>
        <div className="cheatsheet-grid">
          {HOTKEY_ACTIONS.map((action) => {
            const binding = hotkeys[action];
            const hasConflict = Boolean(conflicts[action]) || Boolean(hotkeysEnabled && status.errors[action]);
            const keys = binding ? binding.split('+') : [];
            return (
              <div key={action} className="cheatsheet-item">
                <span className="cheatsheet-label">{HOTKEY_META[action].label}</span>
                <span className="cheatsheet-keys">
                  {keys.length === 0 ? (
                    <span className="hotkey-badge is-unbound">Unbound</span>
                  ) : (
                    <>
                      {keys.map((k, idx) => (
                        <React.Fragment key={`${action}-${k}-${idx}`}>
                          {idx > 0 && <span className="kbd-sep">+</span>}
                          <kbd className="hotkey-kbd">{k}</kbd>
                        </React.Fragment>
                      ))}
                      {hasConflict && <span className="hotkey-badge is-conflict">Conflict</span>}
                      {!hotkeysEnabled && <span className="hotkey-badge is-unbound">Paused</span>}
                    </>
                  )}
                </span>
              </div>
            );
          })}
          <div className="cheatsheet-item">
            <span className="cheatsheet-label">Open Settings (pet)</span>
            <span className="cheatsheet-keys">
              <kbd className="hotkey-kbd">Double-click</kbd>
            </span>
          </div>
          <div className="cheatsheet-item">
            <span className="cheatsheet-label">Pet Context Menu</span>
            <span className="cheatsheet-keys">
              <kbd className="hotkey-kbd">Right-click</kbd>
            </span>
          </div>
          <div className="cheatsheet-item">
            <span className="cheatsheet-label">Collapse Island</span>
            <span className="cheatsheet-keys">
              <kbd className="hotkey-kbd">Escape</kbd>
            </span>
          </div>
        </div>
      </div>
    </>
  );
};
