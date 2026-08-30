/* Replays every book line through the engine and reports illegal moves,
 * non-canonical SAN, and duplicate variation names. */
const C = require('../src/chess.js');
const { OPENINGS, allLines } = require('../src/openings.js');

let errors = 0;
let plies = 0;
const seen = new Map();

for (const line of allLines()) {
  const label = `${line.openingName} / ${line.name}`;

  if (seen.has(label)) {
    console.log(`FAIL duplicate variation name: ${label}`);
    errors++;
  }
  seen.set(label, true);

  if (line.moves.length % 2 !== 0) {
    console.log(`warn ${label}: ends after a White move (${line.moves.length} plies)`);
  }

  let pos = new C.Position();
  let ok = true;
  for (let i = 0; i < line.moves.length; i++) {
    const found = pos.moveFromSan(line.moves[i]);
    if (!found) {
      console.log(`FAIL ${label}: illegal move "${line.moves[i]}" at ply ${i + 1}`);
      console.log(`     position: ${pos.fen()}`);
      errors++;
      ok = false;
      break;
    }
    // The book should store exactly the SAN the engine generates, so that
    // disambiguation and check marks stay canonical.
    if (found.san !== line.moves[i]) {
      console.log(`FAIL ${label}: "${line.moves[i]}" at ply ${i + 1} should be written "${found.san}"`);
      errors++;
    }
    pos = pos.applyRaw(found.move);
    plies++;
  }
  if (ok && pos.outcome().over) {
    console.log(`warn ${label}: line ends in a finished game (${pos.outcome().reason})`);
  }
}

const lines = allLines().length;
console.log(`\n${OPENINGS.length} openings, ${lines} variations, ${plies} plies verified.`);
console.log(errors ? `${errors} error(s).` : 'No errors.');
process.exit(errors ? 1 : 0);
