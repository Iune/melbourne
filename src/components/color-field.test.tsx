import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ColorField } from './color-field';

/**
 * Renders a color field with the state a parent form would hold for it.
 */
function ColorFieldHarness({ initial = '#2F292B' }: { initial?: string }) {
  const [value, setValue] = useState(initial);

  return <ColorField defaultValue="#2F292B" label="Main Color" onChange={setValue} value={value} />;
}

describe('ColorField', () => {
  beforeEach(() => {
    // The picker's popover measures itself, which jsdom cannot do.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the current color on its button', () => {
    render(<ColorFieldHarness />);

    expect(screen.getByRole('button', { name: 'Main Color: #2F292B' })).toHaveTextContent('#2F292B');
  });

  it('hides the reset button while the color is the default, ignoring letter case', () => {
    render(<ColorFieldHarness initial="#2f292b" />);

    expect(screen.queryByRole('button', { name: 'Reset Main Color' })).not.toBeInTheDocument();
  });

  it('changes the color from the picker and resets it to the default', async () => {
    const user = userEvent.setup();

    render(<ColorFieldHarness />);
    await user.click(screen.getByRole('button', { name: 'Main Color: #2F292B' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Hex color value' }), { target: { value: '#112233' } });

    expect(screen.getByRole('button', { name: 'Main Color: #112233' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Reset Main Color' }));

    expect(screen.getByRole('button', { name: 'Main Color: #2F292B' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset Main Color' })).not.toBeInTheDocument();
  });

  it('ignores a hex value that is not a color', async () => {
    const user = userEvent.setup();

    render(<ColorFieldHarness />);
    await user.click(screen.getByRole('button', { name: 'Main Color: #2F292B' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Hex color value' }), { target: { value: 'nope' } });

    expect(screen.getByRole('button', { name: 'Main Color: #2F292B' })).toBeInTheDocument();
  });
});
