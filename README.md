# Opening Trainer

A chess opening trainer that runs entirely in the browser. Pick a variation,
and the trainer plays the other side from its book while you have to find the
repertoire move. No build step, no dependencies, no server — open
`index.html` and it works.

![Train mode](docs/screenshot.png)

## Running it

```
open index.html          # or: npm start  →  http://localhost:8080
```

## What it does

**Train** — Choose a whole opening or a single variation, and which colour to
play it as. The book replies for the other side; you play your moves by
dragging a piece or clicking from-square then to-square. A move that isn't in
the line is shown on the board for a moment, then taken back so you can try
again. `H` gives progressively stronger hints — the piece, then its square,
then the move itself.

Picking a whole opening mixes the book's replies so you meet a different
variation each run; picking one variation drills that line exactly. Either
choice can be flipped to the other colour.

**Explore** — A free board. Play anything legal and the panel lists every
repertoire line that reaches the position, with the book continuations and how
many lines run through each. Step back and forth through the moves with the
arrow keys.

Accuracy, streak and completed lines persist in `localStorage`.

### Shortcuts

| Key | Action |
| --- | --- |
| `H` | Hint (press again for more) |
| `N` | Next line |
| `R` | Restart the line |
| `F` | Flip the board |
| `←` `→` | Step through the moves |

## The repertoire

25 openings, 77 variations, from 1.e4 e5 through the Sicilian, French,
Caro-Kann, the Indian defences, the Queen's Gambit and the flank openings.
Every line carries an ECO code and a note on the idea behind it.

Lines live in `src/openings.js` as plain SAN, so adding one is a matter of
appending to the list:

```js
{
  name: 'Smith-Morra Gambit',
  eco: 'B21',
  moves: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3', 'Nc6'],
  idea: 'A pawn for a lead in development and the open c- and d-files.'
}
```

`npm run test:book` replays every line through the engine and reports any
illegal move — and any move whose SAN isn't written the way the engine would
write it, so disambiguation and check marks stay canonical.

## How it fits together

| File | Responsibility |
| --- | --- |
| `src/chess.js` | Rules engine: legal moves, SAN, FEN, checkmate and draw detection |
| `src/openings.js` | The repertoire |
| `src/book.js` | Builds a position-keyed index of the book |
| `src/board.js` | Board rendering, drag-and-drop, promotion picker |
| `src/trainer.js` | Drill state: what's expected, what's a mistake, hints, take-backs |
| `src/app.js` | Wires the three panels together |

The book is keyed by position rather than by move sequence, so transpositions
are handled for free: reach the Philidor's Lion setup via a Pirc move order
and the trainer still knows where you are.

Everything loads as plain `<script>` tags with no module system, which is what
lets the page run from `file://`.

## Tests

```
npm test
```

- `test:perft` — move generation against the five standard perft positions
  (startpos to depth 4, Kiwipete to depth 3, and three edge-case positions)
- `test:book` — every variation replayed through the engine
- `test:trainer` — all 77 variations drilled to completion from both sides,
  plus wrong-move rejection, hint escalation, take-backs, and transpositions
- `test:ui` — drives the real page in Chromium: drag-and-drop, click-to-move,
  the promotion picker, en passant, castling, both themes, and mobile layout

`test:ui` needs Playwright and a Chromium build; the other three are pure Node.
