export type AnimationState =
  | 'idle'
  | 'coding'
  | 'glasses'
  | 'sleepy'
  | 'yawn'
  | 'stretch'
  | 'wave'
  | 'happy';

export interface PetPosition {
  x: number | null;
  y: number | null;
}

export interface AppSettings {
  trackingConsent: boolean;
  trackingPaused: boolean;
  consentPromptDismissed: boolean;
  muted: boolean;
  petScale: number;
  petPosition: PetPosition;
  idleThresholdSeconds: number;
  longSessionMinutes: number;
  breakReminderMinutes: number;
  excludedApps: string[];
  locale: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  trackingConsent: false,
  trackingPaused: false,
  consentPromptDismissed: false,
  muted: false,
  petScale: 1.0,
  petPosition: { x: null, y: null },
  idleThresholdSeconds: 180,
  longSessionMinutes: 50,
  breakReminderMinutes: 5,
  excludedApps: [],
  locale: 'en',
};

export interface PetState {
  animation: AnimationState;
  bubbleText: string | null;
  muted: boolean;
  scale: number;
  trackingConsent: boolean;
  trackingPaused: boolean;
  consentPromptDismissed: boolean;
}

export const COMMUNITY_LINKS = {
  discord: 'https://discord.gg/6cZUxZyX25',
} as const;

export type ExternalLinkKey = keyof typeof COMMUNITY_LINKS;

export interface DeskSproutAPI {
  pet: {
    setIgnoreMouseEvents: (ignore: boolean) => void;
    savePosition: (x: number, y: number) => Promise<void>;
    moveBy: (dx: number, dy: number) => void;
    getState: () => Promise<PetState>;
    onStateChange: (cb: (state: PetState) => void) => () => void;
    setConsent: (accepted: boolean) => Promise<PetState>;
  };
  settings: {
    get: () => Promise<AppSettings>;
    update: (patch: Partial<AppSettings>) => Promise<AppSettings>;
    open: () => Promise<void>;
  };
  tracking: {
    togglePause: () => Promise<boolean>;
  };
  links: {
    openExternal: (key: ExternalLinkKey) => Promise<void>;
  };
}
