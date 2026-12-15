import { createContext, useContext } from 'react';

import type { ContestData } from '../contest/contestTypes';

/**
 * Represents the state shared by every step of the wizard.
 */
export interface WizardContextValue {
  /** The parsed contest, or `null` until a spreadsheet has loaded successfully. */
  contest: ContestData | null;
  /** The spreadsheet the user picked, kept so later steps can read it again. */
  contestFile: File | null;
  /** Forgets the loaded spreadsheet so the user can start over. */
  clearContest: () => void;
  /** Stores a freshly parsed spreadsheet as the wizard's contest. */
  setLoadedContest: (file: File, contest: ContestData) => void;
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
