import { expect, test } from '@playwright/test';
import { dismissMoments, goTo, hatch, openMenuItem } from './helpers';

test('overlay: top bar, bottom navigation, profile, lineage and share screen', async ({ page }) => {
  await hatch(page, 'Halo');
  const top = page.locator('.topbar');
  await expect(top.locator('.topbar-name')).toHaveText('Halo');
  await expect(top.locator('.rarity-badge')).toBeVisible();

  // Status panel and action dock.
  for (const label of ['Health', 'Hunger', 'Happiness', 'Energy']) {
    await expect(page.locator('.status-panel').getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole('group', { name: /actions/i })).toBeVisible();

  // The top-bar creature opens the profile.
  await top.locator('.topbar-creature').click();
  await expect(page.getByRole('heading', { name: 'Halo', level: 1 })).toBeVisible();
  await expect(page.getByTestId('profile-fingerprint')).toHaveText(/^LL·/);

  await goTo(page, 'Lineage');
  await expect(page.getByRole('heading', { name: 'Lineage', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Lineage' })).toHaveAttribute('aria-current', 'page');

  await goTo(page, 'Share');
  await expect(page.locator('.ccard .ccard-name')).toHaveText('Halo');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save creature card' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  await page.getByRole('button', { name: 'Create link' }).click();
  await expect(page.getByTestId('share-link')).toHaveValue(/#life=/);
  await expect(page.locator('.qr-panel svg')).toBeVisible();

  await openMenuItem(page, 'Achievements');
  await expect(page.getByRole('heading', { name: 'Achievements' })).toBeVisible();
  await dismissMoments(page);
});

test('overlay: fixed bars never cover the content and nothing scrolls sideways', async ({ page }) => {
  await hatch(page, 'Edge');
  for (const view of ['Sanctuary', 'Codex', 'Lineage', 'Share', 'Home'] as const) {
    await goTo(page, view);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
  const header = await page.locator('.topbar').boundingBox();
  const heading = await page.getByRole('heading', { name: 'Edge', level: 1 }).boundingBox();
  expect(header && heading && heading.y >= header.y + header.height).toBe(true);
});
