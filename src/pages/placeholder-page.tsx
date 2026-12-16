import { ArrowLeft02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/lib/usePageTitle';

interface PlaceholderPageProps {
  /** The page heading. */
  title: string;
  /** A sentence about what the page will do once it is built. */
  description: string;
}

/**
 * Stands in for a page that has not been rebuilt in the new design yet.
 *
 * It links back to the generator, which resumes at the step the user left.
 *
 * @param props The heading and description to show.
 */
export function PlaceholderPage({ description, title }: PlaceholderPageProps) {
  usePageTitle(title);

  return (
    <section aria-labelledby="placeholder-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="placeholder-heading">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <p className="rounded-lg border border-dashed p-8 text-center text-xs text-muted-foreground">
        This page is being rebuilt and will be available soon.
      </p>
      <div>
        <Button asChild variant="outline">
          <Link to="/">
            <HugeiconsIcon aria-hidden icon={ArrowLeft02Icon} />
            Back to Generator
          </Link>
        </Button>
      </div>
    </section>
  );
}
