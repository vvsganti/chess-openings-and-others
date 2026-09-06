# Opening Trainer — Module Contracts

This document is the **authoritative interface contract** between modules. Every
module is implemented against it independently, so: implement **exactly** the
exports listed for your module, import **only** the exports listed for other
modules (plus npm packages), and do not edit files owned by another module.

Already written (do **not** modify): `src/types/index.ts`, `src/store/types.ts`,
`src/storage/types.ts`, `index.html`, `vite.config.ts`, `tsconfig.json`,
`package.json`.

## Stack (already installed — add no new dependencies)

- React 18 + TypeScript, Vite 5, Tailwind CSS v4 (via `@tailwindcss/vite`; import with `@import "tailwindcss";` in `src/index.css`, theme tokens via `@theme`)
- `chess.js` v1 (`new Chess(fen?)`, `.move()` **throws** on illegal moves — always wrap in try/catch; `.fen()`, `.turn()`, `.isCheck()`, `.isCheckmate()`, `.moves({ square, verbose: true })`, `.history({ verbose: true })`)
- `react-chessboard` **v4** (props API: `position`, `onPieceDrop(from, to, piece) => boolean`, `onSquareClick`, `boardOrientation: 'white'|'black'`, `customSquareStyles`, `customDarkSquareStyle`, `customLightSquareStyle`, `customBoardStyle`, `animationDuration`, `arePiecesDraggable`, `id`)
- `zustand` v5 (`create<AppState>()((set, get) => ...)`)
- `lucide-react` (icons), `canvas-confetti`

## Design tokens (dark, glassmorphic)

- Page background: deep charcoal `#312E2B` (subtle radial/linear gradient toward `#272522` is welcome)
- Board squares: dark `#779556`, light `#EBECD0`
- Accent (primary buttons, active states, progress fill): `#81B64C`; hover `#8FC65A`
- Text: near-white `#EDEBE9`; muted `#A29E9B`
- Error/wrong: `#E2574C`; correct flash: `#81B64C`
- Glass container recipe: `bg-white/[0.04] border border-white/10 rounded-2xl backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]`
- Font: system UI stack. Rounded-xl buttons, generous padding, smooth `transition-colors`.

Define in `src/index.css` under `@theme`: `--color-charcoal: #312E2B; --color-board-dark: #779556; --color-board-light: #EBECD0; --color-accent: #81B64C; --color-accent-hover: #8FC65A; --color-wrong: #E2574C; --color-ink: #EDEBE9; --color-ink-muted: #A29E9B;` so classes like `bg-charcoal`, `text-ink`, `bg-accent` work. Also define keyframes `shake` (translateX ±6px, ~400ms) and `flash-green` / `flash-red`, plus a `.glass` component class.

## Module map & ownership

| # | Module | Files |
|---|--------|-------|
| 1 | lib-core | `src/lib/chess.ts`, `src/lib/tree.ts` |
| 2 | sounds | `src/lib/moveSoundHandler.ts`, `src/lib/celebrate.ts` |
| 3 | data | `src/data/presets.ts`, `tools/validate-presets.mjs` |
| 4 | storage | `src/storage/local.ts`, `src/storage/index.ts` |
| 5 | store | `src/store/useAppStore.ts` |
| 6 | board | `src/components/ChessBoardWrapper.tsx` |
| 7 | library | `src/components/OpeningLibrary.tsx`, `src/components/NewOpeningDialog.tsx` |
| 8 | builder | `src/components/RepertoireBuilder.tsx` |
| 9 | practice | `src/components/PracticeMode.tsx` |
| 10 | shell | `src/App.tsx`, `src/main.tsx`, `src/index.css`, `src/components/MoveList.tsx`, `src/components/ProgressBar.tsx` |

All imports use **relative paths** (no alias). Domain types from `../types` (or `./types` as appropriate), store types from `src/store/types.ts`.

---

## 1. `src/lib/chess.ts` — pure chess helpers (no React)

```ts
import { Chess, type Move } from 'chess.js';

export const START_FEN: string; // standard initial position FEN

/** Replay a SAN line from startpos. Returns null if any move is illegal. */
export function replayLine(sans: string[]): { fen: string; moves: Move[] } | null;

/** FEN after the first `sans.length` plies. Returns START_FEN for []. Throws on illegal SAN. */
export function fenAfter(sans: string[]): string;

/** Verbose chess.js Move objects for a (legal) SAN line. Throws on illegal SAN. Memoize internally by joined SAN key. */
export function verboseLine(sans: string[]): Move[];

/** Side to move in a FEN. */
export function turnOf(fen: string): Color;

/** Legal destination squares for the piece on `square` (empty array if none/empty square). */
export function legalTargets(fen: string, square: SquareName): SquareName[];

/** True if moving from→to in this position is a pawn promotion. */
export function isPromotion(fen: string, from: SquareName, to: SquareName): boolean;

/** Try a coordinate move; returns the SAN + resulting FEN + verbose move, or null if illegal. */
export function tryMove(fen: string, move: MoveCoords): { san: string; fen: string; move: Move } | null;

/** Compare two SANs tolerantly: exact match, or match after stripping +/#/!? suffixes and normalizing 0-0→O-O. */
export function sanEquals(a: string, b: string): boolean;

/** {from,to} of the last move of a SAN line, or null for []. */
export function lastMoveOf(sans: string[]): { from: SquareName; to: SquareName } | null;

/** "1. e4 e5 2. Nf3 …" — numbered PGN-ish movetext for a SAN line (no headers). */
export function movetext(sans: string[]): string;

/** Lexer for typed/pasted movetext: strips [headers], {comments}, ;comments, $NAGs, move numbers, results, !? suffixes; normalizes 0-0→O-O. */
export function movetextToSans(text: string): string[];

/** Replay `sans` from the position after `prefix`, canonicalizing each SAN; reports the first illegal token. */
export function canonicalizeLine(prefix: string[], sans: string[]): { ok: true; sans: string[] } | { ok: false; index: number; token: string };
```

## 2. `src/lib/tree.ts` — move-tree operations (pure, immutable)

All mutating operations return **new** tree arrays (structural sharing fine).

```ts
/** Deterministic node id from the SAN path ("e4|e5|Nf3" → stable string). Use this everywhere a node is created. */
export function nodeIdForPath(sanPath: string[]): string;

/** Merge flat lines into a tree (shared prefixes merge). Attaches lineName/eco to each line's leaf node and annotations to nodes along the path. */
export function linesToTree(lines: PresetLine[]): MoveNode[];

/** Node at a node-id path, or null. [] → null (root is not a node). */
export function nodeAtPath(tree: MoveNode[], path: string[]): MoveNode | null;

/** Children at a path ([] → the root array). */
export function childrenAtPath(tree: MoveNode[], path: string[]): MoveNode[];

/** SANs along a node-id path (throws if the path is invalid). */
export function sansAlongPath(tree: MoveNode[], path: string[]): string[];

/** Annotations along a node-id path. */
export function annotationsAlongPath(tree: MoveNode[], path: string[]): (string | undefined)[];

/** Add (or merge into existing child with the same SAN) a move after `path`. Returns the new tree and the path to the played node. */
export function addMove(tree: MoveNode[], path: string[], san: string): { tree: MoveNode[]; path: string[] };

/** Replace the annotation on the node at `path` (empty string clears it). */
export function setAnnotation(tree: MoveNode[], path: string[], text: string): MoveNode[];

/** Remove the node at `path` and its subtree. */
export function deleteAt(tree: MoveNode[], path: string[]): MoveNode[];

/** Number of leaves (= number of variations). 0 for an empty tree. */
export function countVariations(tree: MoveNode[]): number;

/** DFS all root→leaf paths into Variation objects. Names: leaf.lineName ?? (single variation ? "Main line" : `Variation ${i + 1}`). */
export function enumerateVariations(opening: Opening): Variation[];
```

## 3. `src/data/presets.ts` + `tools/validate-presets.mjs`

```ts
/** The built-in library. Six openings, ids: 'preset-italian', 'preset-ruy-lopez', 'preset-qgd', 'preset-sicilian-najdorf', 'preset-french', 'preset-kings-indian'. */
export const PRESET_OPENINGS: Opening[];
```

Built by calling `linesToTree` on authored `PresetLine[]` per opening; `preset: true`, `createdAt: 0`, `updatedAt: 0`, `color`: `'w'` for Italian / Ruy Lopez / QGD, `'b'` for Najdorf / French / King's Indian. Source the SAN lines **verbatim** from `legacy/src/openings.js` (they are engine-validated): Italian Game (all 5 lines), Ruy Lopez (all 5), Queen's Gambit → id `preset-qgd`, name "Queen's Gambit Declined" (lines: QGD Tartakower, QGD Exchange, Slav Defence, Semi-Slav Meran), Sicilian → id `preset-sicilian-najdorf`, name "Sicilian Defence (Najdorf)" (lines: Najdorf English Attack, Dragon Yugoslav, Sveshnikov, Scheveningen), French Defence (all 6), King's Indian Defence (all 4). Keep each line's `name`/`eco`; use its `idea` text as an annotation on the **last** ply, and author 2–4 additional short instructive annotations on early key plies per line (e.g. ply 3 of the Italian: "Bc4 targets f7, the weakest square in Black's camp.").

`tools/validate-presets.mjs` (plain Node ESM): imports `chess.js` from node_modules, re-declares nothing — it loads the preset **lines** by importing `src/data/presets.ts`? No — it can't import TS. Instead: `src/data/presets.ts` must also export `export const PRESET_LINES: Record<string, PresetLine[]>` (openingId → lines), and the validator reads `src/data/presets.ts` as text, extracts every `san: [...]` array with a small regex/JSON parse, and replays each through `new Chess()` verifying every SAN is accepted **and** canonical (the SAN chess.js returns equals the authored SAN). Exit 1 with a clear message listing any bad move; print `ok — N lines validated` on success.

## 4. `src/storage/local.ts` + `src/storage/index.ts`

`local.ts`: `export class LocalRepertoireStorage implements RepertoireStorage` using keys `ot.customOpenings.v2` and `ot.progress.v2`; guard every read/write with try/catch (quota, private mode, SSR-less but be safe); corrupt JSON → return `[]` / `null`. `index.ts`: `export const storage: RepertoireStorage = new LocalRepertoireStorage();` and `export type { RepertoireStorage } from './types';`.

## 5. `src/store/useAppStore.ts`

`export const useAppStore = create<AppState>()(...)` implementing `AppState` from `./types` exactly. Key behaviors:

- `init()`: build `openings` = `PRESET_OPENINGS` + customs from storage; load progress (or `emptyProgress()`); set `ready: true`. Idempotent (skip if already ready).
- **Sounds & confetti live here.** Use `soundForMove` + `playSound` from `../lib/moveSoundHandler` and `celebrate()` from `../lib/celebrate`.
- `startPractice`: resolve the variation via `getVariations`, set up `PracticeState` (status from whose turn ply 0 is), `viewPly = null`, bump `attempts` in progress (persist). If the first move is the opponent's, schedule it with `setTimeout` ~600ms.
- Opponent moves: internal helper — while `status === 'opponent-turn'` and line not finished, after ~450ms apply the next SAN (advance `plyIndex`, play its sound, set status). When `plyIndex === san.length` → complete (see below).
- `attemptMove(move)`:
  - If `status !== 'user-turn'` or `viewPly !== null` → return false.
  - Compute `baseFen = fenAfter(san.slice(0, plyIndex))`; `tryMove(baseFen, move)`; illegal → return false (silent snap-back).
  - Correct (`sanEquals(result.san, san[plyIndex])`): plyIndex+1, `feedback:'correct'` (clear after ~500ms), `hintLevel: 0`, play `soundForMove`, update progress (correctMoves, totalCorrect, streak/bestStreak, persist), then either schedule opponent, or complete. Return true.
  - Wrong-but-legal: set `wrongMove` (so the board shows it), `feedback:'wrong'`, play `'error'`, update progress (wrongMoves, totalWrong, streak=0), after ~600ms clear `wrongMove` + feedback. Return true.
  - Completion (`plyIndex === san.length`): status `'complete'`, play `'complete'`, `celebrate()`, bump `completions` + `lastPracticedAt`, persist.
- `useHint()`: `hintLevel = min(2, hintLevel + 1)` (only during `user-turn`).
- `builderPlayMove`: `tryMove` at the cursor position; on success `addMove` + advance path, mark dirty, play the move's sound. Illegal → false.
- `saveBuilder()`: id = existing or `custom-${Date.now().toString(36)}`; upsert into `openings` and persist all customs via storage.
- `deleteOpening`: refuse presets; also drop that opening's entries from `progress.lines`.

## 6. `src/components/ChessBoardWrapper.tsx`

```ts
export interface ChessBoardWrapperProps {
  fen: string;
  orientation: Color;
  lastMove?: { from: SquareName; to: SquareName } | null;
  /** 'correct' flashes green on lastMove squares; 'wrong' flashes red AND shakes the board. */
  feedback?: 'correct' | 'wrong' | null;
  /** Square to pulse as a hint (expected move's from-square), or from+to. */
  hintSquares?: SquareName[] | null;
  interactive: boolean;
  /** Return false → snap the piece back. Called for drags AND click-moves. */
  onMove?: (move: MoveCoords) => boolean;
}
export default function ChessBoardWrapper(props: ChessBoardWrapperProps): JSX.Element;
```

Behavior: internal `new Chess(fen)` per render (memo) for legality; **click-to-move** (select own piece → show legal-target dots via `customSquareStyles` radial-gradient; click target → move; click elsewhere → deselect/reselect); **drag** via `onPieceDrop`. If `isPromotion`, show a small in-board overlay picker (Q/R/B/N with piece glyphs, cancel on outside click) before calling `onMove`. Highlights via `customSquareStyles`: lastMove (`rgba(255,213,79,.35)`), selected (`rgba(255,255,255,.25)` inset), hint (pulsing `box-shadow` inset accent), feedback flash green/red on lastMove squares; wrap board in a div that gets the `shake` animation class while `feedback === 'wrong'`. Board colors from the design tokens; `animationDuration={200}`; responsive: container is `w-full max-w-[min(92vw,640px)] aspect-square mx-auto`, board width tracked via a `ResizeObserver` on the container (react-chessboard v4 needs `boardWidth`).

## 7. `src/components/OpeningLibrary.tsx` + `NewOpeningDialog.tsx`

`export default function OpeningLibrary(): JSX.Element` — the home screen. Reads the store. Sections: "Preset openings" and "My repertoires" (empty-state card with CTA when none). Each opening card (glass): name, ECO badge, White/Black chip, variation count (`countVariations`), aggregate mastery % (variations with ≥1 completion / total), expandable variation list — each row: name, move count, completions, a "Practice" button (`startPractice`) and per-line movetext preview (first ~6 plies, muted). Card actions: Practice (first not-yet-completed variation, else first), Edit (`editOpening` — label it "Customize" on presets), Delete (customs only, with an inline confirm), plus a prominent "Create New Line" button in the section header (opens `NewOpeningDialog`). Icons from lucide-react (`Plus`, `Pencil`, `Trash2`, `Play`, `ChevronDown`, `BookOpen`, `Crown`...).

`NewOpeningDialog.tsx`: `export default function NewOpeningDialog({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element | null` — modal (glass, backdrop blur): name input (required), color toggle (White/Black), on submit → `startBuilder(name, color)` + close. Esc/backdrop closes.

## 8. `src/components/RepertoireBuilder.tsx`

`export default function RepertoireBuilder(): JSX.Element`. Reads `builder` from the store (render nothing if null). Layout: board left, panel right (stacks on mobile). Board: `ChessBoardWrapper` at `fenAfter(sansAlongPath(tree, path))`, `orientation = builder.color`, `interactive`, `onMove = builderPlayMove`; `lastMove` from the cursor path. Panel (glass): meta fields (name, ECO, description, color toggle — `builderSetMeta`); `MoveList` of the cursor path (click → `builderNavigateTo` truncated path; "Start" chip → `[]`); a "Continuations" row listing `childrenAtPath` as SAN chips (click → navigate into); annotation textarea bound to the cursor node (`builderSetAnnotation`, disabled at root, placeholder "Add a note for this move…"); toolbar: Back (`builderStepBack`), Delete move (`builderDeleteCurrent`, confirm), Copy PGN (`movetext` of current path → clipboard), Save (`saveBuilder`, shows saved toast/state, disabled while !dirty), Done (`exitBuilder` with confirm when dirty). Show variation count + "recording as White/Black" helper text. Keyboard: ← = back.

## 9. `src/components/PracticeMode.tsx`

`export default function PracticeMode(): JSX.Element`. Reads `practice` (render nothing if null). Derivations:
- `livePly = practice.plyIndex`; `showPly = viewPly ?? livePly`; `baseSans = san.slice(0, showPly)`;
- displayed FEN: `fenAfter(baseSans)`, but if `wrongMove && viewPly === null` → `tryMove(fen, wrongMove)!.fen`;
- `lastMove`: `wrongMove ?? lastMoveOf(baseSans)`;
- expected move (for hints): `verboseLine(san)[plyIndex]`; `hintSquares`: level 1 → `[from]`, level 2 → `[from, to]`;
- board `interactive` only when `status === 'user-turn' && viewPly === null`; `orientation = flipped ? opposite(userColor) : userColor`.

Layout: header (opening + variation name, ECO, exit button), board center, right/below panel (glass): `ProgressBar` (user's correct plies vs total user plies in the line — plies where `index % 2` matches `userColor`), status line ("Your move" / "Opponent thinking…" / "Line complete! 🎉" + wrong-count), the current move's annotation (annotation of ply `showPly - 1` when present, styled as a teaching note), hint button (`Lightbulb`, label "Hint", second press "Reveal move"; at level 2 show the SAN prominently), controls: Restart (`RotateCcw`), Next line (`SkipForward`), Flip (`FlipVertical2`), Exit (`X`). `MoveList` (collapsible) with `onSelectPly = setViewPly` (clicking the live tail returns to null). Completion state: overlay/inline card with stats (mistakes, hints used → derive from wrongCount/hintLevel usage — wrongCount suffices), buttons "Practice again", "Next line", "Back to library". Keyboard: H hint, R restart, N next line, F flip, ←/→ = step `viewPly` (bounded; → at live → null), Esc exit.

## 10. Shell — `src/App.tsx`, `src/main.tsx`, `src/index.css`, `MoveList.tsx`, `ProgressBar.tsx`

- `main.tsx`: React 18 root, imports `./index.css`, renders `<App />`, calls `useAppStore.getState().init()` once before/at mount.
- `App.tsx`: full-height charcoal layout; sticky glass header: ♞ brand "Opening Trainer", mode breadcrumb, right side: when in builder/practice a "Library" back button. Body: `mode === 'library'` → `<OpeningLibrary/>`; `'builder'` → `<RepertoireBuilder/>`; `'practice'` → `<PracticeMode/>`. Until `ready`, a centered subtle loading state. Max width container `max-w-6xl mx-auto px-4`.
- `index.css`: `@import "tailwindcss";` + `@theme` tokens + `.glass` + `shake`/flash keyframes + custom scrollbar + `body { @apply bg-charcoal text-ink; }` and the gradient backdrop.
- `MoveList.tsx`:
  ```ts
  export interface MoveListProps {
    sans: string[];
    annotations?: (string | undefined)[];
    /** Number of plies actually reached/live (styled solid); later plies are ghosted (practice: full line hidden? NO — only show plies up to the live position; builder: whole path). */
    currentPly: number;
    /** Highlighted/selected ply (viewPly ?? currentPly). */
    selectedPly: number;
    onSelectPly?: (ply: number) => void;
    collapsible?: boolean; // default true: header with ChevronDown toggle, collapsed by default on <md via `md:block` + state
    title?: string;        // default "Moves"
  }
  export default function MoveList(props: MoveListProps): JSX.Element;
  ```
  Renders numbered move pairs (`1. e4 e5`), each ply a clickable pill; **only the first `currentPly` plies are rendered** (practice must not leak the answer); a ply with an annotation gets a small dot marker and `title` tooltip. Empty state: "No moves yet".
- `ProgressBar.tsx`: `export default function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }): JSX.Element` — glass track, accent fill, animated width, `aria-valuenow`, text `value / max` right-aligned.

## Cross-cutting rules

1. **TypeScript strict**; no `any` unless unavoidable (chess.js types are complete — you shouldn't need it).
2. Components read the store with **selector functions** (`useAppStore(s => s.practice)`) to limit re-renders.
3. No `console.log` left in; no new dependencies; no CSS files besides `index.css` (Tailwind utilities in JSX).
4. Sounds/confetti fire **only** in the store (rule listed in §5) — components render, the store acts.
5. Everything must work from a static `vite build` with no network calls at runtime.
6. Mobile: single column (board on top) below `lg`; board never exceeds viewport; controls thumb-reachable.
7. `npm run typecheck` must pass with your module + the contracts even before other modules exist? — It can't (imports of unimplemented modules). Write your module so it compiles once all modules exist; the integrate step handles the rest.
