import { Navigate, Route, Routes, useLocation } from 'react-router';
import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app-header';
import { WizardStepper } from '@/components/wizard-stepper';
import { WizardProvider } from '@/features/wizard/WizardProvider';
import { useWizard } from '@/features/wizard/wizardContext';
import { getStepIndexForPath } from '@/features/wizard/wizardSteps';
import { PlaceholderPage } from '@/pages/placeholder-page';
import { UploadStep } from '@/pages/upload-step';

/**
 * Sends the user back to the first step when a later step is opened before a spreadsheet has been loaded.
 *
 * A `File` cannot survive a page refresh, so refreshing on a later step lands here and restarts at the upload step.
 *
 * @param props.children The step to show once a contest is loaded.
 */
function RequireContest({ children }: { children: ReactNode }) {
  const { contest } = useWizard();

  return contest === null ? <Navigate replace to="/" /> : children;
}

/**
 * Renders the stepper above wizard steps and nothing above other pages such as Help and Flags.
 */
function WizardChrome() {
  const { pathname } = useLocation();

  return getStepIndexForPath(pathname) === -1 ? null : (
    <div className="mb-8">
      <WizardStepper />
    </div>
  );
}

/**
 * Renders the Melbourne app: the site header, the wizard progress indicator and the page for the current route.
 */
export function App() {
  return (
    <WizardProvider>
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">
          <WizardChrome />
          <Routes>
            <Route element={<UploadStep />} path="/" />
            <Route
              element={
                <RequireContest>
                  <PlaceholderPage
                    backTo="/"
                    description="Check the parsed results and choose the voting order."
                    nextTo="/design"
                    title="Review Results"
                  />
                </RequireContest>
              }
              path="/review"
            />
            <Route
              element={
                <RequireContest>
                  <PlaceholderPage
                    backTo="/review"
                    description="Pick the title, colors, flags and fonts, with a live preview."
                    nextTo="/generate"
                    title="Design Your Scoreboard"
                  />
                </RequireContest>
              }
              path="/design"
            />
            <Route
              element={
                <RequireContest>
                  <PlaceholderPage
                    backTo="/design"
                    description="Generate the scoreboards and download them."
                    title="Generate Scoreboards"
                  />
                </RequireContest>
              }
              path="/generate"
            />
            <Route
              element={<PlaceholderPage description="How to prepare your spreadsheet." title="Help" />}
              path="/help"
            />
            <Route
              element={
                <PlaceholderPage description="The flag packs you can use in your spreadsheet." title="Bundled Flags" />
              }
              path="/flags"
            />
            <Route element={<Navigate replace to="/" />} path="*" />
          </Routes>
        </main>
      </div>
    </WizardProvider>
  );
}
