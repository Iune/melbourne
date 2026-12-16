import type { ContestData } from './contestTypes';

/**
 * Names a voter for display, falling back to their position when the header cell is blank.
 *
 * @param contest The contest the voter belongs to.
 * @param voterIndex The voter's zero-based position.
 * @returns The voter's header text or `Voter N`.
 */
export function getVoterLabel(contest: ContestData, voterIndex: number): string {
  return contest.voterNames[voterIndex] || `Voter ${String(voterIndex + 1)}`;
}
