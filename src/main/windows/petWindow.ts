import path from 'node:path';
import { BrowserWindow, screen } from 'electron';
import { PetPosition } from '../../shared/types';
import { stripWin32TitleBar } from './win32Borderless';

export const PET_WIDTH = 300;
export const PET_HEIGHT = 360;
const MARGIN = 24;

export function resolveDisplay(displayId: string = 'primary'): Electron.Display {
  if (displayId === 'primary') return screen.getPrimaryDisplay();
  return screen.getAllDisplays().find((display) => String(display.id) === displayId) ?? screen.getPrimaryDisplay();
}

export function clampPositionToDisplay(
  x: number,
  y: number,
  display: Electron.Display,
  width: number = PET_WIDTH,
  height: number = PET_HEIGHT
): { x: number; y: number } {
  const area = display.workArea;
  return {
    x: Math.round(Math.max(area.x, Math.min(x, area.x + area.width - width))),
    y: Math.round(Math.max(area.y, Math.min(y, area.y + area.height - height))),
  };
}

export function snapPositionToDisplay(
  x: number,
  y: number,
  display: Electron.Display,
  width: number = PET_WIDTH,
  height: number = PET_HEIGHT,
  threshold: number = 24
): { x: number; y: number } {
  const clamped = clampPositionToDisplay(x, y, display, width, height);
  const area = display.workArea;
  const maxX = Math.max(area.x, area.x + area.width - width);
  const maxY = Math.max(area.y, area.y + area.height - height);
  return {
    x: clamped.x - area.x <= threshold
      ? area.x
      : maxX - clamped.x <= threshold
        ? maxX
        : clamped.x,
    y: clamped.y - area.y <= threshold
      ? area.y
      : maxY - clamped.y <= threshold
        ? maxY
        : clamped.y,
  };
}

export function clampPositionToDisplays(
  x: number,
  y: number,
  width: number = PET_WIDTH,
  height: number = PET_HEIGHT
): { x: number; y: number } {
  const displays = screen.getAllDisplays();
  const centerX = x + width / 2;
  const centerY = y + height / 2;

  let targetDisplay = screen.getPrimaryDisplay();
  for (const display of displays) {
    const { x: dx, y: dy, width: dw, height: dh } = display.workArea;
    if (centerX >= dx && centerX <= dx + dw && centerY >= dy && centerY <= dy + dh) {
      targetDisplay = display;
      break;
    }
  }

  return clampPositionToDisplay(x, y, targetDisplay, width, height);
}

export function getDefaultPetPosition(display: Electron.Display): { x: number; y: number } {
  const area = display.workArea;
  return {
    x: Math.round(area.x + area.width - PET_WIDTH - MARGIN),
    y: Math.round(area.y + area.height - PET_HEIGHT - MARGIN),
  };
}

function getInitialPosition(saved: PetPosition, displayId: string): { x: number; y: number } {
  const display = resolveDisplay(displayId);
  if (saved.x !== null && saved.y !== null) {
    return clampPositionToDisplay(saved.x, saved.y, display);
  }
  return getDefaultPetPosition(display);
}

export function createPetWindow(savedPosition: PetPosition, displayId = 'primary'): BrowserWindow {
  const { x, y } = getInitialPosition(savedPosition, displayId);

  const win = new BrowserWindow({
    width: PET_WIDTH,
    height: PET_HEIGHT,
    x,
    y,
    title: '',
    transparent: true,
    frame: false,
    thickFrame: false,
    roundedCorners: false,
    autoHideMenuBar: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: false,
    },
  });

  win.setMenu(null);
  win.setMenuBarVisibility(false);
  win.setAlwaysOnTop(true, 'floating');

  // Start click-through on empty transparent areas while forwarding mouse move events.
  win.setIgnoreMouseEvents(true, { forward: true });

  // Block any unexpected external navigation or popup windows.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  const htmlPath = path.join(__dirname, '../../renderer/pet/index.html');
  win.loadFile(htmlPath);

  win.once('ready-to-show', () => {
    stripWin32TitleBar(win);
    win.showInactive();
  });

  win.on('show', () => {
    stripWin32TitleBar(win);
  });

  win.on('focus', () => {
    stripWin32TitleBar(win);
  });

  return win;
}
