/**
 * Captures docs/screenshot.png: serves the production build, starts a practice
 * line, plays a couple of moves, and screenshots the practice screen.
 * Usage: npm run build && node tools/screenshot.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL = 'http://localhost:4173/';

const preview = spawn('npm', ['run', 'preview'], { cwd: ROOT, stdio: 'ignore' });
try {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(URL);
      if (r.ok) break;
    } catch {
      /* server not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  let browser;
  try {
    browser = await chromium.launch();
  } catch {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await page.goto(URL);
  await page.waitForSelector('text=Italian Game');
  await page.click('text=Italian Game');
  await page.waitForTimeout(300);
  await page.locator('button:has-text("Practice")').first().click();
  await page.waitForSelector('[data-square="e2"]');
  await page.click('[data-square="e2"]');
  await page.click('[data-square="e4"]');
  await page.waitForTimeout(1200);
  await page.click('[data-square="g1"]');
  await page.click('[data-square="f3"]');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(ROOT, 'docs', 'screenshot.png') });
  await browser.close();
  console.log('screenshot saved to docs/screenshot.png');
} finally {
  preview.kill('SIGTERM');
}
