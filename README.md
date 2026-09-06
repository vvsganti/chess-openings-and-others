# Opening Trainer

A web app for **memorizing chess openings** — drill built-in master lines or build
your own repertoire move by move, and the app quizzes you on it like flashcards.

Built with React 18 + TypeScript (Vite), `chess.js`, `react-chessboard`, Zustand and
Tailwind CSS v4, in a dark glassmorphic theme. Everything runs client-side; your
repertoires and progress persist in LocalStorage.

![Practice mode](docs/screenshot.png)

## Running it

```bash
npm install
npm run dev        # dev server
npm run build      # type-checks then bundles to dist/
npm run preview    # serve the production build on :4173
```

## What it does

**Library** — the home screen. Six preset openings ship out of the box (Ruy Lopez,
Italian Game and Queen's Gambit Declined for White; Sicilian Najdorf, French and
King's Indian for Black — 28 annotated variations total), alongside your own
repertoires. Every opening card shows its variations, your mastery, and per-line
practice buttons.

**Practice** — pick a variation and the app plays the opponent's side automatically.
You must find the repertoire move from memory:

- correct → move/capture/check sound, green flash, the line advances;
- wrong → error sound, red flash + shake, the board resets one turn so you can retry;
- stuck → the hint button first highlights the piece to move, then reveals the move.

A progress bar tracks your moves through the line, teaching notes appear as you pass
annotated moves, and finishing a line earns you a confetti celebration. Accuracy,
streaks and completions persist between sessions.

**Builder** — "Create New Line" opens the repertoire builder: name the opening, pick
your color, and simply play moves on the board — SAN is recorded automatically into a
full move tree (shared prefixes merge, so one opening can hold many variations).
You can also type or paste moves directly: the "Add moves by text" box takes one
variation per line in plain SAN or PGN movetext (move numbers, `{comments}` and
results are ignored), validates every move, and merges the lines into the tree —
optionally continuing from the current board position. Attach a note to any move,
then save. Presets can be customized too: editing one clones it into your own copy.

### Shortcuts (practice)

| Key | Action |
| --- | --- |
| `H` | Hint (press again to reveal the move) |
| `N` | Next line |
| `R` | Restart the line |
| `F` | Flip the board |
| `←` `→` | Step through the played moves |
| `Esc` | Back to the library |

## Architecture

Chess logic, persistence and UI are strictly separated; `CONTRACTS.md` documents the
interfaces between them.

| Layer | Files | Responsibility |
| --- | --- | --- |
| Types | `src/types/` | `Opening`, `Variation`, `MoveNode`, `UserProgress` |
| Chess logic | `src/lib/chess.ts`, `src/lib/tree.ts` | chess.js helpers; immutable move-tree ops (variations are derived from the tree) |
| Feedback | `src/lib/moveSoundHandler.ts`, `src/lib/celebrate.ts` | Web-Audio-synthesized sounds, confetti |
| Data | `src/data/presets.ts` | the built-in library (engine-validated SAN) |
| Persistence | `src/storage/` | `RepertoireStorage` interface + LocalStorage impl — swap in Supabase/Prisma later without touching the app |
| State | `src/store/useAppStore.ts` | one Zustand store: library, builder, practice engine, progress |
| UI | `src/components/`, `src/App.tsx` | `ChessBoardWrapper`, `OpeningLibrary`, `RepertoireBuilder`, `PracticeMode`, move list, dialogs |

Move-tree node ids are deterministic (derived from the SAN path), so progress keys
stay stable across reloads and preset updates.

## Deploying

The app is a fully static bundle, deployed to Cloudflare Workers (static assets)
via `wrangler.jsonc`:

```bash
npm run deploy           # build + npx wrangler deploy (needs CLOUDFLARE_API_TOKEN)
```

Pushes to the deploy branches also trigger `.github/workflows/deploy.yml`, which
builds and deploys automatically once two repository secrets are set:
`CLOUDFLARE_API_TOKEN` (API token with the *Edit Cloudflare Workers* template)
and `CLOUDFLARE_ACCOUNT_ID`.

## Tests

```bash
npm run validate   # replays every preset SAN line through chess.js (must be legal AND canonical)
npm run smoke      # Playwright end-to-end: drills a full line, wrong-move reset, hints, builder round-trip, mobile
npm test           # validate + build + smoke
```

The smoke test needs a Chromium build (`PLAYWRIGHT_BROWSERS_PATH` or a system
Chromium); `validate` and `build` are plain Node.

---

The previous vanilla-JS iteration of this trainer (own engine, no build step) is
preserved unmodified in [`legacy/`](legacy/README.md).
