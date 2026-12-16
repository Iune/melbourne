/**
 * Describes one step of the scoreboard generation wizard.
 */
export interface WizardStep {
  /** The short name shown in the step indicator. */
  label: string;
  /** A one-line summary of what the step is for. */
  description: string;
}

export const WIZARD_STEPS: readonly WizardStep[] = [
  { description: 'Choose your contest spreadsheet', label: 'Upload' },
  { description: 'Check the results and set the voting order', label: 'Review' },
  { description: 'Pick the title, colors, flags and fonts', label: 'Design' },
  { description: 'Generate and download the scoreboards', label: 'Generate' },
];

export const UPLOAD_STEP_INDEX = 0;
export const REVIEW_STEP_INDEX = 1;
export const DESIGN_STEP_INDEX = 2;
export const GENERATE_STEP_INDEX = 3;

/**
 * What the user has completed so far, as far as it limits which steps may be opened.
 */
export interface WizardProgress {
  /** Whether the Design step's requirements are met: a contest title and no flag problems. */
  isDesignValid: boolean;
  /** Whether a spreadsheet has been loaded and parsed. */
  hasContest: boolean;
  /** Whether the loaded contest has at least one voter. */
  hasVoters: boolean;
}

/**
 * Decides how far along the wizard the user is allowed to jump.
 *
 * Review needs a parsed contest, Design needs at least one voter, and Generate needs a valid design.
 *
 * @param progress What the user has completed so far.
 * @returns The zero-based index of the furthest step the user may open.
 */
export function getFurthestReachableStepIndex(progress: WizardProgress): number {
  if (!progress.hasContest) {
    return UPLOAD_STEP_INDEX;
  }

  if (!progress.hasVoters) {
    return REVIEW_STEP_INDEX;
  }

  return progress.isDesignValid ? GENERATE_STEP_INDEX : DESIGN_STEP_INDEX;
}
