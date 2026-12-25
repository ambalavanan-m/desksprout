import fs from 'node:fs';
import path from 'node:path';
import { ActivityCategory, PrivacySkipReason } from '../shared/types';

export interface ExclusionsData {
  passwordManagers: string[];
  finance: string[];
}

export interface CategoriesData {
  categories: Record<string, string[]>;
  defaultCategory: ActivityCategory;
}

export interface PrivacyCheckInput {
  trackingConsent: boolean;
  trackingPaused: boolean;
  processName: string | null;
  userExcludedApps?: string[];
  defaultExcludedApps?: string[];
}

export type PrivacyCheckResult =
  | { allowed: true; processName: string }
  | { allowed: false; reason: PrivacySkipReason };

function loadDataJson<T>(filename: string, fallback: T): T {
  const candidates = [
    path.resolve(__dirname, '../../data', filename),
    path.resolve(process.cwd(), 'data', filename),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(raw) as T;
      }
    } catch {
      // Fall through to next candidate or fallback.
    }
  }
  return fallback;
}

let cachedDefaultExclusions: string[] | null = null;
let cachedCategoriesData: CategoriesData | null = null;

function getBundledCategoriesData(): CategoriesData {
  if (!cachedCategoriesData) {
    cachedCategoriesData = loadDataJson<CategoriesData>('categories.json', {
      categories: { coding: [] },
      defaultCategory: 'general',
    });
  }
  return cachedCategoriesData;
}

/**
 * Normalizes a process or executable name to a bare lowercase identifier.
 * Strips directory paths (Windows or POSIX) and trailing `.exe`.
 */
export function normalizeProcessName(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const segments = trimmed.split(/[\\/]/);
  const base = segments[segments.length - 1] ?? '';
  return base.trim().toLowerCase().replace(/\.exe\.*$/i, '');
}

export function getDefaultExcludedApps(data?: ExclusionsData): string[] {
  const source =
    data ??
    loadDataJson<ExclusionsData>('exclusions.json', {
      passwordManagers: [],
      finance: [],
    });
  if (!data && cachedDefaultExclusions) {
    return [...cachedDefaultExclusions];
  }
  const combined = [...(source.passwordManagers ?? []), ...(source.finance ?? [])];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of combined) {
    const normalized = normalizeProcessName(name);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  if (!data) {
    cachedDefaultExclusions = result;
  }
  return [...result];
}

export function buildExcludedSet(
  userExcludedApps: string[] = [],
  defaultExcludedApps: string[] = getDefaultExcludedApps()
): Set<string> {
  const excluded = new Set<string>();
  for (const name of defaultExcludedApps) {
    const normalized = normalizeProcessName(name);
    if (normalized) excluded.add(normalized);
  }
  for (const name of userExcludedApps) {
    const normalized = normalizeProcessName(name);
    if (normalized) excluded.add(normalized);
  }
  return excluded;
}

/**
 * Strict privacy gate checked before any active-app observation is emitted.
 * - Requires explicit opt-in consent.
 * - Honors Pause immediately.
 * - Excludes bundled sensitive apps and user-configured exclusions.
 */
export function checkPrivacyFilter(input: PrivacyCheckInput): PrivacyCheckResult {
  if (!input.trackingConsent) {
    return { allowed: false, reason: 'no-consent' };
  }
  if (input.trackingPaused) {
    return { allowed: false, reason: 'paused' };
  }

  const normalized = normalizeProcessName(input.processName);
  if (!normalized) {
    return { allowed: false, reason: 'empty' };
  }

  const excludedSet = buildExcludedSet(
    input.userExcludedApps,
    input.defaultExcludedApps
  );
  if (excludedSet.has(normalized)) {
    return { allowed: false, reason: 'excluded' };
  }

  return { allowed: true, processName: normalized };
}

/**
 * Maps a normalized process name (or idle flag) to an activity category.
 * Unknown processes safely fall back to `general`.
 */
export function matchCategory(
  processName: string | null,
  options?: {
    isIdle?: boolean;
    categoriesData?: CategoriesData;
  }
): ActivityCategory {
  if (options?.isIdle) {
    return 'idle';
  }
  const normalized = normalizeProcessName(processName);
  if (!normalized) {
    return 'general';
  }

  const data = options?.categoriesData ?? getBundledCategoriesData();
  const codingList = data.categories?.coding ?? [];
  for (const entry of codingList) {
    if (normalizeProcessName(entry) === normalized) {
      return 'coding';
    }
  }

  return data.defaultCategory === 'coding' || data.defaultCategory === 'idle'
    ? data.defaultCategory
    : 'general';
}
