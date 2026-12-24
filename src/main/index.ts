import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, app, shell } from 'electron';
import {
  ActivityCategory,
  ActivityObservation,
  AppSettings,
  COMMUNITY_LINKS,
  Contributor,
  ExternalLinkKey,
  PetState,
} from '../shared/types';
import { ActivityDatabase } from './database';
import { registerIpcHandlers } from './ipc';
import { getDefaultExcludedApps } from './privacyFilter';
import { RuleEngine } from './ruleEngine';
import { SettingsStore } from './store';
import { ActivityTracker, DEFAULT_POLL_INTERVAL_MS } from './tracker';
import { AppTray } from './tray';
import { clampPositionToDisplays, createPetWindow } from './windows/petWindow';
import { createSettingsWindow } from './windows/settingsWindow';

const REACTION_BUBBLE_MS = 6000;
const STATUS_BUBBLE_MS = 3500;
const DB_FLUSH_INTERVAL_MS = 30000;

let petWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let appTray: AppTray | null = null;
let tracker: ActivityTracker | null = null;
let ruleEngine: RuleEngine | null = null;
let activityDb: ActivityDatabase | null = null;
let store: SettingsStore;
let petVisible = true;
let currentAnimation: PetState['animation'] = 'idle';
let currentBubbleText: string | null = null;
let lastCategory: ActivityCategory | null = null;
let lastObservationAt: number | null = null;
let briefExpressionTimer: NodeJS.Timeout | null = null;
let bubbleTimer: NodeJS.Timeout | null = null;
let dbFlushTimer: NodeJS.Timeout | null = null;

function loadContributors(): Contributor[] {
  const candidates = [
    path.join(process.resourcesPath ?? '', 'data', 'contributors.json'),
    path.resolve(__dirname, '../../data/contributors.json'),
    path.resolve(process.cwd(), 'data/contributors.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!filePath || !fs.existsSync(filePath)) continue;
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (!Array.isArray(parsed)) continue;
      return parsed.filter(
        (item): item is Contributor =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as { name?: unknown }).name === 'string' &&
          typeof (item as { role?: unknown }).role === 'string'
      );
    } catch {
      // Try next candidate.
    }
  }
  return [];
}

function buildPetState(): PetState {
  const s = store.get();
  return {
    animation: s.trackingPaused ? 'sleepy' : currentAnimation,
    bubbleText: currentBubbleText,
    muted: s.muted,
    scale: s.petScale,
    trackingConsent: s.trackingConsent,
    trackingPaused: s.trackingPaused,
    consentPromptDismissed: s.consentPromptDismissed,
  };
}

function broadcastPetState(): void {
  const state = buildPetState();
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send('pet:stateChanged', state);
  }
  appTray?.updateMenu(state.trackingPaused, petVisible);
}

function broadcastSettings(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send('settings:changed', store.get());
  }
}

function showPet(): void {
  if (!petWindow || petWindow.isDestroyed()) {
    petWindow = createPetWindow(store.get().petPosition);
  } else {
    petWindow.showInactive();
  }
  petVisible = true;
  appTray?.updateMenu(store.get().trackingPaused, petVisible);
}

function hidePet(): void {
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.hide();
  }
  petVisible = false;
  appTray?.updateMenu(store.get().trackingPaused, petVisible);
}

function openSettings(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }
  settingsWindow = createSettingsWindow();
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function clearBriefExpressionTimer(): void {
  if (briefExpressionTimer) {
    clearTimeout(briefExpressionTimer);
    briefExpressionTimer = null;
  }
}

function clearBubbleTimer(): void {
  if (bubbleTimer) {
    clearTimeout(bubbleTimer);
    bubbleTimer = null;
  }
}

function clearDbFlushTimer(): void {
  if (dbFlushTimer) {
    clearInterval(dbFlushTimer);
    dbFlushTimer = null;
  }
}

function showBubble(text: string | null, durationMs: number, settleAnimation?: PetState['animation']): void {
  clearBubbleTimer();
  currentBubbleText = text;
  if (!text) return;
  bubbleTimer = setTimeout(() => {
    bubbleTimer = null;
    currentBubbleText = null;
    if (settleAnimation) {
      currentAnimation = settleAnimation;
    }
    broadcastPetState();
  }, durationMs);
}

function animationForCategory(category: ActivityCategory): PetState['animation'] {
  if (category === 'coding') return 'glasses';
  if (category === 'idle') return 'sleepy';
  return 'idle';
}

function handleObservation(observation: ActivityObservation): void {
  const s = store.get();
  if (!s.trackingConsent || s.trackingPaused) return;

  // Accumulate aggregated daily category seconds only (never process names or titles).
  const maxStepSeconds = Math.max(10, Math.round((DEFAULT_POLL_INTERVAL_MS / 1000) * 3));
  const elapsedSeconds =
    lastObservationAt !== null
      ? Math.min(maxStepSeconds, Math.max(1, Math.round((observation.timestamp - lastObservationAt) / 1000)))
      : Math.round(DEFAULT_POLL_INTERVAL_MS / 1000);
  lastObservationAt = observation.timestamp;
  activityDb?.addActivitySeconds(observation.category, elapsedSeconds);

  const prevCategory = lastCategory;
  lastCategory = observation.category;
  const steadyAnimation = animationForCategory(observation.category);

  const reaction = ruleEngine?.evaluate(observation) ?? null;
  if (reaction) {
    activityDb?.setReactionCooldown(reaction.ruleId, reaction.triggeredAt);
    clearBriefExpressionTimer();
    currentAnimation = reaction.animation;
    if (s.muted) {
      clearBubbleTimer();
      currentBubbleText = null;
      briefExpressionTimer = setTimeout(() => {
        briefExpressionTimer = null;
        const latest = store.get();
        if (!latest.trackingConsent || latest.trackingPaused) return;
        currentAnimation = steadyAnimation;
        broadcastPetState();
      }, REACTION_BUBBLE_MS);
    } else {
      showBubble(reaction.say, REACTION_BUBBLE_MS, steadyAnimation);
    }
    broadcastPetState();
    return;
  }

  // Do not clobber an active rule-triggered reaction while its bubble is visible.
  if (bubbleTimer) {
    return;
  }

  // When switching between active categories, show a brief reaction before settling.
  if (prevCategory !== null && prevCategory !== observation.category && observation.category !== 'idle') {
    clearBriefExpressionTimer();
    currentAnimation = observation.category === 'coding' ? 'happy' : 'wave';
    broadcastPetState();
    briefExpressionTimer = setTimeout(() => {
      briefExpressionTimer = null;
      const latest = store.get();
      if (!latest.trackingConsent || latest.trackingPaused) return;
      currentAnimation = steadyAnimation;
      broadcastPetState();
    }, 1800);
    return;
  }

  if (prevCategory !== observation.category || currentAnimation !== steadyAnimation) {
    clearBriefExpressionTimer();
    currentAnimation = steadyAnimation;
    broadcastPetState();
  }
}

function handleExcludedApp(): void {
  clearBriefExpressionTimer();
  lastObservationAt = null;
  ruleEngine?.resetSession();
  if (lastCategory !== null || currentAnimation !== 'idle') {
    lastCategory = null;
    currentAnimation = 'idle';
    broadcastPetState();
  }
}

function togglePause(): boolean {
  const current = store.get();
  const next = store.update({ trackingPaused: !current.trackingPaused });
  clearBriefExpressionTimer();
  if (next.trackingPaused) {
    lastCategory = null;
    lastObservationAt = null;
    ruleEngine?.resetSession();
    activityDb?.flushIfDirty();
  }
  showBubble(next.trackingPaused ? 'Paused.' : 'Back!', STATUS_BUBBLE_MS);
  broadcastPetState();
  broadcastSettings();
  return next.trackingPaused;
}

function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const updated = store.update(patch);
  if (!updated.trackingConsent || updated.trackingPaused) {
    clearBriefExpressionTimer();
    lastCategory = null;
    lastObservationAt = null;
    ruleEngine?.resetSession();
    activityDb?.flushIfDirty();
  }
  if (updated.muted) {
    clearBubbleTimer();
    currentBubbleText = null;
  }
  broadcastPetState();
  broadcastSettings();
  return updated;
}

async function initApp(): Promise<void> {
  store = new SettingsStore();
  activityDb = new ActivityDatabase({
    dbPath: path.join(app.getPath('userData'), 'desksprout.db'),
  });
  await activityDb.init();

  ruleEngine = new RuleEngine({
    initialCooldowns: activityDb.getReactionCooldowns(),
    getSettings: () => store.get(),
  });

  dbFlushTimer = setInterval(() => {
    activityDb?.flushIfDirty();
  }, DB_FLUSH_INTERVAL_MS);

  registerIpcHandlers({
    getSettings: () => store.get(),
    updateSettings,
    getPetState: buildPetState,
    setIgnoreMouseEvents: (ignore: boolean) => {
      if (petWindow && !petWindow.isDestroyed()) {
        petWindow.setIgnoreMouseEvents(ignore, { forward: true });
      }
    },
    movePetBy: (dx: number, dy: number) => {
      if (!petWindow || petWindow.isDestroyed()) return;
      const [x, y] = petWindow.getPosition();
      const clamped = clampPositionToDisplays(x + dx, y + dy);
      petWindow.setPosition(clamped.x, clamped.y, false);
    },
    savePetPosition: (x: number, y: number) => {
      if (!petWindow || petWindow.isDestroyed()) return;
      const clamped = clampPositionToDisplays(x, y);
      petWindow.setPosition(clamped.x, clamped.y, false);
      store.update({ petPosition: clamped });
    },
    setConsent: (accepted: boolean) => {
      store.update({
        trackingConsent: accepted,
        consentPromptDismissed: true,
        trackingPaused: !accepted,
      });
      if (!accepted) {
        lastCategory = null;
        lastObservationAt = null;
        ruleEngine?.resetSession();
      }
      currentAnimation = accepted ? 'happy' : 'wave';
      showBubble(
        accepted ? 'Yay! Tracking on.' : 'Okay, staying idle!',
        STATUS_BUBBLE_MS,
        accepted ? 'idle' : 'sleepy'
      );
      broadcastPetState();
      broadcastSettings();
      return buildPetState();
    },
    openSettings,
    togglePause,
    getRecentSummary: (days: number) => activityDb?.getRecentSummaries(days) ?? [],
    getDefaultExclusions: () => getDefaultExcludedApps(),
    getContributors: () => loadContributors(),
    openExternalLink: (key: ExternalLinkKey) => {
      void shell.openExternal(COMMUNITY_LINKS[key]);
    },
  });

  petWindow = createPetWindow(store.get().petPosition);
  petWindow.on('closed', () => {
    petWindow = null;
  });

  appTray = new AppTray(
    {
      onShow: showPet,
      onHide: hidePet,
      onTogglePause: () => {
        togglePause();
      },
      onOpenSettings: openSettings,
      onQuit: () => {
        app.quit();
      },
    },
    store.get().trackingPaused,
    petVisible
  );

  tracker = new ActivityTracker({
    getSettings: () => store.get(),
    onObservation: handleObservation,
    onExcluded: handleExcludedApp,
  });
  tracker.start();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showPet();
  });

  app.whenReady().then(() => {
    void initApp();
  });

  app.on('window-all-closed', () => {
    // Keep DeskSprout running in the system tray when windows are hidden/closed.
  });

  app.on('before-quit', () => {
    clearBriefExpressionTimer();
    clearBubbleTimer();
    clearDbFlushTimer();
    tracker?.stop();
    tracker = null;
    ruleEngine = null;
    activityDb?.close();
    activityDb = null;
    appTray?.destroy();
    appTray = null;
  });
}
