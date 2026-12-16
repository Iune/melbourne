import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TooltipProvider } from '@/components/ui/tooltip';
import { getBundledFlagAssetEntriesByPack } from '@/features/flags/flagAssets';

import { App } from '../App';

/**
 * Renders the app at a route, wrapped the same way `main.tsx` wraps it.
 */
function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TooltipProvider>
        <App />
      </TooltipProvider>
    </MemoryRouter>,
  );
}

describe('Help page', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('scrolls to the section named in the link', () => {
    const scrollIntoView = vi.fn();

    Element.prototype.scrollIntoView = scrollIntoView;
    renderAt('/help#fonts');

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('fonts'));
  });

  it('stays at the top when the link names no section', () => {
    const scrollIntoView = vi.fn();

    Element.prototype.scrollIntoView = scrollIntoView;
    renderAt('/help');

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('explains the file format, flags, fonts and steps, and links to the sample file', () => {
    renderAt('/help');

    expect(screen.getByRole('heading', { level: 1, name: 'Help' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Input File Format' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Flags' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fonts' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Making Scoreboards' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '1988.xlsx' })).toHaveAttribute('href', '1988.xlsx');
    expect(document.title).toBe('Melbourne - Help');
  });

  it('returns to the generator', async () => {
    const user = userEvent.setup();

    renderAt('/help');
    await user.click(screen.getByRole('link', { name: 'Back to Generator' }));

    expect(screen.getByRole('heading', { name: 'Upload Your Contest File' })).toBeInTheDocument();
  });
});

describe('Flags page', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the bundled packs with their flag counts', () => {
    renderAt('/flags');

    for (const [packName, entries] of getBundledFlagAssetEntriesByPack()) {
      expect(screen.getByRole('tab', { name: `${packName} (${String(entries.length)})` })).toBeInTheDocument();
    }

    expect(document.title).toBe('Melbourne - Bundled Flags');
  });

  it('filters the flags by what the user types and explains when nothing matches', async () => {
    const user = userEvent.setup();

    renderAt('/flags');
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'Evergreen');

    expect(screen.getByRole('tab', { name: 'ISC (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy ISC/Evergreen Lands.png' })).toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search Flags' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'zzzz');

    expect(screen.getByText(/No ISC flags match/)).toBeInTheDocument();
  });

  it('opens a flag’s full details in a dialog and closes it again', async () => {
    const user = userEvent.setup();

    renderAt('/flags');
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'Evergreen');
    await user.click(screen.getByRole('button', { name: 'Show details for Evergreen Lands' }));

    const dialog = screen.getByRole('dialog', { name: 'Evergreen Lands' });

    expect(within(dialog).getByText('ISC flag set')).toBeInTheDocument();
    expect(within(dialog).getByText('ISC/Evergreen Lands.png')).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Flag of Evergreen Lands' })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('copies a flag’s reference and confirms it', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();

    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    renderAt('/flags');
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'Evergreen');

    const button = screen.getByRole('button', { name: 'Copy ISC/Evergreen Lands.png' });

    await user.click(button);

    expect(writeText).toHaveBeenCalledWith('ISC/Evergreen Lands.png');
    expect(await within(button).findByText('Copied!')).toBeInTheDocument();
  });

  it('copies the reference from the details dialog', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const user = userEvent.setup();

    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    renderAt('/flags');
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'Evergreen');
    await user.click(screen.getByRole('button', { name: 'Show details for Evergreen Lands' }));
    await user.click(screen.getByRole('button', { name: 'Copy Reference' }));

    expect(writeText).toHaveBeenCalledWith('ISC/Evergreen Lands.png');
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  });

  it('copes with a refused copy', async () => {
    const user = userEvent.setup();

    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: () => Promise.reject(new Error('denied')) } });
    renderAt('/flags');
    await user.type(screen.getByRole('searchbox', { name: 'Search Flags' }), 'Evergreen');
    await user.click(screen.getByRole('button', { name: 'Copy ISC/Evergreen Lands.png' }));

    expect(screen.getByRole('button', { name: 'Copy ISC/Evergreen Lands.png' })).toHaveTextContent(
      'ISC/Evergreen Lands.png',
    );
  });
});
