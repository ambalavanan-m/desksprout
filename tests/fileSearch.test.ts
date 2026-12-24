import { describe, expect, it } from 'vitest';
import { matchSearchEntries } from '../src/main/fileSearch';
import { FileSearchResult } from '../src/shared/types';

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
});
