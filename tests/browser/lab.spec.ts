import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const file = (name: string, text: string) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text, 'utf8') });

test('shows the complete sample and keeps the selected interface language', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByRole('heading', { name: 'Elektrik faturası karşılaştırması', level: 1 })).toBeVisible();
  await expect(page.getByTestId('coverage')).toHaveText('720 / 720');
  await expect(page.getByTestId('total-energy')).toHaveText('220,05');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Electricity bill comparison', level: 1 })).toBeVisible();
  await expect(page.getByTestId('lowest-cost')).toHaveText(/659\.22/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('cost-spread')).toHaveText(/143\.48/);
});

test('imports a regional CSV, re-buckets billing months by zone, and restores the workspace', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('button', { name: 'Import CSV' })).toBeEnabled();
  await page.locator('#usage-file').setInputFiles(file('meter.csv', 'timestamp;kwh\n2026-05-31T22:00:00Z;1,25\n2026-06-01T15:00:00Z;2,5'));
  await expect(page.getByRole('status')).toContainText('CSV data saved in this browser.');
  await expect(page.getByTestId('total-energy')).toHaveText('3.75');
  const zone = page.getByRole('combobox', { name: 'Billing time zone' });
  await zone.selectOption('UTC');
  await expect(page.getByTestId('total-energy')).toHaveText('2.5');
  const month = page.getByRole('combobox', { name: 'Billing month' });
  await month.selectOption('2026-05');
  await expect(page.getByTestId('total-energy')).toHaveText('1.25');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Usage data' })).toHaveValue('import');
  await expect(zone).toHaveValue('UTC');
  await expect(month).toHaveValue('2026-05');
  await expect(page.getByTestId('total-energy')).toHaveText('1.25');
});

test('rejects an invalid upload without replacing the current readings and recovers', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.getByRole('button', { name: 'Import CSV' })).toBeEnabled();
  const importInput = page.locator('#usage-file');
  await importInput.setInputFiles(file('bad.csv', 'timestamp,kwh\n2026-06-01T00:00:00,2'));
  await expect(page.getByRole('alert')).toContainText('Row 2');
  await expect(page.getByTestId('total-energy')).toHaveText('220.05');
  await importInput.setInputFiles(file('good.csv', 'timestamp,kwh\n2026-06-01T10:00:00Z,0'));
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByTestId('total-energy')).toHaveText('0');
  await expect(page.getByTestId('lowest-cost')).toHaveText(/46\.00/);
  await page.getByRole('combobox', { name: 'Usage data' }).selectOption('sample');
  await expect(page.getByTestId('total-energy')).toHaveText('220.05');
  await page.getByRole('combobox', { name: 'Usage data' }).selectOption('import');
  await expect(page.getByTestId('total-energy')).toHaveText('0');
  page.once('dialog', (dialog) => { void dialog.accept(); });
  await page.getByRole('button', { name: 'Remove saved CSV' }).click();
  await expect(page.getByRole('combobox', { name: 'Usage data' })).toHaveValue('sample');
  await expect(page.getByRole('option', { name: 'good.csv' })).toHaveCount(0);
});

test('offers a downloadable, reimportable hourly example', async ({ page }) => {
  await page.goto('/?lang=en');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download sample' }).click()]);
  expect(download.suggestedFilename()).toBe('energy-bill-lab-sample.csv');
  const path = await download.path();
  expect(path).toBeTruthy();
  const csv = await readFile(path!, 'utf8');
  expect(csv.trimEnd().split('\r\n')).toHaveLength(721);
  expect(csv).toMatch(/^timestamp,kwh/);
});

test('provides keyboard access, daily table equivalents, and a responsive layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?lang=tr');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Ana içeriğe geç' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.getByText('Günlük veri tablosunu aç', { exact: true }).click();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(31);
  for (const width of [320, 390, 600, 760, 960, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const scan = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect((await scan()).violations).toEqual([]);
  await page.getByRole('button', { name: 'English' }).click();
  expect((await scan()).violations).toEqual([]);
});

test('follows the system color scheme and remembers the theme toggle in both languages', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ colorScheme: 'dark', baseURL });
  const page = await context.newPage();
  try {
    await page.goto('/?lang=tr');
    const root = page.locator('html');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByTestId('coverage')).toBeVisible();
    const dark = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(dark.violations).toEqual([]);
    await page.getByRole('button', { name: 'Açık temaya geç' }).click();
    await expect(root).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
    await page.reload();
    await expect(root).toHaveAttribute('data-theme', 'light');
  } finally { await context.close(); }
});
