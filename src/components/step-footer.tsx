import { ArrowLeft02Icon, ArrowRight02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

interface StepFooterProps {
  /** The route of the previous step. Omit on the first step to hide the Back button. */
  backTo?: string;
  /** The route of the next step. Omit on the last step to hide the Next button. */
  nextTo?: string;
  /** The Next button's label, when it should say something more specific than "Next". */
  nextLabel?: string;
  /** Prevents moving forward until the step's requirements are met. */
  nextDisabled?: boolean;
}

/**
 * Renders the Back and Next buttons shown at the bottom of every wizard step.
 *
 * @param props Where Back and Next lead, and whether Next is currently allowed.
 */
export function StepFooter({ backTo, nextDisabled = false, nextLabel = 'Next', nextTo }: StepFooterProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-6">
      {backTo === undefined ? (
        <span />
      ) : (
        <Button asChild variant="outline">
          <Link to={backTo}>
            <HugeiconsIcon aria-hidden icon={ArrowLeft02Icon} />
            Back
          </Link>
        </Button>
      )}
      {nextTo === undefined ? null : nextDisabled ? (
        <Button disabled>
          {nextLabel}
          <HugeiconsIcon aria-hidden icon={ArrowRight02Icon} />
        </Button>
      ) : (
        <Button asChild>
          <Link to={nextTo}>
            {nextLabel}
            <HugeiconsIcon aria-hidden icon={ArrowRight02Icon} />
          </Link>
        </Button>
      )}
    </div>
  );
}
