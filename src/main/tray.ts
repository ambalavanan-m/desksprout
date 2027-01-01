import path from 'node:path';
import { Menu, Tray, nativeImage } from 'electron';
import { translate } from '../shared/i18n';
import {
  PET_IDS,
  PetId,
  THEME_IDS,
  ThemeId,
  TRAY_DOUBLE_CLICK_ACTIONS,
  TrayDoubleClickAction,
} from '../shared/types';

export type TrayIconState = 'normal' | 'paused' | 'focus';

export const ONE_HOUR_MS = 60 * 60 * 1000;

export const PET_MENU_LABELS: Record<Exclude<PetId, 'custom'>, string> = {
  sprout: 'Sprout',
  kitty: 'Kitty',
  bunny: 'Bunny',
  robot: 'Robot',
  male: 'Male Avatar',
  female: 'Female Avatar',
  fox: 'Fox',
  frog: 'Frog',
  panda: 'Panda',
  ghost: 'Ghost',
  owlet: 'Owlet',
  cactus: 'Cactus',
};

export const THEME_MENU_LABELS: Record<ThemeId, string> = {
  system: 'System',
  'emerald-dark': 'Emerald Dark',
  'daylight-light': 'Daylight Light',
  'ocean-dusk': 'Ocean Dusk',
  'sunset-blossom': 'Sunset Blossom',
  'midnight-slate': 'Midnight Slate',
  'nordic-frost': 'Nordic Frost',
  'solarized-warm': 'Solarized Warm',
  'high-contrast': 'High Contrast',
};

export const DOUBLE_CLICK_ACTION_LABELS: Record<TrayDoubleClickAction, string> = {
  'toggle-pet': 'Show / Hide Pet',
  'open-settings': 'Open Settings',
  'toggle-focus': 'Toggle Focus Timer',
  'open-island': 'Open Island',
};

export interface TrayState {
  paused: boolean;
  visible: boolean;
  ghostMode: boolean;
  locale: string;
  pomodoroRunning: boolean;
  focusActive: boolean;
  muted: boolean;
  selectedPet: PetId;
  hasCustomPet: boolean;
  theme: ThemeId;
  dndUntil: number | null;
  doubleClickAction: TrayDoubleClickAction;
}

export interface TrayCallbacks {
  onShow: () => void;
  onHide: () => void;
  onTogglePause: () => void;
  onTogglePomodoro: () => void;
  onToggleGhostMode: () => void;
  onToggleMute: () => void;
  onSelectPet: (petId: PetId) => void;
  onSelectTheme: (theme: ThemeId) => void;
  onSetDnd: (dndUntil: number | null) => void;
  onOpenIsland: () => void;
  onStartFocus25m: () => void;
  onResetPetPosition: () => void;
  onCheckUpdates: () => void;
  onSetDoubleClickAction: (action: TrayDoubleClickAction) => void;
  onDoubleClick: () => void;
  onOpenSettings: () => void;
  onQuit: () => void;
}

export function resolveTrayIconState(paused: boolean, focusActive: boolean): TrayIconState {
  if (focusActive) return 'focus';
  if (paused) return 'paused';
  return 'normal';
}

export function isDndActive(dndUntil: number | null, now = Date.now()): boolean {
  return typeof dndUntil === 'number' && Number.isFinite(dndUntil) && dndUntil > now;
}

export function getTomorrowStartMs(now = new Date()): number {
  const tomorrow = new Date(now.getTime());
  tomorrow.setHours(24, 0, 0, 0);
  return tomorrow.getTime();
}

function formatDndEndTime(dndUntil: number): string {
  const date = new Date(dndUntil);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function createFallbackSproutIcon(): Electron.NativeImage {
  const size = 16;
  const buf = Buffer.alloc(size * size * 4, 0);

  const setPixel = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = (y * size + x) * 4;
    // Electron createFromBitmap on Windows expects BGRA order.
    buf[idx] = b;
    buf[idx + 1] = g;
    buf[idx + 2] = r;
    buf[idx + 3] = a;
  };

  // Draw a tiny sprout: two green leaves + stem + soft round head
  for (let y = 7; y <= 13; y++) {
    for (let x = 4; x <= 11; x++) {
      const dx = x - 7.5;
      const dy = y - 10;
      if (dx * dx + dy * dy <= 11.5) {
        setPixel(x, y, 134, 214, 124, 255);
      }
    }
  }
  // Eyes
  setPixel(6, 10, 30, 48, 34, 255);
  setPixel(9, 10, 30, 48, 34, 255);
  // Stem
  setPixel(7, 6, 76, 160, 84, 255);
  setPixel(8, 5, 76, 160, 84, 255);
  // Leaves
  setPixel(5, 4, 100, 196, 100, 255);
  setPixel(6, 4, 100, 196, 100, 255);
  setPixel(6, 5, 100, 196, 100, 255);
  setPixel(9, 3, 120, 212, 110, 255);
  setPixel(10, 3, 120, 212, 110, 255);
  setPixel(9, 4, 120, 212, 110, 255);

  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

function loadTrayIcon(filename: string, fallback: Electron.NativeImage): Electron.NativeImage {
  const iconPath = path.join(__dirname, '../../assets', filename);
  const loaded = nativeImage.createFromPath(iconPath);
  return loaded.isEmpty() ? fallback : loaded;
}

export class AppTray {
  private tray: Tray;
  private callbacks: TrayCallbacks;
  private icons: Record<TrayIconState, Electron.NativeImage>;
  private currentIconState: TrayIconState;

  constructor(callbacks: TrayCallbacks, initialState: TrayState) {
    this.callbacks = callbacks;

    const appIconFallback = nativeImage.createFromPath(path.join(__dirname, '../../assets/icon.png'));
    const fallback = appIconFallback.isEmpty() ? createFallbackSproutIcon() : appIconFallback;
    const normalIcon = loadTrayIcon('tray-icon.png', fallback);

    this.icons = {
      normal: normalIcon,
      paused: loadTrayIcon('tray-icon-paused.png', normalIcon),
      focus: loadTrayIcon('tray-icon-focus.png', normalIcon),
    };

    this.currentIconState = resolveTrayIconState(initialState.paused, initialState.focusActive);
    this.tray = new Tray(this.icons[this.currentIconState]);
    this.updateMenu(initialState);

    this.tray.on('double-click', () => {
      this.callbacks.onDoubleClick();
    });
  }

  private buildTooltip(state: TrayState, iconState: TrayIconState): string {
    const base = translate(state.locale, 'ui.trayTooltip');
    if (iconState === 'focus') return `${base} • Focusing`;
    if (iconState === 'paused') return `${base} • Paused`;
    if (isDndActive(state.dndUntil)) {
      return `${base} • DND until ${formatDndEndTime(state.dndUntil!)}`;
    }
    return base;
  }

  public updateMenu(state: TrayState): void {
    const iconState = resolveTrayIconState(state.paused, state.focusActive);
    if (iconState !== this.currentIconState) {
      this.currentIconState = iconState;
      this.tray.setImage(this.icons[iconState]);
    }

    this.tray.setToolTip(this.buildTooltip(state, iconState));

    const petSubmenu: Electron.MenuItemConstructorOptions[] = PET_IDS
      .filter((id): id is Exclude<PetId, 'custom'> => id !== 'custom')
      .map((id) => ({
        label: PET_MENU_LABELS[id],
        type: 'radio',
        checked: state.selectedPet === id,
        click: () => this.callbacks.onSelectPet(id),
      }));

    if (state.hasCustomPet) {
      petSubmenu.push({
        label: 'Custom Pet',
        type: 'radio',
        checked: state.selectedPet === 'custom',
        click: () => this.callbacks.onSelectPet('custom'),
      });
    }

    const themeSubmenu: Electron.MenuItemConstructorOptions[] = THEME_IDS.map((themeId) => ({
      label: THEME_MENU_LABELS[themeId],
      type: 'radio',
      checked: state.theme === themeId,
      click: () => this.callbacks.onSelectTheme(themeId),
    }));

    const dndActive = isDndActive(state.dndUntil);
    const dndSubmenu: Electron.MenuItemConstructorOptions[] = [
      ...(dndActive
        ? [
            {
              label: `Turn Off (Until ${formatDndEndTime(state.dndUntil!)})`,
              click: () => this.callbacks.onSetDnd(null),
            },
            { type: 'separator' as const },
          ]
        : []),
      {
        label: 'For 1 hour',
        click: () => this.callbacks.onSetDnd(Date.now() + ONE_HOUR_MS),
      },
      {
        label: 'Until Tomorrow',
        click: () => this.callbacks.onSetDnd(getTomorrowStartMs()),
      },
    ];

    const quickActionsSubmenu: Electron.MenuItemConstructorOptions[] = [
      {
        label: 'Open Island',
        click: () => this.callbacks.onOpenIsland(),
      },
      {
        label: 'Start 25m Focus',
        click: () => this.callbacks.onStartFocus25m(),
      },
      {
        label: 'Reset Pet Position',
        click: () => this.callbacks.onResetPetPosition(),
      },
      { type: 'separator' },
      {
        label: 'Check for Updates',
        click: () => this.callbacks.onCheckUpdates(),
      },
    ];

    const doubleClickSubmenu: Electron.MenuItemConstructorOptions[] = TRAY_DOUBLE_CLICK_ACTIONS.map((action) => ({
      label: DOUBLE_CLICK_ACTION_LABELS[action],
      type: 'radio',
      checked: state.doubleClickAction === action,
      click: () => this.callbacks.onSetDoubleClickAction(action),
    }));

    const menu = Menu.buildFromTemplate([
      {
        label: translate(state.locale, 'tray.showPet'),
        click: () => this.callbacks.onShow(),
        enabled: !state.visible,
      },
      {
        label: translate(state.locale, 'tray.hidePet'),
        click: () => this.callbacks.onHide(),
        enabled: state.visible,
      },
      {
        label: translate(state.locale, state.ghostMode ? 'ui.disableGhostMode' : 'ui.enableGhostMode'),
        click: () => this.callbacks.onToggleGhostMode(),
      },
      { type: 'separator' },
      {
        label: 'Switch Pet',
        submenu: petSubmenu,
      },
      {
        label: 'Switch Theme',
        submenu: themeSubmenu,
      },
      {
        label: 'Quick Mute',
        type: 'checkbox',
        checked: state.muted,
        click: () => this.callbacks.onToggleMute(),
      },
      {
        label: dndActive ? `Do Not Disturb (${formatDndEndTime(state.dndUntil!)})` : 'Do Not Disturb',
        submenu: dndSubmenu,
      },
      { type: 'separator' },
      {
        label: 'Quick Actions',
        submenu: quickActionsSubmenu,
      },
      {
        label: 'Double-Click Action',
        submenu: doubleClickSubmenu,
      },
      { type: 'separator' },
      {
        label: translate(state.locale, state.paused ? 'ui.trayResume' : 'ui.trayPause'),
        click: () => this.callbacks.onTogglePause(),
      },
      {
        label: translate(state.locale, state.pomodoroRunning ? 'tray.pausePomodoro' : 'tray.resumePomodoro'),
        click: () => this.callbacks.onTogglePomodoro(),
      },
      {
        label: translate(state.locale, 'tray.settings'),
        click: () => this.callbacks.onOpenSettings(),
      },
      { type: 'separator' },
      {
        label: translate(state.locale, 'ui.trayQuit'),
        click: () => this.callbacks.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  public destroy(): void {
    this.tray.destroy();
  }
}
