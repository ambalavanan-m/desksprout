import path from 'node:path';
import { Menu, Tray, nativeImage } from 'electron';
import { translate } from '../shared/i18n';

export interface TrayCallbacks {
  onShow: () => void;
  onHide: () => void;
  onTogglePause: () => void;
  onTogglePomodoro: () => void;
  onToggleGhostMode: () => void;
  onOpenSettings: () => void;
  onQuit: () => void;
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

export class AppTray {
  private tray: Tray;
  private callbacks: TrayCallbacks;

  constructor(
    callbacks: TrayCallbacks,
    paused: boolean,
    visible: boolean,
    ghostMode: boolean,
    locale: string,
    pomodoroRunning: boolean
  ) {
    this.callbacks = callbacks;
    const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
    const fallbackPath = path.join(__dirname, '../../assets/icon.png');
    const loaded = nativeImage.createFromPath(iconPath);
    const loadedFallback = loaded.isEmpty() ? nativeImage.createFromPath(fallbackPath) : loaded;
    const icon = loadedFallback.isEmpty() ? createFallbackSproutIcon() : loadedFallback;

    this.tray = new Tray(icon);
    this.tray.setToolTip(translate(locale, 'ui.trayTooltip'));
    this.updateMenu(paused, visible, ghostMode, locale, pomodoroRunning);

    this.tray.on('double-click', () => {
      this.callbacks.onShow();
    });
  }

  public updateMenu(paused: boolean, visible: boolean, ghostMode: boolean, locale: string, pomodoroRunning: boolean): void {
    this.tray.setToolTip(translate(locale, 'ui.trayTooltip'));
    const menu = Menu.buildFromTemplate([
      {
        label: translate(locale, 'tray.showPet'),
        click: () => this.callbacks.onShow(),
        enabled: !visible,
      },
      {
        label: translate(locale, 'tray.hidePet'),
        click: () => this.callbacks.onHide(),
        enabled: visible,
      },
      {
        label: translate(locale, ghostMode ? 'ui.disableGhostMode' : 'ui.enableGhostMode'),
        click: () => this.callbacks.onToggleGhostMode(),
      },
      { type: 'separator' },
      {
        label: translate(locale, paused ? 'ui.trayResume' : 'ui.trayPause'),
        click: () => this.callbacks.onTogglePause(),
      },
      {
        label: translate(locale, pomodoroRunning ? 'tray.pausePomodoro' : 'tray.resumePomodoro'),
        click: () => this.callbacks.onTogglePomodoro(),
      },
      {
        label: translate(locale, 'tray.settings'),
        click: () => this.callbacks.onOpenSettings(),
      },
      { type: 'separator' },
      {
        label: translate(locale, 'ui.trayQuit'),
        click: () => this.callbacks.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  public destroy(): void {
    this.tray.destroy();
  }
}
