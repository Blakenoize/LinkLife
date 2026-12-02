import { expect, test } from '@playwright/test';
import { goTo, hatch, openMenuItem } from './helpers';

test('works offline after the first load', async ({ page, context, browserName }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  if (browserName === 'webkit') {
    // Playwright's WebKit cannot reload a page while emulating offline ("internal error"),
    // so check that the service worker serves the page and its assets from the cache instead.
    const served = await page.evaluate(async () => {
      const html = await fetch('./', { cache: 'no-store' }).then((r) => r.text());
      const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1] ?? '');
      const ok = await Promise.all(assets.map((a) => fetch(a).then((r) => r.ok)));
      return { hasRoot: html.includes('id="root"'), assets: assets.length, ok: ok.every(Boolean) };
    });
    expect(served.hasRoot).toBe(true);
    expect(served.assets).toBeGreaterThan(0);
    expect(served.ok).toBe(true);
    await context.setOffline(false);
    return;
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: 'A mysterious egg' })).toBeVisible();
  await page.getByRole('button', { name: 'Hatch the egg' }).click();
  await page.getByRole('button', { name: 'Name your creature' }).click({ timeout: 15000 });
  await page.getByRole('textbox', { name: 'Name' }).fill('Nova');
  await page.getByRole('button', { name: 'Welcome to the world' }).click();
  await expect(page.getByRole('heading', { name: 'Nova', level: 1 })).toBeVisible();
  await context.setOffline(false);
});

test('layout fits the viewport without horizontal scrolling', async ({ page }) => {
  await hatch(page, 'Fit');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  for (const name of ['Feed', 'Play', 'Sleep', 'Train', 'Pet']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box).not.toBeNull();
    expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= (page.viewportSize()?.width ?? 0)).toBe(true);
  }
});

test('language can be switched to German', async ({ page }) => {
  await hatch(page, 'Wort');
  await openMenuItem(page, 'Settings');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('de');
  await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Hauptnavigation' }).getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Setze meine Reise fort' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Füttern', exact: true })).toBeVisible();
});

test('sanctuary: new egg, favourite, backup and restore into a fresh browser', async ({ page, browser }) => {
  await hatch(page, 'Saved');
  await goTo(page, 'Sanctuary');
  await page.getByRole('button', { name: 'Mark Saved as favourite' }).click();
  await page.getByRole('button', { name: 'Find a new egg' }).click();
  await expect(page.getByRole('heading', { name: 'A mysterious egg' })).toBeVisible();
  await goTo(page, 'Sanctuary');
  await expect(page.locator('.sanctuary-card')).toHaveCount(2);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Back up everything' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.linklife$/);
  const file = await download.path();

  const other = await browser.newContext();
  const fresh = await other.newPage();
  await fresh.goto('./');
  await goTo(fresh, 'Sanctuary');
  await fresh.getByRole('button', { name: 'Import' }).click();
  await fresh.locator('input[type=file]').setInputFiles(file);
  await fresh.getByRole('button', { name: 'Add missing creatures only' }).click();
  await expect(fresh.locator('.sanctuary-card')).toHaveCount(3);
  await expect(fresh.getByText('Saved', { exact: true })).toBeVisible();
  await other.close();
});

test('releasing a creature asks for confirmation', async ({ page }) => {
  await hatch(page, 'Bye');
  await goTo(page, 'Sanctuary');
  await page.getByRole('button', { name: 'Release: Bye' }).click();
  const dialog = page.getByRole('dialog', { name: 'Release Bye?' });
  await dialog.getByRole('button', { name: 'Keep' }).click();
  await expect(page.locator('.sanctuary-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Release: Bye' }).click();
  await page.getByRole('dialog', { name: 'Release Bye?' }).getByRole('button', { name: 'Release forever' }).click();
  // A new egg appears so the sanctuary is never empty.
  await expect(page.getByText('Unhatched egg')).toBeVisible();
});
