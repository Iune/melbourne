import { detectCountColumn } from './countColumn';
import { interpretContestGrid, readContestGrid } from './contestParser';
import type { ContestData, ContestGrid, ContestParseError } from './contestTypes';

/**
 * A spreadsheet that was read and interpreted successfully.
 */
export interface LoadedContestFile {
  contest: ContestData;
  file: File;
  /** The sheet as read, kept so it can be interpreted again if the user overrides the Count column guess. */
  grid: ContestGrid;
  /** Whether the sheet was interpreted as having a Count column (detected automatically). */
  hasCountColumn: boolean;
  ok: true;
}

/**
 * Validates and reads a spreadsheet the user dropped or picked.
 *
 * Only a single `.xlsx` file is accepted. The workbook is read here so unreadable or structurally invalid files are
 * rejected on the first step instead of surfacing later in the wizard, and the optional Count column is guessed.
 *
 * @param files Every file the user supplied, from a drop or a file picker.
 * @returns The loaded contest with the accepted file, or the blocking errors to show.
 */
export async function loadContestFile(
  files: readonly File[],
): Promise<LoadedContestFile | { errors: ContestParseError[]; ok: false }> {
  if (files.length !== 1) {
    return { errors: [{ message: 'Choose a single .xlsx file.' }], ok: false };
  }

  const file = files[0];

  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    return {
      errors: [{ message: `“${file.name}” is not an .xlsx file. Only .xlsx spreadsheets are supported.` }],
      ok: false,
    };
  }

  const gridResult = await readContestGrid(await file.arrayBuffer());

  if (!gridResult.ok) {
    return gridResult;
  }

  const hasCountColumn = detectCountColumn(gridResult.grid);
  const result = interpretContestGrid(gridResult.grid, hasCountColumn);

  return result.ok ? { contest: result.contest, file, grid: gridResult.grid, hasCountColumn, ok: true } : result;
}
