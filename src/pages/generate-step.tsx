import { Download04Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useEffect } from 'react';

import { StepFooter } from '@/components/step-footer';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useScoreboardGeneration } from '@/features/export/useScoreboardGeneration';
import type { ContestData } from '@/features/contest/contestTypes';
import { getVoterLabel } from '@/features/contest/voterLabel';
import { pluralize } from '@/lib/pluralize';
import { useWizard } from '@/features/wizard/wizardContext';

/**
 * Renders step 4 of the wizard: generating the scoreboards, then downloading them.
 *
 * Images appear in a gallery as they are rendered, each downloadable on its own, and a ZIP of all of them becomes
 * available when the run finishes. Going back is blocked while a run is in progress.
 */
export function GenerateStep() {
  const { contest } = useWizard();

  return contest === null ? null : <GenerateContent contest={contest} />;
}

/**
 * The Generate step's content, rendered once a contest is known.
 *
 * @param props The loaded contest in its final voting order.
 */
function GenerateContent({ contest: loadedContest }: { contest: ContestData }) {
  const { design, setIsBusy } = useWizard();
  const { cancel, start, state } = useScoreboardGeneration(loadedContest, design);
  const isRunning = state.status === 'running';
  const hasFailed = state.status === 'idle' && state.error !== null;

  // Tell the stepper a run is in progress so leaving the step asks first.
  useEffect(() => {
    setIsBusy(isRunning);

    return () => {
      setIsBusy(false);
    };
  }, [isRunning, setIsBusy]);

  const percent = state.total === 0 ? 0 : Math.round((state.completed / state.total) * 100);

  return (
    <section aria-labelledby="generate-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="generate-heading">
          Generate Scoreboards
        </h1>
        <p className="text-sm text-muted-foreground">
          Creates one image per voter ({loadedContest.voterNames.length} in total), then bundles them into a ZIP.
        </p>
      </div>

      {state.error === null ? null : (
        <Alert variant="destructive">
          <AlertDescription className="text-sm/relaxed">{state.error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm font-medium">
                {hasFailed
                  ? 'Generation Failed'
                  : state.status === 'idle'
                    ? 'Ready to Generate'
                    : state.status === 'done'
                      ? 'Ready to Download'
                      : 'Generating…'}
              </p>
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {hasFailed
                  ? 'Something went wrong. Your settings are unchanged, so you can try again.'
                  : state.status === 'idle'
                    ? 'Your scoreboards will appear here as they are made.'
                    : state.status === 'done'
                      ? `Generated ${pluralize(state.completed, 'scoreboard')}.`
                      : `Generated ${String(state.completed)} of ${String(state.total)}…`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {state.status === 'idle' ? (
                <Button
                  onClick={() => {
                    void start();
                  }}
                >
                  {hasFailed ? 'Try Again' : 'Generate Scoreboards'}
                </Button>
              ) : null}
              {isRunning ? (
                <Button onClick={cancel} variant="outline">
                  Cancel
                </Button>
              ) : null}
              {state.archive === null ? null : (
                <>
                  <Button
                    onClick={() => {
                      void start();
                    }}
                    variant="outline"
                  >
                    Generate Again
                  </Button>
                  <Button asChild>
                    <a download={state.archive.fileName} href={state.archive.url}>
                      <HugeiconsIcon aria-hidden icon={Download04Icon} />
                      Download ZIP
                    </a>
                  </Button>
                </>
              )}
            </div>
          </div>
          {isRunning ? <Progress value={percent} /> : null}
          {state.images.length === 0 ? null : (
            <ul className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3">
              {state.images.map((image) => (
                <li className="flex flex-col gap-2" key={image.voterIndex}>
                  <a
                    className="block overflow-hidden rounded-md border"
                    href={image.url}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <img
                      alt={`Scoreboard after ${getVoterLabel(loadedContest, image.voterIndex)}`}
                      className="w-full"
                      loading="lazy"
                      src={image.thumbnailUrl}
                    />
                  </a>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate">
                      {image.voterIndex + 1}. {getVoterLabel(loadedContest, image.voterIndex)}
                    </span>
                    <Button asChild size="sm" variant="ghost">
                      <a download={image.fileName} href={image.url}>
                        <HugeiconsIcon aria-hidden icon={Download04Icon} />
                        Download
                      </a>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <StepFooter backDisabled={isRunning} />
    </section>
  );
}
