import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  ActivityInsights,
  DailySummaryEntry,
  FocusStreakStats,
  HeatmapDayEntry,
  TodoItem,
  TodoPriority,
  TodoRecurrence,
  TodoSnooze,
  UncategorizedCountEntry,
  WeeklyBucketStats,
  WeeklyComparisonStats,
  WellnessDailyStats,
} from '../shared/types';
import { DEFAULT_MAX_BACKUPS, createRollingBackup, writeFileAtomicSync } from './backup';

export interface ActivityDatabaseOptions {
  dbPath: string;
  wasmPath?: string;
}

function resolveSqlWasmPath(explicit?: string): string | undefined {
  if (explicit && fs.existsSync(explicit)) {
    return explicit;
  }
  const candidates = [
    path.join(process.resourcesPath ?? '', 'sql-wasm.wasm'),
    path.resolve(__dirname, '../../node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function formatLocalDay(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Local SQLite persistence backed by `sql.js` (WASM fallback for zero native
 * rebuild issues on Windows / Node 26 / Electron 35).
 * Stores aggregated activity totals, todos, cooldown timestamps, and a local scratchpad.
 * Never stores window titles, keystrokes, or process-level history.
 */
export class ActivityDatabase {
  private readonly dbPath: string;
  private readonly wasmPath?: string;
  private sql: SqlJsStatic | null = null;
  private db: Database | null = null;
  private dirty = false;

  constructor(options: ActivityDatabaseOptions) {
    this.dbPath = options.dbPath;
    this.wasmPath = resolveSqlWasmPath(options.wasmPath);
  }

  public async init(): Promise<void> {
    if (this.db) return;

    this.sql = await initSqlJs(
      this.wasmPath
        ? {
            locateFile: () => this.wasmPath as string,
          }
        : undefined
    );

    if (fs.existsSync(this.dbPath)) {
      try {
        createRollingBackup(this.dbPath, path.join(path.dirname(this.dbPath), 'backups'), DEFAULT_MAX_BACKUPS);
        const buffer = fs.readFileSync(this.dbPath);
        this.db = new this.sql.Database(buffer);
      } catch {
        this.db = new this.sql.Database();
      }
    } else {
      this.db = new this.sql.Database();
    }

    this.db.run(`
      CREATE TABLE IF NOT EXISTS daily_summary (
        day TEXT NOT NULL,
        category TEXT NOT NULL,
        seconds INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, category)
      );

      CREATE TABLE IF NOT EXISTS uncategorized_counts (
        process_name TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0,
        last_seen_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reaction_log (
        rule_id TEXT PRIMARY KEY,
        last_triggered_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        due_at INTEGER,
        done INTEGER NOT NULL DEFAULT 0,
        reminded_at INTEGER,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS scratchpad (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        markdown TEXT NOT NULL DEFAULT ''
      );
      INSERT OR IGNORE INTO scratchpad (id, markdown) VALUES (1, '');

      CREATE TABLE IF NOT EXISTS pomodoro_daily (
        day TEXT PRIMARY KEY,
        completed_sessions INTEGER NOT NULL DEFAULT 0,
        focus_seconds INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS pomodoro_cycle (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        focus_sessions_since_long_break INTEGER NOT NULL DEFAULT 0
      );
      INSERT OR IGNORE INTO pomodoro_cycle (id, focus_sessions_since_long_break) VALUES (1, 0);

      CREATE TABLE IF NOT EXISTS wellness_daily (
        day TEXT PRIMARY KEY,
        breaks_taken INTEGER NOT NULL DEFAULT 0,
        hydration_glasses INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS todo_daily_completions (
        day TEXT PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0
      );
    `);
    const todoColumns = new Set(
      this.db
        .exec(`PRAGMA table_info(todos)`)[0]
        ?.values.map((row) => row[1])
        .filter((name): name is string => typeof name === 'string') ?? []
    );
    if (!todoColumns.has('recurrence')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN recurrence TEXT NOT NULL DEFAULT 'none'`);
    }
    if (!todoColumns.has('priority')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'`);
    }
    if (!todoColumns.has('tag')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN tag TEXT NOT NULL DEFAULT ''`);
    }
    if (!todoColumns.has('parent_id')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN parent_id INTEGER DEFAULT NULL`);
    }
    if (!todoColumns.has('sort_order')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0`);
    }
    if (!todoColumns.has('completed_at')) {
      this.db.run(`ALTER TABLE todos ADD COLUMN completed_at INTEGER DEFAULT NULL`);
    }
    this.flush();
  }

  public addActivitySeconds(category: ActivityCategory, seconds: number, day: string = formatLocalDay()): void {
    if (!this.db) return;
    const rounded = Math.round(seconds);
    if (!Number.isFinite(rounded) || rounded <= 0) return;

    this.db.run(
      `INSERT INTO daily_summary (day, category, seconds)
       VALUES (?, ?, ?)
       ON CONFLICT(day, category) DO UPDATE SET seconds = seconds + excluded.seconds`,
      [day, category, rounded]
    );
    this.dirty = true;
  }

  public getRecentSummaries(days = 7, referenceDate: Date = new Date()): DailySummaryEntry[] {
    if (!this.db) return [];
    const safeDays = Math.min(90, Math.max(1, Math.round(days)));

    const entriesByDay = new Map<string, DailySummaryEntry>();
    const orderedDays: string[] = [];
    for (let i = safeDays - 1; i >= 0; i -= 1) {
      const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - i);
      const dayKey = formatLocalDay(d);
      orderedDays.push(dayKey);
      entriesByDay.set(dayKey, {
        day: dayKey,
        coding: 0,
        design: 0,
        writing: 0,
        communication: 0,
        media: 0,
        research: 0,
        general: 0,
        idle: 0,
        focusSeconds: 0,
        completedSessions: 0,
      });
    }

    const minDay = orderedDays[0];
    const maxDay = orderedDays[orderedDays.length - 1];
    const stmt = this.db.prepare(
      `SELECT day, category, seconds
       FROM daily_summary
       WHERE day >= ? AND day <= ?
       ORDER BY day ASC`
    );
    stmt.bind([minDay, maxDay]);
    while (stmt.step()) {
      const row = stmt.getAsObject() as { day?: unknown; category?: unknown; seconds?: unknown };
      const day = typeof row.day === 'string' ? row.day : '';
      const category = row.category;
      const seconds = typeof row.seconds === 'number' && Number.isFinite(row.seconds) ? row.seconds : 0;
      const target = entriesByDay.get(day);
      if (!target) continue;
      if (typeof category === 'string' && ACTIVITY_CATEGORIES.includes(category as ActivityCategory)) {
        target[category as ActivityCategory] = seconds;
      }
    }
    stmt.free();

    const pomodoroStmt = this.db.prepare(
      `SELECT day, completed_sessions, focus_seconds
       FROM pomodoro_daily
       WHERE day >= ? AND day <= ?
       ORDER BY day ASC`
    );
    pomodoroStmt.bind([minDay, maxDay]);
    while (pomodoroStmt.step()) {
      const row = pomodoroStmt.getAsObject() as {
        day?: unknown;
        completed_sessions?: unknown;
        focus_seconds?: unknown;
      };
      const target = typeof row.day === 'string' ? entriesByDay.get(row.day) : undefined;
      if (!target) continue;
      target.completedSessions =
        typeof row.completed_sessions === 'number' && Number.isFinite(row.completed_sessions)
          ? row.completed_sessions
          : 0;
      target.focusSeconds =
        typeof row.focus_seconds === 'number' && Number.isFinite(row.focus_seconds) ? row.focus_seconds : 0;
    }
    pomodoroStmt.free();

    return orderedDays.map((day) => entriesByDay.get(day)!);
  }

  public recordPomodoroFocusSession(
    focusSeconds: number,
    completedAt: Date = new Date()
  ): { completedSessionsToday: number; shouldTakeLongBreak: boolean } {
    if (!this.db) return { completedSessionsToday: 0, shouldTakeLongBreak: false };
    const roundedSeconds = Math.round(focusSeconds);
    if (!Number.isFinite(roundedSeconds) || roundedSeconds <= 0) {
      return { completedSessionsToday: this.getTodayPomodoroSessions(completedAt), shouldTakeLongBreak: false };
    }

    const day = formatLocalDay(completedAt);
    this.db.run(
      `INSERT INTO pomodoro_daily (day, completed_sessions, focus_seconds)
       VALUES (?, 1, ?)
       ON CONFLICT(day) DO UPDATE SET
         completed_sessions = completed_sessions + 1,
         focus_seconds = focus_seconds + excluded.focus_seconds`,
      [day, roundedSeconds]
    );
    this.db.run(
      `UPDATE pomodoro_cycle
       SET focus_sessions_since_long_break = focus_sessions_since_long_break + 1
       WHERE id = 1`
    );
    const stmt = this.db.prepare(
      `SELECT focus_sessions_since_long_break FROM pomodoro_cycle WHERE id = 1`
    );
    stmt.step();
    const cycleSessions = Number(stmt.getAsObject().focus_sessions_since_long_break ?? 0);
    stmt.free();
    const shouldTakeLongBreak = cycleSessions >= 4;
    if (shouldTakeLongBreak) {
      this.db.run(`UPDATE pomodoro_cycle SET focus_sessions_since_long_break = 0 WHERE id = 1`);
    }
    this.dirty = true;
    this.flush();
    return {
      completedSessionsToday: this.getTodayPomodoroSessions(completedAt),
      shouldTakeLongBreak,
    };
  }

  public getTodayPomodoroSessions(referenceDate: Date = new Date()): number {
    if (!this.db) return 0;
    const stmt = this.db.prepare(`SELECT completed_sessions FROM pomodoro_daily WHERE day = ?`);
    stmt.bind([formatLocalDay(referenceDate)]);
    const count = stmt.step() ? Number(stmt.getAsObject().completed_sessions ?? 0) : 0;
    stmt.free();
    return Number.isFinite(count) ? count : 0;
  }

  public getWellnessStats(day: string = formatLocalDay()): WellnessDailyStats {
    if (!this.db) {
      return { day, breaksTaken: 0, hydrationGlasses: 0 };
    }
    const stmt = this.db.prepare(
      `SELECT breaks_taken, hydration_glasses FROM wellness_daily WHERE day = ?`
    );
    stmt.bind([day]);
    let breaksTaken = 0;
    let hydrationGlasses = 0;
    if (stmt.step()) {
      const row = stmt.getAsObject() as { breaks_taken?: unknown; hydration_glasses?: unknown };
      breaksTaken = typeof row.breaks_taken === 'number' && Number.isFinite(row.breaks_taken) ? row.breaks_taken : 0;
      hydrationGlasses =
        typeof row.hydration_glasses === 'number' && Number.isFinite(row.hydration_glasses)
          ? row.hydration_glasses
          : 0;
    }
    stmt.free();
    return { day, breaksTaken, hydrationGlasses };
  }

  public getFocusHeatmap(days: number, referenceDate: Date = new Date()): HeatmapDayEntry[] {
    if (!this.db) return [];
    const safeDays = Math.min(365, Math.max(1, Math.round(days)));

    const rawByDay = new Map<
      string,
      { focusSeconds: number; completedSessions: number; activitySeconds: number }
    >();
    const orderedDays: string[] = [];
    for (let i = safeDays - 1; i >= 0; i -= 1) {
      const d = new Date(
        referenceDate.getFullYear(),
        referenceDate.getMonth(),
        referenceDate.getDate() - i
      );
      const dayKey = formatLocalDay(d);
      orderedDays.push(dayKey);
      rawByDay.set(dayKey, { focusSeconds: 0, completedSessions: 0, activitySeconds: 0 });
    }

    const minDay = orderedDays[0];
    const maxDay = orderedDays[orderedDays.length - 1];

    const summaryStmt = this.db.prepare(
      `SELECT day, SUM(seconds) AS total_seconds
       FROM daily_summary
       WHERE day >= ? AND day <= ? AND category != 'idle'
       GROUP BY day`
    );
    summaryStmt.bind([minDay, maxDay]);
    while (summaryStmt.step()) {
      const row = summaryStmt.getAsObject() as { day?: unknown; total_seconds?: unknown };
      const target = typeof row.day === 'string' ? rawByDay.get(row.day) : undefined;
      if (target && typeof row.total_seconds === 'number' && Number.isFinite(row.total_seconds)) {
        target.activitySeconds = Math.max(0, Math.round(row.total_seconds));
      }
    }
    summaryStmt.free();

    const pomodoroStmt = this.db.prepare(
      `SELECT day, completed_sessions, focus_seconds
       FROM pomodoro_daily
       WHERE day >= ? AND day <= ?`
    );
    pomodoroStmt.bind([minDay, maxDay]);
    while (pomodoroStmt.step()) {
      const row = pomodoroStmt.getAsObject() as {
        day?: unknown;
        completed_sessions?: unknown;
        focus_seconds?: unknown;
      };
      const target = typeof row.day === 'string' ? rawByDay.get(row.day) : undefined;
      if (!target) continue;
      if (typeof row.completed_sessions === 'number' && Number.isFinite(row.completed_sessions)) {
        target.completedSessions = Math.max(0, Math.round(row.completed_sessions));
      }
      if (typeof row.focus_seconds === 'number' && Number.isFinite(row.focus_seconds)) {
        target.focusSeconds = Math.max(0, Math.round(row.focus_seconds));
      }
    }
    pomodoroStmt.free();

    let maxIntensity = 0;
    for (const dayKey of orderedDays) {
      const item = rawByDay.get(dayKey)!;
      const intensity = item.focusSeconds > 0 ? item.focusSeconds : item.activitySeconds;
      if (intensity > maxIntensity) maxIntensity = intensity;
    }

    return orderedDays.map((dayKey) => {
      const item = rawByDay.get(dayKey)!;
      const intensitySeconds = item.focusSeconds > 0 ? item.focusSeconds : item.activitySeconds;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (intensitySeconds > 0 && maxIntensity > 0) {
        const ratio = intensitySeconds / maxIntensity;
        if (ratio >= 0.75) level = 4;
        else if (ratio >= 0.5) level = 3;
        else if (ratio >= 0.25) level = 2;
        else level = 1;
      }
      return {
        day: dayKey,
        focusSeconds: item.focusSeconds,
        completedSessions: item.completedSessions,
        activitySeconds: item.activitySeconds,
        intensitySeconds,
        level,
      };
    });
  }

  private queryWeeklyBucket(startDay: string, endDay: string): WeeklyBucketStats {
    if (!this.db) {
      return { focusSeconds: 0, completedSessions: 0, breaksTaken: 0 };
    }
    let focusSeconds = 0;
    let completedSessions = 0;
    let breaksTaken = 0;

    const pomoStmt = this.db.prepare(
      `SELECT COALESCE(SUM(focus_seconds), 0) AS focus_seconds,
              COALESCE(SUM(completed_sessions), 0) AS completed_sessions
       FROM pomodoro_daily
       WHERE day >= ? AND day <= ?`
    );
    pomoStmt.bind([startDay, endDay]);
    if (pomoStmt.step()) {
      const row = pomoStmt.getAsObject() as { focus_seconds?: unknown; completed_sessions?: unknown };
      if (typeof row.focus_seconds === 'number' && Number.isFinite(row.focus_seconds)) {
        focusSeconds = Math.max(0, Math.round(row.focus_seconds));
      }
      if (typeof row.completed_sessions === 'number' && Number.isFinite(row.completed_sessions)) {
        completedSessions = Math.max(0, Math.round(row.completed_sessions));
      }
    }
    pomoStmt.free();

    const wellnessStmt = this.db.prepare(
      `SELECT COALESCE(SUM(breaks_taken), 0) AS breaks_taken
       FROM wellness_daily
       WHERE day >= ? AND day <= ?`
    );
    wellnessStmt.bind([startDay, endDay]);
    if (wellnessStmt.step()) {
      const row = wellnessStmt.getAsObject() as { breaks_taken?: unknown };
      if (typeof row.breaks_taken === 'number' && Number.isFinite(row.breaks_taken)) {
        breaksTaken = Math.max(0, Math.round(row.breaks_taken));
      }
    }
    wellnessStmt.free();

    return { focusSeconds, completedSessions, breaksTaken };
  }

  public getWeeklyComparison(referenceDate: Date = new Date()): WeeklyComparisonStats {
    const dayAt = (offsetDays: number) =>
      formatLocalDay(
        new Date(
          referenceDate.getFullYear(),
          referenceDate.getMonth(),
          referenceDate.getDate() + offsetDays
        )
      );
    return {
      thisWeek: this.queryWeeklyBucket(dayAt(-6), dayAt(0)),
      lastWeek: this.queryWeeklyBucket(dayAt(-13), dayAt(-7)),
    };
  }

  public getFocusStreaks(referenceDate: Date = new Date()): FocusStreakStats {
    if (!this.db) {
      return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 };
    }
    const activeDays = new Set<string>();

    const pomoStmt = this.db.prepare(
      `SELECT day FROM pomodoro_daily WHERE focus_seconds > 0 OR completed_sessions > 0`
    );
    while (pomoStmt.step()) {
      const row = pomoStmt.getAsObject() as { day?: unknown };
      if (typeof row.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.day)) {
        activeDays.add(row.day);
      }
    }
    pomoStmt.free();

    const summaryStmt = this.db.prepare(
      `SELECT day FROM daily_summary WHERE category != 'idle' GROUP BY day HAVING SUM(seconds) > 0`
    );
    while (summaryStmt.step()) {
      const row = summaryStmt.getAsObject() as { day?: unknown };
      if (typeof row.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.day)) {
        activeDays.add(row.day);
      }
    }
    summaryStmt.free();

    if (activeDays.size === 0) {
      return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 };
    }

    let currentStreak = 0;
    const cursor = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    if (!activeDays.has(formatLocalDay(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDays.has(formatLocalDay(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const sortedDays = Array.from(activeDays).sort();
    let longestStreak = 1;
    let run = 1;
    for (let i = 1; i < sortedDays.length; i += 1) {
      const prevParts = sortedDays[i - 1].split('-').map(Number);
      const nextDay = new Date(prevParts[0], prevParts[1] - 1, prevParts[2] + 1);
      if (formatLocalDay(nextDay) === sortedDays[i]) {
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 1;
      }
    }

    return {
      currentStreak,
      longestStreak,
      totalActiveDays: activeDays.size,
    };
  }

  public getActivityInsights(referenceDate: Date = new Date()): ActivityInsights {
    return {
      heatmap30: this.getFocusHeatmap(30, referenceDate),
      heatmap90: this.getFocusHeatmap(90, referenceDate),
      weeklyComparison: this.getWeeklyComparison(referenceDate),
      streaks: this.getFocusStreaks(referenceDate),
    };
  }

  public pruneOldData(retentionDays: number, referenceDate: Date = new Date()): number {
    if (!this.db || !Number.isFinite(retentionDays) || retentionDays <= 0) return 0;
    const safeDays = Math.round(retentionDays);
    const cutoffDate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - safeDays
    );
    const cutoffDay = formatLocalDay(cutoffDate);

    let removed = 0;
    for (const table of [
      'daily_summary',
      'pomodoro_daily',
      'wellness_daily',
      'todo_daily_completions',
    ]) {
      this.db.run(`DELETE FROM ${table} WHERE day < ?`, [cutoffDay]);
      removed += this.db.getRowsModified();
    }

    if (removed > 0) {
      this.dirty = true;
      this.flush();
    }
    return removed;
  }

  public incrementBreaksTaken(delta = 1, day: string = formatLocalDay()): WellnessDailyStats {
    if (!this.db) {
      return { day, breaksTaken: 0, hydrationGlasses: 0 };
    }
    const safeDelta = Math.max(1, Math.round(delta));
    this.db.run(
      `INSERT INTO wellness_daily (day, breaks_taken, hydration_glasses)
       VALUES (?, ?, 0)
       ON CONFLICT(day) DO UPDATE SET breaks_taken = breaks_taken + excluded.breaks_taken`,
      [day, safeDelta]
    );
    this.dirty = true;
    this.flush();
    return this.getWellnessStats(day);
  }

  public incrementHydrationGlasses(delta = 1, day: string = formatLocalDay()): WellnessDailyStats {
    if (!this.db) {
      return { day, breaksTaken: 0, hydrationGlasses: 0 };
    }
    const safeDelta = Math.max(1, Math.round(delta));
    this.db.run(
      `INSERT INTO wellness_daily (day, breaks_taken, hydration_glasses)
       VALUES (?, 0, ?)
       ON CONFLICT(day) DO UPDATE SET hydration_glasses = hydration_glasses + excluded.hydration_glasses`,
      [day, safeDelta]
    );
    this.dirty = true;
    this.flush();
    return this.getWellnessStats(day);
  }

  public setReactionCooldown(ruleId: string, triggeredAtMs: number): void {
    if (!this.db) return;
    if (!ruleId || !Number.isFinite(triggeredAtMs)) return;

    this.db.run(
      `INSERT INTO reaction_log (rule_id, last_triggered_at)
       VALUES (?, ?)
       ON CONFLICT(rule_id) DO UPDATE SET last_triggered_at = excluded.last_triggered_at`,
      [ruleId, Math.round(triggeredAtMs)]
    );
    this.dirty = true;
    this.flush();
  }

  public getReactionCooldowns(): Record<string, number> {
    if (!this.db) return {};
    const result: Record<string, number> = {};
    const stmt = this.db.prepare(`SELECT rule_id, last_triggered_at FROM reaction_log`);
    while (stmt.step()) {
      const row = stmt.getAsObject() as { rule_id?: unknown; last_triggered_at?: unknown };
      if (typeof row.rule_id === 'string' && typeof row.last_triggered_at === 'number') {
        result[row.rule_id] = row.last_triggered_at;
      }
    }
    stmt.free();
    return result;
  }

  public getScratchpad(): string {
    if (!this.db) return '';
    const stmt = this.db.prepare(`SELECT markdown FROM scratchpad WHERE id = 1`);
    const value = stmt.step() ? stmt.getAsObject().markdown : '';
    stmt.free();
    return typeof value === 'string' ? value : '';
  }

  public saveScratchpad(markdown: string): void {
    if (!this.db) throw new Error('The local database is not initialized.');
    const safeMarkdown = markdown.slice(0, 100_000);
    this.db.run(
      `INSERT INTO scratchpad (id, markdown) VALUES (1, ?)
       ON CONFLICT(id) DO UPDATE SET markdown = excluded.markdown`,
      [safeMarkdown]
    );
    this.dirty = true;
    if (!this.flush()) {
      throw new Error('Could not save the scratchpad to the local database.');
    }
  }

  private normalizeTag(tag: string | undefined): string {
    if (!tag) return '';
    return tag.trim().toLowerCase().replace(/^#+/, '').slice(0, 24);
  }

  private mapTodoRow(row: Record<string, unknown>): TodoItem {
    return {
      id: typeof row.id === 'number' ? row.id : 0,
      text: typeof row.text === 'string' ? row.text : '',
      dueAt: typeof row.due_at === 'number' && Number.isFinite(row.due_at) ? row.due_at : null,
      done: row.done === 1 || row.done === true,
      remindedAt: typeof row.reminded_at === 'number' && Number.isFinite(row.reminded_at) ? row.reminded_at : null,
      createdAt: typeof row.created_at === 'number' && Number.isFinite(row.created_at) ? row.created_at : Date.now(),
      completedAt:
        typeof row.completed_at === 'number' && Number.isFinite(row.completed_at) ? row.completed_at : null,
      recurrence:
        row.recurrence === 'daily' || row.recurrence === 'weekdays' || row.recurrence === 'weekly'
          ? row.recurrence
          : 'none',
      priority: row.priority === 'high' ? 'high' : 'normal',
      tag: typeof row.tag === 'string' ? row.tag : '',
      parentId:
        typeof row.parent_id === 'number' && Number.isFinite(row.parent_id) ? row.parent_id : null,
      sortOrder:
        typeof row.sort_order === 'number' && Number.isFinite(row.sort_order) ? row.sort_order : 0,
    };
  }

  public listTodos(): TodoItem[] {
    if (!this.db) return [];
    const items: TodoItem[] = [];
    const stmt = this.db.prepare(
      `SELECT id, text, due_at, done, reminded_at, created_at, completed_at,
              recurrence, priority, tag, parent_id, sort_order
       FROM todos
       ORDER BY done ASC, CASE WHEN priority = 'high' THEN 0 ELSE 1 END,
         (due_at IS NULL) ASC, due_at ASC, sort_order ASC, created_at DESC`
    );
    while (stmt.step()) {
      items.push(this.mapTodoRow(stmt.getAsObject() as Record<string, unknown>));
    }
    stmt.free();
    return items;
  }

  public addTodo(
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence = 'none',
    priority: TodoPriority = 'normal',
    nowMs: number = Date.now(),
    tag = '',
    parentId: number | null = null
  ): TodoItem {
    const cleanText = text.trim().slice(0, 160);
    const cleanTag = this.normalizeTag(tag);
    const safeParentId =
      typeof parentId === 'number' && Number.isFinite(parentId) && parentId > 0 ? Math.round(parentId) : null;
    if (!this.db || !cleanText) {
      return {
        id: 0,
        text: cleanText,
        dueAt: null,
        done: false,
        remindedAt: null,
        createdAt: nowMs,
        completedAt: null,
        recurrence,
        priority,
        tag: cleanTag,
        parentId: safeParentId,
        sortOrder: 0,
      };
    }
    const maxStmt = this.db.prepare(`SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM todos`);
    let nextOrder = 1;
    if (maxStmt.step()) {
      const maxOrder = maxStmt.getAsObject().max_order;
      if (typeof maxOrder === 'number' && Number.isFinite(maxOrder)) {
        nextOrder = maxOrder + 1;
      }
    }
    maxStmt.free();

    const safeDue = typeof dueAt === 'number' && Number.isFinite(dueAt) ? Math.round(dueAt) : null;
    this.db.run(
      `INSERT INTO todos (text, due_at, done, reminded_at, created_at, completed_at, recurrence, priority, tag, parent_id, sort_order)
       VALUES (?, ?, 0, NULL, ?, NULL, ?, ?, ?, ?, ?)`,
      [cleanText, safeDue, Math.round(nowMs), recurrence, priority, cleanTag, safeParentId, nextOrder]
    );
    const idStmt = this.db.prepare(`SELECT last_insert_rowid() AS id`);
    let newId = 0;
    if (idStmt.step()) {
      const row = idStmt.getAsObject() as { id?: unknown };
      if (typeof row.id === 'number') newId = row.id;
    }
    idStmt.free();
    this.dirty = true;
    this.flush();
    return {
      id: newId,
      text: cleanText,
      dueAt: safeDue,
      done: false,
      remindedAt: null,
      createdAt: Math.round(nowMs),
      completedAt: null,
      recurrence,
      priority,
      tag: cleanTag,
      parentId: safeParentId,
      sortOrder: nextOrder,
    };
  }

  private nextTodoDueAt(dueAt: number | null, recurrence: TodoRecurrence, nowMs: number): number | null {
    if (dueAt === null || recurrence === 'none') return dueAt;
    const next = new Date(dueAt);
    do {
      if (recurrence === 'weekly') {
        next.setDate(next.getDate() + 7);
      } else {
        next.setDate(next.getDate() + 1);
        while (recurrence === 'weekdays' && (next.getDay() === 0 || next.getDay() === 6)) {
          next.setDate(next.getDate() + 1);
        }
      }
    } while (next.getTime() <= nowMs);
    return next.getTime();
  }

  public toggleTodo(id: number, nowMs: number = Date.now()): TodoItem | null {
    if (!this.db || !Number.isFinite(id)) return null;
    const stmt = this.db.prepare(
      `SELECT id, text, due_at, done, reminded_at, created_at, completed_at,
              recurrence, priority, tag, parent_id, sort_order
       FROM todos WHERE id = ?`
    );
    stmt.bind([Math.round(id)]);
    let existing: TodoItem | null = null;
    if (stmt.step()) {
      existing = this.mapTodoRow(stmt.getAsObject() as Record<string, unknown>);
    }
    stmt.free();
    if (!existing) return null;

    const markingDone = !existing.done;
    const completedAt = markingDone ? Math.round(nowMs) : null;

    if (markingDone && existing.recurrence !== 'none' && existing.parentId === null) {
      const nextDueAt = this.nextTodoDueAt(existing.dueAt, existing.recurrence, nowMs);
      this.db.run(
        `INSERT INTO todos (text, due_at, done, reminded_at, created_at, completed_at, recurrence, priority, tag, parent_id, sort_order)
         VALUES (?, ?, 0, NULL, ?, NULL, ?, ?, ?, NULL, ?)`,
        [existing.text, nextDueAt, Math.round(nowMs), existing.recurrence, existing.priority, existing.tag, existing.sortOrder]
      );
    }

    this.db.run(`UPDATE todos SET done = ?, completed_at = ? WHERE id = ?`, [
      markingDone ? 1 : 0,
      completedAt,
      Math.round(id),
    ]);

    if (markingDone) {
      const day = formatLocalDay(new Date(nowMs));
      this.db.run(
        `INSERT INTO todo_daily_completions (day, count)
         VALUES (?, 1)
         ON CONFLICT(day) DO UPDATE SET count = count + 1`,
        [day]
      );
    }

    const updated = { ...existing, done: markingDone, completedAt };
    this.dirty = true;
    this.flush();
    return updated;
  }

  public updateTodo(
    id: number,
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string
  ): TodoItem | null {
    if (!this.db || !Number.isFinite(id)) return null;
    const cleanText = text.trim().slice(0, 160);
    if (!cleanText) return null;
    const safeDue = typeof dueAt === 'number' && Number.isFinite(dueAt) ? Math.round(dueAt) : null;
    if (tag !== undefined) {
      this.db.run(
        `UPDATE todos
         SET text = ?, due_at = ?, reminded_at = CASE WHEN due_at IS NOT ? THEN NULL ELSE reminded_at END,
             recurrence = ?, priority = ?, tag = ?
         WHERE id = ?`,
        [cleanText, safeDue, safeDue, recurrence, priority, this.normalizeTag(tag), Math.round(id)]
      );
    } else {
      this.db.run(
        `UPDATE todos
         SET text = ?, due_at = ?, reminded_at = CASE WHEN due_at IS NOT ? THEN NULL ELSE reminded_at END,
             recurrence = ?, priority = ?
         WHERE id = ?`,
        [cleanText, safeDue, safeDue, recurrence, priority, Math.round(id)]
      );
    }
    if (this.db.getRowsModified() === 0) return null;
    const stmt = this.db.prepare(
      `SELECT id, text, due_at, done, reminded_at, created_at, completed_at,
              recurrence, priority, tag, parent_id, sort_order
       FROM todos WHERE id = ?`
    );
    stmt.bind([Math.round(id)]);
    let updated: TodoItem | null = null;
    if (stmt.step()) updated = this.mapTodoRow(stmt.getAsObject() as Record<string, unknown>);
    stmt.free();
    this.dirty = true;
    this.flush();
    return updated;
  }

  public snoozeTodo(id: number, duration: TodoSnooze, nowMs: number = Date.now()): boolean {
    if (!this.db || !Number.isFinite(id)) return false;
    const snoozeUntil = new Date(nowMs);
    if (duration === '10m') snoozeUntil.setMinutes(snoozeUntil.getMinutes() + 10);
    else if (duration === '1h') snoozeUntil.setHours(snoozeUntil.getHours() + 1);
    else snoozeUntil.setDate(snoozeUntil.getDate() + 1);
    this.db.run(
      `UPDATE todos SET due_at = ?, reminded_at = NULL WHERE id = ? AND done = 0`,
      [snoozeUntil.getTime(), Math.round(id)]
    );
    const updated = this.db.getRowsModified() > 0;
    if (updated) {
      this.dirty = true;
      this.flush();
    }
    return updated;
  }

  public deleteTodo(id: number): boolean {
    if (!this.db || !Number.isFinite(id)) return false;
    const rounded = Math.round(id);
    this.db.run(`DELETE FROM todos WHERE id = ? OR parent_id = ?`, [rounded, rounded]);
    const modified = this.db.getRowsModified() > 0;
    if (modified) {
      this.dirty = true;
      this.flush();
    }
    return modified;
  }

  public clearCompletedTodos(): number {
    if (!this.db) return 0;
    this.db.run(`DELETE FROM todos WHERE done = 1 OR parent_id IN (SELECT id FROM todos WHERE done = 1)`);
    const removed = this.db.getRowsModified();
    if (removed > 0) {
      this.dirty = true;
      this.flush();
    }
    return removed;
  }

  public reorderTodos(orderedIds: number[]): void {
    if (!this.db || orderedIds.length === 0) return;
    orderedIds.forEach((rawId, idx) => {
      if (!Number.isFinite(rawId)) return;
      this.db!.run(`UPDATE todos SET sort_order = ? WHERE id = ?`, [idx + 1, Math.round(rawId)]);
    });
    this.dirty = true;
    this.flush();
  }

  public getTodoStreak(referenceDate: Date = new Date()): number {
    if (!this.db) return 0;
    const completedDays = new Set<string>();
    const stmt = this.db.prepare(`SELECT day FROM todo_daily_completions WHERE count > 0`);
    while (stmt.step()) {
      const row = stmt.getAsObject() as { day?: unknown };
      if (typeof row.day === 'string') {
        completedDays.add(row.day);
      }
    }
    stmt.free();
    if (completedDays.size === 0) return 0;

    let streak = 0;
    const cursor = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
    if (!completedDays.has(formatLocalDay(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (completedDays.has(formatLocalDay(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  public getDueTodos(nowMs: number = Date.now()): TodoItem[] {
    if (!this.db) return [];
    const items: TodoItem[] = [];
    const stmt = this.db.prepare(
      `SELECT id, text, due_at, done, reminded_at, created_at, completed_at,
              recurrence, priority, tag, parent_id, sort_order
       FROM todos
       WHERE done = 0 AND due_at IS NOT NULL AND due_at <= ? AND reminded_at IS NULL
       ORDER BY due_at ASC, CASE WHEN priority = 'high' THEN 0 ELSE 1 END`
    );
    stmt.bind([Math.round(nowMs)]);
    while (stmt.step()) {
      items.push(this.mapTodoRow(stmt.getAsObject() as Record<string, unknown>));
    }
    stmt.free();
    return items;
  }

  public markTodoReminded(id: number, remindedAtMs: number = Date.now()): void {
    if (!this.db || !Number.isFinite(id)) return;
    this.db.run(`UPDATE todos SET reminded_at = ? WHERE id = ?`, [Math.round(remindedAtMs), Math.round(id)]);
    this.dirty = true;
    this.flush();
  }

  public recordUncategorizedProcess(processName: string, nowMs: number = Date.now()): void {
    if (!this.db) return;
    const normalized = processName.trim().toLowerCase().replace(/\.exe\.*$/i, '');
    if (!normalized || normalized.length > 100) return;

    this.db.run(
      `INSERT INTO uncategorized_counts (process_name, count, last_seen_at)
       VALUES (?, 1, ?)
       ON CONFLICT(process_name) DO UPDATE SET
         count = count + 1,
         last_seen_at = excluded.last_seen_at`,
      [normalized, Math.round(nowMs)]
    );
    this.dirty = true;
  }

  public getUncategorizedCounts(limit = 15): UncategorizedCountEntry[] {
    if (!this.db) return [];
    const safeLimit = Math.min(50, Math.max(1, Math.round(limit)));
    const items: UncategorizedCountEntry[] = [];
    const stmt = this.db.prepare(
      `SELECT process_name, count, last_seen_at
       FROM uncategorized_counts
       ORDER BY count DESC, last_seen_at DESC
       LIMIT ?`
    );
    stmt.bind([safeLimit]);
    while (stmt.step()) {
      const row = stmt.getAsObject() as {
        process_name?: unknown;
        count?: unknown;
        last_seen_at?: unknown;
      };
      if (typeof row.process_name === 'string' && typeof row.count === 'number') {
        items.push({
          processName: row.process_name,
          count: row.count,
          lastSeenAt: typeof row.last_seen_at === 'number' ? row.last_seen_at : 0,
        });
      }
    }
    stmt.free();
    return items;
  }

  public removeUncategorizedProcess(processName: string): boolean {
    if (!this.db) return false;
    const normalized = processName.trim().toLowerCase().replace(/\.exe\.*$/i, '');
    if (!normalized) return false;
    this.db.run(`DELETE FROM uncategorized_counts WHERE process_name = ?`, [normalized]);
    const modified = this.db.getRowsModified() > 0;
    if (modified) {
      this.dirty = true;
      this.flush();
    }
    return modified;
  }

  public clearActivityHistoryOnly(): void {
    if (!this.db) return;
    this.db.run(`DELETE FROM daily_summary`);
    this.db.run(`DELETE FROM uncategorized_counts`);
    this.dirty = true;
    this.flush();
  }

  public clearPomodoroLogs(): void {
    if (!this.db) return;
    this.db.run(`DELETE FROM pomodoro_daily`);
    this.db.run(`UPDATE pomodoro_cycle SET focus_sessions_since_long_break = 0 WHERE id = 1`);
    this.dirty = true;
    this.flush();
  }

  public resetReactionCooldowns(): void {
    if (!this.db) return;
    this.db.run(`DELETE FROM reaction_log`);
    this.dirty = true;
    this.flush();
  }

  public clearAllTodos(): number {
    if (!this.db) return 0;
    this.db.run(`DELETE FROM todos`);
    const removed = this.db.getRowsModified();
    if (removed > 0) {
      this.dirty = true;
      this.flush();
    }
    return removed;
  }

  public replaceTodos(items: TodoItem[]): void {
    if (!this.db) return;
    this.db.run(`DELETE FROM todos`);
    const idMap = new Map<number, number>();
    const parents = items.filter((item) => item.parentId === null);
    const children = items.filter((item) => item.parentId !== null);

    const insertOne = (item: TodoItem, parentId: number | null): number => {
      this.db!.run(
        `INSERT INTO todos (text, due_at, done, reminded_at, created_at, completed_at, recurrence, priority, tag, parent_id, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.text.trim().slice(0, 160),
          item.dueAt,
          item.done ? 1 : 0,
          item.remindedAt,
          item.createdAt,
          item.completedAt,
          item.recurrence,
          item.priority,
          this.normalizeTag(item.tag),
          parentId,
          item.sortOrder,
        ]
      );
      const stmt = this.db!.prepare(`SELECT last_insert_rowid() AS id`);
      let newId = 0;
      if (stmt.step()) {
        const val = stmt.getAsObject().id;
        if (typeof val === 'number') newId = val;
      }
      stmt.free();
      return newId;
    };

    for (const parent of parents) {
      if (!parent.text.trim()) continue;
      const newId = insertOne(parent, null);
      if (parent.id > 0 && newId > 0) idMap.set(parent.id, newId);
    }
    for (const child of children) {
      if (!child.text.trim()) continue;
      const mappedParent = child.parentId !== null ? (idMap.get(child.parentId) ?? null) : null;
      insertOne(child, mappedParent);
    }

    this.dirty = true;
    this.flush();
  }

  public clearActivityHistory(): void {
    if (!this.db) return;
    this.db.run(`DELETE FROM daily_summary`);
    this.db.run(`DELETE FROM uncategorized_counts`);
    this.db.run(`DELETE FROM pomodoro_daily`);
    this.db.run(`DELETE FROM wellness_daily`);
    this.db.run(`DELETE FROM reaction_log`);
    this.db.run(`UPDATE pomodoro_cycle SET focus_sessions_since_long_break = 0 WHERE id = 1`);
    this.dirty = true;
    this.flush();
  }

  public flush(): boolean {
    if (!this.db) return false;
    try {
      const data = this.db.export();
      writeFileAtomicSync(this.dbPath, Buffer.from(data));
      this.dirty = false;
      return true;
    } catch {
      return false;
    }
  }

  public flushIfDirty(): void {
    if (this.dirty) {
      this.flush();
    }
  }

  public close(): void {
    if (!this.db) return;
    this.flushIfDirty();
    this.db.close();
    this.db = null;
    this.sql = null;
  }
}
