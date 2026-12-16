import { ArrowLeft02Icon, ArrowRight02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@/components/ui/button';
import { useWizard } from '@/features/wizard/wizardContext';
import { WIZARD_STEPS } from '@/features/wizard/wizardSteps';

interface StepFooterProps {
  /** Disables Back, for example while work on the step is still running. */
  backDisabled?: boolean;
  /** Explains why Next is disabled; shown beside the button while it is. */
  nextHint?: string;
  /** Prevents moving forward until the step's requirements are met. */
  nextDisabled?: boolean;
}

/**
 * Renders the Back and Next buttons shown at the bottom of every wizard step.
 *
 * Back is hidden on the first step and Next on the last.
 *
 * @param props Whether Back and Next are currently allowed, and why Next is not.
 */
export function StepFooter({ backDisabled = false, nextDisabled = false, nextHint }: StepFooterProps) {
  const { goToStep, stepIndex } = useWizard();
  const hasBack = stepIndex > 0;
  const hasNext = stepIndex < WIZARD_STEPS.length - 1;

  return (
    <div className="flex items-center justify-between gap-3 pt-6">
      {hasBack ? (
        <Button
          disabled={backDisabled}
          onClick={() => {
            goToStep(stepIndex - 1);
          }}
          variant="outline"
        >
          <HugeiconsIcon aria-hidden icon={ArrowLeft02Icon} />
          Back
        </Button>
      ) : (
        <span />
      )}
      {hasNext ? (
        <div className="flex items-center gap-3">
          {nextDisabled && nextHint !== undefined ? (
            <span className="text-sm text-muted-foreground">{nextHint}</span>
          ) : null}
          <Button
            disabled={nextDisabled}
            onClick={() => {
              goToStep(stepIndex + 1);
            }}
          >
            Next
            <HugeiconsIcon aria-hidden icon={ArrowRight02Icon} />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
