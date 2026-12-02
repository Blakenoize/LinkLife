/**
 * Visual overview of many random Genesis creatures, for reviewing quality and
 * variety. Writes docs/genesis-gallery.html and docs/screenshots/genesis-gallery.png.
 *
 *   npm run gallery
 *
 * The HTML is produced by a Vitest helper (tests/gallery/gallery.test.ts) so it
 * uses the real renderer; Playwright then screenshots it.
 */
import { chromium } from '@playwright/test';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
execSync('npx vitest run --config tests/gallery/vitest.config.ts', { cwd: root, stdio: 'inherit' });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
await page.goto(`file://${root}docs/genesis-gallery.html`);
await page.waitForTimeout(300);
await page.screenshot({ path: `${root}docs/screenshots/genesis-gallery.png`, fullPage: true });
await browser.close();
console.log('gallery written');
