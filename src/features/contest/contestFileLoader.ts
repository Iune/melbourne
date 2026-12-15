import { parseContestWorkbook } from './contestParser';
import type { ContestParseResult } from './contestTypes';

/**
 * Validates and reads a spreadsheet the user dropped or picked.
 *
 * Only a single `.xlsx` file is accepted. The workbook is parsed here so unreadable or structurally invalid files are
 * rejected on the first step instead of surfacing later in the wizard.
 *
 * @param files Every file the user supplied, from a drop or a file picker.
 * @returns The parsed contest together with the accepted file, or the blocking errors to show.
 */
export async function loadContestFile(
  files: readonly File[],
): Promise<(Extract<ContestParseResult, { ok: true }> & { file: File }) | Extract<ContestParseResult, { ok: false }>> {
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

  const result = await parseContestWorkbook(await file.arrayBuffer(), false);

  return result.ok ? { ...result, file } : result;
}
