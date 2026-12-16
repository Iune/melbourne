import type { ScoreboardRenderConfig } from '../render/scoreboardRenderer';

/**
 * Everything the user chooses on the Design step.
 */
export interface DesignSettings {
  /** The accent color, as a hex string such as `#FCB906`. */
  accentColor: string;
  /** The custom base font (used for text), or `null` to use the bundled one. */
  baseFontFile: File | null;
  /** The custom flag images that make up the `Custom/` flag pack. */
  customFlagFiles: File[];
  /** Whether a thin border is drawn around each flag. Kept even while flags are hidden. */
  drawFlagBorders: boolean;
  /** Whether flags are drawn on the scoreboard at all. */
  includeFlags: boolean;
  /** The main (background) color, as a hex string such as `#2F292B`. */
  mainColor: string;
  /** The custom points font, or `null` to use the bundled one. */
  pointsFontFile: File | null;
  /** The contest title shown in the scoreboard header. */
  title: string;
}

export const DEFAULT_MAIN_COLOR = '#2F292B';
export const DEFAULT_ACCENT_COLOR = '#FCB906';

export const DEFAULT_DESIGN_SETTINGS: DesignSettings = {
  accentColor: DEFAULT_ACCENT_COLOR,
  baseFontFile: null,
  customFlagFiles: [],
  drawFlagBorders: true,
  includeFlags: true,
  mainColor: DEFAULT_MAIN_COLOR,
  pointsFontFile: null,
  title: '',
};

/**
 * Converts the design settings into the configuration the scoreboard renderer understands.
 *
 * @param settings The settings chosen on the Design step.
 * @returns The render configuration; files are handled separately as generation assets.
 */
export function toRenderConfig(settings: DesignSettings): ScoreboardRenderConfig {
  return {
    accentColor: settings.accentColor,
    displayFlagBorders: settings.drawFlagBorders,
    displayFlags: settings.includeFlags,
    mainColor: settings.mainColor,
    title: settings.title,
  };
}

export const PREVIEW_PLACEHOLDER_TITLE = 'Contest Results';

/**
 * Converts the design settings into a render configuration for the live preview.
 *
 * Generating requires a title, but the preview should still look like a scoreboard while the user has not typed one,
 * so a blank title is replaced by a placeholder. Exports never use this.
 *
 * @param settings The settings chosen on the Design step.
 * @returns The render configuration, with a placeholder title when the title is blank.
 */
export function toPreviewRenderConfig(settings: DesignSettings): ScoreboardRenderConfig {
  const config = toRenderConfig(settings);

  return settings.title.trim() === '' ? { ...config, title: PREVIEW_PLACEHOLDER_TITLE } : config;
}
