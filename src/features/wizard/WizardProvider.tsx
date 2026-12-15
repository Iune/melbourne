import { useCallback, useMemo, useState, type ReactNode } from 'react';

import { interpretContestGrid } from '../contest/contestParser';
import type { ContestGrid } from '../contest/contestTypes';
import { DEFAULT_DESIGN_SETTINGS, type DesignSettings } from '../design/designSettings';
import { DEFAULT_VOTING_ORDER_OPTIONS, orderContest, type VotingOrderOptions } from '../contest/votingOrder';
import { WizardContext, type WizardContextValue } from './wizardContext';

/**
 * Holds the state shared by every step of the wizard for as long as the page stays open.
 *
 * Nothing is persisted: reloading the page starts a fresh session, which also matches the rule that settings are not
 * remembered between visits. The spreadsheet is kept as a raw grid so toggling the Count column only re-interprets it,
 * and the contest handed to later steps is that interpretation with its voters in the chosen reading order.
 *
 * @param props.children The wizard UI that should have access to the shared state.
 */
export function WizardProvider({ children }: { children: ReactNode }) {
  const [contestFile, setContestFile] = useState<File | null>(null);
  const [grid, setGrid] = useState<ContestGrid | null>(null);
  const [hasCountColumn, setHasCountColumnState] = useState(false);
  const [votingOrder, setVotingOrder] = useState<VotingOrderOptions>(DEFAULT_VOTING_ORDER_OPTIONS);
  const [design, setDesign] = useState<DesignSettings>(DEFAULT_DESIGN_SETTINGS);

  const contest = useMemo(() => {
    if (grid === null) {
      return null;
    }

    const result = interpretContestGrid(grid, hasCountColumn);

    return result.ok ? orderContest(result.contest, votingOrder) : null;
  }, [grid, hasCountColumn, votingOrder]);

  const clearContest = useCallback(() => {
    setGrid(null);
    setContestFile(null);
  }, []);

  const setLoadedContest = useCallback((file: File, loadedGrid: ContestGrid, loadedHasCountColumn: boolean) => {
    setContestFile(file);
    setGrid(loadedGrid);
    setHasCountColumnState(loadedHasCountColumn);
    setVotingOrder(DEFAULT_VOTING_ORDER_OPTIONS);
  }, []);

  const setHasCountColumn = useCallback(
    (value: boolean): string | null => {
      if (grid === null) {
        return null;
      }

      const result = interpretContestGrid(grid, value);

      if (!result.ok) {
        return result.errors[0].message;
      }

      setHasCountColumnState(value);

      return null;
    },
    [grid],
  );

  const updateVotingOrder = useCallback((changes: Partial<VotingOrderOptions>) => {
    setVotingOrder((current) => ({ ...current, ...changes }));
  }, []);

  const updateDesign = useCallback((changes: Partial<DesignSettings>) => {
    setDesign((current) => ({ ...current, ...changes }));
  }, []);

  const rerollShuffle = useCallback(() => {
    setVotingOrder((current) => ({ ...current, seed: Math.floor(Math.random() * 0x7fffffff) }));
  }, []);

  const value = useMemo<WizardContextValue>(
    () => ({
      clearContest,
      contest,
      contestFile,
      design,
      hasCountColumn,
      rerollShuffle,
      setHasCountColumn,
      setLoadedContest,
      updateDesign,
      updateVotingOrder,
      votingOrder,
    }),
    [
      clearContest,
      contest,
      contestFile,
      design,
      hasCountColumn,
      rerollShuffle,
      setHasCountColumn,
      setLoadedContest,
      updateDesign,
      updateVotingOrder,
      votingOrder,
    ],
  );

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}
