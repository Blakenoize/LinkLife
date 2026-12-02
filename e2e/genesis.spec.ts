import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createLink, goTo, hatch, openMenuItem } from './helpers';

const fixture = JSON.parse(readFileSync(new URL('../tests/fixtures/legacy-v1_0.json', import.meta.url), 'utf8')) as { payloads: string[] };

test('a v1.0 link still opens and keeps its original look (renderer v1)', async ({ page }) => {
  await page.goto('./#life=' + fixture.payloads[2]);
  const arrival = page.getByRole('dialog', { name: 'A creature has arrived' });
  await expect(arrival).toBeVisible();
  await expect(arrival.locator('svg[data-renderer="1"]')).toHaveCount(1);
  await arrival.getByRole('button', { name: 'Adopt & continue the journey' }).click();
  await expect(page.locator('.creature-button svg[data-renderer="1"]')).toHaveCount(1);
});

test('an unhatched egg keeps its DNA across reloads', async ({ page }) => {
  await page.goto('./');
  const egg = page.locator('.creature-frame svg');
  await expect(egg).toBeVisible();
  const before = await egg.innerHTML();
  await page.reload();
  await expect(egg).toBeVisible();
  expect((await egg.innerHTML()).replace(/egg[a-z0-9]+-/g, '')).toBe(before.replace(/egg[a-z0-9]+-/g, ''));
});

test('Genesis creature: fingerprint, codex and link transfer between browsers', async ({ page, browser, baseURL }) => {
  await hatch(page, 'Gene');
  await expect(page.locator('.creature-button svg[data-renderer="2"]')).toHaveCount(1);
  await openMenuItem(page, 'Profile');
  const fp = page.getByTestId('profile-fingerprint');
  await expect(fp).toHaveText(/^LL·[0-9A-F]{4}·[0-9A-F]{4}·[0-9A-F]{4}$/);
  const fingerprint = await fp.textContent();

  await page.getByRole('tab', { name: 'DNA' }).click();
  await expect(page.getByTestId('fingerprint')).toHaveText(fingerprint ?? '');

  await goTo(page, 'Codex');
  await expect(page.getByText('1 of 12 discovered')).toBeVisible();
  await goTo(page, 'Home');

  const link = await createLink(page, 'Genesis says hi');
  const other = await browser.newContext();
  const recipient = await other.newPage();
  await recipient.goto(link.replace(/^https?:\/\/[^/]+\//, baseURL ?? '/'));
  await recipient.getByRole('dialog', { name: 'A creature has arrived' }).getByRole('button', { name: 'Adopt & continue the journey' }).click();
  await expect(recipient.locator('.creature-button svg[data-renderer="2"]')).toHaveCount(1);
  await openMenuItem(recipient, 'Profile');
  await expect(recipient.getByTestId('profile-fingerprint')).toHaveText(fingerprint ?? '');
  await other.close();
});
