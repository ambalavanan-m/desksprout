import fs from 'node:fs';
import path from 'node:path';
import { DailySummaryEntry } from '../shared/types';

export const DEFAULT_MAX_BACKUPS = 3;

/**
 * Writes data to a temporary sibling file and atomically renames it into place
 * so an unexpected shutdown or crash cannot leave a truncated target file.
 */
export function writeFileAtomicSync(filePath: string, data: string | Buffer): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, data);
    fs.renameSync(tmpPath, filePath);
  } catch (error) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // Ignore cleanup failure for temporary file.
    }
    throw error;
  }
}

function escapeBackupPrefix(baseName: string): string {
  return baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatBackupTimestamp(date: Date): string {
  const pad = (value: number, width = 2) => String(value).padStart(width, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
    '-',
    pad(date.getMilliseconds(), 3),
  ].join('');
}

/**
 * Copies `sourcePath` into `backupDir` with a timestamped `.bak` filename and
 * trims older backups so at most `maxBackups` rolling copies are kept on disk.
 */
export function createRollingBackup(
  sourcePath: string,
  backupDir: string,
  maxBackups = DEFAULT_MAX_BACKUPS,
  now: Date = new Date()
): string | null {
  try {
    if (!fs.existsSync(sourcePath)) return null;
    const safeMax = Math.max(1, Math.round(maxBackups));
    fs.mkdirSync(backupDir, { recursive: true });

    const baseName = path.basename(sourcePath);
    const stamp = formatBackupTimestamp(now);
    let backupName = `${baseName}.${stamp}.bak`;
    let backupPath = path.join(backupDir, backupName);
    let suffix = 1;
    while (fs.existsSync(backupPath)) {
      backupName = `${baseName}.${stamp}-${suffix}.bak`;
      backupPath = path.join(backupDir, backupName);
      suffix += 1;
    }

    fs.copyFileSync(sourcePath, backupPath);

    const pattern = new RegExp(`^${escapeBackupPrefix(baseName)}\\..+\\.bak$`);
    const existing = fs
      .readdirSync(backupDir)
      .filter((name) => pattern.test(name))
      .sort((a, b) => b.localeCompare(a));

    for (const stale of existing.slice(safeMax)) {
      try {
        fs.unlinkSync(path.join(backupDir, stale));
      } catch {
        // Ignore individual stale backup deletion failures.
      }
    }

    return backupPath;
  } catch {
    return null;
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatActivitySummaryCsv(summaries: DailySummaryEntry[]): string {
  const headers = [
    'day',
    'coding',
    'design',
    'writing',
    'communication',
    'media',
    'research',
    'general',
    'idle',
    'focus_seconds',
    'completed_sessions',
  ];
  const lines = [headers.join(',')];
  for (const row of summaries) {
    lines.push(
      [
        row.day,
        row.coding,
        row.design,
        row.writing,
        row.communication,
        row.media,
        row.research,
        row.general,
        row.idle,
        row.focusSeconds,
        row.completedSessions,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n') + '\n';
}
