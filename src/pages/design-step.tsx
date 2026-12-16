import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { ColorField } from '@/components/color-field';
import { FileField } from '@/components/file-field';
import { StepFooter } from '@/components/step-footer';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScoreboardPreview } from '@/components/scoreboard-preview';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_ACCENT_COLOR, DEFAULT_MAIN_COLOR } from '@/features/design/designSettings';
import { validateFlagsForDesign } from '@/features/flags/flagValidation';
import { useWizard } from '@/features/wizard/wizardContext';

/**
 * A short link to the matching section of the Help page, appended to hints about custom flags and fonts.
 *
 * @param props.section The Help section the link opens.
 */
function HelpLink({ section }: { section: 'flags' | 'fonts' }) {
  return (
    <Link
      className="text-primary underline underline-offset-4 hover:text-primary/80"
      to={{ hash: `#${section}`, pathname: '/help' }}
    >
      See Help for details.
    </Link>
  );
}

/**
 * Renders step 3 of the wizard: the contest title, colors, flags and fonts.
 *
 * Flag references are validated here, because whether they resolve depends on the custom flags chosen on this step.
 * Problems are listed and block moving on, as does an empty contest title.
 */
export function DesignStep() {
  const { contest, design, updateDesign } = useWizard();
  const flagErrors = useMemo(
    () => (contest === null ? [] : validateFlagsForDesign(contest, design.includeFlags, design.customFlagFiles)),
    [contest, design.customFlagFiles, design.includeFlags],
  );

  const [hasLeftTitle, setHasLeftTitle] = useState(false);
  const hasTitle = design.title.trim() !== '';
  const showTitleError = hasLeftTitle && !hasTitle;
  const nextHint = !hasTitle
    ? 'Enter a contest title to continue.'
    : flagErrors.length > 0
      ? 'Fix the flag problems to continue.'
      : undefined;

  return (
    <section aria-labelledby="design-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="design-heading">
          Design Scoreboards
        </h1>
        <p className="text-sm text-muted-foreground">Pick the title, colors, flags and fonts.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="contest-title">
                  Contest Title
                  <span aria-hidden className="text-destructive">
                    *
                  </span>
                </Label>
                <Input
                  aria-invalid={showTitleError}
                  aria-required
                  id="contest-title"
                  onBlur={() => {
                    setHasLeftTitle(true);
                  }}
                  onChange={(event) => {
                    updateDesign({ title: event.target.value });
                  }}
                  placeholder="Shown at the top of each scoreboard"
                  value={design.title}
                />
                {showTitleError ? <p className="text-sm text-destructive">A title is required to continue.</p> : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <ColorField
                  defaultValue={DEFAULT_MAIN_COLOR}
                  label="Main Color"
                  onChange={(mainColor) => {
                    updateDesign({ mainColor });
                  }}
                  value={design.mainColor}
                />
                <ColorField
                  defaultValue={DEFAULT_ACCENT_COLOR}
                  label="Accent Color"
                  onChange={(accentColor) => {
                    updateDesign({ accentColor });
                  }}
                  value={design.accentColor}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Flags</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col divide-y rounded-md border">
                <div className="flex items-center justify-between gap-4 px-3 py-2">
                  <Label htmlFor="include-flags">Include Flags</Label>
                  <Switch
                    checked={design.includeFlags}
                    id="include-flags"
                    onCheckedChange={(includeFlags) => {
                      updateDesign({ includeFlags });
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 px-3 py-2">
                  <Label className={design.includeFlags ? undefined : 'opacity-50'} htmlFor="draw-flag-borders">
                    Draw Flag Borders
                  </Label>
                  <Switch
                    checked={design.drawFlagBorders}
                    disabled={!design.includeFlags}
                    id="draw-flag-borders"
                    onCheckedChange={(drawFlagBorders) => {
                      updateDesign({ drawFlagBorders });
                    }}
                  />
                </div>
              </div>
              <FileField
                accept=".png,.jpg"
                description={
                  <>
                    PNG or JPG files, referenced as <code className="font-mono">Custom/filename</code> in your
                    spreadsheet. <HelpLink section="flags" />
                  </>
                }
                files={design.customFlagFiles}
                label="Custom Flag Files"
                multiple
                onChange={(customFlagFiles) => {
                  updateDesign({ customFlagFiles });
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fonts</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <FileField
                accept=".ttf,.otf"
                description={
                  <>
                    Used for names and titles. <HelpLink section="fonts" />
                  </>
                }
                files={design.baseFontFile === null ? [] : [design.baseFontFile]}
                label="Base Font"
                onChange={(files) => {
                  updateDesign({ baseFontFile: files[0] ?? null });
                }}
              />
              <FileField
                accept=".ttf,.otf"
                description={
                  <>
                    Used for the points. <HelpLink section="fonts" />
                  </>
                }
                files={design.pointsFontFile === null ? [] : [design.pointsFontFile]}
                label="Points Font"
                onChange={(files) => {
                  updateDesign({ pointsFontFile: files[0] ?? null });
                }}
              />
            </CardContent>
          </Card>
        </div>

        {contest === null ? null : (
          <div className="lg:sticky lg:top-6">
            <ScoreboardPreview
              blockedReason={flagErrors.length > 0 ? 'Fix the flag problems below to see the preview.' : null}
              contest={contest}
              design={design}
            />
          </div>
        )}
      </div>

      {flagErrors.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>
            {flagErrors.length === 1 ? 'A Flag Needs Attention' : `${String(flagErrors.length)} Flags Need Attention`}
          </AlertTitle>
          <AlertDescription className="text-sm/relaxed">
            <ul className="list-disc pl-4">
              {flagErrors.map((error) => (
                <li key={error.message}>{error.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <StepFooter nextDisabled={flagErrors.length > 0 || !hasTitle} nextHint={nextHint} />
    </section>
  );
}
