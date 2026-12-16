import { ArrowLeft02Icon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  getBundledFlagAssetEntriesByPack,
  getBundledFlagAssetUrl,
  type BundledFlagAssetEntry,
} from '@/features/flags/flagAssets';
import { usePageTitle } from '@/lib/usePageTitle';

/**
 * Checks whether a flag matches what the user typed, by file name, display name or full reference.
 *
 * @param entry The flag to check.
 * @param query The lowercase search text; an empty query matches everything.
 */
function matchesQuery(entry: BundledFlagAssetEntry, query: string): boolean {
  return query === '' || `${entry.details} ${entry.reference}`.toLowerCase().includes(query);
}

/**
 * Renders one flag: its image, its name and a button that copies its reference.
 *
 * @param props The flag, and the reference that was copied most recently.
 */
function FlagCard({
  copiedReference,
  entry,
  onCopy,
  onOpen,
}: {
  copiedReference: string | null;
  entry: BundledFlagAssetEntry;
  onCopy: (reference: string) => void;
  onOpen: (entry: BundledFlagAssetEntry) => void;
}) {
  const isCopied = copiedReference === entry.reference;

  return (
    <li className="flex flex-col gap-2 rounded-lg border p-2">
      <button
        aria-label={`Show details for ${entry.details}`}
        className="flex flex-col gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        onClick={() => {
          onOpen(entry);
        }}
        type="button"
      >
        <span className="flex h-16 items-center justify-center rounded-md bg-muted/40">
          <img
            alt=""
            className="max-h-full max-w-full object-contain"
            height={64}
            loading="lazy"
            src={getBundledFlagAssetUrl(entry.reference) ?? undefined}
          />
        </span>
        <span className="w-full truncate text-xs font-medium">{entry.details}</span>
      </button>
      <Button
        aria-label={`Copy ${entry.reference}`}
        className="h-auto justify-start py-1 font-mono text-[0.6875rem]"
        onClick={() => {
          onCopy(entry.reference);
        }}
        size="sm"
        variant="ghost"
      >
        <span className="truncate">{isCopied ? 'Copied!' : entry.reference}</span>
      </Button>
    </li>
  );
}

/**
 * Renders a flag large, with its full name and reference, for names that are cut off on the cards.
 *
 * @param props The flag to show (or `null` for closed), the most recently copied reference and the handlers.
 */
function FlagDetailsDialog({
  copiedReference,
  entry,
  onClose,
  onCopy,
}: {
  copiedReference: string | null;
  entry: BundledFlagAssetEntry | null;
  onClose: () => void;
  onCopy: (reference: string) => void;
}) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      open={entry !== null}
    >
      <DialogContent>
        {entry === null ? null : (
          <>
            <DialogHeader>
              <DialogTitle className="break-words">{entry.details}</DialogTitle>
              <DialogDescription className="text-sm/relaxed">{entry.packName} flag set</DialogDescription>
            </DialogHeader>
            <div className="flex max-h-60 items-center justify-center rounded-md bg-muted/40 p-4">
              <img
                alt={`Flag of ${entry.details}`}
                className="max-h-52 max-w-full object-contain"
                src={getBundledFlagAssetUrl(entry.reference) ?? undefined}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium">Reference</span>
              <code className="rounded-md bg-muted px-2 py-1.5 font-mono text-xs break-all select-all">
                {entry.reference}
              </code>
            </div>
            <div>
              <Button
                onClick={() => {
                  onCopy(entry.reference);
                }}
                variant="outline"
              >
                {copiedReference === entry.reference ? 'Copied!' : 'Copy Reference'}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Renders the Flags page: every bundled flag by pack, searchable, with a one-click copy of its reference.
 */
export function FlagsPage() {
  usePageTitle('Bundled Flags');

  const packs = useMemo(() => [...getBundledFlagAssetEntriesByPack()], []);
  const [query, setQuery] = useState('');
  const [copiedReference, setCopiedReference] = useState<string | null>(null);
  const [openEntry, setOpenEntry] = useState<BundledFlagAssetEntry | null>(null);
  const normalizedQuery = query.trim().toLowerCase();

  const copy = (reference: string) => {
    // Copying can be refused (for example without permission); the reference stays visible to copy by hand.
    navigator.clipboard?.writeText(reference).then(
      () => {
        setCopiedReference(reference);
        window.setTimeout(() => {
          setCopiedReference((current) => (current === reference ? null : current));
        }, 1500);
      },
      () => undefined,
    );
  };

  return (
    <section aria-labelledby="flags-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="flags-heading">
          Bundled Flags
        </h1>
        <p className="text-sm text-muted-foreground">
          Put a flag’s reference in your spreadsheet’s flag column. For your own images, see{' '}
          <Link className="text-primary underline underline-offset-2 hover:text-primary/80" to="/help">
            Help
          </Link>
          .
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium" htmlFor="flag-search">
          Search Flags
        </label>
        <Input
          id="flag-search"
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder="Search by name or reference"
          type="search"
          value={query}
        />
      </div>

      <Tabs defaultValue={packs[0]?.[0]}>
        <TabsList>
          {packs.map(([packName, entries]) => (
            <TabsTrigger
              className="data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-transparent dark:data-active:bg-primary dark:data-active:text-primary-foreground data-active:hover:text-primary-foreground dark:data-active:hover:text-primary-foreground"
              key={packName}
              value={packName}
            >
              {packName} ({entries.filter((entry) => matchesQuery(entry, normalizedQuery)).length})
            </TabsTrigger>
          ))}
        </TabsList>
        {packs.map(([packName, entries]) => {
          const matches = entries.filter((entry) => matchesQuery(entry, normalizedQuery));

          return (
            <TabsContent key={packName} value={packName}>
              {matches.length === 0 ? (
                <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No {packName} flags match “{query.trim()}”.
                </p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {matches.map((entry) => (
                    <FlagCard
                      copiedReference={copiedReference}
                      entry={entry}
                      key={entry.reference}
                      onCopy={copy}
                      onOpen={setOpenEntry}
                    />
                  ))}
                </ul>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      <FlagDetailsDialog
        copiedReference={copiedReference}
        entry={openEntry}
        onClose={() => {
          setOpenEntry(null);
        }}
        onCopy={copy}
      />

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
