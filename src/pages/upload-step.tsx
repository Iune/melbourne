import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { FileDropzone } from '@/components/file-dropzone';
import { StepFooter } from '@/components/step-footer';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { loadContestFile } from '@/features/contest/contestFileLoader';
import type { ContestParseError } from '@/features/contest/contestTypes';
import { pluralize } from '@/lib/pluralize';
import { useWizard } from '@/features/wizard/wizardContext';
import { REVIEW_STEP_INDEX } from '@/features/wizard/wizardSteps';

/**
 * Renders step 1 of the wizard, where the user provides the contest spreadsheet.
 *
 * A valid file is parsed straight away and the wizard moves on to the review step. Problems with the file stay on this
 * step as a table with one row per error. When a spreadsheet is already loaded, the step shows it instead of the
 * dropzone so the user can continue or replace it.
 */
export function UploadStep() {
  const { clearContest, contest, contestFile, goToStep, setLoadedContest } = useWizard();
  const [errors, setErrors] = useState<ContestParseError[]>([]);
  const [isReading, setIsReading] = useState(false);
  const isShownRef = useRef(true);

  // Remember whether the step is still on screen, so a slow read cannot pull the user back from another page.
  useEffect(() => {
    isShownRef.current = true;

    return () => {
      isShownRef.current = false;
    };
  }, []);

  /**
   * Validates the chosen files and, when they parse, loads the contest and advances to the review step.
   */
  async function handleFiles(files: File[]): Promise<void> {
    setErrors([]);
    setIsReading(true);

    try {
      const result = await loadContestFile(files);

      if (result.ok) {
        setLoadedContest(result.file, result.grid, result.hasCountColumn);

        // If the user has gone elsewhere meanwhile, keep the file loaded but leave them where they are.
        if (isShownRef.current) {
          goToStep(REVIEW_STEP_INDEX);
        }
      } else {
        setErrors(result.errors);
      }
    } finally {
      setIsReading(false);
    }
  }

  return (
    <section aria-labelledby="upload-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="upload-heading">
          Upload Your Contest File
        </h1>
        <p className="text-sm text-muted-foreground">
          Choose the Excel spreadsheet with your entries and votes. Not sure about the format? See the{' '}
          <Link
            className="text-primary underline underline-offset-4 hover:text-primary/80"
            to={{ hash: '#input-file-format', pathname: '/help' }}
          >
            Help page
          </Link>
          .
        </p>
      </div>

      {contest !== null && contestFile !== null ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <HugeiconsIcon aria-hidden className="size-6" icon={CheckmarkCircle02Icon} />
              <div>
                <p className="text-sm font-medium">{contestFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {pluralize(contest.numEntries, 'entry', 'entries')} · {pluralize(contest.numVoters, 'voter')}
                </p>
              </div>
            </div>
            <Button onClick={clearContest} variant="outline">
              Replace File
            </Button>
          </CardContent>
        </Card>
      ) : (
        <FileDropzone
          accept=".xlsx"
          disabled={isReading}
          hint={isReading ? 'Reading your spreadsheet…' : 'Excel spreadsheets (.xlsx) only'}
          inputLabel="Contest File"
          onFiles={(files) => void handleFiles(files)}
        />
      )}

      {errors.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>We Couldn’t Use That File</AlertTitle>
          <AlertDescription className="text-sm/relaxed">
            <ul className="list-disc pl-4">
              {errors.map((error) => (
                <li key={error.message}>{error.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <StepFooter nextDisabled={contest === null} nextHint="Choose a spreadsheet to continue." />
    </section>
  );
}
