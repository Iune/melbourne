import { expect, test, type Page } from '@playwright/test';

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
  await expect(page.getByRole('button', { name: /review results/i })).toBeDisabled();
});

test('links the format hint on the upload step to the Help page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Help page' }).click();

  await expect(page).toHaveURL(/#\/help$/);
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

  await expect(page).toHaveURL(/#\/review$/);
  await expect(page.getByRole('heading', { name: 'Review Results' })).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Progress' }).getByRole('link', { name: /review/i }),
  ).toHaveAttribute('aria-current', 'step');
});

test('accepts a workbook dropped onto the dropzone', async ({ page }) => {
  await page.goto('/');
  await dropContestWorkbook(page, await createValidContestWorkbookBuffer());

  await expect(page).toHaveURL(/#\/review$/);
  await expect(page.getByRole('heading', { name: 'Review Results' })).toBeVisible();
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

test('sends a later step back to the upload step when no workbook is loaded', async ({ page }) => {
  await page.goto('/#/design');

  await expect(page.getByRole('heading', { name: 'Upload Your Contest File' })).toBeVisible();
});

test('lets the user move back to the upload step and replace the loaded file', async ({ page }) => {
  await page.goto('/');
  await pickContestWorkbook(page, await createValidContestWorkbookBuffer(), 'fsc-287.xlsx');
  await expect(page.getByRole('heading', { name: 'Review Results' })).toBeVisible();

  await page
    .getByRole('button', { name: /back/i })
    .or(page.getByRole('link', { name: /back/i }))
    .click();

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
