import ExcelJS from 'exceljs';

import type {
  ContestEntry,
  ContestGrid,
  ContestGridResult,
  ContestParseError,
  ContestParseResult,
} from './contestTypes';

const MIN_REQUIRED_COLUMNS_WITHOUT_COUNT = 7;
const MIN_REQUIRED_COLUMNS_WITH_COUNT = 8;
const VOTE_START_COLUMN_WITHOUT_COUNT = 7;
const VOTE_START_COLUMN_WITH_COUNT = 8;
const HEADER_ROW_INDEX = 0;
const COUNTRY_COLUMN = 2;
const FLAG_COLUMN = 3;
const ARTIST_COLUMN = 4;
const SONG_COLUMN = 5;
type WorkbookLoadInput = Parameters<ExcelJS.Workbook['xlsx']['load']>[0];

/**
 * Creates a standardized failure result from one or more workbook parsing messages.
 *
 * @param messages The user-facing error messages that explain why the workbook could not be parsed.
 * @returns A failed `ContestParseResult` whose messages are wrapped in `ContestParseError`
 * objects for direct UI display.
 */
function createErrorResult(messages: string[]): ContestParseResult {
  return {
    errors: messages.map<ContestParseError>((message) => ({ message })),
    ok: false,
  };
}

/**
 * Flattens any ExcelJS cell value into the text a person sees in that cell.
 *
 * Excel stores formatted text as rich-text pieces and linked text as a hyperlink wrapping its text (which can itself
 * be rich text), and a formula as its formula plus the value it last calculated. Only the visible text matters here.
 *
 * @param value The raw value of one cell.
 * @returns The visible text, or an empty string for an empty cell or a value with no text.
 */
function flattenCellValue(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if ('richText' in value) {
    return value.richText.map((piece) => piece.text).join('');
  }

  if ('hyperlink' in value) {
    return flattenCellValue(value.text as ExcelJS.CellValue);
  }

  if ('formula' in value || 'sharedFormula' in value) {
    return flattenCellValue((value.result ?? null) as ExcelJS.CellValue);
  }

  if ('error' in value) {
    return value.error;
  }

  return '';
}

/**
 * Reads one cell as trimmed text.
 *
 * ExcelJS's own `text` is used when it is a string. It is not always one: a hyperlink whose text is formatted gives
 * back the rich-text object instead, so those cells are flattened from their raw value.
 *
 * @param cell The worksheet cell to read.
 * @returns The cell's visible text with surrounding whitespace removed.
 */
function readCellText(cell: ExcelJS.Cell): string {
  const text: unknown = cell.text;

  return (typeof text === 'string' ? text : flattenCellValue(cell.value)).trim();
}

/**
 * Reads the first worksheet of a workbook into a plain grid of trimmed cell text.
 *
 * Reading is kept separate from interpreting so the same grid can be re-read cheaply when the user changes how it
 * should be interpreted, such as toggling the optional `Count` column.
 *
 * @param fileContents The raw workbook bytes read from the user-selected `.xlsx` file.
 * @returns The grid (row 0 is the header row, every row has the same width), or blocking error messages when the
 * workbook is unreadable or empty.
 */
export async function readContestGrid(fileContents: ArrayBuffer): Promise<ContestGridResult> {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(new Uint8Array(fileContents) as unknown as WorkbookLoadInput);
  } catch {
    return { errors: [{ message: 'Unable to read the Excel workbook.' }], ok: false };
  }

  const worksheet = workbook.worksheets[0];

  if (worksheet === undefined) {
    return { errors: [{ message: 'Excel workbook does not contain any worksheets.' }], ok: false };
  }

  const totalColumns = worksheet.actualColumnCount;
  const totalRows = worksheet.actualRowCount;
  const grid: ContestGrid = [];

  for (let rowNumber = 1; rowNumber <= totalRows; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const cells: string[] = [];

    for (let columnNumber = 1; columnNumber <= totalColumns; columnNumber += 1) {
      cells.push(readCellText(row.getCell(columnNumber)));
    }

    grid.push(cells);
  }

  return { grid, ok: true };
}

/**
 * Interprets a spreadsheet grid using the app's expected column layout.
 *
 * @param grid The grid produced by `readContestGrid`.
 * @param hasCountColumn Whether the sheet includes the optional `Count` / `# Voters` column before the voter columns.
 * @returns A successful `ContestParseResult` containing normalized contest data, or a failed result with blocking
 * error messages when the grid is structurally invalid.
 */
export function interpretContestGrid(grid: ContestGrid, hasCountColumn: boolean): ContestParseResult {
  const minRequiredColumns = hasCountColumn ? MIN_REQUIRED_COLUMNS_WITH_COUNT : MIN_REQUIRED_COLUMNS_WITHOUT_COUNT;
  const voteStartColumn = hasCountColumn ? VOTE_START_COLUMN_WITH_COUNT : VOTE_START_COLUMN_WITHOUT_COUNT;
  const totalColumns = grid[0]?.length ?? 0;

  if (totalColumns < minRequiredColumns) {
    return createErrorResult(['Excel sheet does not have enough columns.']);
  }

  if (grid.length < 2) {
    return createErrorResult(['Excel sheet does not have enough rows.']);
  }

  const voterNames = grid[HEADER_ROW_INDEX].slice(voteStartColumn - 1);
  const entries: ContestEntry[] = [];

  for (const row of grid.slice(HEADER_ROW_INDEX + 1)) {
    const entry: ContestEntry = {
      artist: row[ARTIST_COLUMN - 1],
      country: row[COUNTRY_COLUMN - 1],
      flag: row[FLAG_COLUMN - 1],
      song: row[SONG_COLUMN - 1],
      votes: row.slice(voteStartColumn - 1),
    };

    if (entry.country.length === 0 || entry.artist.length === 0 || entry.song.length === 0) {
      break;
    }

    entries.push(entry);
  }

  return {
    contest: { entries, hasCountColumn, numEntries: entries.length, numVoters: voterNames.length, voterNames },
    ok: true,
  };
}

/**
 * Parses contest data from an uploaded workbook using the app's expected spreadsheet format.
 *
 * @param fileContents The raw workbook bytes read from the user-selected `.xlsx` file.
 * @param hasCountColumn Whether the workbook format includes the optional `Count` / `# Voters` column.
 * @returns A successful `ContestParseResult` containing normalized contest data, or a failed result with blocking
 * error messages when the workbook is unreadable or structurally invalid.
 */
export async function parseContestWorkbook(
  fileContents: ArrayBuffer,
  hasCountColumn: boolean,
): Promise<ContestParseResult> {
  const gridResult = await readContestGrid(fileContents);

  return gridResult.ok ? interpretContestGrid(gridResult.grid, hasCountColumn) : gridResult;
}
