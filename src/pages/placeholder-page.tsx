import { StepFooter } from '@/components/step-footer';

interface PlaceholderPageProps {
  /** The page heading. */
  title: string;
  /** A sentence about what the page will do once it is built. */
  description: string;
  /** The previous wizard step, when this page is a step. Omit for pages outside the wizard. */
  backTo?: string;
  /** The next wizard step, when this page is a step. */
  nextTo?: string;
}

/**
 * Stands in for a page that has not been rebuilt in the new design yet.
 *
 * @param props The heading and description to show, and the wizard steps to link to when the page is a step.
 */
export function PlaceholderPage({ backTo, description, nextTo, title }: PlaceholderPageProps) {
  return (
    <section aria-labelledby="placeholder-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="placeholder-heading">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        This page is being rebuilt and will be available soon.
      </p>
      {backTo !== undefined || nextTo !== undefined ? <StepFooter backTo={backTo} nextTo={nextTo} /> : null}
    </section>
  );
}
