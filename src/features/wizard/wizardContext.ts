import { createContext, useContext } from 'react';

import type { ContestData, ContestGrid } from '../contest/contestTypes';
import type { VotingOrderOptions } from '../contest/votingOrder';
import type { DesignSettings } from '../design/designSettings';

/**
 * Represents the state shared by every step of the wizard.
 */
export interface WizardContextValue {
  /** The parsed contest with its voters in the chosen reading order, or `null` until a spreadsheet has loaded. */
  contest: ContestData | null;
  /** The spreadsheet the user picked, kept so later steps can read it again. */
  contestFile: File | null;
  /** Whether the sheet is interpreted as having the optional Count column. */
  hasCountColumn: boolean;
  /** The zero-based index of the step being shown. */
  stepIndex: number;
  /** The furthest step the user may open given what they have completed. */
  furthestStepIndex: number;
  /** Shows another step and adds a browser history entry, so Back and Forward move between steps. */
  goToStep: (index: number) => void;
  /** Whether work that would be lost by leaving the current step is in progress, such as generating scoreboards. */
  isBusy: boolean;
  /** Marks work as in progress so the stepper asks before leaving the step. */
  setIsBusy: (busy: boolean) => void;
  /** The choices made on the Design step. */
  design: DesignSettings;
  /** The chosen voting order settings. */
  votingOrder: VotingOrderOptions;
  /** Forgets the loaded spreadsheet so the user can start over. */
  clearContest: () => void;
  /** Picks a new shuffle seed so the shuffled order is re-rolled. */
  rerollShuffle: () => void;
  /**
   * Overrides the Count column guess.
   *
   * @returns An error message when the sheet cannot be read that way (the setting is then left unchanged), otherwise `null`.
   */
  setHasCountColumn: (value: boolean) => string | null;
  /** Stores a freshly read spreadsheet as the wizard's contest and resets the voting order. */
  setLoadedContest: (file: File, grid: ContestGrid, hasCountColumn: boolean) => void;
  /** Changes some of the Design step settings. */
  updateDesign: (changes: Partial<DesignSettings>) => void;
  /** Changes some of the voting order settings. */
  updateVotingOrder: (changes: Partial<VotingOrderOptions>) => void;
}

export const WizardContext = createContext<WizardContextValue | null>(null);

/**
 * Reads the shared wizard state.
 *
 * @returns The current wizard state and its actions.
 * @throws When called outside a `WizardProvider`.
 */
export function useWizard(): WizardContextValue {
  const value = useContext(WizardContext);

  if (value === null) {
    throw new Error('useWizard must be used inside a WizardProvider.');
  }

  return value;
}
