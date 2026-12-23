import { AppSettings, DEFAULT_SETTINGS, PetPosition } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function sanitizePosition(value: unknown): PetPosition {
  if (!isRecord(value)) {
    return { ...DEFAULT_SETTINGS.petPosition };
  }
  const x = typeof value.x === 'number' && Number.isFinite(value.x) ? Math.round(value.x) : null;
  const y = typeof value.y === 'number' && Number.isFinite(value.y) ? Math.round(value.y) : null;
  return { x, y };
}

function sanitizeExcludedApps(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase().replace(/\.exe$/i, '');
    if (!normalized || normalized.length > 100 || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

export function sanitizeSettingsPatch(patch: unknown): Partial<AppSettings> {
  if (!isRecord(patch)) {
    return {};
  }
  const clean: Partial<AppSettings> = {};

  if (typeof patch.trackingConsent === 'boolean') {
    clean.trackingConsent = patch.trackingConsent;
  }
  if (typeof patch.trackingPaused === 'boolean') {
    clean.trackingPaused = patch.trackingPaused;
  }
  if (typeof patch.consentPromptDismissed === 'boolean') {
    clean.consentPromptDismissed = patch.consentPromptDismissed;
  }
  if (typeof patch.muted === 'boolean') {
    clean.muted = patch.muted;
  }
  if (typeof patch.petScale === 'number' && Number.isFinite(patch.petScale)) {
    clean.petScale = Number(clamp(patch.petScale, 0.7, 1.6).toFixed(2));
  }
  if (patch.petPosition !== undefined) {
    clean.petPosition = sanitizePosition(patch.petPosition);
  }
  if (typeof patch.idleThresholdSeconds === 'number' && Number.isFinite(patch.idleThresholdSeconds)) {
    clean.idleThresholdSeconds = Math.round(clamp(patch.idleThresholdSeconds, 30, 3600));
  }
  if (typeof patch.longSessionMinutes === 'number' && Number.isFinite(patch.longSessionMinutes)) {
    clean.longSessionMinutes = Math.round(clamp(patch.longSessionMinutes, 10, 240));
  }
  if (typeof patch.breakReminderMinutes === 'number' && Number.isFinite(patch.breakReminderMinutes)) {
    clean.breakReminderMinutes = Math.round(clamp(patch.breakReminderMinutes, 1, 120));
  }
  if (patch.excludedApps !== undefined) {
    clean.excludedApps = sanitizeExcludedApps(patch.excludedApps);
  }
  if (typeof patch.locale === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(patch.locale.trim())) {
    clean.locale = patch.locale.trim();
  }

  return clean;
}

export function mergeWithDefaults(raw: unknown): AppSettings {
  const patch = sanitizeSettingsPatch(raw);
  return {
    ...DEFAULT_SETTINGS,
    ...patch,
    petPosition: patch.petPosition ?? { ...DEFAULT_SETTINGS.petPosition },
    excludedApps: patch.excludedApps ?? [...DEFAULT_SETTINGS.excludedApps],
  };
}
