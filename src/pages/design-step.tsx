import { useMemo } from 'react';

import { ColorField } from '@/components/color-field';
import { FileField } from '@/components/file-field';
import { StepFooter } from '@/components/step-footer';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { DEFAULT_ACCENT_COLOR, DEFAULT_MAIN_COLOR } from '@/features/design/designSettings';
import { validateFlagReferences } from '@/features/flags/flagValidation';
import { useWizard } from '@/features/wizard/wizardContext';

/**
 * Renders step 3 of the wizard: the contest title, colors, flags and fonts.
 *
 * Flag references are validated here, because whether they resolve depends on the custom flags chosen on this step.
 * Problems are listed and block moving on.
 */
export function DesignStep() {
  const { contest, design, updateDesign } = useWizard();
  const flagErrors = useMemo(
    () => (contest === null ? [] : validateFlagReferences(contest, design.customFlagFiles)),
    [contest, design.customFlagFiles],
  );

  return (
    <section aria-labelledby="design-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight" id="design-heading">
          Design Your Scoreboard
        </h1>
        <p className="text-sm text-muted-foreground">Pick the title, colors, flags and fonts.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="contest-title">Contest Title</Label>
              <Input
                id="contest-title"
                onChange={(event) => {
                  updateDesign({ title: event.target.value });
                }}
                placeholder="Shown at the top of each scoreboard"
                value={design.title}
              />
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
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="include-flags">Include Flags</Label>
              <Switch
                checked={design.includeFlags}
                id="include-flags"
                onCheckedChange={(includeFlags) => {
                  updateDesign({ includeFlags });
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="draw-flag-borders">Draw Flag Borders</Label>
              <Switch
                checked={design.drawFlagBorders}
                disabled={!design.includeFlags}
                id="draw-flag-borders"
                onCheckedChange={(drawFlagBorders) => {
                  updateDesign({ drawFlagBorders });
                }}
              />
            </div>
            <FileField
              accept=".png,.jpg"
              description={
                <>
                  PNG or JPG files, referenced as <code className="font-mono">Custom/filename</code> in your
                  spreadsheet.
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

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Fonts</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FileField
              accept=".ttf,.otf"
              description="Used for names and titles."
              files={design.baseFontFile === null ? [] : [design.baseFontFile]}
              label="Base Font"
              onChange={(files) => {
                updateDesign({ baseFontFile: files[0] ?? null });
              }}
            />
            <FileField
              accept=".ttf,.otf"
              description="Used for the points."
              files={design.pointsFontFile === null ? [] : [design.pointsFontFile]}
              label="Points Font"
              onChange={(files) => {
                updateDesign({ pointsFontFile: files[0] ?? null });
              }}
            />
          </CardContent>
        </Card>
      </div>

      {flagErrors.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>
            {flagErrors.length === 1 ? 'A Flag Needs Attention' : `${String(flagErrors.length)} Flags Need Attention`}
          </AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {flagErrors.map((error) => (
                <li key={error.message}>{error.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      <StepFooter backTo="/review" nextDisabled={flagErrors.length > 0} nextTo="/generate" />
    </section>
  );
}
