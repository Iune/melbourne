import { describe, expect, it } from 'vitest';

import { createTooFewColumnsWorkbookBuffer, createValidContestWorkbookBuffer } from '../../test/workbookBuilders';
import { interpretContestGrid, readContestGrid } from './contestParser';

describe('readContestGrid', () => {
  it('reads the header and entry rows as trimmed text with equal-width rows', async () => {
    const result = await readContestGrid(await createValidContestWorkbookBuffer());

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.grid).toHaveLength(3);
      expect(result.grid[0].slice(0, 2)).toEqual(['#', 'Country']);
      expect(new Set(result.grid.map((row) => row.length)).size).toBe(1);
    }
  });

  it('reports an unreadable workbook', async () => {
    const result = await readContestGrid(new TextEncoder().encode('not a workbook').buffer);

    expect(result).toEqual({ errors: [{ message: 'Unable to read the Excel workbook.' }], ok: false });
  });
});

describe('interpretContestGrid', () => {
  it('interprets the same grid with and without a Count column', async () => {
    const result = await readContestGrid(await createValidContestWorkbookBuffer({ hasCountColumn: true }));

    if (!result.ok) {
      throw new Error('fixture should read');
    }

    const withCount = interpretContestGrid(result.grid, true);
    const withoutCount = interpretContestGrid(result.grid, false);

    expect(withCount.ok && withCount.contest.numVoters).toBe(2);
    expect(withoutCount.ok && withoutCount.contest.numVoters).toBe(3);
    expect(withCount.ok && withCount.contest.voterNames).toEqual(['Voter A', 'Voter B']);
  });

  it('rejects a grid that is too narrow for a Count column', async () => {
    const result = await readContestGrid(await createTooFewColumnsWorkbookBuffer());

    if (!result.ok) {
      throw new Error('fixture should read');
    }

    expect(interpretContestGrid(result.grid, false)).toEqual({
      errors: [{ message: 'Excel sheet does not have enough columns.' }],
      ok: false,
    });
  });

  it('rejects a grid with no entry rows', () => {
    expect(interpretContestGrid([['a', 'b', 'c', 'd', 'e', 'f', 'g']], false)).toEqual({
      errors: [{ message: 'Excel sheet does not have enough rows.' }],
      ok: false,
    });
  });
});
