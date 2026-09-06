import type {
  Color,
  MoveCoords,
  MoveNode,
  Opening,
  UserProgress,
  Variation,
} from '../types';

export type AppMode = 'library' | 'builder' | 'practice';

/** State of the repertoire builder while creating/editing a custom opening. */
export interface BuilderState {
  /** Id of the custom opening being edited, or null while drafting a new one. */
  openingId: string | null;
  name: string;
  color: Color;
  eco: string;
  description: string;
  tree: MoveNode[];
  /**
   * Cursor: node-id path from the root to the currently displayed position.
   * [] means the starting position.
   */
  path: string[];
  dirty: boolean;
}

export type PracticeStatus = 'user-turn' | 'opponent-turn' | 'complete';

/** State of one practice run through a single variation. */
export interface PracticeState {
  openingId: string;
  variationId: string;
  openingName: string;
  variationName: string;
  /** The full target line in SAN and its per-ply annotations. */
  san: string[];
  annotations: (string | undefined)[];
  /** Index of the next expected ply (0-based). Equal to san.length when done. */
  plyIndex: number;
  userColor: Color;
  status: PracticeStatus;
  /** Transient flash driven by the last user attempt; cleared automatically. */
  feedback: 'correct' | 'wrong' | null;
  /**
   * A wrong-but-legal user move currently shown on the board. The displayed
   * FEN includes this move; the store clears it ~600ms later (board resets).
   */
  wrongMove: (MoveCoords & { san: string }) | null;
  /** 0 = no hint, 1 = highlight the from-square, 2 = also reveal the SAN. */
  hintLevel: 0 | 1 | 2;
  wrongCount: number;
  correctCount: number;
  /** Manual board flip (F key); orientation = flipped ? opposite : userColor. */
  flipped: boolean;
}

/**
 * The single Zustand store (created in src/store/useAppStore.ts).
 *
 * Side-effect ownership: the STORE plays sounds (via lib/moveSoundHandler) and
 * fires confetti (via lib/celebrate) inside its actions. Components never play
 * sounds directly, so effects fire exactly once per event.
 */
export interface AppState {
  mode: AppMode;
  /** All openings: presets first, then customs. */
  openings: Opening[];
  progress: UserProgress;
  /** True once storage hydration finished (init resolved). */
  ready: boolean;
  builder: BuilderState | null;
  practice: PracticeState | null;
  /**
   * Move-list navigation in practice mode: when non-null the board shows the
   * position after this many plies instead of the live position. Any new user
   * action returns it to null (live).
   */
  viewPly: number | null;

  // ----- lookups (plain functions, call with useAppStore.getState() or in components) -----
  getOpening(id: string): Opening | undefined;
  getVariations(openingId: string): Variation[];

  // ----- lifecycle -----
  /** Hydrate presets + custom openings + progress. Idempotent. */
  init(): Promise<void>;

  // ----- navigation -----
  setMode(mode: AppMode): void;
  setViewPly(ply: number | null): void;

  // ----- library -----
  deleteOpening(id: string): Promise<void>; // customs only; no-op for presets
  resetProgress(): Promise<void>;

  // ----- builder -----
  /** Open the builder with a fresh draft. */
  startBuilder(name: string, color: Color): void;
  /**
   * Edit an opening: customs load in place; presets are cloned into a new
   * custom draft named "<name> (copy)" so presets stay pristine.
   */
  editOpening(id: string): void;
  /** Try a coordinate move at the cursor; returns false if illegal. Merges into the tree, advances the cursor, plays a sound. */
  builderPlayMove(move: MoveCoords): boolean;
  /**
   * Parse typed/pasted movetext and merge it into the draft tree — one
   * variation per text line, tolerant of PGN noise (move numbers, comments,
   * results). With fromCurrent, lines continue from the cursor position
   * instead of the starting position. Returns the number of lines added and
   * a human-readable error per rejected line; on success the cursor jumps to
   * the end of the last added line.
   */
  builderImportLines(text: string, fromCurrent: boolean): { added: number; errors: string[] };
  /** Jump the cursor to a node-id path ([] = start position). */
  builderNavigateTo(path: string[]): void;
  /** Step the cursor back one ply (no-op at the root). */
  builderStepBack(): void;
  /** Delete the node at the cursor (and its subtree); cursor moves to parent. */
  builderDeleteCurrent(): void;
  /** Set/replace the annotation on the node at the cursor (no-op at root). */
  builderSetAnnotation(text: string): void;
  builderSetMeta(meta: Partial<Pick<BuilderState, 'name' | 'color' | 'eco' | 'description'>>): void;
  /** Persist the draft as a custom opening; returns its id. Leaves builder open, not dirty. */
  saveBuilder(): Promise<string>;
  /** Leave the builder (discards unsaved draft state). */
  exitBuilder(): void;

  // ----- practice -----
  /** Begin drilling a variation; counts an attempt; opponent moves first if due. */
  startPractice(openingId: string, variationId: string): void;
  /**
   * The user attempted a move on the board. Returns true if the move is LEGAL
   * (the board should show it), false if illegal (piece snaps back).
   * Correct moves advance the line; wrong-but-legal moves are shown briefly,
   * then reset (store clears practice.wrongMove after ~600ms).
   */
  attemptMove(move: MoveCoords): boolean;
  /** Escalate the hint: 0 → 1 → 2 (capped). */
  useHint(): void;
  restartLine(): void;
  /** Advance to the next variation of the same opening (wraps around). */
  nextLine(): void;
  toggleFlip(): void;
  exitPractice(): void;
}
