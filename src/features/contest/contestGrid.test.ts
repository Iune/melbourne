import type ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import {
  createTooFewColumnsWorkbookBuffer,
  createValidContestWorkbookBuffer,
  createWorkbookBufferFromCells,
} from '../../test/workbookBuilders';
import { interpretContestGrid, parseContestWorkbook, readContestGrid } from './contestParser';

/**
 * Builds the text of a rich-text cell, the way Excel stores bold or underlined text.
 */
function richText(text: string): ExcelJS.CellRichTextValue {
  return { richText: [{ font: { bold: true, underline: true }, text }] };
}

/**
 * Builds a hyperlink cell. The link text is either plain or rich text, as Excel writes it for linked, formatted cells.
 */
function link(text: string | ExcelJS.CellRichTextValue, url: string): ExcelJS.CellHyperlinkValue {
  return { hyperlink: url, text: text as string };
}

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

describe('readContestGrid with links, rich text and formulas', () => {
  const HEADER = ['Draw', 'Country', 'Flag', 'Artist', 'Song', 'Total'];

  /**
   * Reads one cell of the first entry row, or fails the test when the workbook cannot be read.
   */
  async function readGrid(rows: ExcelJS.CellValue[][]) {
    const result = await readContestGrid(await createWorkbookBufferFromCells(rows));

    expect(result.ok).toBe(true);

    return result.ok ? result.grid : [];
  }

  it('reads a hyperlink whose text is plain as that text', async () => {
    const grid = await readGrid([
      [...HEADER, link('Voter A', 'https://example.com/a')],
      [1, 'Alpha', 'World/is.png', 'Artist', 'Song', 5, 5],
    ]);

    expect(grid[0][6]).toBe('Voter A');
  });

  it('reads a hyperlink whose text is formatted as its visible text', async () => {
    const grid = await readGrid([
      [...HEADER, link(richText('Voter A'), 'https://example.com/a')],
      [1, link(richText('Alpha'), 'https://example.com/alpha'), 'World/is.png', 'Artist', 'Song', 5, 5],
    ]);

    expect(grid[0][6]).toBe('Voter A');
    expect(grid[1][1]).toBe('Alpha');
  });

  it('reads formatted text without a link as its visible text and joins its pieces', async () => {
    const grid = await readGrid([
      [...HEADER, { richText: [{ text: 'Voter ' }, { font: { bold: true }, text: 'A' }] }],
      [1, 'Alpha', 'World/is.png', 'Artist', 'Song', 5, 5],
    ]);

    expect(grid[0][6]).toBe('Voter A');
  });

  it('trims the text of a link', async () => {
    const grid = await readGrid([
      [...HEADER, link(richText('  Voter A '), 'https://example.com/a')],
      [1, 'Alpha', 'World/is.png', 'Artist', 'Song', 5, 5],
    ]);

    expect(grid[0][6]).toBe('Voter A');
  });

  it('reads formulas as the value they last calculated', async () => {
    const grid = await readGrid([
      [...HEADER, 'Voter A'],
      [
        1,
        'Alpha',
        { formula: '"World/"&"is.png"', result: 'World/is.png' },
        'Artist',
        'Song',
        { formula: 'G2', result: 5 },
        5,
      ],
    ]);

    expect(grid[1][2]).toBe('World/is.png');
    expect(grid[1][5]).toBe('5');
  });

  it('reads a formula that produces a link as its visible text', async () => {
    const grid = await readGrid([
      [...HEADER, 'Voter A'],
      [
        1,
        { formula: 'HYPERLINK("https://example.com", "Alpha")', result: 'Alpha' },
        'World/is.png',
        'Artist',
        'Song',
        5,
        5,
      ],
    ]);

    expect(grid[1][1]).toBe('Alpha');
  });

  it('parses a whole contest whose voter names and entries are links', async () => {
    const result = await parseContestWorkbook(
      await createWorkbookBufferFromCells([
        [
          ...HEADER,
          link(richText('Voter A'), 'https://example.com/a'),
          link(richText('Voter B'), 'https://example.com/b'),
        ],
        [1, link(richText('Alpha'), 'https://example.com/alpha'), 'World/is.png', 'Artist A', 'Song A', 5, 5, ''],
        [2, link('Beta', 'https://example.com/beta'), 'World/se.png', 'Artist B', 'Song B', 3, '', 3],
      ]),
      false,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.contest.voterNames).toEqual(['Voter A', 'Voter B']);
      expect(result.contest.entries.map((entry) => entry.country)).toEqual(['Alpha', 'Beta']);
    }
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
