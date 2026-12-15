import { describe, expect, it } from 'vitest';

import { createContest } from '../../test/contestFixtures';
import {
  applyVotingOrder,
  computeVoterOrder,
  DEFAULT_VOTING_ORDER_OPTIONS,
  findDisqualifyingVoters,
  orderContest,
  suspenseOrder,
  winnerLeadsAfter,
  type VotingOrderOptions,
} from './votingOrder';

/** Entry W wins narrowly overall, but in file order it leads from the first voter. */
const FRONT_LOADED_VOTES = [
  ['12', '12', '12', '12', '12', '8'],
  ['10', '10', '10', '10', '10', '12'],
  ['1', '1', '1', '1', '1', '1'],
];

/**
 * Builds voting order options for a test, overriding the defaults.
 */
function options(overrides: Partial<VotingOrderOptions>): VotingOrderOptions {
  return { ...DEFAULT_VOTING_ORDER_OPTIONS, ...overrides };
}

describe('computeVoterOrder', () => {
  const contest = createContest([['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']]);

  it('keeps file order in file mode', () => {
    expect(computeVoterOrder(contest, options({ mode: 'file' }))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('shuffles into a permutation of every voter', () => {
    const order = computeVoterOrder(contest, options({ mode: 'shuffle', seed: 7 }));

    expect([...order].sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(order).not.toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('shuffles identically for the same seed and differently when re-rolled', () => {
    const first = computeVoterOrder(contest, options({ mode: 'shuffle', seed: 7 }));

    expect(computeVoterOrder(contest, options({ mode: 'shuffle', seed: 7 }))).toEqual(first);
    expect(computeVoterOrder(contest, options({ mode: 'shuffle', seed: 8 }))).not.toEqual(first);
  });

  describe('disqualification placement', () => {
    const dqContest = createContest([
      ['12', 'dq', '10', '8', '7'],
      ['10', '12', '8', 'dq', '6'],
    ]);

    it('finds the voters whose column holds a dq cell', () => {
      expect([...findDisqualifyingVoters(dqContest)]).toEqual([1, 3]);
    });

    it('leaves dq voters where they are when intermixed', () => {
      expect(computeVoterOrder(dqContest, options({ dqPlacement: 'intermixed' }))).toEqual([0, 1, 2, 3, 4]);
    });

    it('moves dq voters to the front, keeping relative order', () => {
      expect(computeVoterOrder(dqContest, options({ dqPlacement: 'front' }))).toEqual([1, 3, 0, 2, 4]);
    });

    it('moves dq voters to the end, keeping relative order', () => {
      expect(computeVoterOrder(dqContest, options({ dqPlacement: 'end' }))).toEqual([0, 2, 4, 1, 3]);
    });

    it('applies placement after shuffling', () => {
      const order = computeVoterOrder(dqContest, options({ dqPlacement: 'end', mode: 'shuffle', seed: 3 }));

      expect(order.slice(-2).sort()).toEqual([1, 3]);
    });
  });
});

describe('applyVotingOrder', () => {
  it('permutes voter names and every entry’s votes together', () => {
    const contest = createContest([['a', 'b', 'c']], ['One', 'Two', 'Three']);
    const ordered = applyVotingOrder(contest, [2, 0, 1]);

    expect(ordered.voterNames).toEqual(['Three', 'One', 'Two']);
    expect(ordered.entries[0].votes).toEqual(['c', 'a', 'b']);
    expect(contest.voterNames).toEqual(['One', 'Two', 'Three']);
  });
});

describe('suspenseOrder', () => {
  const contest = createContest(FRONT_LOADED_VOTES);

  it('returns every voter exactly once', () => {
    const order = suspenseOrder(contest, false);

    expect([...order].sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('gives the same order every time', () => {
    expect(suspenseOrder(contest, false)).toEqual(suspenseOrder(contest, false));
  });

  it('delays the point where the winner leads for good', () => {
    expect(winnerLeadsAfter(contest)).toBe(1);
    expect(winnerLeadsAfter(orderContest(contest, options({ mode: 'suspense' })))).toBeGreaterThan(1);
  });

  it('keeps the winner ahead before the final voter when protecting the finale', () => {
    const ordered = orderContest(contest, options({ mode: 'suspense', protectFinale: true }));

    expect(winnerLeadsAfter(ordered)).toBeLessThan(ordered.numVoters);
  });

  it('puts voters without a scoring ballot last', () => {
    const withSilent = createContest([
      ['12', '', '10', '8', '12'],
      ['10', '', '12', '12', '10'],
      ['1', '', '1', '1', '1'],
    ]);

    expect(suspenseOrder(withSilent, false).at(-1)).toBe(1);
  });

  it('leaves entries carrying a dq out of the race', () => {
    const withDq = createContest([
      ['12', '12', '12', 'dq'],
      ['10', '10', '10', '10'],
      ['5', '5', '5', '5'],
    ]);

    expect(() => suspenseOrder(withDq, false)).not.toThrow();
    expect(suspenseOrder(withDq, false)).toHaveLength(4);
  });

  it('falls back to file order for tiny contests', () => {
    expect(
      suspenseOrder(
        createContest([
          ['5', '3'],
          ['3', '5'],
        ]),
        false,
      ),
    ).toEqual([0, 1]);
    expect(suspenseOrder(createContest([['5', '3', '1', '1']]), false)).toEqual([0, 1, 2, 3]);
  });
});

describe('winnerLeadsAfter', () => {
  it('is null with fewer than two entries in the running or without votes', () => {
    expect(winnerLeadsAfter(createContest([['5', '3', '1']]))).toBeNull();
    expect(
      winnerLeadsAfter(
        createContest([
          ['', '', ''],
          ['', '', ''],
        ]),
      ),
    ).toBeNull();
  });
});
