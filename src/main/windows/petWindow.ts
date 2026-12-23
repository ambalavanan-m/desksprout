import path from 'node:path';
import { BrowserWindow, screen } from 'electron';
import { PetPosition } from '../../shared/types';

const PET_WIDTH = 280;
const PET_HEIGHT = 280;
const MARGIN = 24;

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

  const area = targetDisplay.workArea;
  const clampedX = Math.max(area.x, Math.min(x, area.x + area.width - width));
  const clampedY = Math.max(area.y, Math.min(y, area.y + area.height - height));
  return { x: Math.round(clampedX), y: Math.round(clampedY) };
}

function getInitialPosition(saved: PetPosition): { x: number; y: number } {
  if (saved.x !== null && saved.y !== null) {
    return clampPositionToDisplays(saved.x, saved.y);
  }
  const area = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(area.x + area.width - PET_WIDTH - MARGIN),
    y: Math.round(area.y + area.height - PET_HEIGHT - MARGIN),
  };
}

export function createPetWindow(savedPosition: PetPosition): BrowserWindow {
  const { x, y } = getInitialPosition(savedPosition);

  const win = new BrowserWindow({
    width: PET_WIDTH,
    height: PET_HEIGHT,
    x,
    y,
    transparent: true,
    frame: false,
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
    win.showInactive();
  });

  return win;
}
