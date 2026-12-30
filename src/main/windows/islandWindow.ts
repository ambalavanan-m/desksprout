import path from 'node:path';
import { BrowserWindow } from 'electron';
import { IslandPosition } from '../../shared/types';
import { stripWin32TitleBar } from './win32Borderless';
import { resolveDisplay } from './petWindow';

export const ISLAND_COLLAPSED_WIDTH = 248;
export const ISLAND_COLLAPSED_HEIGHT = 48;
export const ISLAND_EXPANDED_WIDTH = 444;
export const ISLAND_EXPANDED_HEIGHT = 420;
const TOP_OFFSET = 6;
const SIDE_MARGIN = 16;

function getIslandBounds(
  expanded: boolean,
  position: IslandPosition = 'top-center',
  displayId = 'primary'
): { x: number; y: number; width: number; height: number } {
  const area = resolveDisplay(displayId).workArea;
  const width = Math.min(expanded ? ISLAND_EXPANDED_WIDTH : ISLAND_COLLAPSED_WIDTH, area.width);
  const height = Math.min(expanded ? ISLAND_EXPANDED_HEIGHT : ISLAND_COLLAPSED_HEIGHT, area.height);

  let x: number;
  if (position === 'top-left') {
    x = area.x + Math.min(SIDE_MARGIN, Math.max(0, area.width - width));
  } else if (position === 'top-right') {
    x = area.x + Math.max(0, area.width - width - SIDE_MARGIN);
  } else {
    x = area.x + Math.max(0, (area.width - width) / 2);
  }

  return {
    x: Math.round(x),
    y: Math.round(area.y + Math.min(TOP_OFFSET, Math.max(0, area.height - height))),
    width,
    height,
  };
}

export function createIslandWindow(position: IslandPosition = 'top-center', displayId = 'primary'): BrowserWindow {
  const bounds = getIslandBounds(false, position, displayId);

  const win = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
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
  win.setIgnoreMouseEvents(true, { forward: true });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  // Auto-collapse when the user clicks outside the island window.
  win.on('blur', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('island:requestCollapse');
    }
  });

  const htmlPath = path.join(__dirname, '../../renderer/island/index.html');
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

export function setIslandExpandedBounds(
  win: BrowserWindow,
  expanded: boolean,
  position: IslandPosition = 'top-center',
  displayId = 'primary'
): void {
  const bounds = getIslandBounds(expanded, position, displayId);
  win.setBounds(bounds, false);
  stripWin32TitleBar(win);
}
