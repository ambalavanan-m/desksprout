export const ANIMATION_STATES = [
  'idle',
  'coding',
  'glasses',
  'sleepy',
  'yawn',
  'stretch',
  'wave',
  'happy',
] as const;

export type AnimationState = (typeof ANIMATION_STATES)[number];

export const ACTIVITY_CATEGORIES = ['coding', 'general', 'idle'] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const RULE_CATEGORIES = ['coding', 'general', 'idle', 'any'] as const;

export type RuleCategory = (typeof RULE_CATEGORIES)[number];

export interface RuleCondition {
  category: RuleCategory;
  minutes: number;
  onChange?: boolean;
}

export interface RuleAction {
  animation: AnimationState;
  say: string;
}

export interface ReactionRule {
  id: string;
  when: RuleCondition;
  then: RuleAction;
  cooldownMinutes: number;
}

export interface TriggeredReaction {
  ruleId: string;
  animation: AnimationState;
  say: string;
  triggeredAt: number;
}

export type PrivacySkipReason = 'no-consent' | 'paused' | 'excluded' | 'empty';

export interface ActivityObservation {
  category: ActivityCategory;
  processName: string | null;
  idleSeconds: number;
  timestamp: number;
}

export interface DailySummaryEntry {
  day: string;
  coding: number;
  general: number;
  idle: number;
}

export interface Contributor {
  name: string;
  role: string;
  note?: string;
  url?: string;
}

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
    onChanged: (cb: (settings: AppSettings) => void) => () => void;
    open: () => Promise<void>;
  };
  tracking: {
    togglePause: () => Promise<boolean>;
  };
  summary: {
    getRecent: (days?: number) => Promise<DailySummaryEntry[]>;
  };
  exclusions: {
    getDefaults: () => Promise<string[]>;
  };
  contributors: {
    get: () => Promise<Contributor[]>;
  };
  links: {
    openExternal: (key: ExternalLinkKey) => Promise<void>;
  };
}
