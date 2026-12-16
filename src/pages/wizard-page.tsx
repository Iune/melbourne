import { useEffect, useRef } from 'react';

import { WizardStepper } from '@/components/wizard-stepper';
import { useWizard } from '@/features/wizard/wizardContext';
import { usePageTitle } from '@/lib/usePageTitle';
import { DESIGN_STEP_INDEX, GENERATE_STEP_INDEX, REVIEW_STEP_INDEX, WIZARD_STEPS } from '@/features/wizard/wizardSteps';
import { DesignStep } from '@/pages/design-step';
import { GenerateStep } from '@/pages/generate-step';
import { ReviewStep } from '@/pages/review-step';
import { UploadStep } from '@/pages/upload-step';

/**
 * Renders the generator: the progress indicator and whichever wizard step is current.
 *
 * Every step lives at the same route. Which one shows is decided by the wizard state, which never lets a step open
 * before the ones it depends on are complete.
 */
export function WizardPage() {
  const { stepIndex } = useWizard();
  const previousStepIndex = useRef(stepIndex);

  usePageTitle(WIZARD_STEPS[stepIndex].label);

  // Moving to another step puts focus on its heading so keyboard and screen reader users land at the top of it. The
  // first render is left alone so the page does not steal focus on load.
  useEffect(() => {
    if (previousStepIndex.current !== stepIndex) {
      previousStepIndex.current = stepIndex;

      const heading = document.querySelector<HTMLElement>('main h1');

      heading?.setAttribute('tabindex', '-1');
      heading?.focus();
    }
  }, [stepIndex]);

  return (
    <>
      <div className="mb-6">
        <WizardStepper />
      </div>
      {stepIndex === REVIEW_STEP_INDEX ? (
        <ReviewStep />
      ) : stepIndex === DESIGN_STEP_INDEX ? (
        <DesignStep />
      ) : stepIndex === GENERATE_STEP_INDEX ? (
        <GenerateStep />
      ) : (
        <UploadStep />
      )}
    </>
  );
}
