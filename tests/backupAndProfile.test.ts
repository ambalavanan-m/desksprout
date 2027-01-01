import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createRollingBackup,
  formatActivitySummaryCsv,
  writeFileAtomicSync,
} from '../src/main/backup';
import { DEFAULT_SETTINGS } from '../src/shared/types';
import { validateFullProfile } from '../src/shared/validation';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-backup-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('atomic write and rolling backups', () => {
  it('writes files atomically without leaving a .tmp file', () => {
    const dir = makeTempDir();
    const target = path.join(dir, 'settings.json');
    writeFileAtomicSync(target, '{"ok":true}');

    expect(fs.readFileSync(target, 'utf-8')).toBe('{"ok":true}');
    expect(fs.existsSync(`${target}.tmp`)).toBe(false);
  });

  it('keeps only the last 3 rolling backups', () => {
    const dir = makeTempDir();
    const backupsDir = path.join(dir, 'backups');
    const source = path.join(dir, 'settings.json');

    for (let i = 1; i <= 5; i += 1) {
      fs.writeFileSync(source, JSON.stringify({ version: i }), 'utf-8');
      createRollingBackup(source, backupsDir, 3, new Date(2027, 0, 1, 12, 0, i));
    }

    const files = fs.readdirSync(backupsDir).filter((name) => name.endsWith('.bak'));
    expect(files).toHaveLength(3);
  });
});

describe('CSV export and full profile validation', () => {
  it('formats daily activity summaries as CSV', () => {
    const csv = formatActivitySummaryCsv([
      {
        day: '2027-01-01',
        coding: 3600,
        design: 0,
        writing: 120,
        communication: 0,
        media: 0,
        research: 60,
        general: 30,
        idle: 300,
        focusSeconds: 1500,
        completedSessions: 1,
      },
    ]);

    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe(
      'day,coding,design,writing,communication,media,research,general,idle,focus_seconds,completed_sessions'
    );
    expect(lines[1]).toBe('2027-01-01,3600,0,120,0,0,60,30,300,1500,1');
  });

  it('validates full profile exports strictly', () => {
    const valid = validateFullProfile({
      formatVersion: 1,
      exportedAt: '2027-01-01T10:00:00.000Z',
      version: '1.2.1',
      settings: { ...DEFAULT_SETTINGS, theme: 'nordic-frost', uiFontScale: 110 },
      rules: [
        {
          id: 'hydrate',
          when: { category: 'any', minutes: 45 },
          then: { animation: 'hydrate', say: 'Drink water!' },
          cooldownMinutes: 45,
        },
      ],
      todos: [
        {
          id: 1,
          text: 'Ship release',
          dueAt: null,
          done: false,
          remindedAt: null,
          createdAt: 1700000000000,
          completedAt: null,
          recurrence: 'none',
          priority: 'high',
          tag: 'work',
          parentId: null,
          sortOrder: 1,
        },
      ],
    });
    expect(valid.valid).toBe(true);
    if (valid.valid) {
      expect(valid.profile.settings.theme).toBe('nordic-frost');
      expect(valid.profile.rules).toHaveLength(1);
      expect(valid.profile.todos).toHaveLength(1);
    }

    expect(validateFullProfile({ formatVersion: 2, settings: {}, rules: [], todos: [] }).valid).toBe(false);
    expect(
      validateFullProfile({
        formatVersion: 1,
        extraKey: true,
        settings: {},
        rules: [],
        todos: [],
      }).valid
    ).toBe(false);
    expect(
      validateFullProfile({
        formatVersion: 1,
        settings: {},
        rules: [],
        todos: [{ text: '' }],
      }).valid
    ).toBe(false);
  });
});
