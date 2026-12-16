import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TooltipProvider } from '@/components/ui/tooltip';
import type { ScoreboardGenerationCallbacks } from '@/features/export/scoreboardGenerationClient';

import { App } from '../App';
import { createValidContestWorkbookBuffer } from '../test/workbookBuilders';

const generation = vi.hoisted(() => ({
  callbacks: null as ScoreboardGenerationCallbacks | null,
  cancel: vi.fn(),
}));

vi.mock('@/features/assets/generationAssets', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/assets/generationAssets')>()),
  buildGenerationAssets: () => Promise.resolve({ baseFont: null, customFlags: new Map(), pointsFont: null }),
}));

vi.mock('@/features/export/scoreboardGenerationClient', () => ({
  startScoreboardGeneration: (
    _contest: unknown,
    _assets: unknown,
    _config: unknown,
    callbacks: ScoreboardGenerationCallbacks,
  ) => {
    generation.callbacks = callbacks;

    return { cancel: generation.cancel };
  },
}));

/** A worker stand-in: the preview and generation workers are not available in jsdom. */
class FakeWorker {
  onmessage = null;
  postMessage() {}
  terminate() {}
}

/**
 * Renders the app, uploads a workbook and moves on to the Design step.
 */
async function renderDesignStep(workbook?: ArrayBuffer) {
  const user = userEvent.setup();

  render(
    <MemoryRouter>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </MemoryRouter>,
  );
  await user.upload(
    screen.getByLabelText('Contest File'),
    new File([workbook ?? (await createValidContestWorkbookBuffer())], 'contest.xlsx'),
  );
  await screen.findByRole('heading', { name: 'Review Contest' });
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('heading', { name: 'Design Scoreboards' });

  return user;
}

/**
 * Fills in the contest title and moves on to the Generate step.
 */
async function renderGenerateStep() {
  const user = await renderDesignStep();

  await user.type(screen.getByLabelText(/Contest Title/), 'My Contest');
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('heading', { name: 'Generate Scoreboards' });

  return user;
}

/**
 * Sends a fake worker message to the generation hook, inside `act` so React updates.
 */
function emit(send: (callbacks: ScoreboardGenerationCallbacks) => void) {
  act(() => {
    send(generation.callbacks as ScoreboardGenerationCallbacks);
  });
}

/** Emits one finished image for the voter at `voterIndex`. */
function emitImage(voterIndex: number) {
  emit((callbacks) => {
    callbacks.onImage?.(`0${String(voterIndex + 1)} - Voter.png`, new Uint8Array([1]), new Uint8Array([2]), voterIndex);
  });
}

describe('Design step', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requires a contest title before moving on', async () => {
    const user = await renderDesignStep();
    const title = screen.getByLabelText(/Contest Title/);

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText('Enter a contest title to continue.')).toBeInTheDocument();
    expect(title).not.toBeInvalid();

    await user.click(title);
    await user.tab();

    expect(title).toBeInvalid();
    expect(screen.getByText('A title is required to continue.')).toBeInTheDocument();

    await user.type(title, 'My Contest');

    expect(title).toBeValid();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('treats a title of only spaces as empty', async () => {
    const user = await renderDesignStep();

    await user.type(screen.getByLabelText(/Contest Title/), '   ');

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('lists the flag problems and blocks the next step until they are fixed', async () => {
    const user = await renderDesignStep(
      await createValidContestWorkbookBuffer({ firstFlag: 'World/not-a-flag.png', secondFlag: '/bogus' }),
    );

    await user.type(screen.getByLabelText(/Contest Title/), 'My Contest');

    const alert = screen.getByText('2 Flags Need Attention').closest('[role="alert"]') as HTMLElement;

    expect(alert).toBeInTheDocument();
    expect(within(alert).getAllByRole('listitem')).toHaveLength(2);
    expect(within(alert).getByText(/Missing bundled flag for Alpha/)).toBeInTheDocument();
    expect(within(alert).getByText(/Invalid flag reference for Beta: \/bogus/)).toBeInTheDocument();
    expect(screen.getByText('Fix the flag problems below to see the preview.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText('Fix the flag problems to continue.')).toBeInTheDocument();
  });

  it('skips the flag check while flags are turned off', async () => {
    const user = await renderDesignStep(
      await createValidContestWorkbookBuffer({ firstFlag: '', secondFlag: 'World/not-a-flag.png' }),
    );

    await user.type(screen.getByLabelText(/Contest Title/), 'My Contest');

    expect(screen.getByText('2 Flags Need Attention')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await user.click(screen.getByRole('switch', { name: 'Include Flags' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Fix the flag problems below to see the preview.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

    await user.click(screen.getByRole('switch', { name: 'Include Flags' }));

    expect(screen.getByText('2 Flags Need Attention')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('accepts a custom flag that a Custom/ reference points to', async () => {
    const user = await renderDesignStep(await createValidContestWorkbookBuffer({ firstFlag: 'Custom/mine.png' }));

    await user.type(screen.getByLabelText(/Contest Title/), 'My Contest');

    expect(screen.getByText(/Missing custom flag for Alpha: Custom\/mine\.png/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await user.upload(screen.getByLabelText('Custom Flag Files'), new File([new Uint8Array([1])], 'mine.png'));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('disables the border option while flags are hidden but keeps its choice', async () => {
    const user = await renderDesignStep();
    const borders = screen.getByRole('switch', { name: 'Draw Flag Borders' });

    expect(borders).toBeChecked();

    await user.click(screen.getByRole('switch', { name: 'Include Flags' }));

    expect(borders).toBeDisabled();
    expect(borders).toBeChecked();
  });

  it('links each hint to the matching section of the Help page', async () => {
    await renderDesignStep();

    const links = screen.getAllByRole('link', { name: 'See Help for details.' });

    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/help#flags', '/help#fonts', '/help#fonts']);
  });

  it('sets the page title to the current step', async () => {
    await renderDesignStep();

    expect(document.title).toBe('Melbourne - Design');
  });
});

describe('Generate step', () => {
  beforeEach(() => {
    generation.callbacks = null;
    generation.cancel.mockClear();
    vi.stubGlobal('Worker', FakeWorker);
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:test'), revokeObjectURL: vi.fn() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('streams images as they finish and offers the ZIP at the end', async () => {
    const user = await renderGenerateStep();

    expect(screen.getByText('Ready to Generate')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Download ZIP/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Generate Scoreboards' }));

    expect(await screen.findByText('Generated 0 of 2…')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();

    emitImage(0);
    emit((callbacks) => {
      callbacks.onProgress(1, 2);
    });

    expect(screen.getByText('Generated 1 of 2…')).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(1);

    emitImage(1);
    emit((callbacks) => {
      callbacks.onProgress(2, 2);
      callbacks.onSuccess(new Uint8Array([3]), 'contest.zip');
    });

    expect(screen.getByText('Ready to Download')).toBeInTheDocument();
    expect(screen.getByText('Generated 2 scoreboards.')).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /Download ZIP/ })).toHaveAttribute('download', 'contest.zip');
    expect(screen.getAllByRole('link', { name: /^Download$/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Generate Again' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('cancels a run and returns to the ready state', async () => {
    const user = await renderGenerateStep();

    await user.click(screen.getByRole('button', { name: 'Generate Scoreboards' }));
    await screen.findByText('Generated 0 of 2…');
    emitImage(0);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(generation.cancel).toHaveBeenCalledOnce();
    expect(screen.getByText('Ready to Generate')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows the failure and lets the user try again', async () => {
    const user = await renderGenerateStep();

    await user.click(screen.getByRole('button', { name: 'Generate Scoreboards' }));
    await screen.findByText('Generated 0 of 2…');
    emit((callbacks) => {
      callbacks.onError('Unable to decode flag image: Custom/mine.png');
    });

    expect(screen.getByText('Generation Failed')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to decode flag image: Custom/mine.png');

    await user.click(screen.getByRole('button', { name: 'Try Again' }));

    expect(await screen.findByText('Generated 0 of 2…')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('blocks Back while a run is in progress and allows it afterwards', async () => {
    const user = await renderGenerateStep();

    await user.click(screen.getByRole('button', { name: 'Generate Scoreboards' }));
    await screen.findByText('Generated 0 of 2…');

    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();

    emit((callbacks) => {
      callbacks.onSuccess(new Uint8Array([3]), 'contest.zip');
    });

    expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled();
  });

  it('asks before leaving a running generation through the step list', async () => {
    const user = await renderGenerateStep();
    const progress = screen.getByRole('navigation', { name: 'Progress' });

    await user.click(screen.getByRole('button', { name: 'Generate Scoreboards' }));
    await screen.findByText('Generated 0 of 2…');
    await user.click(within(progress).getByRole('button', { name: /design/i }));

    expect(screen.getByRole('dialog', { name: 'Stop Generating?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep Generating' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Generate Scoreboards' })).toBeInTheDocument();
    expect(generation.cancel).not.toHaveBeenCalled();

    await user.click(within(progress).getByRole('button', { name: /design/i }));
    await user.click(screen.getByRole('button', { name: 'Stop and Leave' }));

    expect(await screen.findByRole('heading', { name: 'Design Scoreboards' })).toBeInTheDocument();
    expect(generation.cancel).toHaveBeenCalled();
  });

  it('moves between steps without asking when nothing is running', async () => {
    const user = await renderGenerateStep();
    const progress = screen.getByRole('navigation', { name: 'Progress' });

    await user.click(within(progress).getByRole('button', { name: /review/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review Contest' })).toBeInTheDocument();
  });
});
