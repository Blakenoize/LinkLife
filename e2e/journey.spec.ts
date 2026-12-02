import { expect, test } from '@playwright/test';
import { createLink, dismissMoments, goTo, hatch } from './helpers';

test('hatch → name → feed → play → link → fresh browser → adopt → continue', async ({ page, browser, baseURL }) => {
  await hatch(page, 'Lumi');
  await page.getByRole('button', { name: 'Feed', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await dismissMoments(page);
  await expect(page.locator('.speech')).not.toBeEmpty();

  const link = await createLink(page, 'Take good care of Lumi!');
  // The sender keeps their own timeline, with the handoff recorded.
  await goTo(page, 'Lineage');
  await page.getByRole('tab', { name: 'Journey' }).click();
  await expect(page.getByText('Passed on').first()).toBeVisible();

  // A completely separate browser context: no shared storage.
  const other = await browser.newContext();
  const recipient = await other.newPage();
  await recipient.goto(link.replace(/^https?:\/\/[^/]+\//, baseURL ?? '/'));
  const arrival = recipient.getByRole('dialog', { name: 'A creature has arrived' });
  await expect(arrival).toBeVisible();
  await expect(arrival.getByRole('heading', { name: 'Lumi' })).toBeVisible();
  await expect(arrival.getByText('Take good care of Lumi!')).toBeVisible();
  await arrival.getByRole('button', { name: 'Adopt & continue the journey' }).click();

  await expect(recipient.getByRole('heading', { name: 'Lumi', level: 1 })).toBeVisible();
  expect(new URL(recipient.url()).hash).toBe('');
  await expect(recipient.locator('.facts')).toContainText('1'); // journey count

  // The journey continues on the new device.
  await recipient.getByRole('button', { name: 'Pet', exact: true }).click();
  await goTo(recipient, 'Lineage');
  await expect(recipient.getByText('Forked from snapshot')).toBeVisible();
  await recipient.getByRole('tab', { name: 'Journey' }).click();
  await expect(recipient.getByText('Germany').first()).toBeVisible();

  // Reloading keeps the adopted creature (IndexedDB) and does not re-import.
  await recipient.reload();
  await expect(recipient.getByRole('heading', { name: 'Lumi', level: 1 })).toBeVisible();
  await expect(recipient.getByRole('dialog', { name: 'A creature has arrived' })).toHaveCount(0);
  await other.close();
});

test('opening my own link again creates a parallel timeline instead of overwriting', async ({ page }) => {
  await hatch(page, 'Echo');
  const link = await createLink(page, 'hello');
  await page.goto(link);
  const arrival = page.getByRole('dialog', { name: 'A creature has arrived' });
  await expect(arrival.getByText(/parallel timeline/)).toBeVisible();
  await arrival.getByRole('button', { name: 'Adopt & continue the journey' }).click();
  await goTo(page, 'Sanctuary');
  await expect(page.getByText('2 timelines').first()).toBeVisible();
  await expect(page.locator('.sanctuary-card')).toHaveCount(2);
});

test('invalid and manipulated links never crash or overwrite local data', async ({ page }) => {
  await hatch(page, 'Keeper');
  for (const bad of ['#life=', '#life=%%%', '#life=AgAAAAAA', '#life=' + 'A'.repeat(20000), '#life=<script>alert(1)</script>']) {
    await page.goto('./' + bad);
    const dialog = page.getByRole('dialog', { name: 'This link couldn’t be opened' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Nothing was changed. Your Sanctuary is safe.')).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to my creature' }).click();
    await expect(page.getByRole('heading', { name: 'Keeper', level: 1 })).toBeVisible();
  }
});

test('a tampered payload is rejected', async ({ page }) => {
  await hatch(page, 'Tamper');
  const link = await createLink(page, 'x');
  const i = link.indexOf('#life=') + 30;
  const tampered = link.slice(0, i) + (link[i] === 'A' ? 'B' : 'A') + link.slice(i + 1);
  await page.goto(tampered);
  await expect(page.getByRole('dialog', { name: 'This link couldn’t be opened' })).toBeVisible();
});
