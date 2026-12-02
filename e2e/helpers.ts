import { expect, type Page } from '@playwright/test';

export async function hatch(page: Page, name: string): Promise<void> {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'A mysterious egg' })).toBeVisible();
  await page.getByRole('button', { name: 'Hatch the egg' }).click();
  // Genesis eggs reveal the creature and its birth rarity before naming.
  const reveal = page.getByRole('button', { name: 'Name your creature' });
  await expect(reveal).toBeVisible({ timeout: 15000 });
  await reveal.click();
  const input = page.getByRole('textbox', { name: 'Name' });
  await expect(input).toBeVisible({ timeout: 5000 });
  await input.fill(name);
  await page.getByRole('button', { name: 'Welcome to the world' }).click();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  await dismissMoments(page);
}

export async function createLink(page: Page, message: string): Promise<string> {
  await dismissMoments(page);
  await page.getByRole('button', { name: 'Continue my journey' }).click();
  const dialog = page.getByRole('dialog', { name: 'Continue the journey' });
  await dialog.getByRole('textbox', { name: 'Nickname' }).fill('Ana');
  await dialog.getByRole('combobox', { name: 'Country' }).selectOption('DE');
  await dialog.getByRole('textbox', { name: 'Message' }).fill(message);
  await dialog.getByRole('button', { name: 'Create link' }).click();
  const output = dialog.getByTestId('share-link');
  await expect(output).toBeVisible();
  const link = await output.inputValue();
  expect(link).toContain('#life=');
  await dialog.getByRole('button', { name: 'Done' }).click();
  return link;
}

/** Genesis creatures can discover mutations or evolve at any time; close the celebration if it is showing. */
export async function dismissMoments(page: Page): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const button = page.getByRole('button', { name: 'Wonderful' });
    if (!(await button.isVisible().catch(() => false))) {
      await page.waitForTimeout(300);
      if (!(await button.isVisible().catch(() => false))) return;
    }
    await button.click();
  }
}
