import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const directory = new URL('../docs/screenshots/', import.meta.url);
await mkdir(directory, { recursive: true });
const base = process.env.ENERGY_PREVIEW_URL ?? 'http://127.0.0.1:4185/';
const browser = await chromium.launch();
try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1040 }, deviceScaleFactor: 1 });
  await desktop.goto(new URL('?lang=en', base).href, { waitUntil: 'networkidle' });
  await desktop.getByTestId('coverage').waitFor();
  await desktop.screenshot({ path: fileURLToPath(new URL('dashboard-en.png', directory)) });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 1000 }, deviceScaleFactor: 1, isMobile: true });
  await mobile.goto(new URL('?lang=tr', base).href, { waitUntil: 'networkidle' });
  await mobile.getByTestId('coverage').waitFor();
  await mobile.screenshot({ path: fileURLToPath(new URL('dashboard-tr-mobile.png', directory)) });
  await mobile.getByText('Günlük veri tablosunu aç', { exact: true }).click();
  await mobile.locator('.data-details').screenshot({ path: fileURLToPath(new URL('daily-data-tr.png', directory)) });

  const dark = await browser.newPage({ viewport: { width: 1440, height: 1040 }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await dark.goto(new URL('?lang=en', base).href, { waitUntil: 'networkidle' });
  await dark.getByTestId('coverage').waitFor();
  await dark.screenshot({ path: fileURLToPath(new URL('dashboard-en-dark.png', directory)) });

  const darkMobile = await browser.newPage({ viewport: { width: 390, height: 1000 }, deviceScaleFactor: 1, isMobile: true, colorScheme: 'dark' });
  await darkMobile.goto(new URL('?lang=tr', base).href, { waitUntil: 'networkidle' });
  await darkMobile.getByTestId('coverage').waitFor();
  await darkMobile.screenshot({ path: fileURLToPath(new URL('dashboard-tr-mobile-dark.png', directory)) });
} finally {
  await browser.close();
}
