import { contextBridge, ipcRenderer } from 'electron';
import { AppSettings, DeskSproutAPI, ExternalLinkKey, PetState } from '../shared/types';

const api: DeskSproutAPI = {
  pet: {
    setIgnoreMouseEvents: (ignore: boolean) => {
      ipcRenderer.send('pet:setIgnoreMouseEvents', ignore);
    },
    moveBy: (dx: number, dy: number) => {
      ipcRenderer.send('pet:moveBy', { dx, dy });
    },
    savePosition: (x: number, y: number) => {
      return ipcRenderer.invoke('pet:savePosition', { x, y });
    },
    getState: () => {
      return ipcRenderer.invoke('pet:getState') as Promise<PetState>;
    },
    onStateChange: (cb: (state: PetState) => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: PetState) => {
        cb(state);
      };
      ipcRenderer.on('pet:stateChanged', listener);
      return () => {
        ipcRenderer.removeListener('pet:stateChanged', listener);
      };
    },
    setConsent: (accepted: boolean) => {
      return ipcRenderer.invoke('pet:setConsent', accepted) as Promise<PetState>;
    },
  },
  settings: {
    get: () => {
      return ipcRenderer.invoke('settings:get') as Promise<AppSettings>;
    },
    update: (patch: Partial<AppSettings>) => {
      return ipcRenderer.invoke('settings:update', patch) as Promise<AppSettings>;
    },
    open: () => {
      return ipcRenderer.invoke('settings:open') as Promise<void>;
    },
  },
  tracking: {
    togglePause: () => {
      return ipcRenderer.invoke('tracking:togglePause') as Promise<boolean>;
    },
  },
  links: {
    openExternal: (key: ExternalLinkKey) => {
      return ipcRenderer.invoke('links:openExternal', key) as Promise<void>;
    },
  },
};

contextBridge.exposeInMainWorld('deskSprout', api);
