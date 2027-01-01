import fs from 'node:fs';
import path from 'node:path';
import {
  ActivityCategory,
  ActivityObservation,
  AppSettings,
  ReactionRule,
  RuleHoursWindow,
  RuleTrigger,
  TriggeredReaction,
} from '../shared/types';
import { validateRules } from '../shared/validation';

const MS_PER_MINUTE = 60 * 1000;

export interface RuleEngineOptions {
  rules?: ReactionRule[];
  initialCooldowns?: Record<string, number>;
  getSettings?: () => Pick<AppSettings, 'longSessionMinutes' | 'breakReminderMinutes'> &
    Partial<Pick<AppSettings, 'reactionCategories' | 'wellnessPresets'>>;
  isFocusActive?: () => boolean;
}

export function resolveRuleTrigger(rule: ReactionRule): RuleTrigger {
  if (rule.when.trigger) return rule.when.trigger;
  if (rule.when.onChange) return 'category-change';
  return 'duration';
}

function parseMinutesOfDay(hhmm: string): number {
  const [hh, mm] = hhmm.split(':').map(Number);
  return hh * 60 + mm;
}

export function isWithinScheduleWindow(
  timestamp: number,
  days?: number[],
  hours?: RuleHoursWindow
): boolean {
  const date = new Date(timestamp);
  if (days && days.length > 0 && !days.includes(date.getDay())) {
    return false;
  }
  if (hours) {
    const currentMinutes = date.getHours() * 60 + date.getMinutes();
    const startMinutes = parseMinutesOfDay(hours.start);
    const endMinutes = parseMinutesOfDay(hours.end);
    if (startMinutes <= endMinutes) {
      if (currentMinutes < startMinutes || currentMinutes > endMinutes) {
        return false;
      }
    } else {
      // Overnight window (e.g. 22:00 -> 07:00)
      if (currentMinutes < startMinutes && currentMinutes > endMinutes) {
        return false;
      }
    }
  }
  return true;
}

export function loadDefaultRules(): ReactionRule[] {
  const candidates = [
    path.resolve(__dirname, '../../data/rules.json'),
    path.resolve(process.cwd(), 'data/rules.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      const result = validateRules(parsed);
      if (result.valid) {
        return result.rules;
      }
      console.warn(`[DeskSprout] Invalid rules.json at ${filePath}:`, result.errors.join('; '));
    } catch (err) {
      console.warn(`[DeskSprout] Failed to load rules.json at ${filePath}:`, err);
    }
  }
  return [];
}

/**
 * Pure, data-only rule engine.
 * Tracks continuous session duration per category (plus continuous active non-idle time
 * for `category: "any"` rules), evaluates generic triggers, schedules, priority,
 * focus-mode gating, rotating messages, and cooldowns per rule ID.
 */
export class RuleEngine {
  private readonly rules: ReactionRule[];
  private readonly lastTriggeredAt = new Map<string, number>();
  private readonly sayRotationIndex = new Map<string, number>();
  private readonly getSettings?: () => Pick<AppSettings, 'longSessionMinutes' | 'breakReminderMinutes'> &
    Partial<Pick<AppSettings, 'reactionCategories' | 'wellnessPresets'>>;
  private readonly isFocusActive?: () => boolean;
  private readonly snoozedUntil = new Map<string, number>();

  private currentCategory: ActivityCategory | null = null;
  private categoryStartedAt: number | null = null;
  private activeStartedAt: number | null = null;

  constructor(options: RuleEngineOptions = {}) {
    let loaded: ReactionRule[];
    if (options.rules) {
      const validation = validateRules(options.rules);
      loaded = validation.valid ? validation.rules : [];
    } else {
      loaded = loadDefaultRules();
    }
    // Stable sort by priority descending (higher priority evaluated first).
    this.rules = loaded
      .map((rule, index) => ({ rule, index }))
      .sort((a, b) => (b.rule.priority ?? 0) - (a.rule.priority ?? 0) || a.index - b.index)
      .map((entry) => entry.rule);

    this.getSettings = options.getSettings;
    this.isFocusActive = options.isFocusActive;

    if (options.initialCooldowns) {
      for (const [ruleId, timestamp] of Object.entries(options.initialCooldowns)) {
        if (typeof timestamp === 'number' && Number.isFinite(timestamp)) {
          this.lastTriggeredAt.set(ruleId, timestamp);
        }
      }
    }
  }

  public getRules(): readonly ReactionRule[] {
    return this.rules;
  }

  public getCooldownSnapshot(): Record<string, number> {
    const snapshot: Record<string, number> = {};
    for (const [id, ts] of this.lastTriggeredAt.entries()) {
      snapshot[id] = ts;
    }
    return snapshot;
  }

  /**
   * Resets continuous session timers (used on pause, consent revoke, or excluded app).
   * Cooldowns are intentionally preserved to avoid spamming reactions.
   */
  public resetSession(): void {
    this.currentCategory = null;
    this.categoryStartedAt = null;
    this.activeStartedAt = null;
  }

  /**
   * Snoozes a specific rule so it stays suppressed for `delayMs` and can
   * re-trigger immediately once that snooze expires (even if normally on a longer cooldown).
   */
  public snoozeRule(ruleId: string, delayMs: number, now: number = Date.now()): void {
    if (!ruleId || !Number.isFinite(delayMs) || delayMs <= 0) return;
    this.snoozedUntil.set(ruleId, now + delayMs);
    this.lastTriggeredAt.delete(ruleId);
  }

  /**
   * Resolves a rule's message text (single string or rotating array entry).
   */
  public pickSayMessage(rule: ReactionRule): string | undefined {
    const say = rule.then.say;
    if (typeof say === 'string') return say;
    if (Array.isArray(say) && say.length > 0) {
      const idx = this.sayRotationIndex.get(rule.id) ?? 0;
      const picked = say[idx % say.length];
      this.sayRotationIndex.set(rule.id, (idx + 1) % say.length);
      return picked;
    }
    return undefined;
  }

  /**
   * Evaluates a single privacy-approved observation against all validated rules.
   * Returns the highest-priority matching rule not currently on cooldown, or null.
   */
  public evaluate(observation: ActivityObservation): TriggeredReaction | null {
    const { category, timestamp } = observation;
    const categoryChanged = this.currentCategory !== null && this.currentCategory !== category;
    const returnedFromIdle = this.currentCategory === 'idle' && category !== 'idle';
    // How long the user was actually away, from local timestamps only
    // (category + idle duration; nothing leaves the machine).
    const idleAwayMs =
      returnedFromIdle && this.categoryStartedAt !== null
        ? Math.max(0, timestamp - this.categoryStartedAt)
        : 0;

    if (this.currentCategory !== category || this.categoryStartedAt === null) {
      this.currentCategory = category;
      this.categoryStartedAt = timestamp;
    }

    if (category === 'idle') {
      this.activeStartedAt = null;
    } else if (this.activeStartedAt === null) {
      this.activeStartedAt = timestamp;
    }

    const reactionFilters = this.getSettings?.().reactionCategories;
    if (reactionFilters && reactionFilters[category] === false) {
      return null;
    }

    const focusActive = this.isFocusActive?.() ?? false;
    const categoryElapsedMs = Math.max(0, timestamp - this.categoryStartedAt);
    const activeElapsedMs =
      this.activeStartedAt !== null ? Math.max(0, timestamp - this.activeStartedAt) : 0;

    for (const rule of this.rules) {
      if (rule.enabled === false) continue;
      if (!this.isPresetEnabled(rule)) continue;
      if (!this.matchesCategory(rule, category)) continue;
      if (focusActive && rule.when.duringFocus === false) continue;
      if (!isWithinScheduleWindow(timestamp, rule.when.days, rule.when.hours)) continue;

      const snoozeExpiry = this.snoozedUntil.get(rule.id);
      if (snoozeExpiry !== undefined) {
        if (timestamp < snoozeExpiry) continue;
        this.snoozedUntil.delete(rule.id);
      } else {
        const trigger = resolveRuleTrigger(rule);
        if (trigger === 'return-from-idle') {
          if (!returnedFromIdle) continue;
          // Only welcome back after a real break, not a 1-second blip:
          // rule.when.minutes (or the welcomeBack preset) is the
          // shortest time away that counts.
          if (idleAwayMs < this.resolveThresholdMinutes(rule) * MS_PER_MINUTE) continue;
        } else if (trigger === 'category-change') {
          if (!categoryChanged) continue;
          const requiredMs = this.resolveThresholdMinutes(rule) * MS_PER_MINUTE;
          const elapsedMs = rule.when.category === 'any' ? activeElapsedMs : categoryElapsedMs;
          if (elapsedMs < requiredMs) continue;
        } else {
          const requiredMs = this.resolveThresholdMinutes(rule) * MS_PER_MINUTE;
          const elapsedMs = rule.when.category === 'any' ? activeElapsedMs : categoryElapsedMs;
          if (elapsedMs < requiredMs) continue;
        }

        if (this.isOnCooldown(rule, timestamp)) continue;
      }

      this.lastTriggeredAt.set(rule.id, timestamp);
      const pickedSay = this.pickSayMessage(rule);
      return {
        ruleId: rule.id,
        animation: rule.then.animation,
        ...(pickedSay ? { say: pickedSay } : {}),
        ...(rule.then.sayKey ? { sayKey: rule.then.sayKey } : {}),
        triggeredAt: timestamp,
      };
    }

    return null;
  }

  private matchesCategory(rule: ReactionRule, category: ActivityCategory): boolean {
    if (rule.when.category === 'any') {
      return category !== 'idle';
    }
    return rule.when.category === category;
  }

  private isPresetEnabled(rule: ReactionRule): boolean {
    const presets = this.getSettings?.().wellnessPresets;
    if (!presets) return true;
    if (rule.id === 'eye-rest-reminder') return presets.eyeRest.enabled;
    if (rule.id === 'hydration-reminder') return presets.hydration.enabled;
    if (rule.id === 'posture-reminder') return presets.posture.enabled;
    if (rule.id === 'take-a-break') return presets.deskStretch.enabled;
    if (rule.id === 'welcome-back') return presets.welcomeBack?.enabled ?? true;
    return true;
  }

  private resolveThresholdMinutes(rule: ReactionRule): number {
    const settings = this.getSettings?.();
    if (!settings) {
      return rule.when.minutes;
    }
    const presets = settings.wellnessPresets;
    if (rule.id === 'eye-rest-reminder' && presets && presets.eyeRest.intervalMinutes > 0) {
      return presets.eyeRest.intervalMinutes;
    }
    if (rule.id === 'hydration-reminder' && presets && presets.hydration.intervalMinutes > 0) {
      return presets.hydration.intervalMinutes;
    }
    if (rule.id === 'posture-reminder' && presets && presets.posture.intervalMinutes > 0) {
      return presets.posture.intervalMinutes;
    }
    if (rule.id === 'take-a-break') {
      if (presets && presets.deskStretch.intervalMinutes > 0) {
        return presets.deskStretch.intervalMinutes;
      }
      if (settings.longSessionMinutes > 0) {
        return settings.longSessionMinutes;
      }
    }
    if (rule.id === 'welcome-back' && presets?.welcomeBack && presets.welcomeBack.intervalMinutes > 0) {
      return presets.welcomeBack.intervalMinutes;
    }
    if (rule.id === 'sleepy-idle' && settings.breakReminderMinutes > 0) {
      return settings.breakReminderMinutes;
    }
    return rule.when.minutes;
  }

  private isOnCooldown(rule: ReactionRule, now: number): boolean {
    if (rule.cooldownMinutes <= 0) return false;
    const last = this.lastTriggeredAt.get(rule.id);
    if (last === undefined) return false;
    return now - last < rule.cooldownMinutes * MS_PER_MINUTE;
  }
}
