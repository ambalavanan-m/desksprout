import React, { useEffect, useRef, useState } from 'react';
import { PetState } from '../../shared/types';
import { SpeechBubble } from './SpeechBubble';
import { SproutSvg } from './SproutSvg';

const INITIAL_STATE: PetState = {
  animation: 'idle',
  bubbleText: null,
  muted: false,
  scale: 1,
  trackingConsent: false,
  trackingPaused: false,
  consentPromptDismissed: true,
};

export const PetApp: React.FC = () => {
  const [petState, setPetState] = useState<PetState>(INITIAL_STATE);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef<{ screenX: number; screenY: number; moved: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    window.deskSprout.pet.getState().then((state) => {
      if (active) setPetState(state);
    });
    const unsubscribe = window.deskSprout.pet.onStateChange((state) => {
      if (active) setPetState(state);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const enterInteractive = () => {
    setHovered(true);
    window.deskSprout.pet.setIgnoreMouseEvents(false);
  };

  const leaveInteractive = () => {
    if (!dragging) {
      setHovered(false);
      window.deskSprout.pet.setIgnoreMouseEvents(true);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOrigin.current = {
      screenX: e.screenX,
      screenY: e.screenY,
      moved: false,
    };
    setDragging(true);
    window.deskSprout.pet.setIgnoreMouseEvents(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragOrigin.current) return;
    const dx = e.screenX - dragOrigin.current.screenX;
    const dy = e.screenY - dragOrigin.current.screenY;
    if (dx !== 0 || dy !== 0) {
      dragOrigin.current.moved = true;
      dragOrigin.current.screenX = e.screenX;
      dragOrigin.current.screenY = e.screenY;
      window.deskSprout.pet.moveBy(dx, dy);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = dragOrigin.current?.moved ?? false;
    dragOrigin.current = null;
    setDragging(false);

    if (wasMoved) {
      window.deskSprout.pet.savePosition(window.screenX, window.screenY);
    }
  };

  const showConsentPrompt = !petState.consentPromptDismissed;
  const effectiveAnimation =
    hovered && !petState.trackingPaused && petState.animation === 'idle'
      ? 'wave'
      : petState.animation;

  const handleConsent = async (accepted: boolean) => {
    const next = await window.deskSprout.pet.setConsent(accepted);
    setPetState(next);
  };

  return (
    <div className="pet-stage">
      {showConsentPrompt && (
        <div
          className="consent-card"
          onMouseEnter={enterInteractive}
          onMouseLeave={leaveInteractive}
        >
          <p className="consent-title">Hi! I&apos;m DeskSprout</p>
          <p className="consent-text">
            Allow local-only app name &amp; idle reactions? No titles, no internet, off by default.
          </p>
          <div className="consent-actions">
            <button
              type="button"
              className="btn-accept"
              onClick={() => handleConsent(true)}
            >
              Enable
            </button>
            <button
              type="button"
              className="btn-decline"
              onClick={() => handleConsent(false)}
            >
              Keep Off
            </button>
          </div>
        </div>
      )}

      {!showConsentPrompt && (
        <SpeechBubble
          text={petState.bubbleText}
          muted={petState.muted}
          onMouseEnter={enterInteractive}
          onMouseLeave={leaveInteractive}
        />
      )}

      <div
        className={`pet-hit-area ${dragging ? 'is-dragging' : ''}`}
        style={{ transform: `scale(${petState.scale})` }}
        onMouseEnter={enterInteractive}
        onMouseLeave={leaveInteractive}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => window.deskSprout.settings.open()}
        title="Drag to move • Double-click for Settings"
      >
        <SproutSvg animation={effectiveAnimation} />
      </div>
    </div>
  );
};
