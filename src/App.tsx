import { Navigate, Route, Routes } from 'react-router';

import { AppHeader } from '@/components/app-header';
import { WizardProvider } from '@/features/wizard/WizardProvider';
import { PlaceholderPage } from '@/pages/placeholder-page';
import { WizardPage } from '@/pages/wizard-page';

/**
 * Renders the Melbourne app: the site header and the page for the current route.
 *
 * The generator is the root route, with all four of its steps on one page. Help and Flags are separate pages that link
 * back to it, and the wizard state is kept above the routes so a visit to either does not lose any progress.
 */
export function App() {
  return (
    <WizardProvider>
      <div className="flex min-h-dvh flex-col">
        <AppHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
          <Routes>
            <Route element={<WizardPage />} path="/" />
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
