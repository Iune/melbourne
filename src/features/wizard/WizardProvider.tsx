import { useMemo, useState, type ReactNode } from 'react';

import type { ContestData } from '../contest/contestTypes';
import { WizardContext, type WizardContextValue } from './wizardContext';

/**
 * Holds the state shared by every step of the wizard for as long as the page stays open.
 *
 * Nothing is persisted: reloading the page starts a fresh session, which also matches the rule that settings are not
 * remembered between visits.
 *
 * @param props.children The wizard UI that should have access to the shared state.
 */
export function WizardProvider({ children }: { children: ReactNode }) {
  const [contest, setContest] = useState<ContestData | null>(null);
  const [contestFile, setContestFile] = useState<File | null>(null);

  const value = useMemo<WizardContextValue>(
    () => ({
      clearContest: () => {
        setContest(null);
        setContestFile(null);
      },
      contest,
      contestFile,
      setLoadedContest: (file, loadedContest) => {
        setContestFile(file);
        setContest(loadedContest);
      },
    }),
    [contest, contestFile],
  );

  return <WizardContext.Provider value={value}>{children}</WizardContext.Provider>;
}
