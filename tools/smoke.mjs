#!/usr/bin/env node
/**
 * End-to-end smoke test for the Opening Trainer app.
 *
 * Builds the app, serves the production build with `vite preview`, then
 * drives it with a headless Chromium instance (via the `playwright` package)
 * through the library, practice, and repertoire-builder flows. Prints one
 * ok/FAIL line per scenario and exits non-zero if anything fails.
 *
 * No test framework — plain Node ESM + assertions.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { Chess } from 'chess.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const HOST = 'localhost';
const PORT = 4173;
const BASE_URL = `http://${HOST}:${PORT}/`;

const FALLBACK_CHROMIUM = '/opt/pw-browsers/chromium';

// Verbatim from src/data/presets.ts: PRESET_LINES['preset-italian'][0]
// ("Giuoco Piano, Main Line", eco C54). Re-checked against the source file
// by hand before hardcoding here.
const ITALIAN_MAIN_LINE = [
  'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4',
  'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5', 'exd5', 'Nxd5',
];

const results = [];
const findings = [];
let overallPassed = true;

function record(name, ok, detail) {
  const line = `${ok ? 'ok' : 'FAIL'} - ${name}${detail ? `: ${detail}` : ''}`;
  console.log(line);
  results.push(line);
  if (!ok) overallPassed = false;
}

function finding(summary, detail) {
  findings.push({ summary, detail });
}

/** Run a scenario function, catching any throw and recording it as a FAIL. */
async function scenario(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail);
  } catch (err) {
    record(name, false, err && err.message ? err.message : String(err));
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

/** Replay a SAN line with chess.js, returning verbose {san, from, to} per ply. */
function coordsForLine(sanList) {
  const chess = new Chess();
  return sanList.map((san) => {
    const m = chess.move(san);
    if (!m) throw new Error(`smoke script bug: illegal SAN "${san}" in hardcoded line`);
    return { san, from: m.from, to: m.to };
  });
}

async function waitForHttpOk(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastErr;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`preview server never became ready at ${url}: ${lastErr}`);
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    console.error(`chromium.launch() failed (${err.message}); retrying with explicit executablePath`);
    if (!existsSync(FALLBACK_CHROMIUM)) {
      throw new Error(`fallback chromium binary not found at ${FALLBACK_CHROMIUM}`);
    }
    return chromium.launch({ headless: true, executablePath: FALLBACK_CHROMIUM });
  }
}

/** Register page-scoped DOM helpers that survive reloads (re-injected by Playwright on every navigation). */
async function installPageHelpers(page) {
  await page.addInitScript(() => {
    window.__smoke = {
      // Number of committed (non-header) move pills inside the "Moves" panel.
      moveCount: () => {
        const divs = Array.from(document.querySelectorAll('div.glass'));
        const movesDiv = divs.find((d) => {
          const span = d.querySelector(':scope > div > span');
          return span && span.textContent.trim() === 'Moves';
        });
        if (!movesDiv) return -1;
        return movesDiv.querySelectorAll('button:not([aria-expanded])').length;
      },
      // data-piece value ("wP", "bN", ...) at a square, or null if empty/absent.
      pieceAt: (square) => {
        const el = document.querySelector(`[data-square="${square}"] [data-piece]`);
        return el ? el.getAttribute('data-piece') : null;
      },
    };
  });
}

async function clickSquare(page, square) {
  const locator = page.locator(`[data-square="${square}"]`);
  await locator.waitFor({ state: 'visible', timeout: 5000 });
  await locator.click();
}

async function waitForMoveCount(page, n, timeoutMs = 4000) {
  await page.waitForFunction(
    (expected) => window.__smoke && window.__smoke.moveCount() === expected,
    n,
    { timeout: timeoutMs }
  );
}

async function waitForBodyTextMatch(page, pattern, timeoutMs = 4000) {
  await page.waitForFunction(
    ([source, flags]) => new RegExp(source, flags).test(document.body.innerText),
    [pattern.source, pattern.flags],
    { timeout: timeoutMs }
  );
}

/** Locate a preset/custom opening card (div.glass) by its h3 name, exact match. */
function cardByName(page, name) {
  return page.locator('div.glass').filter({ has: page.locator('h3', { hasText: new RegExp(`^${escapeRe(name)}$`) }) });
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function main() {
  // ---- prerequisite: production build (contract says this should already pass) ----
  console.log('Running npm run build...');
  const build = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (build.status !== 0) {
    console.error('FAIL - npm run build did not succeed; aborting smoke test');
    process.exit(1);
  }

  // ---- start `vite preview` and wait for it to respond ----
  console.log(`Starting npm run preview on port ${PORT}...`);
  const preview = spawn('npm', ['run', 'preview'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });
  let previewOutput = '';
  preview.stdout.on('data', (d) => { previewOutput += d.toString(); });
  preview.stderr.on('data', (d) => { previewOutput += d.toString(); });
  preview.on('error', (err) => {
    console.error('preview process error:', err);
  });

  let browser;
  const consoleErrors = [];

  try {
    await waitForHttpOk(BASE_URL, 20000);

    browser = await launchBrowser();
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (/AudioContext/i.test(text)) return;
      if (/favicon/i.test(text)) return;
      consoleErrors.push(`[console] ${text}`);
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(`[pageerror] ${err && err.stack ? err.stack : String(err)}`);
    });

    await installPageHelpers(page);

    // ---------------------------------------------------------------
    // 1. Load -> header + library render; 6 preset opening cards.
    // ---------------------------------------------------------------
    await scenario('1. load -> header + 6 preset opening cards', async () => {
      await page.goto(BASE_URL, { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.innerText.includes('Opening Trainer'), null, { timeout: 10000 });
      // Scope to the "Preset openings" section specifically — the empty-state
      // "Build your own repertoire" card below also uses an <h3>.
      const presetHeadingCount = () => {
        const heading = Array.from(document.querySelectorAll('h2')).find((h) => h.textContent.trim() === 'Preset openings');
        const section = heading ? heading.closest('section') : null;
        return section ? section.querySelectorAll('h3').length : 0;
      };
      await page.waitForFunction(presetHeadingCount, null, { timeout: 10000 });
      const count = await page.evaluate(presetHeadingCount);
      assert(count === 6, `expected exactly 6 preset opening cards, got ${count}`);
      return '6 preset cards rendered';
    });

    // ---------------------------------------------------------------
    // 2. Expand Italian Game card, start Giuoco Piano Main Line -> board appears.
    // ---------------------------------------------------------------
    await scenario('2. expand Italian Game, start Giuoco Piano Main Line -> board appears', async () => {
      const card = cardByName(page, 'Italian Game');
      await card.waitFor({ state: 'visible', timeout: 5000 });
      await card.locator('button[aria-expanded]').click();
      await card.locator('button[aria-expanded="true"]').waitFor({ timeout: 3000 });

      const variationName = 'Giuoco Piano, Main Line';
      const nameSpan = card.locator(`span:text-is("${variationName}")`);
      await nameSpan.waitFor({ timeout: 3000 });
      const row = nameSpan.locator('xpath=ancestor::div[contains(@class,"rounded-xl")][1]');
      await row.getByRole('button', { name: /practice/i }).click();

      await page.waitForFunction(() => document.body.innerText.includes('Giuoco Piano, Main Line'), null, { timeout: 5000 });
      await page.locator('[data-square="e2"]').waitFor({ state: 'visible', timeout: 5000 });
      return 'practice screen loaded with board';
    });

    // ---------------------------------------------------------------
    // 3. Click-to-move e2 -> e4; move list shows e4; opponent answers e5.
    // ---------------------------------------------------------------
    await scenario('3. play e4 by click-to-move; opponent auto-replies e5', async () => {
      await clickSquare(page, 'e2');
      await clickSquare(page, 'e4');
      // Wait for ply count AND piece placement together (same predicate) so
      // there's no gap between two separate evaluate() round-trips in which
      // a still-settling render could be observed.
      await page.waitForFunction(
        () => window.__smoke && window.__smoke.moveCount() === 1 && window.__smoke.pieceAt('e4') === 'wP',
        null,
        { timeout: 3000 }
      );

      await page.waitForFunction(
        () => window.__smoke && window.__smoke.moveCount() === 2 && window.__smoke.pieceAt('e5') === 'bP',
        null,
        { timeout: 2500 }
      );
      return 'e4 played, opponent answered e5';
    });

    // ---------------------------------------------------------------
    // 4. Wrong-but-legal move a2-a3 -> flash/reset; move list unchanged.
    // ---------------------------------------------------------------
    await scenario('4. wrong-but-legal move a2-a3 flashes and resets', async () => {
      await clickSquare(page, 'a2');
      await clickSquare(page, 'a3');
      // Give the app's ~600ms wrong-move reset timer time to fire.
      await page.waitForTimeout(1000);
      const a3 = await page.evaluate(() => window.__smoke.pieceAt('a3'));
      assert(a3 === null, `expected a3 to be empty again after the wrong-move reset, found piece "${a3}"`);
      const a2 = await page.evaluate(() => window.__smoke.pieceAt('a2'));
      assert(a2 === 'wP', `expected the a2 pawn to be back in place after reset, found "${a2}"`);
      const moveCount = await page.evaluate(() => window.__smoke.moveCount());
      assert(moveCount === 2, `expected move list to stay at 2 plies (e4, e5) after the wrong move, got ${moveCount}`);
      return 'position reset, move list unchanged at 2 plies';
    });

    // ---------------------------------------------------------------
    // 5. Hint twice -> expected SAN 'Nf3' becomes visible.
    // ---------------------------------------------------------------
    await scenario('5. hint twice reveals expected move Nf3', async () => {
      const hintButton = page.getByRole('button', { name: /^(hint|reveal move)$/i });
      await hintButton.click();
      await page.waitForFunction(() => document.body.innerText.includes('Reveal move'), null, { timeout: 2000 });
      await hintButton.click();
      await waitForBodyTextMatch(page, /\bNf3\b/, 3000);
      return '"Nf3" revealed in the panel';
    });

    // ---------------------------------------------------------------
    // 6. Complete the whole line by playing every remaining white move.
    // ---------------------------------------------------------------
    await scenario('6. complete the whole Italian main line', async () => {
      const coords = coordsForLine(ITALIAN_MAIN_LINE);
      // Sanity-check our hardcoded line still matches what's committed so far
      // (e4, e5 already played) before driving the rest of it.
      assert(coords[0].san === 'e4' && coords[1].san === 'e5', 'hardcoded line does not start e4 e5 as expected');

      for (let i = 2; i < coords.length; i += 2) {
        const { san, from, to } = coords[i];
        await clickSquare(page, from);
        await clickSquare(page, to);
        // After this white move, black's automatic reply (or, on the final
        // ply, the completion) should land within ~1s.
        await waitForMoveCount(page, i + 2, 3000).catch((err) => {
          throw new Error(`after playing ${san} (${from}-${to}), expected move count ${i + 2}: ${err.message}`);
        });
      }

      await waitForBodyTextMatch(page, /complete/i, 4000);
      return 'full 18-ply line completed';
    });

    // ---------------------------------------------------------------
    // 7. Reload -> variation shows completed in the library (persistence).
    // ---------------------------------------------------------------
    await scenario('7. reload -> variation shows as completed (persistence)', async () => {
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => document.body.innerText.includes('Opening Trainer'), null, { timeout: 10000 });

      const card = cardByName(page, 'Italian Game');
      await card.waitFor({ state: 'visible', timeout: 5000 });
      await card.locator('button[aria-expanded]').click();
      await card.locator('button[aria-expanded="true"]').waitFor({ timeout: 3000 });

      const nameSpan = card.locator('span:text-is("Giuoco Piano, Main Line")');
      await nameSpan.waitFor({ timeout: 3000 });
      const row = nameSpan.locator('xpath=ancestor::div[contains(@class,"rounded-xl")][1]');
      const rowText = await row.innerText();
      assert(/1 completion/.test(rowText), `expected the row to show "1 completion" after reload, got: ${rowText}`);
      return 'variation persisted as completed across reload';
    });

    // ---------------------------------------------------------------
    // 8. Builder: create, play moves, annotate, save, reload, practice, complete.
    // ---------------------------------------------------------------
    await scenario('8. builder: create/play/annotate/save/reload/practice/complete', async () => {
      await page.getByRole('button', { name: 'Create New Line' }).first().click();

      const dialog = page.getByRole('dialog', { name: /create new line/i });
      await dialog.waitFor({ state: 'visible', timeout: 3000 });
      await dialog.locator('#new-opening-name').fill('Smoke Test Line');
      // Keep White (default) — just confirm creation.
      await dialog.getByRole('button', { name: 'Create' }).click();
      await dialog.waitFor({ state: 'hidden', timeout: 3000 });

      // Play e4, e5, Nf3 on the builder board.
      await clickSquare(page, 'e2');
      await clickSquare(page, 'e4');
      await clickSquare(page, 'e7');
      await clickSquare(page, 'e5');
      await clickSquare(page, 'g1');
      await clickSquare(page, 'f3');

      const annotation = page.locator('#builder-annotation');
      await annotation.waitFor({ state: 'visible', timeout: 3000 });
      await annotation.fill('Smoke test annotation for Nf3');

      const saveButton = page.getByRole('button', { name: /^save$/i });
      await saveButton.click();
      await page.waitForFunction(() => document.body.innerText.includes('Saved'), null, { timeout: 3000 });

      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => document.body.innerText.includes('My repertoires'), null, { timeout: 10000 });

      const newCard = cardByName(page, 'Smoke Test Line');
      await newCard.waitFor({ state: 'visible', timeout: 5000 });

      await newCard.getByRole('button', { name: /^practice$/i }).first().click();
      await page.waitForFunction(() => document.body.innerText.includes('Smoke Test Line'), null, { timeout: 5000 });
      await page.locator('[data-square="e2"]').waitFor({ state: 'visible', timeout: 5000 });

      await clickSquare(page, 'e2');
      await clickSquare(page, 'e4');
      await waitForMoveCount(page, 2, 3000); // opponent auto-replies e5

      await clickSquare(page, 'g1');
      await clickSquare(page, 'f3');
      await waitForBodyTextMatch(page, /complete/i, 4000);
      return 'custom repertoire built, saved, persisted, and drilled to completion';
    });

    // ---------------------------------------------------------------
    // 8b. Builder text import: add whole lines by typing/pasting SAN.
    // ---------------------------------------------------------------
    await scenario('8b. builder: add lines by text (valid + illegal)', async () => {
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => document.body.innerText.includes('My repertoires'), null, { timeout: 10000 });
      const card = cardByName(page, 'Smoke Test Line');
      await card.waitFor({ state: 'visible', timeout: 5000 });
      await card.getByRole('button', { name: /^edit$/i }).first().click();

      const importBox = page.locator('#builder-import');
      await importBox.waitFor({ state: 'visible', timeout: 5000 });
      await importBox.fill('1. d4 d5 2. c4 e6 {QGD}\n1.d4 Nf6 2.c4 g6');
      await page.getByRole('button', { name: /add lines/i }).click();
      await page.waitForFunction(() => document.body.innerText.includes('Added 2 lines'), null, { timeout: 3000 });
      const bodyText = await page.locator('body').innerText();
      if (!bodyText.includes('3 variations')) throw new Error('expected 3 variations after text import');

      // An illegal continuation is rejected with a per-line error.
      await importBox.fill('1. e4 e4');
      await page.getByRole('button', { name: /add lines/i }).click();
      await page.waitForFunction(() => /not a legal move/.test(document.body.innerText), null, { timeout: 3000 });
      const afterIllegal = await page.locator('body').innerText();
      if (!afterIllegal.includes('3 variations')) throw new Error('illegal line must not add a variation');

      await page.getByRole('button', { name: /^save$/i }).click();
      await page.waitForFunction(() => document.body.innerText.includes('Saved'), null, { timeout: 3000 });
      return 'text import added 2 variations, rejected the illegal line, saved';
    });

    // ---------------------------------------------------------------
    // 9. Mobile viewport: board renders and fits; controls reachable.
    // ---------------------------------------------------------------
    await scenario('9. mobile viewport (390x844): board fits, controls reachable', async () => {
      const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const mobilePage = await mobileContext.newPage();
      mobilePage.on('console', (msg) => {
        if (msg.type() !== 'error') return;
        const text = msg.text();
        if (/AudioContext/i.test(text) || /favicon/i.test(text)) return;
        consoleErrors.push(`[console:mobile] ${text}`);
      });
      mobilePage.on('pageerror', (err) => {
        consoleErrors.push(`[pageerror:mobile] ${err && err.stack ? err.stack : String(err)}`);
      });
      await installPageHelpers(mobilePage);

      try {
        await mobilePage.goto(BASE_URL, { waitUntil: 'load' });
        await mobilePage.waitForFunction(() => document.body.innerText.includes('Opening Trainer'), null, { timeout: 10000 });

        const card = cardByName(mobilePage, 'Italian Game');
        await card.waitFor({ state: 'visible', timeout: 5000 });
        await card.getByRole('button', { name: /^practice$/i }).first().click();
        await mobilePage.locator('[data-square="e2"]').waitFor({ state: 'visible', timeout: 5000 });

        const boardBox = await mobilePage.locator('[data-square="e2"]').first()
          .locator('xpath=ancestor::div[contains(@class,"aspect-square")][1]')
          .boundingBox();
        assert(boardBox, 'could not measure the board container bounding box');
        assert(boardBox.width <= 390, `expected board width <= 390px on a 390px viewport, got ${boardBox.width}`);

        const hintButton = mobilePage.getByRole('button', { name: /^(hint|reveal move|hint used)$/i });
        await hintButton.waitFor({ state: 'visible', timeout: 3000 });
        const hintBox = await hintButton.boundingBox();
        assert(hintBox, 'hint/practice control not found on mobile viewport');
        assert(hintBox.x >= 0 && hintBox.x + hintBox.width <= 390, 'hint control is not within the 390px mobile viewport');

        return `board width ${Math.round(boardBox.width)}px, controls reachable`;
      } finally {
        await mobilePage.close();
        await mobileContext.close();
      }
    });

    // ---------------------------------------------------------------
    // Console/page error check (collected across the whole run).
    // ---------------------------------------------------------------
    const uniqueErrors = [...new Set(consoleErrors)];
    if (uniqueErrors.length > 0) {
      record('no unexpected console/page errors during the run', false, uniqueErrors.slice(0, 5).join(' | '));
      finding(
        'Browser reported console/page errors during the smoke run',
        uniqueErrors.join('\n')
      );
    } else {
      record('no unexpected console/page errors during the run', true);
    }
  } finally {
    if (browser) await browser.close();
    preview.kill();
    // Give the child a moment, then force-kill if it's still lingering.
    await new Promise((r) => setTimeout(r, 300));
    try { preview.kill('SIGKILL'); } catch { /* already dead */ }
  }

  console.log('\n--- summary ---');
  for (const line of results) console.log(line);
  console.log(overallPassed ? '\nALL SCENARIOS PASSED' : '\nSOME SCENARIOS FAILED');

  if (!overallPassed && findings.length === 0) {
    // Surface at least the failing result lines if no explicit finding was recorded.
  }

  process.exitCode = overallPassed ? 0 : 1;
}

main().catch((err) => {
  console.error('smoke.mjs crashed:', err);
  process.exitCode = 1;
});
