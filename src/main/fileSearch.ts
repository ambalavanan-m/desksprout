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
const MAX_DEPTH = 4;
const CACHE_TTL_MS = 60000;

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
  limit = 16
): FileSearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const terms = normalized.split(/\s+/).filter(Boolean);

  const scored: Array<{ item: FileSearchResult; score: number }> = [];
  for (const item of entries) {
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

export class LocalFileSearch {
  private cache: FileSearchResult[] = [];
  private cacheKey = '';
  private cachedAt = 0;

  public query(term: string, folders: string[], limit = 16): FileSearchResult[] {
    const trimmed = term.trim();
    if (!trimmed) return [];

    const activeFolders = folders.length > 0 ? folders : getDefaultSearchFolders();
    const key = activeFolders.map((f) => path.resolve(f).toLowerCase()).sort().join('|');

    if (key !== this.cacheKey || Date.now() - this.cachedAt > CACHE_TTL_MS) {
      this.rebuildCache(activeFolders);
      this.cacheKey = key;
      this.cachedAt = Date.now();
    }

    return matchSearchEntries(this.cache, trimmed, limit);
  }

  public invalidate(): void {
    this.cachedAt = 0;
  }

  public getCacheCount(): number {
    return this.cache.length;
  }

  private rebuildCache(folders: string[]): void {
    const results: FileSearchResult[] = [];
    const seen = new Set<string>();

    const walk = (dir: string, depth: number) => {
      if (depth > MAX_DEPTH || results.length >= MAX_CACHE_ENTRIES) return;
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
          walk(fullPath, depth + 1);
        }
      }
    };

    for (const folder of folders) {
      walk(path.resolve(folder), 0);
    }
    this.cache = results;
  }
}
