import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_AVATAR_CONFIG, PetId, PetState, TodoPriority, TodoRecurrence, TodoSnooze } from '../../shared/types';
import { SpeechBubble } from './SpeechBubble';
import { TodoBubble } from './TodoBubble';
import { PetCharacter } from './pets/PetCharacter';
import {
  applyAccentTokens,
  applyFontScale,
  applyReducedMotionOverride,
} from '../shared/accentColors';
import '../shared/themes.css';
import { useTranslation } from '../shared/useTranslation';
import {
  ProceduralAudioEngine,
  computeTargetAmbientGain,
  getSleepTimerDurationMs,
} from '../shared/audioEngine';

const INITIAL_STATE: PetState = {
  animation: 'idle',
  bubbleText: null,
  muted: false,
  scale: 1,
  opacity: 100,
  hoverOpacity: 100,
  positionLocked: false,
  ghostMode: false,
  roamingEnabled: false,
  trackingConsent: false,
  trackingPaused: false,
  consentPromptDismissed: true,
  selectedPet: 'sprout',
  customPetDataUrl: null,
  customPetDataUrls: {},
  stickerPack: 'botanical',
  stickerPosition: 'top-right',
  stickerSize: 26,
  walkPhase: 'none',
  activeTodoReminderId: null,
  hideUntilReminder: true,
  todos: [],
  todoStreak: 0,
  petVisible: true,
  theme: 'emerald-dark',
  effectiveTheme: 'emerald-dark',
  customAccentColor: null,
  glassyUi: true,
  uiFontScale: 100,
  speechBubbleDurationSeconds: 6,
  speechBubbleHighContrast: false,
  avatarConfig: DEFAULT_AVATAR_CONFIG,
  cozyAccessories: [],
  cozyAccessoryColors: {},
  seasonalMood: 'off',
  reducedMotion: false,
  ambientSound: 'off',
  ambientVolume: 50,
  ambientMuted: false,
  chimeVolume: 65,
  chimeStyle: 'bell',
  chimePomodoroEnabled: true,
  chimeTodoEnabled: true,
  ambientAutoFadeIdle: true,
  ambientAutoFadeMedia: true,
  ambientSleepTimer: 'off',
  systemMediaPlaying: false,
  pomodoroRunning: false,
  pomodoroMode: 'focus',
  isSystemIdle: false,
  activeBreakKind: null,
  activeBreakRuleId: null,
  breathingPattern: 'box',
  wellnessStats: { day: '', breaksTaken: 0, hydrationGlasses: 0 },
  dailyBreaksGoal: 6,
  dailyHydrationGoal: 8,
};

export const PetApp: React.FC = () => {
  const { t } = useTranslation();
  const [petState, setPetState] = useState<PetState>(INITIAL_STATE);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [todoExpanded, setTodoExpanded] = useState(false);
  const [todoFocusTrigger, setTodoFocusTrigger] = useState(0);
  const [welcomeStep, setWelcomeStep] = useState<1 | 2 | 3>(1);
  const [welcomeConsent, setWelcomeConsent] = useState<boolean>(false);
  const dragOrigin = useRef<{ screenX: number; screenY: number; moved: boolean } | null>(null);
  const audioEngineRef = useRef<ProceduralAudioEngine | null>(null);
  const petStateRef = useRef<PetState>(INITIAL_STATE);
  const sleepTimerRef = useRef<number | null>(null);
  const [sleepExpired, setSleepExpired] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const consentAcceptRef = useRef<HTMLButtonElement | null>(null);
  const consentDeclineRef = useRef<HTMLButtonElement | null>(null);
  const prevPomodoroRef = useRef<{ running: boolean; mode: PetState['pomodoroMode'] }>({
    running: false,
    mode: 'focus',
  });

  useEffect(() => {
    petStateRef.current = petState;
  }, [petState]);

  useEffect(() => {
    const engine = new ProceduralAudioEngine();
    audioEngineRef.current = engine;
    const unsubChime = window.deskSprout.pet.onChime((event) => {
      const latest = petStateRef.current;
      engine.playChime(latest.chimeStyle, event, latest.chimeVolume);
    });
    return () => {
      unsubChime();
      if (sleepTimerRef.current !== null) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (sleepTimerRef.current !== null) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    setSleepExpired(false);

    if (petState.ambientSound === 'off' || petState.ambientMuted) {
      return;
    }

    const durationMs = getSleepTimerDurationMs(petState.ambientSleepTimer);
    if (durationMs !== null) {
      sleepTimerRef.current = window.setTimeout(() => {
        sleepTimerRef.current = null;
        setSleepExpired(true);
        void window.deskSprout.settings.update({ ambientSound: 'off' });
      }, durationMs);
    }

    return () => {
      if (sleepTimerRef.current !== null) {
        window.clearTimeout(sleepTimerRef.current);
        sleepTimerRef.current = null;
      }
    };
  }, [petState.ambientSound, petState.ambientSleepTimer, petState.ambientMuted]);

  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    const targetGain = computeTargetAmbientGain({
      sound: petState.ambientSound,
      volume: petState.ambientVolume,
      muted: petState.ambientMuted,
      autoFadeIdle: petState.ambientAutoFadeIdle,
      autoFadeMedia: petState.ambientAutoFadeMedia,
      isIdleOrPaused: petState.trackingPaused || petState.isSystemIdle,
      systemMediaPlaying: petState.systemMediaPlaying,
      sleepTimer: petState.ambientSleepTimer,
      sleepExpired,
      pomodoroRunning: petState.pomodoroRunning,
      pomodoroMode: petState.pomodoroMode,
    });
    engine.updateAmbient(petState.ambientSound, targetGain);
  }, [
    petState.ambientSound,
    petState.ambientVolume,
    petState.ambientMuted,
    petState.ambientAutoFadeIdle,
    petState.ambientAutoFadeMedia,
    petState.trackingPaused,
    petState.isSystemIdle,
    petState.systemMediaPlaying,
    petState.ambientSleepTimer,
    petState.pomodoroRunning,
    petState.pomodoroMode,
    sleepExpired,
  ]);

  useEffect(() => {
    let active = true;
    const applyTheme = (
      effectiveTheme: PetState['effectiveTheme'],
      glassyUi: boolean,
      customAccentColor: string | null,
      uiFontScale?: PetState['uiFontScale'],
      reducedMotion?: boolean
    ) => {
      document.documentElement.setAttribute('data-theme', effectiveTheme);
      document.documentElement.setAttribute('data-glass', String(glassyUi));
      applyAccentTokens(document.documentElement, customAccentColor, effectiveTheme);
      if (uiFontScale !== undefined) applyFontScale(document.documentElement, uiFontScale);
      if (reducedMotion !== undefined) applyReducedMotionOverride(document.documentElement, reducedMotion);
    };
    window.deskSprout.pet.getState().then((state) => {
      if (active) {
        setPetState(state);
        applyTheme(state.effectiveTheme, state.glassyUi, state.customAccentColor, state.uiFontScale, state.reducedMotion);
      }
    });
    const unsubscribe = window.deskSprout.pet.onStateChange((state) => {
      if (active) {
        const prevPomo = prevPomodoroRef.current;
        if (prevPomo.running && !state.pomodoroRunning && prevPomo.mode !== state.pomodoroMode) {
          setLiveAnnouncement(
            prevPomo.mode === 'focus'
              ? t('ui.focusDone')
              : t('ui.breakFinished')
          );
        } else if (state.activeTodoReminderId !== null && state.bubbleText) {
          setLiveAnnouncement(state.bubbleText);
        } else if (state.bubbleText) {
          setLiveAnnouncement(state.bubbleText);
        }
        prevPomodoroRef.current = { running: state.pomodoroRunning, mode: state.pomodoroMode };
        setPetState(state);
        applyTheme(state.effectiveTheme, state.glassyUi, state.customAccentColor, state.uiFontScale, state.reducedMotion);
      }
    });
    const unsubTheme = window.deskSprout.theme.onChanged((t) => {
      if (active) {
        document.documentElement.setAttribute('data-theme', t.effectiveTheme);
        document.documentElement.setAttribute('data-glass', String(t.glassyUi));
        applyAccentTokens(document.documentElement, t.customAccentColor, t.effectiveTheme);
      }
    });
    const unsubQuickTodo = window.deskSprout.pet.onOpenQuickTodo(() => {
      if (active) {
        setTodoExpanded(true);
        setTodoFocusTrigger((n) => n + 1);
      }
    });
    return () => {
      active = false;
      unsubscribe();
      unsubTheme();
      unsubQuickTodo();
    };
  }, []);

  useEffect(() => {
    if (petState.positionLocked || petState.ghostMode) {
      dragOrigin.current = null;
      setDragging(false);
      window.deskSprout.pet.setDragging(false);
    }
  }, [petState.positionLocked, petState.ghostMode]);

  const enterInteractive = () => {
    setHovered(true);
    if (!petState.ghostMode) window.deskSprout.pet.setIgnoreMouseEvents(false);
  };

  const leaveInteractive = () => {
    if (!dragging) {
      setHovered(false);
      window.deskSprout.pet.setIgnoreMouseEvents(true);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || petState.positionLocked || petState.ghostMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOrigin.current = {
      screenX: e.screenX,
      screenY: e.screenY,
      moved: false,
    };
    setDragging(true);
    window.deskSprout.pet.setDragging(true);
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
    window.deskSprout.pet.setDragging(false);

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

  const handleAddTodo = async (
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string,
    parentId?: number | null
  ) => {
    await window.deskSprout.todos.add(text, dueAt, recurrence, priority, tag, parentId);
  };

  const handleToggleTodo = async (id: number) => {
    await window.deskSprout.todos.toggle(id);
  };

  const handleDeleteTodo = async (id: number) => {
    await window.deskSprout.todos.remove(id);
  };

  const handleUpdateTodo = async (
    id: number,
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string
  ) => {
    await window.deskSprout.todos.update(id, text, dueAt, recurrence, priority, tag);
  };

  const handleClearCompletedTodos = async () => {
    await window.deskSprout.todos.clearCompleted();
  };

  const handleReorderTodos = async (orderedIds: number[]) => {
    await window.deskSprout.todos.reorder(orderedIds);
  };

  const handleSnoozeTodo = async (duration: TodoSnooze) => {
    const id = petState.activeTodoReminderId;
    if (id !== null) await window.deskSprout.todos.snooze(id, duration);
  };

  const walkClass =
    petState.walkPhase === 'in'
      ? 'walk-in'
      : petState.walkPhase === 'out'
        ? 'walk-out'
        : '';

  return (
    <div
      className={`pet-stage ${petState.reducedMotion ? 'reduced-motion' : ''}`}
      style={{ opacity: `${(hovered ? petState.hoverOpacity : petState.opacity) / 100}` }}
    >
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {showConsentPrompt && (
        <div
          className="consent-card welcome-card"
          role="dialog"
          aria-modal="false"
          aria-labelledby="consent-card-title"
          aria-describedby="consent-card-desc"
          onMouseEnter={enterInteractive}
          onMouseLeave={leaveInteractive}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              void handleConsent(false);
            } else if (welcomeStep === 2 && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
              e.preventDefault();
              consentDeclineRef.current?.focus();
            } else if (welcomeStep === 2 && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
              e.preventDefault();
              consentAcceptRef.current?.focus();
            }
          }}
        >
          <div className="welcome-steps" aria-label="Setup steps">
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`welcome-step-dot ${welcomeStep === step ? 'active' : welcomeStep > step ? 'done' : ''}`}
              />
            ))}
          </div>

          {welcomeStep === 1 && (
            <>
              <p id="consent-card-title" className="consent-title">Welcome! Pick your pet</p>
              <p id="consent-card-desc" className="consent-text">
                Switch or customize anytime in Settings.
              </p>
              <div className="welcome-pet-grid">
                {(['sprout', 'kitty', 'bunny', 'robot', 'fox', 'panda'] as PetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`welcome-pet-btn ${petState.selectedPet === id ? 'active' : ''}`}
                    onClick={() => void window.deskSprout.settings.update({ selectedPet: id })}
                  >
                    {id.charAt(0).toUpperCase() + id.slice(1)}
                  </button>
                ))}
              </div>
              <div className="consent-actions">
                <button
                  type="button"
                  className="btn-accept"
                  onClick={() => setWelcomeStep(2)}
                >
                  Next
                </button>
              </div>
            </>
          )}

          {welcomeStep === 2 && (
            <>
              <p id="consent-card-title" className="consent-title">{t('ui.consentTitle')}</p>
              <p id="consent-card-desc" className="consent-text">
                {t('ui.consentBody')}
              </p>
              <div className="consent-actions">
                <button
                  ref={consentAcceptRef}
                  type="button"
                  className="btn-accept"
                  onClick={() => {
                    setWelcomeConsent(true);
                    setWelcomeStep(3);
                  }}
                >
                  {t('ui.enable')}
                </button>
                <button
                  ref={consentDeclineRef}
                  type="button"
                  className="btn-decline"
                  onClick={() => {
                    setWelcomeConsent(false);
                    setWelcomeStep(3);
                  }}
                >
                  {t('ui.keepOff')}
                </button>
              </div>
            </>
          )}

          {welcomeStep === 3 && (
            <>
              <p id="consent-card-title" className="consent-title">Quick tips &amp; Island</p>
              <p id="consent-card-desc" className="consent-text">
                Use the Floating Island for Focus timers, local search, and media controls.
              </p>
              <div className="welcome-shortcuts">
                <div className="welcome-shortcut-row">
                  <kbd>Alt+Space</kbd>
                  <span>Floating Island</span>
                </div>
                <div className="welcome-shortcut-row">
                  <kbd>Alt+P</kbd>
                  <span>Show / Hide Pet</span>
                </div>
              </div>
              <div className="consent-actions">
                <button
                  type="button"
                  className="btn-accept"
                  onClick={() => void handleConsent(welcomeConsent)}
                >
                  Finish
                </button>
                <button
                  type="button"
                  className="btn-decline"
                  onClick={() => setWelcomeStep(2)}
                >
                  Back
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {!showConsentPrompt && petState.walkPhase === 'none' && (
        <TodoBubble
          todos={petState.todos}
          streak={petState.todoStreak}
          expanded={todoExpanded}
          focusTrigger={todoFocusTrigger}
          onToggleExpand={() => setTodoExpanded((v) => !v)}
          onAdd={handleAddTodo}
          onToggle={handleToggleTodo}
          onDelete={handleDeleteTodo}
          onUpdate={handleUpdateTodo}
          onClearCompleted={handleClearCompletedTodos}
          onReorder={handleReorderTodos}
          onMouseEnter={enterInteractive}
          onMouseLeave={leaveInteractive}
        />
      )}

      {!showConsentPrompt && (
        <SpeechBubble
          text={petState.bubbleText}
          muted={petState.muted}
          todoReminder={petState.activeTodoReminderId !== null}
          onSnooze={(duration) => void handleSnoozeTodo(duration)}
          breakKind={petState.activeBreakKind}
          breathingPattern={petState.breathingPattern}
          reducedMotion={petState.reducedMotion}
          highContrast={petState.speechBubbleHighContrast}
          autoDismissMs={petState.activeBreakKind ? undefined : petState.speechBubbleDurationSeconds * 1000}
          onLogBreak={() => void window.deskSprout.wellness.logBreak()}
          onLogHydration={() => void window.deskSprout.wellness.logHydration()}
          onSnoozeBreak={() => void window.deskSprout.wellness.snoozeBreak(petState.activeBreakRuleId)}
          onSkipBreak={() => void window.deskSprout.wellness.skipBreak()}
          onMouseEnter={enterInteractive}
          onMouseLeave={leaveInteractive}
        />
      )}

      <div
        className={`pet-hit-area ${dragging ? 'is-dragging' : ''} ${
          petState.positionLocked || petState.ghostMode ? 'is-locked' : ''
        } ${walkClass}`}
        style={{ transform: `scale(${petState.scale})` }}
        onMouseEnter={enterInteractive}
        onMouseLeave={leaveInteractive}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => window.deskSprout.settings.open()}
        onContextMenu={(e) => {
          e.preventDefault();
          window.deskSprout.pet.showContextMenu();
        }}
        title={t('ui.dragSettings')}
      >
        <PetCharacter
          petId={petState.selectedPet}
          customPetDataUrl={petState.customPetDataUrl}
          customPetDataUrls={petState.customPetDataUrls}
          animation={effectiveAnimation}
          stickerPack={petState.stickerPack}
          stickerPosition={petState.stickerPosition}
          stickerSize={petState.stickerSize}
          avatarConfig={petState.avatarConfig}
          cozyAccessories={petState.cozyAccessories}
          cozyAccessoryColors={petState.cozyAccessoryColors}
          seasonalMood={petState.seasonalMood}
          reducedMotion={petState.reducedMotion}
        />
      </div>
    </div>
  );
};
