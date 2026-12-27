import path from 'node:path';
import { BrowserWindow } from 'electron';

export function createSettingsWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1040,
    height: 760,
    minWidth: 680,
    minHeight: 560,
    backgroundColor: '#101412',
    title: 'DeskSprout Settings',
    icon: path.join(__dirname, '../../../assets/icon.png'),
    autoHideMenuBar: true,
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

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event) => {
    event.preventDefault();
  });

  const htmlPath = path.join(__dirname, '../../renderer/settings/index.html');
  win.loadFile(htmlPath);

  win.once('ready-to-show', () => {
    win.show();
  });

  return win;
}
