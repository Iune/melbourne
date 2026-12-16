import { Tick02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useWizard } from '@/features/wizard/wizardContext';
import { WIZARD_STEPS } from '@/features/wizard/wizardSteps';

/**
 * Renders the numbered progress indicator for the wizard.
 *
 * The steps spread across the full width of the page content, joined by lines that stretch to fill the gaps.
 * Steps the user has already unlocked are buttons, so they can move back and forth freely; steps that are not reachable
 * yet are shown but cannot be opened. The current step is marked with `aria-current="step"`.
 */
export function WizardStepper() {
  const { furthestStepIndex: furthestIndex, goToStep, isBusy, stepIndex: currentIndex } = useWizard();
  const [pendingStepIndex, setPendingStepIndex] = useState<number | null>(null);

  return (
    <>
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
                    isComplete && 'border-primary/60 bg-primary/15 text-primary',
                    !isCurrent && !isComplete && 'border-border text-muted-foreground',
                  )}
                >
                  {isComplete ? <HugeiconsIcon aria-hidden className="size-4" icon={Tick02Icon} /> : index + 1}
                </span>
                <span className={cn('text-xs font-medium', !isCurrent && 'max-sm:hidden')}>{step.label}</span>
              </>
            );

            return (
              <li className={cn('flex items-center gap-3', !isLast && 'flex-1')} key={step.label}>
                {isReachable ? (
                  <button
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cn(
                      'flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      !isCurrent && 'text-muted-foreground hover:text-foreground',
                    )}
                    onClick={() => {
                      if (isBusy && index !== currentIndex) {
                        setPendingStepIndex(index);
                      } else {
                        goToStep(index);
                      }
                    }}
                    type="button"
                  >
                    {content}
                  </button>
                ) : (
                  <span aria-disabled="true" className="flex items-center gap-2 text-muted-foreground/50">
                    {content}
                  </span>
                )}
                {isLast ? null : (
                  <span aria-hidden className={cn('h-px min-w-4 flex-1', isComplete ? 'bg-primary/60' : 'bg-border')} />
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            setPendingStepIndex(null);
          }
        }}
        open={pendingStepIndex !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop Generating?</DialogTitle>
            <DialogDescription className="text-sm/relaxed">
              Scoreboards are still being generated. Leaving this step stops the run and discards the images made so
              far.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                setPendingStepIndex(null);
              }}
              variant="outline"
            >
              Keep Generating
            </Button>
            <Button
              onClick={() => {
                if (pendingStepIndex !== null) {
                  goToStep(pendingStepIndex);
                }

                setPendingStepIndex(null);
              }}
            >
              Stop and Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
