import fs from 'node:fs';
import path from 'node:path';
import {
  ActivityCategory,
  ActivityObservation,
  AppSettings,
  ReactionRule,
  TriggeredReaction,
} from '../shared/types';
import { validateRules } from '../shared/validation';

const MS_PER_MINUTE = 60 * 1000;

export interface RuleEngineOptions {
  rules?: ReactionRule[];
  initialCooldowns?: Record<string, number>;
  getSettings?: () => Pick<AppSettings, 'longSessionMinutes' | 'breakReminderMinutes'> &
    Partial<Pick<AppSettings, 'reactionCategories'>>;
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
 * for `category: "any"` rules) and enforces cooldowns per rule ID.
 */
export class RuleEngine {
  private readonly rules: ReactionRule[];
  private readonly lastTriggeredAt = new Map<string, number>();
  private readonly getSettings?: () => Pick<AppSettings, 'longSessionMinutes' | 'breakReminderMinutes'> &
    Partial<Pick<AppSettings, 'reactionCategories'>>;

  private currentCategory: ActivityCategory | null = null;
  private categoryStartedAt: number | null = null;
  private activeStartedAt: number | null = null;

  constructor(options: RuleEngineOptions = {}) {
    if (options.rules) {
      const validation = validateRules(options.rules);
      this.rules = validation.valid ? validation.rules : [];
    } else {
      this.rules = loadDefaultRules();
    }
    this.getSettings = options.getSettings;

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
   * Evaluates a single privacy-approved observation against all validated rules.
   * Returns the first matching rule not currently on cooldown, or null.
   */
  public evaluate(observation: ActivityObservation): TriggeredReaction | null {
    const { category, timestamp } = observation;
    const categoryChanged = this.currentCategory !== null && this.currentCategory !== category;
    const returnedFromIdle = this.currentCategory === 'idle' && category !== 'idle';

    if (this.currentCategory !== category || this.categoryStartedAt === null) {
      this.currentCategory = category;
      this.categoryStartedAt = timestamp;
    }

    if (category === 'idle') {
      this.activeStartedAt = null;
    } else if (this.activeStartedAt === null) {
      this.activeStartedAt = timestamp;
    }

    const categoryElapsedMs = Math.max(0, timestamp - this.categoryStartedAt);
    const activeElapsedMs =
      this.activeStartedAt !== null ? Math.max(0, timestamp - this.activeStartedAt) : 0;

    const reactionFilters = this.getSettings?.().reactionCategories;
    if (reactionFilters && reactionFilters[category] === false) {
      return null;
    }

    for (const rule of this.rules) {
      if (!this.matchesCategory(rule, category)) continue;
      if (rule.when.onChange && !categoryChanged) continue;
      if (rule.id === 'welcome-back' && !returnedFromIdle) continue;

      const requiredMinutes = this.resolveThresholdMinutes(rule);
      const requiredMs = requiredMinutes * MS_PER_MINUTE;
      const elapsedMs = rule.when.category === 'any' ? activeElapsedMs : categoryElapsedMs;

      if (elapsedMs < requiredMs) continue;
      if (this.isOnCooldown(rule, timestamp)) continue;

      this.lastTriggeredAt.set(rule.id, timestamp);
      return {
        ruleId: rule.id,
        animation: rule.then.animation,
        ...(rule.then.say ? { say: rule.then.say } : {}),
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

  private resolveThresholdMinutes(rule: ReactionRule): number {
    const settings = this.getSettings?.();
    if (!settings) {
      return rule.when.minutes;
    }
    if (rule.id === 'take-a-break' && settings.longSessionMinutes > 0) {
      return settings.longSessionMinutes;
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
