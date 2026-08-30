/* Exercises the trainer against the book without a DOM. */
const fs = require('fs');
const path = require('path');

globalThis.Chess = require('../src/chess.js');
globalThis.Book = require('../src/book.js');
new Function(fs.readFileSync(path.join(__dirname, '../src/trainer.js'), 'utf8'))();
const Trainer = globalThis.Trainer;
const { allLines } = require('../src/openings.js');

const lines = allLines();
let failures = 0;
const check = (name, cond, extra) => {
  if (!cond) { failures++; console.log(`FAIL ${name}${extra ? ' - ' + extra : ''}`); }
  else console.log(`ok   ${name}`);
};

/* 1. A perfect run through every single variation, from both sides. */
let drilled = 0;
for (const line of lines) {
  for (const color of ['w', 'b']) {
    const t = new Trainer({ opponentStyle: 'main' }).load([line], color);
    let guard = 0;
    while (t.status !== 'complete' && guard++ < 80) {
      if (!t.isPlayerTurn()) { t.playOpponent(); continue; }
      const expected = t.expected();
      if (!expected.length) break;
      const candidate = t.position.moveFromSan(expected[0].san);
      const res = t.attempt(candidate);
      if (!res.ok) {
        failures++;
        console.log(`FAIL ${line.openingName}/${line.name} as ${color}: book move ${expected[0].san} rejected`);
        break;
      }
    }
    if (t.status !== 'complete') {
      failures++;
      console.log(`FAIL ${line.openingName}/${line.name} as ${color}: never completed (status ${t.status})`);
    } else if (t.history.map(h => h.san).join(' ') !== line.moves.join(' ')) {
      failures++;
      console.log(`FAIL ${line.openingName}/${line.name} as ${color}: replay diverged`);
    }
    drilled++;
  }
}
check(`every variation drills to completion from both sides (${drilled} drills)`, failures === 0);

/* 2. A wrong move is rejected and does not change the position. */
{
  const najdorf = lines.find(l => l.name.startsWith('Najdorf'));
  const t = new Trainer().load([najdorf], 'b');
  t.playOpponent();                       // 1.e4
  const before = t.position.fen();
  const res = t.attempt(t.position.moveFromSan('e5'));
  check('wrong move rejected', res.ok === false && res.expected.includes('c5'));
  check('wrong move leaves position untouched', t.position.fen() === before);
  check('status is wrong', t.status === 'wrong');
  const good = t.attempt(t.position.moveFromSan('c5'));
  check('correct move accepted after a miss', good.ok === true);
}

/* 3. Hints escalate and finish with the move itself. */
{
  const t = new Trainer().load([lines.find(l => l.openingId === 'italian')], 'w');
  const h1 = t.hint(), h2 = t.hint(), h3 = t.hint(), h4 = t.hint();
  check('hint level 1 names a piece', /pawn/.test(h1.text), h1.text);
  check('hint level 2 names a square', /e2/.test(h2.text), h2.text);
  check('hint level 3 gives the move', h3.text === 'Play e4.', h3.text);
  check('hint caps at level 3', h4.level === 3);
}

/* 4. Take-back returns the move to the player. */
{
  const t = new Trainer().load([lines.find(l => l.name === 'Berlin Defence')], 'w');
  t.attempt(t.position.moveFromSan('e4'));
  t.playOpponent();                       // 1...e5
  t.attempt(t.position.moveFromSan('Nf3'));
  t.playOpponent();                       // 2...Nc6
  const plies = t.history.length;
  t.takeBack();
  check('take-back rewinds to a player turn', t.isPlayerTurn(), `turn=${t.position.turn}`);
  check('take-back removed moves', t.history.length < plies, `${plies} -> ${t.history.length}`);
}

/* 5. Whole-opening drills accept any book branch and pick varied replies. */
{
  const sicilians = lines.filter(l => l.openingId === 'sicilian');
  const t = new Trainer({ opponentStyle: 'random' }).load(sicilians, 'b');
  t.playOpponent();                       // 1.e4
  check('all Sicilian branches share 1...c5', t.expected().map(c => c.san).join() === 'c5');
  t.attempt(t.position.moveFromSan('c5'));
  t.playOpponent();
  const replies = new Set();
  for (let i = 0; i < 60; i++) {
    const fresh = new Trainer({ opponentStyle: 'random' }).load(sicilians, 'b');
    fresh.playOpponent();
    fresh.attempt(fresh.position.moveFromSan('c5'));
    fresh.playOpponent();
    replies.add(fresh.history[fresh.history.length - 1].san);
  }
  check('random opponent varies its replies', replies.size > 1, [...replies].join(' '));
}

/* 6. Transposition: the Pirc move order reaches the Philidor Lion node. */
{
  const philidor = lines.filter(l => l.openingId === 'philidor');
  const t = new Trainer().load(philidor, 'b');
  const seq = ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'e5'];
  let ok = true;
  for (const san of seq) {
    if (t.isPlayerTurn()) { if (!t.attempt(t.position.moveFromSan(san)).ok) ok = false; }
    else t.playOpponent();
  }
  check('book follows a transposed move order', ok);
}

console.log(failures ? `\n${failures} failure(s)` : '\nAll trainer tests passed.');
process.exit(failures ? 1 : 0);
