/* Perft self-test: verifies move generation against known node counts. */
const C = require('../src/chess.js');

function perft(pos, depth) {
  if (depth === 0) return 1;
  const moves = pos.generateMoves();
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(pos.applyRaw(m), depth - 1);
  return n;
}

const CASES = [
  ['startpos', C.START_FEN, [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['endgame', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['promo/pin', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['position5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 0 1', [44, 1486, 62379]],
];

let failures = 0;
for (const [name, fen, expected] of CASES) {
  expected.forEach((want, i) => {
    const got = perft(new C.Position(fen), i + 1);
    const ok = got === want;
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} depth ${i + 1}: ${got}${ok ? '' : ' (expected ' + want + ')'}`);
  });
}
console.log(failures ? `\n${failures} perft failure(s)` : '\nAll perft counts match.');
process.exit(failures ? 1 : 0);
