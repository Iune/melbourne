import { parseVoteValue } from './contestResults';
import type { ContestGrid } from './contestTypes';

const COUNT_COLUMN_INDEX = 6;
const FIRST_VOTE_COLUMN_INDEX_WITH_COUNT = 7;
const COUNT_HEADER_PATTERN = /^(#\s*voters?|voters?\s*count|number of voters|no\.?\s*of voters|count)$/i;

/**
 * Counts the votes that actually earned points in one row's voter cells.
 *
 * Blank cells, zeros, `dq` and other markers such as `X` are not votes.
 *
 * @param cells The voter cells of a single entry row.
 * @returns The number of numeric, non-zero cells.
 */
function countScoringVotes(cells: readonly string[]): number {
  return cells.filter((cell) => {
    const vote = parseVoteValue(cell);

    return vote !== null && vote !== 0;
  }).length;
}

/**
 * Guesses whether a spreadsheet has the optional `Count` column (the 7th column, before the voter columns).
 *
 * The column is detected when its header reads like a count (`Count`, `# Voters`, ...), or when every entry's value in
 * that column equals the number of scoring votes in the cells to its right. The second test is what tells a helper
 * column apart from a real voter column: a voter's points never match their row's vote tally across every entry.
 *
 * @param grid The spreadsheet grid, with the header in row 0.
 * @returns `true` when the 7th column looks like a vote count.
 */
export function detectCountColumn(grid: ContestGrid): boolean {
  const header = grid[0];

  if (header === undefined || header.length <= FIRST_VOTE_COLUMN_INDEX_WITH_COUNT) {
    return false;
  }

  if (COUNT_HEADER_PATTERN.test(header[COUNT_COLUMN_INDEX])) {
    return true;
  }

  const entryRows = grid.slice(1).filter((row) => row[1].length > 0 && row[3].length > 0 && row[4].length > 0);

  if (entryRows.length === 0) {
    return false;
  }

  let sawNonZeroCount = false;

  for (const row of entryRows) {
    const declaredCount = parseVoteValue(row[COUNT_COLUMN_INDEX]) ?? 0;
    const actualCount = countScoringVotes(row.slice(FIRST_VOTE_COLUMN_INDEX_WITH_COUNT));

    if (declaredCount !== actualCount) {
      return false;
    }

    sawNonZeroCount ||= actualCount > 0;
  }

  return sawNonZeroCount;
}
