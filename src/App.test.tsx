import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { TooltipProvider } from '@/components/ui/tooltip';

import { App } from './App';
import { createTooFewColumnsWorkbookBuffer, createValidContestWorkbookBuffer } from './test/workbookBuilders';

/**
 * Renders the app at a route, wrapped the same way `main.tsx` wraps it.
 */
function renderApp(initialEntry: string | { pathname: string; state: unknown } = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </MemoryRouter>,
  );
}

/**
 * Builds a valid contest `File` for upload tests.
 */
async function createContestFile(name = 'contest.xlsx'): Promise<File> {
  return new File([await createValidContestWorkbookBuffer()], name);
}

describe('App shell', () => {
  it('shows the brand, site links and the wizard steps on the first step', () => {
    renderApp();

    expect(screen.getByRole('link', { name: /melbourne/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
    expect(screen.getByRole('link', { name: 'Flags' })).toHaveAttribute('href', '/flags');
    expect(screen.getByRole('heading', { name: 'Upload Your Contest File' })).toBeInTheDocument();

    const progress = screen.getByRole('navigation', { name: 'Progress' });

    expect(within(progress).getAllByRole('listitem')).toHaveLength(4);
    expect(within(progress).getByRole('button', { name: /upload/i })).toHaveAttribute('aria-current', 'step');
  });

  it('links the format hint on the first step to the Help page', async () => {
    const user = userEvent.setup();

    renderApp();
    expect(screen.getByRole('link', { name: 'Help page' })).toHaveAttribute('href', '/help#input-file-format');
    await user.click(screen.getByRole('link', { name: 'Help page' }));

    expect(screen.getByRole('heading', { name: 'Help' })).toBeInTheDocument();
  });

  it('locks the later steps until a spreadsheet is loaded', () => {
    renderApp();

    const progress = screen.getByRole('navigation', { name: 'Progress' });

    expect(within(progress).queryByRole('button', { name: /review/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('stays on the upload step when history asks for a later step but no spreadsheet is loaded', () => {
    renderApp({ pathname: '/', state: { step: 2 } });

    expect(screen.getByRole('heading', { name: 'Upload Your Contest File' })).toBeInTheDocument();
  });

  it('hides the wizard steps on pages outside the wizard', () => {
    renderApp('/help');

    expect(screen.getByRole('heading', { name: 'Help' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Progress' })).not.toBeInTheDocument();
  });
});

describe('Upload step', () => {
  it('keeps the user on another page when a slow read finishes after they leave', async () => {
    const user = userEvent.setup();

    renderApp();
    await user.upload(screen.getByLabelText('Contest File'), await createContestFile('slow.xlsx'));
    await user.click(screen.getByRole('link', { name: 'Help' }));

    // Give the read time to finish; the user must not be pulled away from Help.
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(screen.getByRole('heading', { name: 'Help' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Back to Generator' }));

    expect(screen.getByText('slow.xlsx')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('moves to the review step after a valid spreadsheet is picked', async () => {
    const user = userEvent.setup();

    renderApp();
    await user.upload(screen.getByLabelText('Contest File'), await createContestFile());

    expect(await screen.findByRole('heading', { name: 'Review Contest' })).toBeInTheDocument();

    const progress = screen.getByRole('navigation', { name: 'Progress' });

    expect(within(progress).getByRole('button', { name: /review/i })).toHaveAttribute('aria-current', 'step');
    expect(within(progress).getByRole('button', { name: /upload/i })).toBeInTheDocument();
    expect(within(progress).queryByRole('button', { name: /generate/i })).not.toBeInTheDocument();
  });

  it('accepts a spreadsheet dropped onto the dropzone', async () => {
    renderApp();

    fireEvent.drop(screen.getByRole('button', { name: /drag and drop/i }), {
      dataTransfer: { files: [await createContestFile()] },
    });

    expect(await screen.findByRole('heading', { name: 'Review Contest' })).toBeInTheDocument();
  });

  it('shows one row per problem when a file is rejected and stays on the step', async () => {
    const user = userEvent.setup({ applyAccept: false });

    renderApp();
    await user.upload(screen.getByLabelText('Contest File'), new File(['a,b'], 'contest.csv'));

    const alert = await screen.findByRole('alert');

    expect(within(alert).getAllByRole('listitem')).toHaveLength(1);
    expect(within(alert).getByText(/contest\.csv/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Upload Your Contest File' })).toBeInTheDocument();
  });

  it('explains a structurally invalid workbook', async () => {
    const user = userEvent.setup();

    renderApp();
    await user.upload(
      screen.getByLabelText('Contest File'),
      new File([await createTooFewColumnsWorkbookBuffer()], 'contest.xlsx'),
    );

    expect(await screen.findByText('Excel sheet does not have enough columns.')).toBeInTheDocument();
  });

  it('clears an earlier error when a good file is chosen next', async () => {
    const user = userEvent.setup({ applyAccept: false });

    renderApp();
    await user.upload(screen.getByLabelText('Contest File'), new File(['a,b'], 'contest.csv'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.upload(screen.getByLabelText('Contest File'), await createContestFile());

    expect(await screen.findByRole('heading', { name: 'Review Contest' })).toBeInTheDocument();
  });

  it('shows the loaded file when returning to the first step and lets the user replace it', async () => {
    const user = userEvent.setup();

    renderApp();
    await user.upload(screen.getByLabelText('Contest File'), await createContestFile('fsc-287.xlsx'));
    await screen.findByRole('heading', { name: 'Review Contest' });

    await user.click(
      within(screen.getByRole('navigation', { name: 'Progress' })).getByRole('button', { name: /upload/i }),
    );

    expect(screen.getByText('fsc-287.xlsx')).toBeInTheDocument();
    expect(screen.getByText(/entr(y|ies) · \d+ voters?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Replace File' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /drag and drop/i })).toBeInTheDocument();
    });
    expect(screen.queryByText('fsc-287.xlsx')).not.toBeInTheDocument();
  });
});
