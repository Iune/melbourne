import { describe, expect, it } from 'vitest';

import { createTooFewColumnsWorkbookBuffer, createValidContestWorkbookBuffer } from '../../test/workbookBuilders';
import { loadContestFile } from './contestFileLoader';

/**
 * Wraps bytes in a `File` the way the browser hands over a picked or dropped file.
 */
function createFile(bytes: ArrayBuffer | string, name: string): File {
  return new File([bytes], name);
}

describe('loadContestFile', () => {
  it('loads and parses a single .xlsx file', async () => {
    const file = createFile(await createValidContestWorkbookBuffer(), 'contest.xlsx');
    const result = await loadContestFile([file]);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.file).toBe(file);
      expect(result.contest.numEntries).toBeGreaterThan(0);
    }
  });

  it('accepts an upper-case extension', async () => {
    const result = await loadContestFile([createFile(await createValidContestWorkbookBuffer(), 'CONTEST.XLSX')]);

    expect(result.ok).toBe(true);
  });

  it('rejects an empty selection', async () => {
    const result = await loadContestFile([]);

    expect(result).toEqual({ errors: [{ message: 'Choose a single .xlsx file.' }], ok: false });
  });

  it('rejects more than one file', async () => {
    const buffer = await createValidContestWorkbookBuffer();
    const result = await loadContestFile([createFile(buffer, 'a.xlsx'), createFile(buffer, 'b.xlsx')]);

    expect(result).toEqual({ errors: [{ message: 'Choose a single .xlsx file.' }], ok: false });
  });

  it('rejects files that are not .xlsx without reading them', async () => {
    const result = await loadContestFile([createFile('a,b,c', 'contest.csv')]);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.errors[0].message).toContain('contest.csv');
      expect(result.errors[0].message).toContain('.xlsx');
    }
  });

  it('reports an unreadable workbook', async () => {
    const result = await loadContestFile([createFile('this is not a workbook', 'contest.xlsx')]);

    expect(result).toEqual({ errors: [{ message: 'Unable to read the Excel workbook.' }], ok: false });
  });

  it('reports a workbook with too few columns', async () => {
    const result = await loadContestFile([createFile(await createTooFewColumnsWorkbookBuffer(), 'contest.xlsx')]);

    expect(result).toEqual({ errors: [{ message: 'Excel sheet does not have enough columns.' }], ok: false });
  });
});
