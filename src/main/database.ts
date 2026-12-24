import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { ActivityCategory, DailySummaryEntry } from '../shared/types';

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
 * Stores ONLY aggregated daily category totals and rule cooldown timestamps.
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

      CREATE TABLE IF NOT EXISTS reaction_log (
        rule_id TEXT PRIMARY KEY,
        last_triggered_at INTEGER NOT NULL
      );
    `);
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
      entriesByDay.set(dayKey, { day: dayKey, coding: 0, general: 0, idle: 0 });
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
      if (category === 'coding' || category === 'general' || category === 'idle') {
        target[category] = seconds;
      }
    }
    stmt.free();

    return orderedDays.map((day) => entriesByDay.get(day)!);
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

  public flush(): void {
    if (!this.db) return;
    try {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
      const data = this.db.export();
      fs.writeFileSync(this.dbPath, Buffer.from(data));
      this.dirty = false;
    } catch {
      // Avoid crashing the desktop pet if disk is temporarily busy.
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
