import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { interpretContestGrid } from '../contest/contestParser';
import type { ContestGrid } from '../contest/contestTypes';
import { DEFAULT_DESIGN_SETTINGS, type DesignSettings } from '../design/designSettings';
import { DEFAULT_VOTING_ORDER_OPTIONS, orderContest, type VotingOrderOptions } from '../contest/votingOrder';
import { validateFlagsForDesign } from '../flags/flagValidation';
import { WizardContext, type WizardContextValue } from './wizardContext';
import { getFurthestReachableStepIndex, UPLOAD_STEP_INDEX } from './wizardSteps';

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

  const location = useLocation();
  const navigate = useNavigate();
  const [lastStepIndex, setLastStepIndex] = useState(UPLOAD_STEP_INDEX);
  const [isBusy, setIsBusy] = useState(false);

  const contest = useMemo(() => {
    if (grid === null) {
      return null;
    }

    const result = interpretContestGrid(grid, hasCountColumn);

    return result.ok ? orderContest(result.contest, votingOrder) : null;
  }, [grid, hasCountColumn, votingOrder]);

  const isDesignValid = useMemo(
    () =>
      contest !== null &&
      design.title.trim() !== '' &&
      validateFlagsForDesign(contest, design.includeFlags, design.customFlagFiles).length === 0,
    [contest, design.customFlagFiles, design.includeFlags, design.title],
  );
  const furthestStepIndex = getFurthestReachableStepIndex({
    hasContest: contest !== null,
    hasVoters: contest !== null && contest.numVoters > 0,
    isDesignValid,
  });

  // The step lives in the history entry's state, not in the URL, so Back and Forward move between steps while a
  // reload (which loses the spreadsheet anyway) starts over. Visiting Help or Flags and returning to the generator
  // without a step in the entry resumes the last step shown.
  const requestedStep = (location.state as { step?: number } | null)?.step;
  const stepIndex = Math.min(requestedStep ?? lastStepIndex, furthestStepIndex);

  if (location.pathname === '/' && stepIndex !== lastStepIndex) {
    setLastStepIndex(stepIndex);
  }

  const goToStep = useCallback(
    (index: number) => {
      void navigate('/', { state: { step: index } });
    },
    [navigate],
  );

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
      furthestStepIndex,
      goToStep,
      hasCountColumn,
      isBusy,
      rerollShuffle,
      setHasCountColumn,
      setIsBusy,
      setLoadedContest,
      stepIndex,
      updateDesign,
      updateVotingOrder,
      votingOrder,
    }),
    [
      clearContest,
      contest,
      contestFile,
      design,
      furthestStepIndex,
      goToStep,
      hasCountColumn,
      isBusy,
      rerollShuffle,
      setHasCountColumn,
      setIsBusy,
      setLoadedContest,
      stepIndex,
      updateDesign,
      updateVotingOrder,
      votingOrder,
    ],
  );

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}
