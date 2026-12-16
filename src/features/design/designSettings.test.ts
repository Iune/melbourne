import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DESIGN_SETTINGS,
  PREVIEW_PLACEHOLDER_TITLE,
  toPreviewRenderConfig,
  toRenderConfig,
} from './designSettings';

describe('toPreviewRenderConfig', () => {
  it('shows a placeholder title while the title is empty or only spaces', () => {
    expect(toPreviewRenderConfig(DEFAULT_DESIGN_SETTINGS).title).toBe(PREVIEW_PLACEHOLDER_TITLE);
    expect(toPreviewRenderConfig({ ...DEFAULT_DESIGN_SETTINGS, title: '   ' }).title).toBe('Contest Results');
  });

  it('keeps the user’s title once there is one', () => {
    expect(toPreviewRenderConfig({ ...DEFAULT_DESIGN_SETTINGS, title: 'My Contest' }).title).toBe('My Contest');
  });

  it('never changes what an export uses', () => {
    expect(toRenderConfig(DEFAULT_DESIGN_SETTINGS).title).toBe('');
  });
});
