import { useState } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ContestData } from '@/features/contest/contestTypes';
import { getVoterLabel } from '@/features/contest/voterLabel';
import type { DesignSettings } from '@/features/design/designSettings';
import { useScoreboardPreview } from '@/features/preview/useScoreboardPreview';

interface ScoreboardPreviewProps {
  /** The contest, already in its final voting order. */
  contest: ContestData;
  /** The design settings to preview. */
  design: DesignSettings;
  /** Why the preview cannot be shown right now, such as invalid flag references; `null` when it can. */
  blockedReason: string | null;
}

/**
 * Shows a live preview of one scoreboard, re-rendered as the design settings change.
 *
 * The preview defaults to the standings after the final voter, and a selector lets the user look at any other point of
 * the voting.
 *
 * @param props The contest, the settings to preview, and a reason to hold off rendering when there is one.
 */
export function ScoreboardPreview({ blockedReason, contest, design }: ScoreboardPreviewProps) {
  const [selectedVoterIndex, setSelectedVoterIndex] = useState<number | null>(null);
  const voterIndex = Math.min(selectedVoterIndex ?? contest.numVoters - 1, contest.numVoters - 1);
  const preview = useScoreboardPreview(contest, design, voterIndex, blockedReason === null);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>Preview</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="preview-voter">Show Standings After</Label>
          <Select
            onValueChange={(value) => {
              setSelectedVoterIndex(Number(value));
            }}
            value={String(voterIndex)}
          >
            <SelectTrigger className="w-48" id="preview-voter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {contest.voterNames.map((_, index) => (
                // Voter names are not unique, so the reading position is the key.
                <SelectItem key={index} value={String(index)}>
                  {index + 1}. {getVoterLabel(contest, index)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {blockedReason === null ? null : (
          <Alert>
            <AlertDescription>{blockedReason}</AlertDescription>
          </Alert>
        )}
        {preview.error === null ? null : (
          <Alert variant="destructive">
            <AlertDescription>{preview.error}</AlertDescription>
          </Alert>
        )}
        <div className="relative overflow-hidden rounded-md border bg-muted/30">
          {preview.url === null ? (
            <div className="flex aspect-video items-center justify-center text-xs text-muted-foreground">
              {blockedReason === null ? 'Rendering preview…' : 'No preview yet'}
            </div>
          ) : (
            <img
              alt={`Scoreboard after ${getVoterLabel(contest, voterIndex)}`}
              className={preview.isRendering ? 'w-full opacity-60 transition-opacity' : 'w-full transition-opacity'}
              src={preview.url}
            />
          )}
          {preview.isRendering && preview.url !== null ? (
            <span className="absolute top-2 right-2 rounded bg-background/80 px-2 py-1 text-xs">Updating…</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
