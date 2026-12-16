import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TooltipProvider } from '@/components/ui/tooltip';

import { App } from '../App';
import { createGrid } from '../test/contestFixtures';
import { createValidContestWorkbookBuffer, createWorkbookBufferFromGrid } from '../test/workbookBuilders';

/**
 * Renders the app and uploads a workbook so the wizard lands on the review step.
 */
async function renderReviewStep(workbook: ArrayBuffer) {
  const user = userEvent.setup();

  render(
    <MemoryRouter>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </MemoryRouter>,
  );
  await user.upload(screen.getByLabelText('Contest File'), new File([workbook], 'contest.xlsx'));
  await screen.findByRole('heading', { name: 'Review Contest' });

  return user;
}

/**
 * Reads the voter column headers of the votes table, in reading order.
 */
function readVoterHeaders(): string[] {
  return screen
    .getAllByRole('columnheader')
    .map((header) => header.textContent)
    .slice(2);
}

/** A contest with four voters where voter V3 disqualifies Beta. */
function createDqWorkbook(): Promise<ArrayBuffer> {
  return createWorkbookBufferFromGrid(
    createGrid(
      'V1',
      [
        ['5', '', '', '2'],
        ['3', '8', 'dq', ''],
        ['', '1', '4', '6'],
      ],
      ['V2', 'V3', 'V4'],
    ),
  );
}

describe('ReviewStep', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the results and every entry’s votes', async () => {
    await renderReviewStep(await createValidContestWorkbookBuffer());

    expect(screen.getByText('2 entries · 2 voters')).toBeInTheDocument();
    expect(screen.getByText(/Entries are ranked by their final points/)).toBeInTheDocument();
    expect(readVoterHeaders()).toEqual(['Voter A', 'Voter B']);
  });

  it('guesses that a sheet with a Count column has one and lets the user override it', async () => {
    const user = await renderReviewStep(await createValidContestWorkbookBuffer({ hasCountColumn: true }));
    const checkbox = screen.getByRole('checkbox', { name: 'Spreadsheet Has a Count Column' });

    expect(checkbox).toBeChecked();
    expect(screen.getByText('2 entries · 2 voters')).toBeInTheDocument();

    await user.click(checkbox);

    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('2 entries · 3 voters')).toBeInTheDocument();
    expect(readVoterHeaders()).toEqual(['# Voters', 'Voter A', 'Voter B']);
  });

  it('keeps the setting and explains when the sheet cannot be read with a Count column', async () => {
    const user = await renderReviewStep(await createWorkbookBufferFromGrid(createGrid('V1', [['5']], [])));
    const checkbox = screen.getByRole('checkbox', { name: 'Spreadsheet Has a Count Column' });

    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);

    expect(checkbox).not.toBeChecked();
    expect(screen.getByText('Excel sheet does not have enough columns.')).toBeInTheDocument();
  });

  it('shows only the options that apply to the chosen voting order', async () => {
    const user = await renderReviewStep(await createValidContestWorkbookBuffer());

    expect(screen.queryByRole('button', { name: 'Shuffle Again' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Settle the Winner Before the Last Voter' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Shuffle' }));
    expect(screen.getByRole('button', { name: 'Shuffle Again' })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Suspense' }));
    expect(screen.queryByRole('button', { name: 'Shuffle Again' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Settle the Winner Before the Last Voter' })).toBeInTheDocument();
  });

  it('keeps a voting order selected when the active one is clicked again', async () => {
    const user = await renderReviewStep(await createValidContestWorkbookBuffer());

    await user.click(screen.getByRole('radio', { name: 'File Order' }));

    expect(screen.getByRole('radio', { name: 'File Order' })).toBeChecked();
  });

  it('shuffles the voters and keeps them as a permutation of the file’s voters', async () => {
    const user = await renderReviewStep(await createDqWorkbook());

    await user.click(screen.getByRole('radio', { name: 'Shuffle' }));

    expect([...readVoterHeaders()].sort()).toEqual(['V1', 'V2', 'V3', 'V4']);
  });

  it('hides disqualification placement when no voter disqualifies an entry', async () => {
    await renderReviewStep(await createValidContestWorkbookBuffer());

    expect(screen.queryByRole('radio', { name: 'At the Front' })).not.toBeInTheDocument();
  });

  it('labels entries by country, artist and song', async () => {
    await renderReviewStep(await createValidContestWorkbookBuffer());

    expect(screen.getAllByTitle('Alpha · Artist A – Song A').length).toBeGreaterThan(0);
  });

  it('moves the disqualifying voter to the front or the end', async () => {
    const user = await renderReviewStep(await createDqWorkbook());

    expect(readVoterHeaders()).toEqual(['V1', 'V2', 'V3', 'V4']);

    await user.click(screen.getByRole('radio', { name: 'At the Front' }));
    expect(readVoterHeaders()).toEqual(['V3', 'V1', 'V2', 'V4']);

    await user.click(screen.getByRole('radio', { name: 'At the End' }));
    expect(readVoterHeaders()).toEqual(['V1', 'V2', 'V4', 'V3']);

    await user.click(screen.getByRole('radio', { name: 'Intermixed' }));
    expect(readVoterHeaders()).toEqual(['V1', 'V2', 'V3', 'V4']);
  });

  it('moves on to the design step and back again', async () => {
    // The design step starts a preview worker, which jsdom does not provide.
    vi.stubGlobal(
      'Worker',
      class {
        onmessage = null;
        postMessage() {}
        terminate() {}
      },
    );

    const user = await renderReviewStep(await createValidContestWorkbookBuffer());

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Design Your Scoreboard' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Review Contest' })).toBeInTheDocument();
  });
});
