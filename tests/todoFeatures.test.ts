import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ActivityDatabase } from '../src/main/database';
import { parseQuickTodoInput } from '../src/shared/todoParser';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('parseQuickTodoInput', () => {
  const refNow = new Date(2026, 11, 31, 14, 0, 0, 0); // 2026-12-31 14:00 local

  it('parses relative durations like "in 30m" and "in 2h"', () => {
    const water = parseQuickTodoInput('Drink water in 30m', refNow);
    expect(water.text).toBe('Drink water');
    expect(water.dueAt).toBe(refNow.getTime() + 30 * 60 * 1000);
    expect(water.tag).toBeNull();

    const stretch = parseQuickTodoInput('Stretch in 2h #focus', refNow);
    expect(stretch.text).toBe('Stretch');
    expect(stretch.dueAt).toBe(refNow.getTime() + 2 * 60 * 60 * 1000);
    expect(stretch.tag).toBe('focus');
  });

  it('parses "tomorrow 9am" and bare "tomorrow"', () => {
    const standup = parseQuickTodoInput('Standup tomorrow 9am #work', refNow);
    expect(standup.text).toBe('Standup');
    expect(standup.tag).toBe('work');
    const standupDate = new Date(standup.dueAt!);
    expect(standupDate.getFullYear()).toBe(2027);
    expect(standupDate.getMonth()).toBe(0);
    expect(standupDate.getDate()).toBe(1);
    expect(standupDate.getHours()).toBe(9);
    expect(standupDate.getMinutes()).toBe(0);

    const bare = parseQuickTodoInput('Send invoice tomorrow', refNow);
    expect(bare.text).toBe('Send invoice');
    expect(new Date(bare.dueAt!).getHours()).toBe(9);
  });

  it('parses "today 5pm" and leaves plain tasks untouched', () => {
    const review = parseQuickTodoInput('Review PR today 5:30pm', refNow);
    expect(review.text).toBe('Review PR');
    const d = new Date(review.dueAt!);
    expect(d.getDate()).toBe(31);
    expect(d.getHours()).toBe(17);
    expect(d.getMinutes()).toBe(30);

    const plain = parseQuickTodoInput('Buy groceries', refNow);
    expect(plain).toEqual({ text: 'Buy groceries', dueAt: null, tag: null });
  });
});

describe('ActivityDatabase enhanced todos', () => {
  it('supports tags, parent-child subtasks, reorder, clearCompleted, and streak', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-todos-'));
    tempDirs.push(dir);
    const db = new ActivityDatabase({ dbPath: path.join(dir, 'desksprout.db') });
    await db.init();

    const t1 = db.addTodo('Ship v1.2', null, 'none', 'high', 1000, 'Work');
    const t2 = db.addTodo('Buy coffee', null, 'none', 'normal', 2000, 'Personal');
    const sub = db.addTodo('Run tests', null, 'none', 'normal', 2500, '', t1.id);

    expect(t1.tag).toBe('work');
    expect(sub.parentId).toBe(t1.id);

    // Manual reorder
    db.reorderTodos([t2.id, t1.id]);
    const afterReorder = db.listTodos().filter((t) => t.parentId === null);
    expect(afterReorder.find((t) => t.id === t2.id)!.sortOrder).toBeLessThan(
      afterReorder.find((t) => t.id === t1.id)!.sortOrder
    );

    // Streak across consecutive days
    const yesterday = new Date(2026, 11, 30, 12, 0, 0).getTime();
    const today = new Date(2026, 11, 31, 15, 0, 0).getTime();
    db.toggleTodo(t2.id, yesterday);
    db.toggleTodo(sub.id, today);
    expect(db.getTodoStreak(new Date(2026, 11, 31, 16, 0, 0))).toBe(2);

    // Clear completed removes done tasks
    expect(db.clearCompletedTodos()).toBe(2);
    expect(db.listTodos().map((t) => t.id)).toEqual([t1.id]);

    // Deleting parent cascades child subtask
    const sub2 = db.addTodo('Tag release', null, 'none', 'normal', 3000, '', t1.id);
    expect(db.listTodos().some((t) => t.id === sub2.id)).toBe(true);
    db.deleteTodo(t1.id);
    expect(db.listTodos()).toHaveLength(0);

    db.close();
  });
});
