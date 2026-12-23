import { DeskSproutAPI } from '../shared/types';

declare global {
  interface Window {
    deskSprout: DeskSproutAPI;
  }
}

export {};
