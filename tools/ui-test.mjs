/* Drives the real page in Chromium: renders, drills a line, checks Explore. */
import path from 'node:path';
import { execSync } from 'node:child_process';

// Playwright may only be installed globally; fall back to the global root.
async function loadChromium() {
  try {
    return (await import('playwright')).chromium;
  } catch {
    const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return (await import(path.join(root, 'playwright', 'index.mjs'))).chromium;
  }
}
const chromium = await loadChromium();

const url = 'file://' + path.resolve('index.html');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });

const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

await page.goto(url);
await page.waitForSelector('.opening');

const say = (name, ok, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' - ' + extra : ''}`);
  if (!ok) errors.push(name);
};

say('32 pieces rendered', await page.locator('.piece').count() === 32);
say('repertoire listed', (await page.locator('.opening').count()) === 25);
say('counts shown', /25 openings · 77 lines/.test(await page.textContent('#repertoireCount')),
    await page.textContent('#repertoireCount'));

/* --- pick a Black opening: the board should flip and White should move --- */
await page.click('.opening__head:has-text("Sicilian Defence")');
await page.waitForTimeout(700);
say('board flipped for Black', await page.getAttribute('#board', 'data-orientation') === 'b');
say('opponent opened 1.e4', (await page.textContent('#moveList')).includes('e4'));
say('side switch shows Black', await page.locator('#sideBlack.is-active').count() === 1);

/* --- a wrong reply is rejected and rewound --- */
async function clickSquare(name) {
  const box = await page.locator('#board').boundingBox();
  const files = 'abcdefgh';
  let c = files.indexOf(name[0]);
  let r = 8 - Number(name[1]);
  if (await page.getAttribute('#board', 'data-orientation') === 'b') { c = 7 - c; r = 7 - r; }
  await page.mouse.click(box.x + (c + 0.5) * box.width / 8, box.y + (r + 0.5) * box.height / 8);
}

await clickSquare('e7'); await clickSquare('e5');
await page.waitForTimeout(250);
say('wrong move flagged', await page.getAttribute('#status', 'data-state') === 'wrong');
await page.waitForTimeout(700);
const movesAfterWrong = await page.textContent('#moveList');
say('wrong move rewound', !movesAfterWrong.includes('e5'), movesAfterWrong);

/* --- the book move is accepted --- */
await clickSquare('c7'); await clickSquare('c5');
await page.waitForTimeout(800);
say('book move accepted', (await page.textContent('#moveList')).includes('c5'));

/* --- hints escalate --- */
await page.keyboard.press('h');
say('hint shown', await page.getAttribute('#status', 'data-state') === 'hint',
    await page.textContent('#statusDetail'));
await page.keyboard.press('h');
await page.keyboard.press('h');
say('hint marks a square', await page.locator('.marker--hint').count() > 0);

await page.screenshot({ path: 'tools/shot-train-dark.png' });

/* --- drag and drop works: restart as White in the Italian --- */
await page.click('.opening__head:has-text("Italian Game")');
await page.waitForTimeout(400);
const box = await page.locator('#board').boundingBox();
const sqXY = (name) => {
  const c = 'abcdefgh'.indexOf(name[0]), r = 8 - Number(name[1]);
  return [box.x + (c + 0.5) * box.width / 8, box.y + (r + 0.5) * box.height / 8];
};
await page.mouse.move(...sqXY('e2'));
await page.mouse.down();
await page.mouse.move(...sqXY('e4'), { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(700);
say('drag-and-drop played e4', (await page.textContent('#moveList')).includes('e4'));

/* --- complete a whole line using hints, then check the completion state --- */
async function playedSans() {
  return page.$$eval('.move-list__move', els =>
    els.map(e => e.textContent.trim()).filter(Boolean));
}

let completed = false;
for (let i = 0; i < 40 && !completed; i++) {
  if (await page.getAttribute('#status', 'data-state') === 'complete') { completed = true; break; }
  await page.keyboard.press('h');
  await page.keyboard.press('h');
  await page.keyboard.press('h');
  const detail = await page.textContent('#statusDetail');
  const san = (detail.match(/^Play (.+)\.$/) || [])[1];
  if (!san) { await page.waitForTimeout(300); continue; }

  // Ask the page's own engine which squares that SAN corresponds to.
  const squares = await page.evaluate(([sans, san]) => {
    let pos = new Chess.Position();
    for (const s of sans) {
      const c = pos.moveFromSan(s);
      if (!c) return null;
      pos = pos.applyRaw(c.move);
    }
    const found = pos.moveFromSan(san);
    return found ? [Chess.algebraic(found.move.from), Chess.algebraic(found.move.to)] : null;
  }, [await playedSans(), san]);

  if (!squares) break;
  await clickSquare(squares[0]);
  await clickSquare(squares[1]);
  await page.waitForTimeout(650);
}
say('a full line can be completed', completed || await page.getAttribute('#status', 'data-state') === 'complete');
say('completion is recorded in the sidebar', await page.locator('.variation__done').count() > 0);
say('stats updated', (await page.textContent('#statLines')) !== '0');

/* --- Explore mode --- */
await page.click('#modeExplore');
await page.waitForTimeout(300);
say('explore shows the book panel', await page.locator('#bookPanel').isVisible());
const first = await page.textContent('.book-list__san');
say('explore lists 1.e4 first', first.trim() === 'e4', first);
await page.click('.book-list__san');
await page.waitForTimeout(300);
say('clicking a book move plays it', (await page.textContent('#moveList')).includes('e4'));
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(200);
say('arrow key steps back', await page.locator('.move-list__move.is-current').count() === 0);

await page.screenshot({ path: 'tools/shot-explore.png' });

/* --- light theme --- */
await page.click('#modeTrain');
await page.click('#themeBtn');
await page.waitForTimeout(250);
say('light theme applied', await page.getAttribute('html', 'data-theme') === 'light');
await page.screenshot({ path: 'tools/shot-train-light.png' });

/* --- narrow viewport --- */
await page.setViewportSize({ width: 430, height: 860 });
await page.waitForTimeout(300);
const overflow = await page.evaluate(() =>
  document.documentElement.scrollWidth - document.documentElement.clientWidth);
say('no horizontal overflow on mobile', overflow <= 1, 'overflow=' + overflow);
await page.screenshot({ path: 'tools/shot-mobile.png', fullPage: false });

/* --- promotion picker and en passant on a scratch board --- */
async function scratch(fen) {
  await page.evaluate((fen) => {
    document.getElementById('scratch')?.remove();
    const host = document.createElement('div');
    host.id = 'scratch';
    host.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:9999';
    document.body.appendChild(host);
    window.__played = null;
    window.__scratch = new ChessBoard(host, {
      onMove: (c) => {
        window.__played = c.san;
        window.__scratch.render(window.__scratch.position.applyRaw(c.move), c.move);
      }
    });
    window.__scratch.render(new Chess.Position(fen), null, { animate: false });
  }, fen);
  const box = await page.locator('#scratch').boundingBox();
  return async (name) => {
    const c = 'abcdefgh'.indexOf(name[0]), r = 8 - Number(name[1]);
    await page.mouse.click(box.x + (c + 0.5) * box.width / 8, box.y + (r + 0.5) * box.height / 8);
  };
}

let click = await scratch('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
await click('a7');
await click('a8');
await page.waitForTimeout(150);
say('promotion picker opens', await page.locator('.promotion__option').count() === 4);
await page.locator('.promotion__option').nth(1).click();
await page.waitForTimeout(150);
say('promotion returns the chosen piece', await page.evaluate(() => window.__played) === 'a8=R+',
    await page.evaluate(() => window.__played));
await page.waitForTimeout(300);
say('promoted piece is drawn as a rook', await page.evaluate(() =>
  window.__scratch.pieces.get(Chess.fromAlgebraic('a8'))?.dataset.piece === 'R'));

click = await scratch('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
await click('e5');
await click('d6');
await page.waitForTimeout(150);
say('en passant is offered', await page.evaluate(() => window.__played) === 'exd6',
    await page.evaluate(() => window.__played));
await page.waitForTimeout(300);
say('en passant clears the captured pawn', await page.evaluate(() => {
  const b = window.__scratch;
  return b.pieces.size === 3 && b.position.get('d5') === null && b.position.get('d6') === 'P';
}));

/* Castling should move the rook with the king. */
click = await scratch('4k3/8/8/8/8/8/8/4K2R w K - 0 1');
await click('e1');
await click('g1');
await page.waitForTimeout(250);
say('castling is offered', await page.evaluate(() => window.__played) === 'O-O',
    await page.evaluate(() => window.__played));
say('castling moves the rook too', await page.evaluate(() => {
  const b = window.__scratch;
  return b.position.get('g1') === 'K' && b.position.get('f1') === 'R' &&
         b.pieces.get(Chess.fromAlgebraic('f1'))?.dataset.piece === 'R';
}));

await page.evaluate(() => document.getElementById('scratch')?.remove());

await browser.close();

if (errors.length) { console.log('\nFAILURES:\n' + errors.join('\n')); process.exit(1); }
console.log('\nAll UI checks passed.');
