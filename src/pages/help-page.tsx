import { ArrowLeft02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { HELP_SECTIONS, type HelpRichText, type HelpSection } from '@/helpContent';
import { usePageTitle } from '@/lib/usePageTitle';

/**
 * Renders one paragraph or list item made of formatted fragments.
 *
 * @param props The fragments to render, in order.
 */
function RichText({ fragments }: { fragments: HelpRichText }) {
  return (
    <>
      {fragments.map((fragment, index) => {
        const key = `${String(index)}-${fragment.text}`;

        switch (fragment.type) {
          case 'bold':
            return (
              <strong className="font-semibold text-foreground" key={key}>
                {fragment.text}
              </strong>
            );
          case 'code':
            return (
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.6875rem] text-foreground" key={key}>
                {fragment.text}
              </code>
            );
          case 'link':
            return (
              <a
                className="text-primary underline underline-offset-2 hover:text-primary/80"
                href={fragment.href}
                key={key}
              >
                {fragment.text}
              </a>
            );
          case 'text':
            return <span key={key}>{fragment.text}</span>;
        }
      })}
    </>
  );
}

/**
 * Renders one help section: a heading, its paragraphs and its bulleted list.
 *
 * @param props The section to render.
 */
function HelpSectionView({ section }: { section: HelpSection }) {
  const Heading = section.titleLevel === 2 ? 'h2' : 'h3';

  return (
    <section className="flex flex-col gap-3">
      <Heading className={section.titleLevel === 2 ? 'text-lg font-semibold' : 'text-sm font-semibold'}>
        {section.title}
      </Heading>
      {section.body?.map((paragraph, index) => (
        <p className="text-xs/relaxed text-muted-foreground" key={index}>
          <RichText fragments={paragraph} />
        </p>
      ))}
      {section.items === undefined ? null : (
        <ul className="flex list-disc flex-col gap-2 pl-4 text-xs/relaxed text-muted-foreground">
          {section.items.map((item, index) => (
            <li key={index}>
              <RichText fragments={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Renders the Help page: the spreadsheet format, flags, fonts and an overview of the wizard.
 */
export function HelpPage() {
  usePageTitle('Help');

  return (
    <article aria-labelledby="help-heading" className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="help-heading">
          Help
        </h1>
        <p className="text-sm text-muted-foreground">How to prepare your spreadsheet and make scoreboards.</p>
      </div>
      {HELP_SECTIONS.map((section) => (
        <HelpSectionView key={section.title} section={section} />
      ))}
      <div>
        <Button asChild variant="outline">
          <Link to="/">
            <HugeiconsIcon aria-hidden icon={ArrowLeft02Icon} />
            Back to Generator
          </Link>
        </Button>
      </div>
    </article>
  );
}
