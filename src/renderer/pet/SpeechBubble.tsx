import React, { useEffect, useState } from 'react';
import { BreakReminderKind, BreathingPattern, TodoSnooze } from '../../shared/types';
import { useTranslation } from '../shared/useTranslation';
import { BreathingRingSvg } from './BreathingRingSvg';
import { StretchCardSvg } from './StretchCardSvg';

interface SpeechBubbleProps {
  text: string | null;
  muted: boolean;
  todoReminder?: boolean;
  onSnooze?: (duration: TodoSnooze) => void;
  breakKind?: BreakReminderKind | null;
  breathingPattern?: BreathingPattern;
  reducedMotion?: boolean;
  highContrast?: boolean;
  onLogBreak?: () => void;
  onLogHydration?: () => void;
  onSnoozeBreak?: () => void;
  onSkipBreak?: () => void;
  autoDismissMs?: number;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const DEFAULT_AUTO_DISMISS_MS = 6000;
const BREAK_AUTO_DISMISS_MS = 25000;

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  muted,
  todoReminder = false,
  onSnooze,
  breakKind = null,
  breathingPattern = 'box',
  reducedMotion = false,
  highContrast = false,
  onLogBreak,
  onLogHydration,
  onSnoozeBreak,
  onSkipBreak,
  autoDismissMs,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(Boolean(text && !muted));
  const dismissMs = autoDismissMs ?? (breakKind ? BREAK_AUTO_DISMISS_MS : DEFAULT_AUTO_DISMISS_MS);

  useEffect(() => {
    if (!text || muted) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, dismissMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [text, muted, dismissMs]);

  if (!visible || !text || muted) {
    return null;
  }

  const showStretchCards =
    breakKind === 'stretch' || breakKind === 'posture' || breakKind === 'pomodoro-break';
  const showBreathing = breakKind !== null && breathingPattern !== 'off';

  return (
    <div
      className={`speech-bubble ${breakKind ? 'is-break-bubble' : ''} ${highContrast ? 'is-high-contrast' : ''}`}
      role="status"
      aria-live="polite"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <span className="speech-bubble-text">{text}</span>

      {showBreathing && (
        <BreathingRingSvg pattern={breathingPattern} reducedMotion={reducedMotion} size={58} />
      )}

      {showStretchCards && <StretchCardSvg />}

      {breakKind && (
        <div className="break-bubble-actions">
          {breakKind === 'hydration' && onLogHydration ? (
            <button type="button" className="btn-break-primary" onClick={onLogHydration}>
              +1 Glass
            </button>
          ) : (
            onLogBreak && (
              <button type="button" className="btn-break-primary" onClick={onLogBreak}>
                Log Break
              </button>
            )
          )}
          {onSnoozeBreak && (
            <button type="button" onClick={onSnoozeBreak}>
              Snooze Break (5m)
            </button>
          )}
          {onSkipBreak && (
            <button type="button" onClick={onSkipBreak}>
              Skip Break
            </button>
          )}
        </div>
      )}

      {todoReminder && onSnooze && (
        <div className="todo-snooze-actions">
          <button type="button" onClick={() => onSnooze('10m')}>{t('ui.snooze10m')}</button>
          <button type="button" onClick={() => onSnooze('1h')}>{t('ui.snooze1h')}</button>
          <button type="button" onClick={() => onSnooze('tomorrow')}>{t('ui.snoozeTomorrow')}</button>
        </div>
      )}
    </div>
  );
};
