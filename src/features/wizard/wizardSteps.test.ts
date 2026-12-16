import { describe, expect, it } from 'vitest';

import {
  DESIGN_STEP_INDEX,
  GENERATE_STEP_INDEX,
  REVIEW_STEP_INDEX,
  UPLOAD_STEP_INDEX,
  getFurthestReachableStepIndex,
} from './wizardSteps';

describe('getFurthestReachableStepIndex', () => {
  it('stays on the upload step until a contest is loaded', () => {
    expect(getFurthestReachableStepIndex({ hasContest: false, hasVoters: false, isDesignValid: false })).toBe(
      UPLOAD_STEP_INDEX,
    );
    expect(getFurthestReachableStepIndex({ hasContest: false, hasVoters: true, isDesignValid: true })).toBe(
      UPLOAD_STEP_INDEX,
    );
  });

  it('stops at the review step when the contest has no voters', () => {
    expect(getFurthestReachableStepIndex({ hasContest: true, hasVoters: false, isDesignValid: true })).toBe(
      REVIEW_STEP_INDEX,
    );
  });

  it('stops at the design step until the design is valid', () => {
    expect(getFurthestReachableStepIndex({ hasContest: true, hasVoters: true, isDesignValid: false })).toBe(
      DESIGN_STEP_INDEX,
    );
  });

  it('opens the generate step once the design is valid', () => {
    expect(getFurthestReachableStepIndex({ hasContest: true, hasVoters: true, isDesignValid: true })).toBe(
      GENERATE_STEP_INDEX,
    );
  });
});
