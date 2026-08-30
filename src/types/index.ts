/**
 * Core domain types for the Opening Trainer.
 *
 * These types are the contract between the chess logic (`src/lib`), the
 * persistence layer (`src/storage`), the Zustand store (`src/store`) and the
 * React components (`src/components`). Do not change shapes here without
 * updating CONTRACTS.md.
 */

/** Side to move / side an opening is studied from. */
export type Color = 'w' | 'b';

/** Algebraic square name, e.g. "e4". Kept as string for ergonomics. */
export type SquareName = string;

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

/** A move expressed as coordinates, the shape the board UI produces. */
export interface MoveCoords {
  from: SquareName;
  to: SquareName;
  promotion?: PromotionPiece;
}

/**
 * One node in an opening's move tree.
 *
 * `id` is DETERMINISTIC: it is derived from the SAN path from the root to this
 * node (see `lib/tree.ts` → `nodeIdForPath`). This keeps progress keys stable
 * across reloads and across preset re-imports.
 */
export interface MoveNode {
  id: string;
  /** SAN exactly as chess.js produces it (canonical, with +/# suffixes). */
  san: string;
  /** Optional teaching note attached to this move. */
  annotation?: string;
  /** On leaf nodes of preset trees: the traditional variation name. */
  lineName?: string;
  /** Optional ECO code, usually only on leaf nodes. */
  eco?: string;
  children: MoveNode[];
}

/** An opening: a named move tree drilled from one side. */
export interface Opening {
  id: string;
  name: string;
  /** The side the user plays when practicing this opening. */
  color: Color;
  eco?: string;
  description?: string;
  /** Root moves (ply 0 = White's first move). Every tree starts at startpos. */
  tree: MoveNode[];
  /** True for built-in openings; presets cannot be deleted or edited in place. */
  preset: boolean;
  createdAt: number;
  updatedAt: number;
}

/**
 * A single drillable line: one root-to-leaf path through an opening's tree.
 * Variations are DERIVED from the tree (lib/tree.ts → enumerateVariations),
 * never stored.
 */
export interface Variation {
  /** Equal to the leaf node's id — deterministic and unique within the opening. */
  id: string;
  openingId: string;
  name: string;
  eco?: string;
  /** Full SAN line from the starting position. */
  san: string[];
  /** Node ids along the path; same length as `san`. */
  nodeIds: string[];
  /** Per-ply annotations; same length as `san`, undefined where absent. */
  annotations: (string | undefined)[];
}

/** Raw shape preset lines are authored in (see src/data/presets.ts). */
export interface PresetLine {
  name: string;
  eco?: string;
  san: string[];
  /** Sparse map of ply index (0-based) → annotation text. */
  annotations?: Record<number, string>;
}

/** Practice statistics for one variation. Keyed by `${openingId}:${variationId}`. */
export interface LineStats {
  attempts: number;
  completions: number;
  correctMoves: number;
  wrongMoves: number;
  lastPracticedAt?: number;
}

export interface UserProgress {
  lines: Record<string, LineStats>;
  totalCorrect: number;
  totalWrong: number;
  /** Current consecutive-correct-move streak (resets on a wrong move). */
  streak: number;
  bestStreak: number;
}

export const emptyProgress = (): UserProgress => ({
  lines: {},
  totalCorrect: 0,
  totalWrong: 0,
  streak: 0,
  bestStreak: 0,
});

export const lineKey = (openingId: string, variationId: string): string =>
  `${openingId}:${variationId}`;

/** Sound effects the app can play (see src/lib/moveSoundHandler.ts). */
export type SoundKind =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'error'
  | 'complete';
