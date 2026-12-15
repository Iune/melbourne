import { Tick02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link, useLocation } from 'react-router';

import { cn } from '@/lib/utils';
import { useWizard } from '@/features/wizard/wizardContext';
import { getFurthestReachableStepIndex, getStepIndexForPath, WIZARD_STEPS } from '@/features/wizard/wizardSteps';

/**
 * Renders the numbered progress indicator for the wizard.
 *
 * The steps spread across the full width of the page content, joined by lines that stretch to fill the gaps.
 * Steps the user has already unlocked are links, so they can move back and forth freely; steps that are not reachable
 * yet are shown but cannot be opened. The current step is marked with `aria-current="step"`.
 */
export function WizardStepper() {
  const { pathname } = useLocation();
  const { contest } = useWizard();
  const currentIndex = getStepIndexForPath(pathname);
  const furthestIndex = getFurthestReachableStepIndex(contest !== null);

  return (
    <nav aria-label="Progress">
      <ol className="flex w-full items-center">
        {WIZARD_STEPS.map((step, index) => {
          const isCurrent = index === currentIndex;
          const isComplete = index < currentIndex;
          const isReachable = index <= furthestIndex;
          const isLast = index === WIZARD_STEPS.length - 1;
          const content = (
            <>
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                  isCurrent && 'border-primary bg-primary text-primary-foreground',
                  isComplete && 'border-border bg-muted text-foreground',
                  !isCurrent && !isComplete && 'border-border text-muted-foreground',
                )}
              >
                {isComplete ? <HugeiconsIcon aria-hidden className="size-4" icon={Tick02Icon} /> : index + 1}
              </span>
              <span className={cn('text-sm font-medium', !isCurrent && 'max-sm:hidden')}>{step.label}</span>
            </>
          );

          return (
            <li className={cn('flex items-center gap-3', !isLast && 'flex-1')} key={step.path}>
              {isReachable ? (
                <Link
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    !isCurrent && 'text-muted-foreground hover:text-foreground',
                  )}
                  to={step.path}
                >
                  {content}
                </Link>
              ) : (
                <span aria-disabled="true" className="flex items-center gap-2 text-muted-foreground/50">
                  {content}
                </span>
              )}
              {isLast ? null : <span aria-hidden className="h-px min-w-4 flex-1 bg-border" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
