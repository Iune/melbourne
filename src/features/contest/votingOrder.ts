import { parseVoteValue } from './contestResults';
import type { ContestData } from './contestTypes';

/** How the voters are put in reading order. */
export type VotingOrderMode = 'file' | 'shuffle' | 'suspense';

/** Where voters whose ballots disqualify an entry are read, relative to everyone else. */
export type DqPlacement = 'front' | 'end' | 'intermixed';

/**
 * Everything that decides the order the voters are read in.
 */
export interface VotingOrderOptions {
  /** Where voters holding a disqualification (`dq`) go. */
  dqPlacement: DqPlacement;
  mode: VotingOrderMode;
  /** For `suspense` only: keep the last voter from changing who leads. */
  protectFinale: boolean;
  /** Seeds `shuffle`, so the same seed always gives the same order and a new seed re-rolls it. */
  seed: number;
}

export const DEFAULT_VOTING_ORDER_OPTIONS: VotingOrderOptions = {
  dqPlacement: 'intermixed',
  mode: 'file',
  protectFinale: false,
  seed: 1,
};

const SEARCH_ITERATIONS = 1500;
const SEARCH_SEED = 0;

/** Points each voter gave, as `ballots[voterIndex].get(entryIndex)`. */
type Ballots = Map<number, number>[];

/**
 * Creates a small seeded random number generator (mulberry32).
 *
 * @param seed Any integer; the same seed always yields the same sequence.
 * @returns A function returning the next number in `[0, 1)`.
 */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lists `0..count-1` in file order.
 *
 * @param count How many indices to list.
 * @returns The indices in ascending order.
 */
function fileOrder(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

/**
 * Shuffles indices `0..count-1` with a seeded Fisher-Yates shuffle.
 *
 * @param count How many indices to shuffle.
 * @param seed The shuffle seed.
 * @returns The shuffled indices.
 */
function shuffledIndices(count: number, seed: number): number[] {
  const random = createRandom(seed);
  const indices = fileOrder(count);

  for (let index = count - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));

    [indices[index], indices[swapIndex]] = [indices[swapIndex], indices[index]];
  }

  return indices;
}

/**
 * Checks whether a raw vote cell marks a disqualification.
 *
 * @param vote The raw vote cell text.
 * @returns `true` for a `dq` cell.
 */
function isDqCell(vote: string): boolean {
  return vote.trim().toLowerCase() === 'dq';
}

/**
 * Finds the entries that carry a `dq` cell anywhere in their votes.
 *
 * @param contest The parsed contest.
 * @returns The set of disqualified entry indices.
 */
function findDisqualifiedEntries(contest: ContestData): Set<number> {
  const disqualified = new Set<number>();

  contest.entries.forEach((entry, entryIndex) => {
    if (entry.votes.some(isDqCell)) {
      disqualified.add(entryIndex);
    }
  });

  return disqualified;
}

/**
 * Finds the voters whose column contains a `dq` cell, meaning reading them disqualifies an entry.
 *
 * @param contest The parsed contest.
 * @returns The set of voter indices.
 */
export function findDisqualifyingVoters(contest: ContestData): Set<number> {
  const voters = new Set<number>();

  for (const entry of contest.entries) {
    entry.votes.forEach((vote, voterIndex) => {
      if (isDqCell(vote)) {
        voters.add(voterIndex);
      }
    });
  }

  return voters;
}

/**
 * Collects each voter's scoring ballot over the entries still in the running.
 *
 * @param contest The parsed contest.
 * @param excludedEntries Entries to ignore, such as disqualified ones.
 * @returns One map of `entryIndex -> points` per voter.
 */
function buildBallots(contest: ContestData, excludedEntries: Set<number>): Ballots {
  const ballots: Ballots = Array.from({ length: contest.numVoters }, () => new Map<number, number>());

  contest.entries.forEach((entry, entryIndex) => {
    if (excludedEntries.has(entryIndex)) {
      return;
    }

    entry.votes.forEach((vote, voterIndex) => {
      const points = parseVoteValue(vote);

      if (points !== null && points !== 0) {
        ballots[voterIndex].set(entryIndex, points);
      }
    });
  });

  return ballots;
}

/**
 * The entries still in the running and the ballots over them, shared by the suspense helpers.
 */
interface Race {
  ballots: Ballots;
  /** Maps a contest entry index to its position on the leaderboard. */
  positions: Map<number, number>;
  /** Contest entry indices of the entries still in the running. */
  running: number[];
}

/**
 * Sets up the race among entries that carry no disqualification.
 *
 * @param contest The parsed contest.
 * @returns The running entries and every voter's ballot over them.
 */
function buildRace(contest: ContestData): Race {
  const disqualified = findDisqualifiedEntries(contest);
  const running = contest.entries.map((_, index) => index).filter((index) => !disqualified.has(index));

  return {
    ballots: buildBallots(contest, disqualified),
    positions: new Map(running.map((entryIndex, position) => [entryIndex, position])),
    running,
  };
}

/**
 * The running leaderboard while voters are read: points, then number of votes, then the earlier entry wins ties.
 */
interface Leaderboard {
  counts: number[];
  points: number[];
}

/**
 * Creates an empty leaderboard.
 *
 * @param entryCount How many entries are in the running.
 * @returns A leaderboard with everyone on zero.
 */
function createLeaderboard(entryCount: number): Leaderboard {
  return { counts: new Array<number>(entryCount).fill(0), points: new Array<number>(entryCount).fill(0) };
}

/**
 * Adds one ballot to a leaderboard in place.
 *
 * @param leaderboard The leaderboard to update.
 * @param ballot The voter's `entryIndex -> points` map.
 * @param positions Maps contest entry indices to leaderboard positions.
 */
function applyBallot(leaderboard: Leaderboard, ballot: Map<number, number>, positions: Map<number, number>): void {
  for (const [entryIndex, points] of ballot) {
    const position = positions.get(entryIndex);

    if (position !== undefined) {
      leaderboard.points[position] += points;
      leaderboard.counts[position] += 1;
    }
  }
}

/**
 * Returns whether leaderboard position `left` ranks above `right`.
 *
 * @param leaderboard The leaderboard being compared.
 * @param left The first position.
 * @param right The second position.
 * @returns `true` when `left` has more points, then more votes, then the earlier position.
 */
function ranksAbove(leaderboard: Leaderboard, left: number, right: number): boolean {
  if (leaderboard.points[left] !== leaderboard.points[right]) {
    return leaderboard.points[left] > leaderboard.points[right];
  }

  if (leaderboard.counts[left] !== leaderboard.counts[right]) {
    return leaderboard.counts[left] > leaderboard.counts[right];
  }

  return left < right;
}

/**
 * Finds the leader and the points of the best other entry.
 *
 * @param leaderboard The leaderboard to inspect (at least two entries).
 * @returns The leader's position and the highest score among everyone else.
 */
function findLeader(leaderboard: Leaderboard): { leader: number; secondPoints: number } {
  let leader = 0;

  for (let position = 1; position < leaderboard.points.length; position += 1) {
    if (ranksAbove(leaderboard, position, leader)) {
      leader = position;
    }
  }

  let secondPoints = Number.NEGATIVE_INFINITY;

  for (let position = 0; position < leaderboard.points.length; position += 1) {
    if (position !== leader) {
      secondPoints = Math.max(secondPoints, leaderboard.points[position]);
    }
  }

  return { leader, secondPoints };
}

/**
 * Scores a reading order; higher is more suspenseful.
 *
 * @param order Voter indices in reading order.
 * @param race The entries in the running and their ballots.
 * @param winner The leaderboard position of the eventual winner.
 * @returns `[voters read when the winner leads for good, lead changes, negative sum of first-second gaps]`.
 */
function scoreOrder(order: readonly number[], race: Race, winner: number): [number, number, number] {
  const leaderboard = createLeaderboard(race.running.length);
  let lastOtherLeader = 0;
  let changes = 0;
  let gapSum = 0;
  let previousLeader = -1;

  order.forEach((voterIndex, stepIndex) => {
    applyBallot(leaderboard, race.ballots[voterIndex], race.positions);

    const { leader, secondPoints } = findLeader(leaderboard);

    gapSum += leaderboard.points[leader] - secondPoints;

    if (leader !== winner) {
      lastOtherLeader = stepIndex + 1;
    }

    if (previousLeader !== -1 && previousLeader !== leader) {
      changes += 1;
    }

    previousLeader = leader;
  });

  return [lastOtherLeader + 1, changes, -gapSum];
}

/**
 * Compares two search rankings lexicographically.
 *
 * @param left The first ranking.
 * @param right The second ranking.
 * @returns Negative when `left` is worse, positive when better, zero when equal.
 */
function compareRanks(left: readonly number[], right: readonly number[]): number {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }

  return 0;
}

/**
 * Counts every ballot and names the eventual winner and runner-up.
 *
 * @param voters The voters whose ballots count.
 * @param race The entries in the running and their ballots.
 * @returns The leaderboard positions of the winner and the runner-up.
 */
function findWinnerAndRival(voters: readonly number[], race: Race): { rival: number; winner: number } {
  const leaderboard = createLeaderboard(race.running.length);

  for (const voterIndex of voters) {
    applyBallot(leaderboard, race.ballots[voterIndex], race.positions);
  }

  const { leader: winner } = findLeader(leaderboard);
  let rival = winner === 0 ? 1 : 0;

  for (let position = 0; position < race.running.length; position += 1) {
    if (position !== winner && ranksAbove(leaderboard, position, rival)) {
      rival = position;
    }
  }

  return { rival, winner };
}

/**
 * Orders voters to keep the result open for as long as possible.
 *
 * Orders are scored by, in priority: how late the eventual winner takes the lead for good, how many times the lead
 * changes, and how small the gap between first and second stays. They are found by a seeded local search, so the same
 * votes always give the same order. Voters without a scoring ballot go last. With `protectFinale` the winner must
 * already lead before the last voter; this is best effort, so in a tiny or very tight contest the best order found is
 * returned. Entries carrying a `dq` cell are left out of the race.
 *
 * @param contest The parsed contest.
 * @param protectFinale Whether the final ballot must not change who leads.
 * @returns Voter indices in reading order.
 */
export function suspenseOrder(contest: ContestData, protectFinale: boolean): number[] {
  const race = buildRace(contest);
  const everyone = fileOrder(contest.numVoters);
  const voting = everyone.filter((voterIndex) => race.ballots[voterIndex].size > 0);
  const silent = everyone.filter((voterIndex) => race.ballots[voterIndex].size === 0);

  if (voting.length < 3 || race.running.length < 2) {
    return [...voting, ...silent];
  }

  const { rival, winner } = findWinnerAndRival(voting, race);
  const winnerEntry = race.running[winner];
  const rivalEntry = race.running[rival];
  const lean = (voterIndex: number): number =>
    (race.ballots[voterIndex].get(winnerEntry) ?? 0) - (race.ballots[voterIndex].get(rivalEntry) ?? 0);

  // Start with runner-up friendly ballots first, so the winner arrives late.
  let current = [...voting].sort((left, right) => lean(left) - lean(right) || left - right);

  const rank = (order: readonly number[]): number[] => {
    const score = scoreOrder(order, race, winner);

    return [!protectFinale || score[0] < order.length ? 1 : 0, ...score];
  };

  let currentRank = rank(current);
  const random = createRandom(SEARCH_SEED);

  for (let iteration = 0; iteration < SEARCH_ITERATIONS; iteration += 1) {
    const from = Math.floor(random() * current.length);
    let to = Math.floor(random() * (current.length - 1));

    if (to >= from) {
      to += 1;
    }

    const candidate = [...current];

    if (random() < 0.5) {
      [candidate[from], candidate[to]] = [candidate[to], candidate[from]];
    } else {
      candidate.splice(to, 0, ...candidate.splice(from, 1));
    }

    const candidateRank = rank(candidate);

    if (compareRanks(candidateRank, currentRank) >= 0) {
      current = candidate;
      currentRank = candidateRank;
    }
  }

  return [...current, ...silent];
}

/**
 * Measures how many voters are read before the eventual winner leads for good.
 *
 * @param contest The parsed contest, already in reading order.
 * @returns `1` when the winner leads from the first voter, and so on; `null` when there is nothing to measure (fewer
 * than two undisqualified entries, or no votes).
 */
export function winnerLeadsAfter(contest: ContestData): number | null {
  const race = buildRace(contest);
  const order = fileOrder(contest.numVoters);

  if (race.running.length < 2 || race.ballots.every((ballot) => ballot.size === 0)) {
    return null;
  }

  const { winner } = findWinnerAndRival(order, race);

  return scoreOrder(order, race, winner)[0];
}

/**
 * Computes the order the voters should be read in.
 *
 * @param contest The parsed contest in file order.
 * @param options The chosen mode, disqualification placement, finale protection and shuffle seed.
 * @returns A permutation of voter indices, in reading order.
 */
export function computeVoterOrder(contest: ContestData, options: VotingOrderOptions): number[] {
  let order: number[];

  if (options.mode === 'shuffle') {
    order = shuffledIndices(contest.numVoters, options.seed);
  } else if (options.mode === 'suspense') {
    order = suspenseOrder(contest, options.protectFinale);
  } else {
    order = fileOrder(contest.numVoters);
  }

  if (options.dqPlacement === 'intermixed') {
    return order;
  }

  const disqualifying = findDisqualifyingVoters(contest);
  const dqVoters = order.filter((voterIndex) => disqualifying.has(voterIndex));
  const otherVoters = order.filter((voterIndex) => !disqualifying.has(voterIndex));

  return options.dqPlacement === 'front' ? [...dqVoters, ...otherVoters] : [...otherVoters, ...dqVoters];
}

/**
 * Rearranges a contest so its voters are in the given reading order.
 *
 * @param contest The parsed contest in file order.
 * @param order A permutation of voter indices.
 * @returns A new contest whose voter names and every entry's votes follow `order`.
 */
export function applyVotingOrder(contest: ContestData, order: readonly number[]): ContestData {
  return {
    ...contest,
    entries: contest.entries.map((entry) => ({ ...entry, votes: order.map((voterIndex) => entry.votes[voterIndex]) })),
    voterNames: order.map((voterIndex) => contest.voterNames[voterIndex]),
  };
}

/**
 * Orders a contest's voters according to the chosen options.
 *
 * @param contest The parsed contest in file order.
 * @param options The chosen voting order options.
 * @returns A new contest with its voters in reading order.
 */
export function orderContest(contest: ContestData, options: VotingOrderOptions): ContestData {
  return applyVotingOrder(contest, computeVoterOrder(contest, options));
}
