import type { ContestData, ContestGrid } from '../features/contest/contestTypes';

/**
 * Builds a contest from plain vote rows, one row per entry and one column per voter.
 *
 * @param votes Raw vote cells per entry.
 * @param voterNames Optional voter names; defaults to `V1`, `V2`, ...
 * @returns A contest with entries named `Entry 1`, `Entry 2`, ...
 */
export function createContest(votes: string[][], voterNames?: string[]): ContestData {
  const numVoters = votes[0]?.length ?? 0;
  const names = voterNames ?? Array.from({ length: numVoters }, (_, index) => `V${String(index + 1)}`);

  return {
    entries: votes.map((entryVotes, index) => ({
      artist: `Artist ${String(index + 1)}`,
      country: `Entry ${String(index + 1)}`,
      flag: '',
      song: `Song ${String(index + 1)}`,
      votes: entryVotes,
    })),
    hasCountColumn: false,
    numEntries: votes.length,
    numVoters,
    voterNames: names,
  };
}

/**
 * Builds a spreadsheet grid in the app's column layout.
 *
 * @param header The 7th column's header text (the `Count` column when `counts` is given, otherwise voter 1).
 * @param rows Per entry: the vote cells (and the count cell first when the sheet has a Count column).
 * @param voterHeaders Headers for the remaining columns.
 * @returns A grid whose first six columns are draw, country, flag, artist, song and total.
 */
export function createGrid(header: string, rows: string[][], voterHeaders: string[]): ContestGrid {
  return [
    ['#', 'Country', 'Flag', 'Artist', 'Song', 'Total', header, ...voterHeaders],
    ...rows.map((cells, index) => [
      String(index + 1),
      `Country ${String(index + 1)}`,
      'World/xx.png',
      `Artist ${String(index + 1)}`,
      `Song ${String(index + 1)}`,
      '0',
      ...cells,
    ]),
  ];
}
