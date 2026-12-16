# Melbourne Project Design

## Status

This document describes what Melbourne does today and why. The app is a four-step wizard (Upload, Review, Design, Generate) with a live preview, plus Help and Flags pages. It replaced an earlier single-screen form; the old milestone plan has been removed because it is complete.

## Purpose

Melbourne is a browser-based application that generates scoreboard images for online music song contests. It started as a port of a desktop program, which remains the behavioral and visual reference for contest parsing, scoring semantics, layout, and design.

## Product Goals

- Run entirely in the web browser with no backend server.
- Work across common browsers and operating systems.
- Generate deterministic PNG scoreboards regardless of browser or OS.
- Stay compatible with the existing Melbourne contest spreadsheet format and scoreboard design.

## Core Constraints

### Client-side only

- Parsing, validation, rendering, and ZIP packaging all happen in the browser.
- Nothing is uploaded anywhere. Custom fonts and flags stay in memory for the current visit.

### Deterministic rendering

- Exported PNGs are drawn with CanvasKit (Skia compiled to WebAssembly), never with browser DOM or native canvas text rendering, so output does not vary by browser or OS.
- Output does not need to match the old desktop version pixel-for-pixel.

### No persistence

- Settings and files are not saved between visits. A reload returns to the Upload step, because a chosen `File` cannot survive a reload anyway.

## User Workflow

The generator lives at the root route (`/`) and has four steps. The stepper at the top shows them, and Back and Next buttons move between them (the first step has only Next, the last only Back).

1. **Upload** – choose the `.xlsx` contest file.
2. **Review** – check the parsed results and votes, confirm the Count column, and choose the voting order.
3. **Design** – enter the contest title, pick colors, flags, and fonts, and watch a live preview.
4. **Generate** – render one image per voter, then download images individually or as a ZIP.

### Step gating

A step can be opened only when the steps before it are complete:

- Review needs a successfully parsed contest.
- Design needs at least one voter.
- Generate needs a valid design: a non-blank contest title and no flag problems.

Locked steps in the stepper are inert. Next is disabled with a short hint ("Choose a spreadsheet to continue.", "Enter a contest title to continue.", "Fix the flag problems to continue.").

### Navigation model

- Routes: `/` (generator), `/help`, `/flags`. Anything else redirects to `/`. The app uses a hash router so it can be hosted statically.
- The current step is held in browser history state, not in the URL, so the browser Back and Forward buttons move between steps and there are no per-step URLs. Visiting an old step URL lands on Upload.
- All wizard state lives above the routes, so visiting Help or Flags and returning (via "Back to Generator" or the logo) resumes at the last step with everything intact.
- If a file finishes parsing after the user has left the Upload step, it stays loaded but does not pull the user back to the wizard.
- While generation is running, leaving the Generate step through the stepper asks first ("Stop Generating?" with Keep Generating and Stop and Leave).
- Each page and step sets the tab title to `Melbourne - <page>`, and moving between steps moves focus to the new heading.

## Step Details

### 1. Upload

- A dropzone accepts a single `.xlsx` file by drag-and-drop or file picker. A valid file is parsed immediately and the wizard moves on to Review.
- Problems with the file (wrong file type, malformed sheet) are shown in an alert as a bullet list, one item per error, and the user stays on this step.
- When a file is already loaded, the step shows its name and entry and voter counts with a Replace File button instead of the dropzone.
- A link points to the Help page for format questions.

### 2. Review

- Shows the final results and every voter's votes in one combined table. Entries are labelled by country, artist, and song, and the table scrolls horizontally with the entry column frozen.
- **Count column:** the sheet may include an optional `Count` (`# Voters`) helper column. Melbourne guesses whether it is present and shows the guess as a checkbox the user can override. If the sheet cannot be read the other way, the setting is kept and the reason is explained. On narrow screens the explanation is collapsible.
- **Voting order** (the order voters are read, and so the order of the scoreboards):
  - _File Order_ (default) – as in the spreadsheet.
  - _Shuffle_ – a seeded random order, with a Shuffle Again button to re-roll.
  - _Suspense_ – an order searched for to keep the result uncertain for as long as possible, with an option to settle the winner before the last voter.
- **Disqualifications:** when a voter's ballot disqualifies an entry (`DQ`), the user chooses where that voter is read: at the front, at the end, or intermixed (default) with the others.

### 3. Design

- **Contest Title** is required (marked with a red asterisk). The field shows its error only after the user leaves it empty. A title of only spaces counts as empty.
- **Colors:** Main Color (default `#2F292B`) and Accent Color (default `#FCB906`) use a color picker with a hex field. A Reset button appears only while a color differs from its default.
- **Flags:** Include Flags and Draw Flag Borders sit together. Turning off Include Flags disables Draw Flag Borders but keeps its value. Custom flag files (`.png`, `.jpg`) form the `Custom` pack.
- **Fonts:** optional Base Font and Points Font (`.ttf`, `.otf`). Each falls back to the bundled Zilla Slab independently.
- **Flag validation** runs here, because it depends on the chosen custom flags. Every contest flag reference is checked, and all problems are listed in an alert. Any problem blocks the Next button and the preview.
- **Live preview:** a smaller (1.5x scale) rendering of one scoreboard, updated as settings change. A "Show Standings After" selector picks the voter (default: the final one). Rendering happens in a long-lived worker, debounced, with the newest request winning.
- On large screens the preview sits beside the settings and stays in view while scrolling.

### 4. Generate

- One card holds the status, the controls, and the results.
- Generate Scoreboards starts a run. While running, a thin progress bar tracks images (one unit per finished image), Cancel stops the run and discards its output, and Back is disabled.
- Images appear in a gallery as they finish. Each tile is a small JPEG thumbnail with its own Download button for the full-size PNG; clicking the thumbnail opens the PNG.
- When the run finishes, Download ZIP and Generate Again appear. The ZIP is built once at the end and is never downloaded automatically.
- A failed run shows "Generation Failed" with an error message and a Try Again button; settings are unchanged.
- Results exist only on this step. Leaving it, or changing anything, discards them, so a download is never out of date with the settings.

## Pages Outside the Wizard

### Help

Explains the spreadsheet format (columns, `DQ`, the optional Count column, the sample file), the flag packs and `Custom/` references, fonts, and the four steps. Its content lives in `src/helpContent.ts` as structured text.

### Flags

Lists every bundled flag in tabs per pack (ISC, Rect, World), each with a count. A search box filters across packs by name or reference. Each tile shows the flag, its name, and its reference; clicking the reference copies it, and clicking the flag opens a dialog with the full name, a larger image, and the complete reference. The list is built from `src/features/flags/bundledFlagMetadata.ts`, which is maintained by hand, and a unit test fails if it and the flag files in `src/assets/flags/` disagree.

## Contest File Compatibility

- Input is `.xlsx` only; `XLS`, `ODS`, and `CSV` are out of scope.
- The first row is a required header. The first six columns (draw, entry owner, flag, artist, song, points) must be present, followed by an optional Count column and then one column per voter. Draw and points are not read but must exist.
- A `DQ` in a voter cell disqualifies that entry from that voter onwards: it sorts after the non-disqualified entries.
- Existing vote parsing, ranking, and tie-break behavior are preserved.
- Unused rows and columns outside the contest data are ignored, but content after the final entry can be misread as another entry.

## Asset Model

### Bundled assets

- Fonts (Zilla Slab by default) and flag packs ship with the app. Flag images are loaded only when used.
- Flag references are pack-relative, for example `ISC/Kaledonii.png`. All bundled flags are PNG.
- Packs: `ISC` (Internatia Song Contest countries), `World` (square real-world flags), `Rect` (rectangular real-world flags), named by lowercase two-letter ISO code where applicable.

### Custom assets

- Custom flags become the in-memory `Custom` pack, referenced as `Custom/<file name>` with an exact, extension-inclusive match.
- Duplicate custom file names are a blocking error rather than a guess.
- Custom fonts override the bundled ones for the current run only. Nothing modifies the bundled assets.

### Secure flag resolution

- Spreadsheet flag references are logical identifiers, never trusted paths. Empty references, absolute paths, backslashes, and `.`/`..` segments are rejected as invalid.
- A reference that does not match a bundled or custom file exactly (including extension) is reported as missing.

## Validation

All validation errors are blocking; there is no warnings-only state. Each error is one bullet in an alert.

- **Upload step:** wrong file type, malformed workbook, too few columns.
- **Design step:** invalid or missing flag references, duplicate custom flag names. Errors are listed as "Missing bundled flag for X: …", "Missing custom flag for X: …", and "Invalid flag reference for X: …".
- **Generate step:** a run that fails (for example an image that cannot be decoded) reports the error and offers Try Again.

## Output

- One PNG per voter, in the chosen voting order, named `NN - <voter name>.png` with sanitized names.
- Exported images use a 2.5x layout scale. A ZIP of all PNGs is named from the sanitized contest title.
- Gallery thumbnails are 640 px wide JPEGs made in the worker, so showing results stays cheap.
- Generation is cheap and entirely local, so regenerating is always allowed.

## Rendering and Performance

- Rendering uses CanvasKit inside Web Workers, so the UI stays responsive. There is no artificial contest-size limit; typical contests have 30 to 50 voters, and a full run takes a few seconds.
- Resized flag images are cached across a run, and the preview worker keeps its assets and flag cache until the assets change.
- Generation streams one message per finished image, then the ZIP. Cancelling terminates the worker.

## Tech Stack

- **Language:** TypeScript throughout.
- **UI:** React 19 with Tailwind CSS v4 and shadcn components (radix, Mira style), vendored in `src/components/ui/`. The Dice UI color picker and Hugeicons icons are used. Geist and Geist Mono are the interface fonts.
- **Theme:** dark only, neutral. A dedicated color-scheme pass is still planned.
- **Routing:** react-router with a hash router.
- **Build:** Vite, producing static assets that can be hosted anywhere.
- **Spreadsheets:** ExcelJS.
- **Rendering:** CanvasKit (Skia WASM), with `@jsquash/resize` for flag resizing.
- **ZIP:** JSZip.
- **Tooling:** pnpm, Oxlint, Oxfmt, and the TypeScript compiler.
- **Tests:** Vitest with React Testing Library (jsdom) and Playwright (Chromium, Firefox, WebKit).

## Deployment Model

- A static site with no backend, suitable for GitHub Pages or similar hosts.
- Local use goes through the dev server or `pnpm preview`, not `file://`.
- A GitHub Actions workflow runs checks and the three-browser end-to-end suite against the production build. A deploy workflow is not set up yet.

## Testing Strategy

- **Unit tests** cover pure logic: parsing, Count detection, voting order, vote and ranking rules, filename sanitization, flag reference handling and validation, rendering utilities, and step gating.
- **Component and flow tests** (Vitest with Testing Library) cover the wizard: gating, the Upload, Review, Design, and Generate steps (with a mocked generation worker), the leave-while-generating dialog, the color field, and the Help and Flags pages.
- **End-to-end tests** (Playwright) run the real app: upload and error paths, review options, the Design step (title requirement, flag errors, custom flags, preview, colors), a real generation with a ZIP download whose contents are checked, and the Flags page.
- Visual styling and the color scheme are verified by eye; the color scheme itself is not tested.

## Existing Reference

The original desktop `melbourne` program remains the reference for contest spreadsheet structure, vote parsing semantics, ranking and tie-break behavior, default colors and text contrast, scoreboard layout and visual design, and asset organization.

## Open Items

- Contests that are not organized by country (column two is still treated as "country").
- A dedicated color and theme pass.
- A GitHub Pages deploy workflow and custom domain.
