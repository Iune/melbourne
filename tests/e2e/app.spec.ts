import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';
import JSZip from 'jszip';

import { createGrid } from '../../src/test/contestFixtures';
import {
  createTooFewColumnsWorkbookBuffer,
  createValidContestWorkbookBuffer,
  createWorkbookBufferFromGrid,
} from '../../src/test/workbookBuilders';

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Picks a contest workbook through the upload step's file input.
 */
async function pickContestWorkbook(page: Page, workbookBuffer: ArrayBuffer, name = 'contest.xlsx'): Promise<void> {
  await page.getByLabel('Contest File', { exact: true }).setInputFiles({
    buffer: Buffer.from(workbookBuffer),
    mimeType: XLSX_MIME_TYPE,
    name,
  });
}

/**
 * Drops a contest workbook onto the upload step's dropzone using a real `DataTransfer`.
 */
async function dropContestWorkbook(page: Page, workbookBuffer: ArrayBuffer, name = 'contest.xlsx'): Promise<void> {
  const dataTransfer = await page.evaluateHandle(
    ({ bytes, fileName, mimeType }) => {
      const transfer = new DataTransfer();

      transfer.items.add(new File([new Uint8Array(bytes)], fileName, { type: mimeType }));

      return transfer;
    },
    { bytes: Array.from(new Uint8Array(workbookBuffer)), fileName: name, mimeType: XLSX_MIME_TYPE },
  );

  await page.getByRole('button', { name: /drag and drop/i }).dispatchEvent('drop', { dataTransfer });
}

test('loads the app shell on the upload step', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: /melbourne/i })).toHaveAttribute('href', '#/');
  await expect(page.getByRole('link', { name: 'Help', exact: true })).toHaveAttribute('href', '#/help');
  await expect(page.getByRole('link', { name: 'Flags' })).toHaveAttribute('href', '#/flags');
  await expect(page.getByRole('heading', { name: 'Upload Your Contest File' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Progress' }).getByRole('listitem')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
});

test('links the format hint on the upload step to the Help page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Help page' }).click();

  await expect(page).toHaveURL(/#\/help#input-file-format$/);
  await expect(page.getByRole('heading', { name: 'Help' })).toBeVisible();
});

test('uses the dark theme', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe('rgb(255, 255, 255)');
});

test('moves to the review step after picking a valid workbook', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer());

  await expect(page.getByRole('heading', { name: 'Review Contest' })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Progress' }).getByRole('button', { name: /review/i }),
  ).toHaveAttribute('aria-current', 'step');
});

test('accepts a workbook dropped onto the dropzone', async ({ page }) => {
  await page.goto('/');
  await dropContestWorkbook(page, await createValidContestWorkbookBuffer());

  await expect(page.getByRole('heading', { name: 'Review Contest' })).toBeVisible();
});

test('shows an error and stays on the upload step for a structurally invalid workbook', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createTooFewColumnsWorkbookBuffer());

  await expect(page.getByText('Excel sheet does not have enough columns.')).toBeVisible();
  await expect(page).toHaveURL(/\/$|#\/$/);
  await expect(page.getByRole('heading', { name: 'Upload Your Contest File' })).toBeVisible();
});

test('rejects a file that is not an .xlsx workbook', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Contest File', { exact: true }).setInputFiles({
    buffer: Buffer.from('a,b,c'),
    mimeType: 'text/csv',
    name: 'contest.csv',
  });

  await expect(page.getByText(/contest\.csv.*not an \.xlsx file/)).toBeVisible();
});

test('ignores the old step URLs and starts on the upload step', async ({ page }) => {
  await page.goto('/#/design');

  await expect(page.getByRole('heading', { name: 'Upload Your Contest File' })).toBeVisible();
});

test('lets the user move back to the upload step and replace the loaded file', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer(), 'fsc-287.xlsx');
  await expect(page.getByRole('heading', { name: 'Review Contest' })).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByText('fsc-287.xlsx')).toBeVisible();

  await page.getByRole('button', { name: 'Replace File' }).click();

  await expect(page.getByRole('button', { name: /drag and drop/i })).toBeVisible();
});

test('shows the review step with results, votes and voting order options', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer());

  await expect(page.getByText(/Entries are ranked by their final points/)).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Voter A' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'File Order' })).toBeChecked();

  await expect(page.getByRole('checkbox', { name: 'Settle the Winner Before the Last Voter' })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Suspense' }).click();
  await expect(page.getByRole('checkbox', { name: 'Settle the Winner Before the Last Voter' })).toBeVisible();
});

test('lets the user override the guessed Count column on the review step', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer({ hasCountColumn: true }));

  const checkbox = page.getByRole('checkbox', { name: 'Spreadsheet Has a Count Column' });

  await expect(checkbox).toBeChecked();
  await expect(page.getByText('2 entries · 2 voters')).toBeVisible();

  await checkbox.click();

  await expect(page.getByText('2 entries · 3 voters')).toBeVisible();
});

test('moves a disqualifying voter to the front of the voting order', async ({ page }) => {
  const grid = createGrid(
    'V1',
    [
      ['5', '', '', '2'],
      ['3', '8', 'dq', ''],
      ['', '1', '4', '6'],
    ],
    ['V2', 'V3', 'V4'],
  );

  await page.goto('/');
  await pickContestWorkbook(page, await createWorkbookBufferFromGrid(grid));
  await page.getByRole('radio', { name: 'At the Front' }).click();

  await expect(page.getByRole('columnheader').nth(2)).toHaveText('V3');
});

/**
 * Uploads a workbook and moves on to the Design step.
 */
async function openDesignStep(page: Page, workbookBuffer: ArrayBuffer): Promise<void> {
  await page.goto('/');
  await pickContestWorkbook(page, workbookBuffer);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Design Scoreboards' })).toBeVisible();
}

test('requires a contest title before the generate step', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer());

  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();
  await expect(page.getByText('Enter a contest title to continue.')).toBeVisible();

  await page.getByLabel('Contest Title').fill('My Contest');

  await expect(page.getByRole('button', { name: 'Next' })).toBeEnabled();
});

test('blocks the design step on a missing flag and clears it with a custom flag', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer({ firstFlag: 'Custom/mine.png' }));
  await page.getByLabel('Contest Title').fill('My Contest');

  await expect(page.getByText(/Missing custom flag for Alpha: Custom\/mine\.png/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();

  await page.getByLabel('Custom Flag Files').setInputFiles({
    buffer: await readFile('src/assets/flags/World/is.png'),
    mimeType: 'image/png',
    name: 'mine.png',
  });

  await expect(page.getByText(/Missing custom flag/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Next' })).toBeEnabled();
});

test('skips the flag check when flags are turned off', async ({ page }) => {
  await openDesignStep(
    page,
    await createValidContestWorkbookBuffer({ firstFlag: '', secondFlag: 'World/not-a-flag.png' }),
  );
  await page.getByLabel('Contest Title').fill('My Contest');

  await expect(page.getByText('2 Flags Need Attention')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled();

  await page.getByRole('switch', { name: 'Include Flags' }).click();

  await expect(page.getByText('2 Flags Need Attention')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Next' })).toBeEnabled();
});

test('shows the live preview on the design step', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer());
  await page.getByLabel('Contest Title').fill('My Contest');

  await expect(page.getByRole('img', { name: /Scoreboard after/ })).toBeVisible();
});

test('generates the scoreboards and downloads a ZIP with one PNG per voter', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer());
  await page.getByLabel('Contest Title').fill('My Contest');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Generate Scoreboards' }).click();

  await expect(page.getByText('Ready to Download')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Generated 2 scoreboards.')).toBeVisible();
  await expect(page.getByRole('img', { name: /Scoreboard after/ })).toHaveCount(2);

  const downloadPromise = page.waitForEvent('download');

  await page.getByRole('link', { name: /Download ZIP/ }).click();

  const download = await downloadPromise;
  const archive = await JSZip.loadAsync(await readFile(await download.path()));

  expect(Object.keys(archive.files).sort()).toEqual(['01 - Voter A.png', '02 - Voter B.png']);
});

test('changes a color from the picker and resets it to the default', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer());

  await expect(page.getByRole('button', { name: 'Reset Main Color' })).toHaveCount(0);

  await page.getByRole('button', { name: /^Main Color:/ }).click();
  await page.getByRole('textbox', { name: 'Hex color value' }).fill('#112233');
  await page.keyboard.press('Escape');

  await expect(page.getByRole('button', { name: 'Main Color: #112233' })).toBeVisible();

  await page.getByRole('button', { name: 'Reset Main Color' }).click();

  await expect(page.getByRole('button', { name: 'Main Color: #2F292B' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset Main Color' })).toHaveCount(0);
});

test('lists the bundled flags and filters them with the search box', async ({ page }) => {
  await page.goto('/#/flags');

  await expect(page.getByRole('heading', { name: 'Bundled Flags' })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search Flags' }).fill('Evergreen');

  await expect(page.getByRole('tab', { name: 'ISC (1)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy ISC/Evergreen Lands.png' })).toBeVisible();

  await page.getByRole('button', { name: 'Show details for Evergreen Lands' }).click();

  await expect(page.getByRole('dialog', { name: 'Evergreen Lands' })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('ISC/Evergreen Lands.png')).toBeVisible();
});

test('returns from the help page to the step the user left', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer());
  await expect(page.getByRole('heading', { name: 'Review Contest' })).toBeVisible();
  await page.getByRole('link', { name: 'Help', exact: true }).click();
  await page.getByRole('link', { name: 'Back to Generator' }).click();

  await expect(page.getByRole('heading', { name: 'Review Contest' })).toBeVisible();
});

test('opens the matching Help section from a hint on the design step', async ({ page }) => {
  await openDesignStep(page, await createValidContestWorkbookBuffer());
  await page.getByRole('link', { name: 'See Help for details.' }).first().click();

  await expect(page).toHaveURL(/#\/help#flags$/);
  await expect(page.getByRole('heading', { name: 'Flags', exact: true })).toBeInViewport();
});
