import React, { useEffect, useState } from 'react';

interface SpeechBubbleProps {
  text: string | null;
  muted: boolean;
  autoDismissMs?: number;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const DEFAULT_AUTO_DISMISS_MS = 6000;

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  muted,
  autoDismissMs = DEFAULT_AUTO_DISMISS_MS,
  onMouseEnter,
  onMouseLeave,
}) => {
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
      {text}
    </div>
  );
};
