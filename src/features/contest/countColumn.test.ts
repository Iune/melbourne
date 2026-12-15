import { describe, expect, it } from 'vitest';

import { createGrid } from '../../test/contestFixtures';
import { detectCountColumn } from './countColumn';

describe('detectCountColumn', () => {
  it('detects a column whose values equal the number of scoring votes in each row', () => {
    const grid = createGrid(
      'Anything',
      [
        ['3', '12', '', '10', '8'],
        ['1', '', '', '', '12'],
        ['0', '', '', '', ''],
      ],
      ['A', 'B', 'C', 'D'],
    );

    expect(detectCountColumn(grid)).toBe(true);
  });

  it('does not count X markers, dq cells, blanks or zeros as votes', () => {
    const grid = createGrid(
      'Count',
      [
        ['2', '12', 'X', '0', '8'],
        ['1', 'dq', '', '', '10'],
      ],
      ['A', 'B', 'C', 'D'],
    );

    expect(detectCountColumn(grid)).toBe(true);
  });

  it('treats a blank count as zero when the row has no votes', () => {
    const grid = createGrid(
      'x',
      [
        ['2', '5', '', '3'],
        ['', '', '', ''],
      ],
      ['A', 'B', 'C'],
    );

    expect(detectCountColumn(grid)).toBe(true);
  });

  it.each(['Count', '# Voters', 'Voters Count', 'No. of Voters', 'count'])('detects the header %s', (header) => {
    const grid = createGrid(
      header,
      [
        ['99', '12', '', '8'],
        ['99', '', '5', ''],
      ],
      ['A', 'B', 'C'],
    );

    expect(detectCountColumn(grid)).toBe(true);
  });

  it('reports a sheet whose 7th column is a real voter as having no Count column', () => {
    const grid = createGrid(
      'Austria',
      [
        ['12', '', '10', '8'],
        ['10', '12', '', ''],
      ],
      ['B', 'C', 'D'],
    );

    expect(detectCountColumn(grid)).toBe(false);
  });

  it('rejects the column when a single row disagrees', () => {
    const grid = createGrid(
      'x',
      [
        ['2', '12', '', '8'],
        ['2', '', '5', ''],
      ],
      ['A', 'B', 'C'],
    );

    expect(detectCountColumn(grid)).toBe(false);
  });

  it('does not treat an all-empty sheet as having a Count column', () => {
    const grid = createGrid(
      'x',
      [
        ['', '', '', ''],
        ['0', '', '', ''],
      ],
      ['A', 'B', 'C'],
    );

    expect(detectCountColumn(grid)).toBe(false);
  });

  it('returns false when there are no columns after the 7th', () => {
    const grid = createGrid('Count', [['1']], []);

    expect(detectCountColumn(grid)).toBe(false);
  });

  it('returns false for a sheet with no entry rows', () => {
    expect(detectCountColumn(createGrid('x', [], ['A', 'B']))).toBe(false);
  });
});
