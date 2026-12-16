import { useMemo, useState } from 'react';

import { StepFooter } from '@/components/step-footer';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { buildRankedContest, getResultsAfterVoter } from '@/features/contest/contestResults';
import type { ContestData, ContestEntry } from '@/features/contest/contestTypes';
import { getVoterLabel } from '@/features/contest/voterLabel';
import {
  findDisqualifyingVoters,
  winnerLeadsAfter,
  type DqPlacement,
  type VotingOrderMode,
} from '@/features/contest/votingOrder';
import { pluralize } from '@/lib/pluralize';
import { useWizard } from '@/features/wizard/wizardContext';

const VOTING_ORDER_MODES: readonly { description: string; label: string; value: VotingOrderMode }[] = [
  { description: 'Voters are read in the order of the spreadsheet.', label: 'File Order', value: 'file' },
  { description: 'Random order. Use Shuffle Again to re-roll.', label: 'Shuffle', value: 'shuffle' },
  { description: 'Keeps the winner unclear for as long as possible.', label: 'Suspense', value: 'suspense' },
];

const DQ_PLACEMENTS: readonly { label: string; value: DqPlacement }[] = [
  { label: 'Intermixed', value: 'intermixed' },
  { label: 'At the Front', value: 'front' },
  { label: 'At the End', value: 'end' },
];

/**
 * Identifies an entry on one line: the country in bold followed by the artist and song, so entries stay distinguishable
 * even when several share a country.
 *
 * The line is capped in width and truncated with an ellipsis so the frozen column does not crowd out the voters; the
 * full text is available as a tooltip.
 *
 * @param props.entry The entry to label.
 */
function EntryLabel({ entry }: { entry: ContestEntry }) {
  const details = `${entry.artist} – ${entry.song}`;

  return (
    <span className="block max-w-80 truncate" title={`${entry.country} · ${details}`}>
      <span className="font-medium">{entry.country}</span>
      <span className="font-normal text-muted-foreground"> · {details}</span>
    </span>
  );
}

/**
 * Shows the whole contest in one table: entries ranked by their final points, with one column per voter in the order
 * the voters will be read.
 *
 * @param props.contest The contest to show.
 */
function ResultsTable({ contest }: { contest: ContestData }) {
  const results = useMemo(() => {
    const ranked = buildRankedContest(contest);
    const lastVoterIndex = contest.numVoters - 1;

    return getResultsAfterVoter(ranked, lastVoterIndex).map((entry) => ({
      entry,
      isDisqualified: entry.dqStatuses[lastVoterIndex],
      points: entry.displayPoints[lastVoterIndex],
    }));
  }, [contest]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="sticky left-0 bg-card">Entry</TableHead>
          <TableHead className="text-right">Points</TableHead>
          {contest.voterNames.map((_, voterIndex) => (
            // Voter names are not unique, so the reading position is the key.
            <TableHead className="text-center" key={voterIndex}>
              {getVoterLabel(contest, voterIndex)}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map(({ entry, isDisqualified, points }, index) => (
          <TableRow className="group/row" key={`${entry.country}-${entry.artist}-${entry.song}`}>
            <TableCell className="sticky left-0 bg-card transition-colors group-hover/row:bg-[color-mix(in_oklab,var(--card),var(--muted)_50%)]">
              <div className="flex items-center gap-3">
                <span className="w-5 text-right text-muted-foreground">{isDisqualified ? '–' : index + 1}</span>
                <EntryLabel entry={entry} />
              </div>
            </TableCell>
            <TableCell className="text-right font-medium">
              {isDisqualified ? <Badge variant="destructive">DQ</Badge> : points}
            </TableCell>
            {entry.votes.map((vote, voterIndex) => (
              <TableCell className="text-center" key={voterIndex}>
                {vote.toLowerCase() === 'dq' ? <Badge variant="destructive">DQ</Badge> : vote}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Renders step 2 of the wizard: check how the spreadsheet was read, choose the voting order, and eyeball the results.
 *
 * The voting order controls sit beside the final results they affect. Only the options that apply to the chosen mode
 * are shown, and labels and table cells use the compact `text-xs` size of the Mira style, while explanations use `text-sm`.
 */
export function ReviewStep() {
  const { contest, hasCountColumn, rerollShuffle, setHasCountColumn, updateVotingOrder, votingOrder } = useWizard();
  const [countError, setCountError] = useState<string | null>(null);
  const [isCountNoteOpen, setIsCountNoteOpen] = useState(false);
  const leadsAfter = useMemo(() => (contest === null ? null : winnerLeadsAfter(contest)), [contest]);
  const hasDqVoters = useMemo(() => contest !== null && findDisqualifyingVoters(contest).size > 0, [contest]);

  if (contest === null) {
    return null;
  }

  const selectedMode = VOTING_ORDER_MODES.find((mode) => mode.value === votingOrder.mode);

  return (
    <section aria-labelledby="review-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="review-heading">
          Review Contest
        </h1>
        <p className="text-sm text-muted-foreground">
          Check that the spreadsheet was read correctly and choose the order the voters are read in.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={hasCountColumn}
              id="has-count-column"
              onCheckedChange={(checked) => {
                setCountError(setHasCountColumn(checked === true));
              }}
            />
            <Label htmlFor="has-count-column">Spreadsheet Has a Count Column</Label>
          </div>
          <p className="text-sm/relaxed text-muted-foreground">
            {pluralize(contest.numEntries, 'entry', 'entries')} · {pluralize(contest.numVoters, 'voter')}
          </p>
        </div>
        <button
          aria-expanded={isCountNoteOpen}
          className="w-fit text-sm text-primary underline underline-offset-4 hover:text-primary/80 sm:hidden"
          onClick={() => {
            setIsCountNoteOpen((open) => !open);
          }}
          type="button"
        >
          {isCountNoteOpen ? 'Hide Details' : 'About This Guess'}
        </button>
        <p className={`text-sm/relaxed text-muted-foreground ${isCountNoteOpen ? '' : 'max-sm:hidden'}`}>
          The 7th column holds each entry’s number of voters, so voters start at column 8. We guessed this from your
          data; change it if the voters look wrong.
        </p>
        {countError === null ? null : (
          <Alert variant="destructive">
            <AlertDescription className="text-sm/relaxed">{countError}</AlertDescription>
          </Alert>
        )}
      </div>

      {contest.numVoters === 0 ? (
        <Alert variant="destructive">
          <AlertDescription>
            No voters were found. If your spreadsheet has a Count column, turn on the setting above.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Voting Order</CardTitle>
              <CardDescription className="text-sm/relaxed">
                {leadsAfter === null
                  ? 'The order the voters are read in.'
                  : `The winner takes the lead for good after voter ${String(leadsAfter)} of ${String(contest.numVoters)}.`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
              <div className="flex flex-col gap-2 lg:w-96 lg:shrink-0">
                <ToggleGroup
                  aria-label="Voting order"
                  className="w-full"
                  onValueChange={(value) => {
                    if (value !== '') {
                      updateVotingOrder({ mode: value as VotingOrderMode });
                    }
                  }}
                  type="single"
                  value={votingOrder.mode}
                  variant="outline"
                >
                  {VOTING_ORDER_MODES.map((mode) => (
                    <ToggleGroupItem
                      className="flex-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                      key={mode.value}
                      value={mode.value}
                    >
                      {mode.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <p className="text-sm/relaxed text-muted-foreground">{selectedMode?.description}</p>
              </div>

              {votingOrder.mode === 'shuffle' ? (
                <div className="flex items-center lg:h-7">
                  <Button onClick={rerollShuffle} size="sm" variant="outline">
                    Shuffle Again
                  </Button>
                </div>
              ) : null}

              {votingOrder.mode === 'suspense' ? (
                <div className="flex items-center gap-2 lg:h-7">
                  <Checkbox
                    checked={votingOrder.protectFinale}
                    id="settle-winner"
                    onCheckedChange={(checked) => {
                      updateVotingOrder({ protectFinale: checked === true });
                    }}
                  />
                  <Label htmlFor="settle-winner">Settle the Winner Before the Last Voter</Label>
                </div>
              ) : null}

              {hasDqVoters ? (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium">Disqualifications</p>
                  <RadioGroup
                    aria-label="Disqualification placement"
                    className="flex flex-wrap gap-x-6 gap-y-2"
                    onValueChange={(value) => {
                      updateVotingOrder({ dqPlacement: value as DqPlacement });
                    }}
                    value={votingOrder.dqPlacement}
                  >
                    {DQ_PLACEMENTS.map((placement) => (
                      <div className="flex items-center gap-2" key={placement.value}>
                        <RadioGroupItem id={`dq-${placement.value}`} value={placement.value} />
                        <Label htmlFor={`dq-${placement.value}`}>{placement.label}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <p className="text-sm/relaxed text-muted-foreground">
                    When the voters whose columns disqualify an entry are read.
                  </p>
                </div>
              ) : null}
            </CardContent>
            <div className="mx-4 border-t" />
            <CardContent className="flex flex-col gap-3">
              <p className="text-sm/relaxed text-muted-foreground">
                Entries are ranked by their final points. Voters are shown in the order they will be read.
              </p>
              <ResultsTable contest={contest} />
            </CardContent>
          </Card>
        </>
      )}

      <StepFooter nextDisabled={contest.numVoters === 0} />
    </section>
  );
}
