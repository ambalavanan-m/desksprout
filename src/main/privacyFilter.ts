import fs from 'node:fs';
import path from 'node:path';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  CategoryOverrides,
  DEFAULT_ENABLED_EXCLUSION_GROUPS,
  EXCLUSION_GROUP_IDS,
  ExclusionGroupId,
  ExclusionPresetGroup,
  PrivacySkipReason,
} from '../shared/types';
import { sanitizeCategoryOverrides } from '../shared/validation';

export interface ExclusionsData {
  passwordManagers?: string[];
  cryptoWallets?: string[];
  finance?: string[];
  privateBrowsers?: string[];
  remoteVpn?: string[];
}

const EXCLUSION_GROUP_META: Record<ExclusionGroupId, { label: string; description: string }> = {
  passwordManagers: {
    label: 'Password Managers',
    description: 'Vaults and authenticator apps (1Password, Bitwarden, KeePass, Authy, etc.).',
  },
  cryptoWallets: {
    label: 'Crypto Wallets',
    description: 'Desktop crypto wallet apps (Electrum, Exodus, Ledger Live, Trezor Suite, etc.).',
  },
  finance: {
    label: 'Banking & Finance',
    description: 'Personal finance and banking desktop apps (Quicken, GnuCash, Ledger, etc.).',
  },
  privateBrowsers: {
    label: 'Private Browsers',
    description: 'Privacy-focused browsers (Tor, Brave, LibreWolf, Mullvad Browser, etc.).',
  },
  remoteVpn: {
    label: 'Remote Desktop & VPN',
    description: 'Remote access tools and VPN clients (AnyDesk, TeamViewer, WireGuard, etc.).',
  },
};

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

export function getExclusionPresets(data?: ExclusionsData): ExclusionPresetGroup[] {
  const source =
    data ??
    loadDataJson<ExclusionsData>('exclusions.json', {
      passwordManagers: [],
      cryptoWallets: [],
      finance: [],
      privateBrowsers: [],
      remoteVpn: [],
    });

  return EXCLUSION_GROUP_IDS.map((id) => {
    const rawList = Array.isArray(source[id]) ? source[id]! : [];
    const seen = new Set<string>();
    const apps: string[] = [];
    for (const name of rawList) {
      const normalized = normalizeProcessName(name);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      apps.push(normalized);
    }
    apps.sort();
    return {
      id,
      label: EXCLUSION_GROUP_META[id].label,
      description: EXCLUSION_GROUP_META[id].description,
      apps,
    };
  });
}

export function getDefaultExcludedApps(
  data?: ExclusionsData,
  enabledGroups: ExclusionGroupId[] = DEFAULT_ENABLED_EXCLUSION_GROUPS
): string[] {
  const isDefaultCall = !data && enabledGroups === DEFAULT_ENABLED_EXCLUSION_GROUPS;
  if (isDefaultCall && cachedDefaultExclusions) {
    return [...cachedDefaultExclusions];
  }
  const source =
    data ??
    loadDataJson<ExclusionsData>('exclusions.json', {
      passwordManagers: [],
      cryptoWallets: [],
      finance: [],
      privateBrowsers: [],
      remoteVpn: [],
    });

  const seen = new Set<string>();
  const result: string[] = [];
  for (const groupId of enabledGroups) {
    const entries = source[groupId];
    if (!Array.isArray(entries)) continue;
    for (const name of entries) {
      const normalized = normalizeProcessName(name);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      result.push(normalized);
    }
  }
  if (isDefaultCall) {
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

const NON_IDLE_CATEGORIES = new Set<ActivityCategory>(
  ACTIVITY_CATEGORIES.filter((c) => c !== 'idle')
);

/**
 * Loads user-defined process-name -> category overrides from `userData/categories.json`.
 * Never reads or stores window titles.
 */
export function loadUserCategoryOverrides(filePath: string): CategoryOverrides {
  try {
    if (!fs.existsSync(filePath)) return {};
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const record = parsed as { overrides?: unknown };
      return sanitizeCategoryOverrides(record.overrides !== undefined ? record.overrides : parsed);
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Saves sanitized user process-name -> category overrides to `userData/categories.json`.
 */
export function saveUserCategoryOverrides(
  filePath: string,
  rawOverrides: unknown
): CategoryOverrides {
  const clean = sanitizeCategoryOverrides(rawOverrides);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify({ overrides: clean }, null, 2), 'utf-8');
  return clean;
}

/**
 * Maps a normalized process name (or idle flag) to an activity category.
 * User overrides take precedence over bundled mappings; unknown processes
 * safely fall back to `general`.
 */
export function matchCategory(
  processName: string | null,
  options?: {
    isIdle?: boolean;
    categoriesData?: CategoriesData;
    userOverrides?: CategoryOverrides;
  }
): ActivityCategory {
  if (options?.isIdle) {
    return 'idle';
  }
  const normalized = normalizeProcessName(processName);
  if (!normalized) {
    return 'general';
  }

  if (options?.userOverrides && options.userOverrides[normalized]) {
    return options.userOverrides[normalized];
  }

  const data = options?.categoriesData ?? getBundledCategoriesData();
  const categories = data.categories ?? {};
  for (const [category, entries] of Object.entries(categories)) {
    if (!NON_IDLE_CATEGORIES.has(category as ActivityCategory) || !Array.isArray(entries)) {
      continue;
    }
    for (const entry of entries) {
      if (normalizeProcessName(entry) === normalized) {
        return category as ActivityCategory;
      }
    }
  }

  return ACTIVITY_CATEGORIES.includes(data.defaultCategory)
    ? data.defaultCategory
    : 'general';
}

/**
 * Returns true when a process matched either a user override or a bundled category list.
 */
export function isExplicitlyCategorized(
  processName: string | null,
  options?: {
    categoriesData?: CategoriesData;
    userOverrides?: CategoryOverrides;
  }
): boolean {
  const normalized = normalizeProcessName(processName);
  if (!normalized) return false;
  if (options?.userOverrides && options.userOverrides[normalized]) return true;

  const data = options?.categoriesData ?? getBundledCategoriesData();
  for (const [category, entries] of Object.entries(data.categories ?? {})) {
    if (!NON_IDLE_CATEGORIES.has(category as ActivityCategory) || !Array.isArray(entries)) {
      continue;
    }
    for (const entry of entries) {
      if (normalizeProcessName(entry) === normalized) {
        return true;
      }
    }
  }
  return false;
}
