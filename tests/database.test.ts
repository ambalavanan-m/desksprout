import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { ActivityDatabase, formatLocalDay } from '../src/main/database';

const tempDirs: string[] = [];

function makeTempDbPath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-db-'));
  tempDirs.push(dir);
  return path.join(dir, 'desksprout.db');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('ActivityDatabase', () => {
  it('accumulates daily category totals and fills missing days with zeros', async () => {
    const dbPath = makeTempDbPath();
    const db = new ActivityDatabase({ dbPath });
    await db.init();

    const today = new Date(2026, 11, 24);
    const todayKey = formatLocalDay(today);
    const yesterdayKey = formatLocalDay(new Date(2026, 11, 23));

    db.addActivitySeconds('coding', 120, todayKey);
    db.addActivitySeconds('coding', 60, todayKey);
    db.addActivitySeconds('general', 45, todayKey);
    db.addActivitySeconds('idle', 300, yesterdayKey);
    // Non-positive or non-finite values should be ignored safely.
    db.addActivitySeconds('coding', 0, todayKey);
    db.addActivitySeconds('coding', -15, todayKey);

    const recent = db.getRecentSummaries(3, today);
    expect(recent).toHaveLength(3);
    expect(recent[0]).toEqual({
      day: '2026-12-22', coding: 0, design: 0, writing: 0, communication: 0, media: 0, research: 0, general: 0, idle: 0, focusSeconds: 0, completedSessions: 0,
    });
    expect(recent[1]).toEqual({
      day: '2026-12-23', coding: 0, design: 0, writing: 0, communication: 0, media: 0, research: 0, general: 0, idle: 300, focusSeconds: 0, completedSessions: 0,
    });
    expect(recent[2]).toEqual({
      day: '2026-12-24', coding: 180, design: 0, writing: 0, communication: 0, media: 0, research: 0, general: 45, idle: 0, focusSeconds: 0, completedSessions: 0,
    });

    db.close();
  });

  it('persists summaries and reaction cooldowns across reopen', async () => {
    const dbPath = makeTempDbPath();
    const db1 = new ActivityDatabase({ dbPath });
    await db1.init();

    db1.addActivitySeconds('coding', 90, '2026-12-24');
    db1.setReactionCooldown('deep-focus', 1700000000000);
    db1.setReactionCooldown('take-a-break', 1700000500000);
    db1.close();

    expect(fs.existsSync(dbPath)).toBe(true);

    const db2 = new ActivityDatabase({ dbPath });
    await db2.init();

    const summaries = db2.getRecentSummaries(1, new Date(2026, 11, 24));
    expect(summaries).toEqual([{
      day: '2026-12-24',
      coding: 90,
      design: 0,
      writing: 0,
      communication: 0,
      media: 0,
      research: 0,
      general: 0,
      idle: 0,
      focusSeconds: 0,
      completedSessions: 0,
    }]);

    const cooldowns = db2.getReactionCooldowns();
    expect(cooldowns).toEqual({
      'deep-focus': 1700000000000,
      'take-a-break': 1700000500000,
    });

    db2.close();
  });

  it('updates existing reaction cooldown timestamp in place', async () => {
    const dbPath = makeTempDbPath();
    const db = new ActivityDatabase({ dbPath });
    await db.init();

    db.setReactionCooldown('sleepy-idle', 1000);
    db.setReactionCooldown('sleepy-idle', 5000);

    expect(db.getReactionCooldowns()).toEqual({ 'sleepy-idle': 5000 });
    db.close();
  });

  it('tracks and removes uncategorized process counts without raw history', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();

    db.recordUncategorizedProcess('MysteryApp.exe', 1000);
    db.recordUncategorizedProcess('mysteryapp', 2000);
    db.recordUncategorizedProcess('othertool.exe', 1500);

    expect(db.getUncategorizedCounts(10)).toEqual([
      { processName: 'mysteryapp', count: 2, lastSeenAt: 2000 },
      { processName: 'othertool', count: 1, lastSeenAt: 1500 },
    ]);

    expect(db.removeUncategorizedProcess('mysteryapp')).toBe(true);
    expect(db.getUncategorizedCounts(10)).toEqual([
      { processName: 'othertool', count: 1, lastSeenAt: 1500 },
    ]);

    db.clearActivityHistory();
    expect(db.getUncategorizedCounts(10)).toEqual([]);
    db.close();
  });

  it('saves and reloads scratchpad markdown', async () => {
    const dbPath = makeTempDbPath();
    const db = new ActivityDatabase({ dbPath });
    await db.init();
    const markdown = '# Notes\n\n- Local scratchpad';
    db.saveScratchpad(markdown);
    expect(db.getScratchpad()).toBe(markdown);
    db.close();

    const reopened = new ActivityDatabase({ dbPath });
    await reopened.init();
    expect(reopened.getScratchpad()).toBe(markdown);
    reopened.close();
  });

  it('pads 30-day summaries and includes locally completed focus sessions', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    db.recordPomodoroFocusSession(1500, new Date(2026, 11, 1));
    db.addActivitySeconds('coding', 120, '2026-12-30');

    const recent = db.getRecentSummaries(30, new Date(2026, 11, 30));
    expect(recent).toHaveLength(30);
    expect(recent[0]).toMatchObject({
      day: '2026-12-01',
      focusSeconds: 1500,
      completedSessions: 1,
      coding: 0,
    });
    expect(recent[28]).toMatchObject({
      day: '2026-12-29',
      focusSeconds: 0,
      completedSessions: 0,
    });
    expect(recent[29]).toMatchObject({ day: '2026-12-30', coding: 120 });
    db.close();
  });

  it('persists the daily session count and schedules a long break every fourth focus session', async () => {
    const dbPath = makeTempDbPath();
    const db = new ActivityDatabase({ dbPath });
    await db.init();
    const day = new Date(2026, 11, 30);

    expect(db.recordPomodoroFocusSession(1500, day)).toMatchObject({
      completedSessionsToday: 1,
      shouldTakeLongBreak: false,
    });
    expect(db.recordPomodoroFocusSession(1500, day).shouldTakeLongBreak).toBe(false);
    expect(db.recordPomodoroFocusSession(1500, day).shouldTakeLongBreak).toBe(false);
    expect(db.recordPomodoroFocusSession(1500, day).shouldTakeLongBreak).toBe(true);
    expect(db.getTodayPomodoroSessions(day)).toBe(4);
    db.close();

    const reopened = new ActivityDatabase({ dbPath });
    await reopened.init();
    expect(reopened.getTodayPomodoroSessions(day)).toBe(4);
    expect(reopened.recordPomodoroFocusSession(1500, day).shouldTakeLongBreak).toBe(false);
    reopened.clearActivityHistory();
    expect(reopened.getTodayPomodoroSessions(day)).toBe(0);
    expect(reopened.recordPomodoroFocusSession(1500, day).shouldTakeLongBreak).toBe(false);
    reopened.close();
  });

  it('adds, lists, toggles, finds due, marks reminded, and deletes todos', async () => {
    const dbPath = makeTempDbPath();
    const db = new ActivityDatabase({ dbPath });
    await db.init();

    const now = 1_700_000_000_000;
    const item = db.addTodo('Drink water', now - 1000, 'none', 'normal', now - 5000);
    expect(item.id).toBeGreaterThan(0);
    expect(item.done).toBe(false);

    const due = db.getDueTodos(now);
    expect(due).toHaveLength(1);
    expect(due[0].text).toBe('Drink water');

    db.markTodoReminded(item.id, now);
    expect(db.getDueTodos(now)).toHaveLength(0);

    const toggled = db.toggleTodo(item.id);
    expect(toggled?.done).toBe(true);

    expect(db.listTodos()).toHaveLength(1);
    expect(db.deleteTodo(item.id)).toBe(true);
    expect(db.listTodos()).toHaveLength(0);

    db.close();
  });

  it('migrates existing todo rows with safe defaults without losing them', async () => {
    const dbPath = makeTempDbPath();
    const SQL = await initSqlJs();
    const legacy = new SQL.Database();
    legacy.run(`
      CREATE TABLE todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        due_at INTEGER,
        done INTEGER NOT NULL DEFAULT 0,
        reminded_at INTEGER,
        created_at INTEGER NOT NULL
      );
      INSERT INTO todos (text, due_at, done, reminded_at, created_at)
      VALUES ('Legacy task', 1700000000000, 0, NULL, 1699999990000);
    `);
    fs.writeFileSync(dbPath, Buffer.from(legacy.export()));
    legacy.close();

    const db = new ActivityDatabase({ dbPath });
    await db.init();
    expect(db.listTodos()).toEqual([{
      id: 1,
      text: 'Legacy task',
      dueAt: 1700000000000,
      done: false,
      remindedAt: null,
      createdAt: 1699999990000,
      completedAt: null,
      recurrence: 'none',
      priority: 'normal',
      tag: '',
      parentId: null,
      sortOrder: 0,
    }]);
    db.close();
  });

  it('schedules the next weekday occurrence when a recurring task is completed', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    const fridayMorning = new Date(2026, 0, 9, 9, 0, 0, 0).getTime();
    const now = new Date(2026, 0, 9, 10, 0, 0, 0).getTime();
    const item = db.addTodo('Daily review', fridayMorning, 'weekdays', 'high', now - 1000);

    expect(db.toggleTodo(item.id, now)?.done).toBe(true);
    const active = db.listTodos().filter((todo) => !todo.done);
    expect(active).toHaveLength(1);
    expect(active[0].text).toBe('Daily review');
    expect(active[0].priority).toBe('high');
    expect(new Date(active[0].dueAt!).getDay()).toBe(1);
    expect(new Date(active[0].dueAt!).getHours()).toBe(9);
    db.close();
  });

  it('snoozes a triggered reminder and clears its reminder marker', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    const now = 1_700_000_000_000;
    const item = db.addTodo('Stretch', now - 1000, 'none', 'normal', now - 5000);
    db.markTodoReminded(item.id, now);

    expect(db.snoozeTodo(item.id, '10m', now)).toBe(true);
    expect(db.getDueTodos(now + 9 * 60_000)).toHaveLength(0);
    expect(db.getDueTodos(now + 10 * 60_000)).toHaveLength(1);
    expect(db.listTodos()[0].remindedAt).toBeNull();
    db.close();
  });

  it('updates todo text, due time, recurrence, and priority', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    const item = db.addTodo('Old task', null);

    const updated = db.updateTodo(item.id, 'Updated task', 1_800_000_000_000, 'weekly', 'high');
    expect(updated).toMatchObject({
      text: 'Updated task',
      dueAt: 1_800_000_000_000,
      recurrence: 'weekly',
      priority: 'high',
      remindedAt: null,
    });
    db.close();
  });

  it('computes 30d/90d focus heatmap, weekly comparison, and focus streaks without process names', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    const ref = new Date(2027, 0, 10); // 2027-01-10

    // Current streak of 3 days: Jan 8, 9, 10
    db.recordPomodoroFocusSession(1800, new Date(2027, 0, 10));
    db.recordPomodoroFocusSession(900, new Date(2027, 0, 9));
    db.addActivitySeconds('coding', 1200, '2027-01-08');
    db.incrementBreaksTaken(2, '2027-01-10');

    // Prior week (Dec 28 - Jan 3): 1 session, 1 break
    db.recordPomodoroFocusSession(1500, new Date(2027, 0, 2));
    db.incrementBreaksTaken(1, '2027-01-02');

    // Earlier longest streak of 4 days: Dec 10, 11, 12, 13
    db.addActivitySeconds('writing', 600, '2026-12-10');
    db.addActivitySeconds('writing', 600, '2026-12-11');
    db.addActivitySeconds('writing', 600, '2026-12-12');
    db.addActivitySeconds('writing', 600, '2026-12-13');

    // Idle-only day should NOT count toward focus streak or heatmap intensity
    db.addActivitySeconds('idle', 3600, '2027-01-07');

    const insights = db.getActivityInsights(ref);
    expect(insights.heatmap30).toHaveLength(30);
    expect(insights.heatmap90).toHaveLength(90);

    const todayCell = insights.heatmap30[insights.heatmap30.length - 1];
    expect(todayCell).toMatchObject({
      day: '2027-01-10',
      focusSeconds: 1800,
      completedSessions: 1,
      level: 4,
    });
    const idleCell = insights.heatmap30.find((c) => c.day === '2027-01-07');
    expect(idleCell?.level).toBe(0);
    expect(idleCell?.intensitySeconds).toBe(0);

    expect(insights.weeklyComparison).toEqual({
      thisWeek: { focusSeconds: 2700, completedSessions: 2, breaksTaken: 2 },
      lastWeek: { focusSeconds: 1500, completedSessions: 1, breaksTaken: 1 },
    });

    expect(insights.streaks).toEqual({
      currentStreak: 3,
      longestStreak: 4,
      totalActiveDays: 8,
    });

    // Verify no raw process name or window title keys exist
    const json = JSON.stringify(insights);
    expect(json).not.toMatch(/processName|process_name|windowTitle|window_title/i);
    db.close();
  });

  it('prunes old aggregated rows when retentionDays > 0 and keeps everything for 0', async () => {
    const db = new ActivityDatabase({ dbPath: makeTempDbPath() });
    await db.init();
    const ref = new Date(2027, 0, 15);

    db.addActivitySeconds('coding', 120, '2026-11-01'); // 75 days old
    db.recordPomodoroFocusSession(1500, new Date(2026, 10, 1));
    db.incrementBreaksTaken(1, '2026-11-01');

    db.addActivitySeconds('coding', 300, '2027-01-10'); // 5 days old
    db.recordPomodoroFocusSession(1800, new Date(2027, 0, 10));
    db.incrementBreaksTaken(2, '2027-01-10');

    expect(db.pruneOldData(0, ref)).toBe(0);
    expect(db.pruneOldData(30, ref)).toBe(3);

    const remaining = db.getRecentSummaries(90, ref);
    const oldDay = remaining.find((r) => r.day === '2026-11-01');
    const recentDay = remaining.find((r) => r.day === '2027-01-10');
    expect(oldDay?.coding).toBe(0);
    expect(oldDay?.focusSeconds).toBe(0);
    expect(recentDay?.coding).toBe(300);
    expect(recentDay?.focusSeconds).toBe(1800);
    db.close();
  });
});
