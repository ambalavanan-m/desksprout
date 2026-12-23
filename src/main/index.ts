import { BrowserWindow, app, shell } from 'electron';
import { AppSettings, COMMUNITY_LINKS, ExternalLinkKey, PetState } from '../shared/types';
import { registerIpcHandlers } from './ipc';
import { SettingsStore } from './store';
import { AppTray } from './tray';
import { clampPositionToDisplays, createPetWindow } from './windows/petWindow';
import { createSettingsWindow } from './windows/settingsWindow';

let petWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let appTray: AppTray | null = null;
let store: SettingsStore;
let petVisible = true;
let currentAnimation: PetState['animation'] = 'idle';
let currentBubbleText: string | null = null;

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

function togglePause(): boolean {
  const current = store.get();
  const next = store.update({ trackingPaused: !current.trackingPaused });
  currentBubbleText = next.trackingPaused ? 'Paused.' : 'Back!';
  broadcastPetState();
  return next.trackingPaused;
}

function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const updated = store.update(patch);
  broadcastPetState();
  return updated;
}

function initApp(): void {
  store = new SettingsStore();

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
      currentAnimation = accepted ? 'happy' : 'wave';
      currentBubbleText = accepted ? 'Yay! Tracking on.' : 'Okay, staying idle!';
      broadcastPetState();
      return buildPetState();
    },
    openSettings,
    togglePause,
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
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showPet();
  });

  app.whenReady().then(() => {
    initApp();
  });

  app.on('window-all-closed', () => {
    // Keep DeskSprout running in the system tray when windows are hidden/closed.
  });

  app.on('before-quit', () => {
    appTray?.destroy();
    appTray = null;
  });
}
