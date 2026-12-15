/**
 * Describes one step of the scoreboard generation wizard.
 */
export interface WizardStep {
  /** The hash route that shows this step. */
  path: string;
  /** The short name shown in the step indicator. */
  label: string;
  /** A one-line summary of what the step is for. */
  description: string;
}

export const WIZARD_STEPS: readonly WizardStep[] = [
  { description: 'Choose your contest spreadsheet', label: 'Upload', path: '/' },
  { description: 'Check the results and set the voting order', label: 'Review', path: '/review' },
  { description: 'Pick the title, colors, flags and fonts', label: 'Design', path: '/design' },
  { description: 'Generate and download the scoreboards', label: 'Generate', path: '/generate' },
];

/**
 * Finds the index of the wizard step shown at a route.
 *
 * @param pathname The current hash route, such as `/review`.
 * @returns The zero-based step index, or `-1` when the route is not a wizard step (for example Help or Flags).
 */
export function getStepIndexForPath(pathname: string): number {
  return WIZARD_STEPS.findIndex((step) => step.path === pathname);
}

/**
 * Decides how far along the wizard the user is allowed to jump.
 *
 * Steps after Upload need a parsed contest, so until a spreadsheet has loaded only the first step is reachable.
 * Later steps will add their own requirements here as they are built.
 *
 * @param hasContest Whether a contest spreadsheet has been loaded and parsed.
 * @returns The zero-based index of the furthest step the user may open.
 */
export function getFurthestReachableStepIndex(hasContest: boolean): number {
  return hasContest ? WIZARD_STEPS.length - 1 : 0;
}
