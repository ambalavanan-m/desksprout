import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LocalFileSearch, matchSearchEntries } from '../src/main/fileSearch';
import { FileSearchResult } from '../src/shared/types';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('matchSearchEntries', () => {
  const sample: FileSearchResult[] = [
    {
      name: 'notes.txt',
      path: 'C:\\Users\\Me\\Documents\\notes.txt',
      dir: 'C:\\Users\\Me\\Documents',
      isDirectory: false,
      sizeBytes: 120,
      modifiedAt: 1000,
    },
    {
      name: 'meeting-notes.md',
      path: 'C:\\Users\\Me\\Desktop\\meeting-notes.md',
      dir: 'C:\\Users\\Me\\Desktop',
      isDirectory: false,
      sizeBytes: 240,
      modifiedAt: 2000,
    },
    {
      name: 'Notes',
      path: 'C:\\Users\\Me\\Downloads\\Notes',
      dir: 'C:\\Users\\Me\\Downloads',
      isDirectory: true,
      sizeBytes: 0,
      modifiedAt: 1500,
    },
  ];

  it('ranks exact filename matches first', () => {
    const res = matchSearchEntries(sample, 'notes');
    expect(res.length).toBe(3);
    expect(res[0].name).toBe('Notes');
    expect(res[1].name).toBe('notes.txt');
  });

  it('supports multi-term path matching', () => {
    const res = matchSearchEntries(sample, 'desktop meeting');
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe('meeting-notes.md');
  });

  it('returns empty array for blank query', () => {
    expect(matchSearchEntries(sample, '   ')).toEqual([]);
  });

  it('filters files by extension while retaining matching folders', () => {
    expect(matchSearchEntries(sample, 'notes', 16, ['*.md'])).toEqual([
      sample[2],
      sample[1],
    ]);
  });

  it('limits traversal depth and skips excluded folder glob matches', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'desksprout-search-'));
    tempDirs.push(root);
    fs.mkdirSync(path.join(root, 'keep', 'deeper'), { recursive: true });
    fs.mkdirSync(path.join(root, 'node_modules'), { recursive: true });
    fs.writeFileSync(path.join(root, 'root.txt'), 'root');
    fs.writeFileSync(path.join(root, 'keep', 'near.txt'), 'near');
    fs.writeFileSync(path.join(root, 'keep', 'deeper', 'deep.txt'), 'deep');
    fs.writeFileSync(path.join(root, 'node_modules', 'hidden.txt'), 'hidden');

    const search = new LocalFileSearch();
    const matches = search.query('txt', [root], 16, {
      maxDepth: 1,
      excludeGlobs: ['**/node_modules/**'],
    });

    expect(matches.map((item) => item.name)).toEqual(expect.arrayContaining(['root.txt', 'near.txt']));
    expect(matches.map((item) => item.name)).not.toContain('deep.txt');
    expect(matches.map((item) => item.name)).not.toContain('hidden.txt');
  });
});
