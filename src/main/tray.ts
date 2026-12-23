import path from 'node:path';
import { Menu, Tray, nativeImage } from 'electron';

export interface TrayCallbacks {
  onShow: () => void;
  onHide: () => void;
  onTogglePause: () => void;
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

  constructor(callbacks: TrayCallbacks, paused: boolean, visible: boolean) {
    this.callbacks = callbacks;
    const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
    const fallbackPath = path.join(__dirname, '../../assets/icon.png');
    const loaded = nativeImage.createFromPath(iconPath);
    const loadedFallback = loaded.isEmpty() ? nativeImage.createFromPath(fallbackPath) : loaded;
    const icon = loadedFallback.isEmpty() ? createFallbackSproutIcon() : loadedFallback;

    this.tray = new Tray(icon);
    this.tray.setToolTip('DeskSprout — Offline Desktop Pet');
    this.updateMenu(paused, visible);

    this.tray.on('double-click', () => {
      this.callbacks.onShow();
    });
  }

  public updateMenu(paused: boolean, visible: boolean): void {
    const menu = Menu.buildFromTemplate([
      {
        label: 'Show Pet',
        click: () => this.callbacks.onShow(),
        enabled: !visible,
      },
      {
        label: 'Hide Pet',
        click: () => this.callbacks.onHide(),
        enabled: visible,
      },
      { type: 'separator' },
      {
        label: paused ? 'Resume Tracking' : 'Pause Tracking',
        click: () => this.callbacks.onTogglePause(),
      },
      {
        label: 'Settings...',
        click: () => this.callbacks.onOpenSettings(),
      },
      { type: 'separator' },
      {
        label: 'Quit DeskSprout',
        click: () => this.callbacks.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  public destroy(): void {
    this.tray.destroy();
  }
}
