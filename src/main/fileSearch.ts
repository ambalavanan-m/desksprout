import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FileSearchResult } from '../shared/types';

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.cache',
  '$recycle.bin',
  'system volume information',
  'appdata',
]);

const MAX_CACHE_ENTRIES = 12000;
const CACHE_TTL_MS = 60000;

export interface FileSearchOptions {
  extensions?: string[];
  excludeGlobs?: string[];
  maxDepth?: number;
}

export function getDefaultSearchFolders(): string[] {
  const home = os.homedir();
  const candidates = [
    path.join(home, 'Desktop'),
    path.join(home, 'Documents'),
    path.join(home, 'Downloads'),
  ];
  return candidates.filter((dir) => {
    try {
      return fs.existsSync(dir) && fs.statSync(dir).isDirectory();
    } catch {
      return false;
    }
  });
}

export function matchSearchEntries(
  entries: FileSearchResult[],
  query: string,
  limit = 16,
  extensions: string[] = []
): FileSearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const terms = normalized.split(/\s+/).filter(Boolean);
  const allowedExtensions = new Set(
    extensions.map((extension) => extension.trim().toLowerCase().replace(/^\*?\./, '').replace(/^\./, ''))
      .filter(Boolean)
  );

  const scored: Array<{ item: FileSearchResult; score: number }> = [];
  for (const item of entries) {
    if (
      allowedExtensions.size > 0 &&
      !item.isDirectory &&
      !allowedExtensions.has(path.extname(item.name).slice(1).toLowerCase())
    ) continue;
    const nameLower = item.name.toLowerCase();
    const pathLower = item.path.toLowerCase();
    if (!terms.every((t) => pathLower.includes(t))) continue;

    let score = 0;
    if (nameLower === normalized) score += 100;
    else if (nameLower.startsWith(normalized)) score += 60;
    else if (nameLower.includes(normalized)) score += 30;
    else score += 10;

    if (!item.isDirectory) score += 2;
    scored.push({ item, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.item.modifiedAt - a.item.modifiedAt;
  });

  return scored.slice(0, limit).map((s) => s.item);
}

function globToRegExp(pattern: string): RegExp {
  const normalized = pattern.replace(/^\/+|\/+$/g, '');
  const includeAnyPrefix = normalized.startsWith('**/');
  const includeAnyDescendant = normalized.endsWith('/**');
  const source = normalized
    .replace(/^\*\*\//, '')
    .replace(/\/\*\*$/, '')
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '[^/]')
    .replace(/\u0000/g, '.*');
  return new RegExp(
    `^(?:${includeAnyPrefix ? '(?:.*/)?' : ''}${source}${includeAnyDescendant ? '(?:/.*)?' : ''})$`,
    'i'
  );
}

function matchesExcludedPath(relativePath: string, patterns: RegExp[]): boolean {
  const normalizedPath = relativePath.replace(/\\/g, '/');
  return patterns.some((pattern) => pattern.test(normalizedPath) || pattern.test(normalizedPath.split('/').pop() ?? ''));
}

export class LocalFileSearch {
  private cache: FileSearchResult[] = [];
  private cacheKey = '';
  private cachedAt = 0;

  public query(
    term: string,
    folders: string[],
    limit = 16,
    options: FileSearchOptions = {}
  ): FileSearchResult[] {
    const trimmed = term.trim();
    if (!trimmed) return [];

    const activeFolders = folders.length > 0 ? folders : getDefaultSearchFolders();
    const maxDepth = Number.isFinite(options.maxDepth)
      ? Math.max(1, Math.min(10, Math.round(options.maxDepth!)))
      : 4;
    const excludedPatterns = (options.excludeGlobs ?? []).map((glob) => globToRegExp(glob.replace(/\\/g, '/')));
    const key = [
      ...activeFolders.map((f) => path.resolve(f).toLowerCase()).sort(),
      `depth:${maxDepth}`,
      ...(options.excludeGlobs ?? []).map((glob) => `exclude:${glob.toLowerCase()}`).sort(),
    ].join('|');

    if (key !== this.cacheKey || Date.now() - this.cachedAt > CACHE_TTL_MS) {
      this.rebuildCache(activeFolders, maxDepth, excludedPatterns);
      this.cacheKey = key;
      this.cachedAt = Date.now();
    }

    return matchSearchEntries(this.cache, trimmed, limit, options.extensions);
  }

  public invalidate(): void {
    this.cachedAt = 0;
  }

  public getCacheCount(): number {
    return this.cache.length;
  }

  private rebuildCache(folders: string[], maxDepth: number, excludedPatterns: RegExp[]): void {
    const results: FileSearchResult[] = [];
    const seen = new Set<string>();

    const walk = (dir: string, root: string, depth: number) => {
      if (depth > maxDepth || results.length >= MAX_CACHE_ENTRIES) return;
      let dirents: fs.Dirent[];
      try {
        dirents = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of dirents) {
        if (results.length >= MAX_CACHE_ENTRIES) break;
        const nameLower = entry.name.toLowerCase();
        if (entry.name.startsWith('.') && nameLower !== '.env') continue;
        if (entry.isDirectory() && SKIP_DIRS.has(nameLower)) continue;

        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(root, fullPath).replace(/\\/g, '/');
        if (matchesExcludedPath(relativePath, excludedPatterns)) continue;
        const normKey = fullPath.toLowerCase();
        if (seen.has(normKey)) continue;
        seen.add(normKey);

        let sizeBytes = 0;
        let modifiedAt = 0;
        try {
          const stat = fs.statSync(fullPath);
          sizeBytes = stat.size;
          modifiedAt = stat.mtimeMs;
        } catch {
          continue;
        }

        results.push({
          name: entry.name,
          path: fullPath,
          dir,
          isDirectory: entry.isDirectory(),
          sizeBytes,
          modifiedAt,
        });

        if (entry.isDirectory()) {
          walk(fullPath, root, depth + 1);
        }
      }
    };

    for (const folder of folders) {
      const root = path.resolve(folder);
      walk(root, root, 0);
    }
    this.cache = results;
  }
}
