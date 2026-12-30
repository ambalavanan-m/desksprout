import React, { useEffect, useState } from 'react';
import { TodoSnooze } from '../../shared/types';
import { useTranslation } from '../shared/useTranslation';

interface SpeechBubbleProps {
  text: string | null;
  muted: boolean;
  todoReminder?: boolean;
  onSnooze?: (duration: TodoSnooze) => void;
  autoDismissMs?: number;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const DEFAULT_AUTO_DISMISS_MS = 6000;

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  muted,
  todoReminder = false,
  onSnooze,
  autoDismissMs = DEFAULT_AUTO_DISMISS_MS,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(Boolean(text && !muted));

  useEffect(() => {
    if (!text || muted) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, autoDismissMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [text, muted, autoDismissMs]);

  if (!visible || !text || muted) {
    return null;
  }

  return (
    <div
      className="speech-bubble"
      role="status"
      aria-live="polite"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <span>{text}</span>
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
