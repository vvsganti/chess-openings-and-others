/**
 * The single Zustand store — the app's brain. Implements `AppState` exactly
 * (see `./types`). Owns all side effects (sounds, confetti, persistence) per
 * the cross-cutting rule in CONTRACTS.md: components render, the store acts.
 *
 * Stale-timer safety: every `setTimeout` scheduled here (opponent replies,
 * feedback flashes) is guarded by a module-level `generation` counter that is
 * bumped on `startPractice` / `restartLine` / `nextLine` / `exitPractice`.
 * A callback whose captured generation no longer matches the current one is a
 * no-op, so a timer left over from an abandoned practice run can never mutate
 * a newer one.
 */
import { create } from 'zustand';
import type { Color, LineStats, Opening, UserProgress, Variation } from '../types';
import { emptyProgress, lineKey } from '../types';
import type { AppState, BuilderState, PracticeState, PracticeStatus } from './types';
import { PRESET_OPENINGS } from '../data/presets';
import { storage } from '../storage';
import { canonicalizeLine, fenAfter, movetextToSans, sanEquals, tryMove, verboseLine } from '../lib/chess';
import { addMove, deleteAt, enumerateVariations, sansAlongPath, setAnnotation } from '../lib/tree';
import { playSound, soundForMove } from '../lib/moveSoundHandler';
import { celebrate } from '../lib/celebrate';

/** Bumped on every action that supersedes any in-flight practice timers. */
let generation = 0;

/** Guards `init()` against concurrent double-invocation. */
let initPromise: Promise<void> | null = null;

/** Tiny cache: re-deriving variations from a tree is cheap but not free, and
 * components may call `getVariations` on every render. Invalidated whenever
 * an opening's `updatedAt` changes. */
const variationsCache = new Map<string, { updatedAt: number; variations: Variation[] }>();

const emptyLineStats = (): LineStats => ({
  attempts: 0,
  completions: 0,
  correctMoves: 0,
  wrongMoves: 0,
});

/** Side to move at a given 0-based ply index, by strict alternation from White. */
const sideToMoveAtPly = (ply: number): Color => (ply % 2 === 0 ? 'w' : 'b');

/** A SAN ending in +/# indicates check (mate included) — cheaper than re-parsing the FEN. */
const sanIsCheck = (san: string): boolean => san.endsWith('+') || san.endsWith('#');

export const useAppStore = create<AppState>()((set, get) => {
  const bumpGeneration = (): number => {
    generation += 1;
    return generation;
  };

  /** Persist progress; deliberately fire-and-forget (storage errors are swallowed by the adapter). */
  const persistProgress = (progress: UserProgress): void => {
    void storage.saveProgress(progress);
  };

  /** Record a completed line: bump completions/lastPracticedAt, persist, celebrate. */
  const completeLine = (gen: number): void => {
    if (generation !== gen) return;
    const practice = get().practice;
    if (!practice) return;

    const key = lineKey(practice.openingId, practice.variationId);
    const progress = get().progress;
    const stats = progress.lines[key] ?? emptyLineStats();
    const newProgress: UserProgress = {
      ...progress,
      lines: {
        ...progress.lines,
        [key]: { ...stats, completions: stats.completions + 1, lastPracticedAt: Date.now() },
      },
    };

    set({ progress: newProgress });
    persistProgress(newProgress);
    playSound('complete');
    celebrate();
  };

  /** Apply the next opponent SAN in the current line, then hand control back to the user (or complete). */
  const applyOpponentMove = (gen: number): void => {
    if (generation !== gen) return;
    const practice = get().practice;
    if (!practice || practice.status !== 'opponent-turn') return;
    if (practice.plyIndex >= practice.san.length) return;

    const moves = verboseLine(practice.san.slice(0, practice.plyIndex + 1));
    const move = moves[moves.length - 1];
    playSound(soundForMove(move, { check: sanIsCheck(move.san) }));

    const plyIndex = practice.plyIndex + 1;
    const isDone = plyIndex === practice.san.length;
    const status: PracticeStatus = isDone ? 'complete' : 'user-turn';

    set({
      practice: { ...practice, plyIndex, status, feedback: null, wrongMove: null },
    });

    if (isDone) completeLine(gen);
  };

  return {
    mode: 'library',
    openings: [],
    progress: emptyProgress(),
    ready: false,
    builder: null,
    practice: null,
    viewPly: null,

    // ----- lookups -----
    getOpening: (id) => get().openings.find((o) => o.id === id),

    getVariations: (openingId) => {
      const opening = get().openings.find((o) => o.id === openingId);
      if (!opening) return [];
      const cached = variationsCache.get(openingId);
      if (cached && cached.updatedAt === opening.updatedAt) return cached.variations;
      const variations = enumerateVariations(opening);
      variationsCache.set(openingId, { updatedAt: opening.updatedAt, variations });
      return variations;
    },

    // ----- lifecycle -----
    init: () => {
      if (get().ready) return Promise.resolve();
      if (initPromise) return initPromise;

      initPromise = (async () => {
        const [customs, progress] = await Promise.all([
          storage.loadCustomOpenings(),
          storage.loadProgress(),
        ]);
        set({
          openings: [...PRESET_OPENINGS, ...customs],
          progress: progress ?? emptyProgress(),
          ready: true,
        });
      })();

      return initPromise;
    },

    // ----- navigation -----
    setMode: (mode) => set({ mode }),
    setViewPly: (ply) => set({ viewPly: ply }),

    // ----- library -----
    deleteOpening: async (id) => {
      const opening = get().openings.find((o) => o.id === id);
      if (!opening || opening.preset) return;

      const openings = get().openings.filter((o) => o.id !== id);
      const customs = openings.filter((o) => !o.preset);

      const progress = get().progress;
      const prefix = `${id}:`;
      const lines = Object.fromEntries(
        Object.entries(progress.lines).filter(([key]) => !key.startsWith(prefix))
      );
      const newProgress: UserProgress = { ...progress, lines };

      variationsCache.delete(id);
      set({ openings, progress: newProgress });
      await Promise.all([storage.saveCustomOpenings(customs), storage.saveProgress(newProgress)]);
    },

    resetProgress: async () => {
      const progress = emptyProgress();
      set({ progress });
      await storage.clearProgress();
    },

    // ----- builder -----
    startBuilder: (name, color) => {
      const builder: BuilderState = {
        openingId: null,
        name,
        color,
        eco: '',
        description: '',
        tree: [],
        path: [],
        dirty: false,
      };
      set({ mode: 'builder', builder });
    },

    editOpening: (id) => {
      const opening = get().openings.find((o) => o.id === id);
      if (!opening) return;

      const builder: BuilderState = opening.preset
        ? {
            // Presets stay pristine: clone into a fresh, unsaved custom draft.
            openingId: null,
            name: `${opening.name} (copy)`,
            color: opening.color,
            eco: opening.eco ?? '',
            description: opening.description ?? '',
            tree: opening.tree,
            path: [],
            dirty: true,
          }
        : {
            openingId: opening.id,
            name: opening.name,
            color: opening.color,
            eco: opening.eco ?? '',
            description: opening.description ?? '',
            tree: opening.tree,
            path: [],
            dirty: false,
          };

      set({ mode: 'builder', builder });
    },

    builderPlayMove: (move) => {
      const builder = get().builder;
      if (!builder) return false;

      const fen = fenAfter(sansAlongPath(builder.tree, builder.path));
      const result = tryMove(fen, move);
      if (!result) return false;

      const { tree, path } = addMove(builder.tree, builder.path, result.san);
      set({ builder: { ...builder, tree, path, dirty: true } });
      playSound(soundForMove(result.move, { check: sanIsCheck(result.san) }));
      return true;
    },

    builderImportLines: (text, fromCurrent) => {
      const builder = get().builder;
      if (!builder) return { added: 0, errors: [] };

      const basePath = fromCurrent ? builder.path : [];
      const prefix = fromCurrent ? sansAlongPath(builder.tree, builder.path) : [];
      const lines = text.split(/\r?\n/);
      const errors: string[] = [];
      let tree = builder.tree;
      let lastPath = builder.path;
      let added = 0;

      for (let i = 0; i < lines.length; i++) {
        const tokens = movetextToSans(lines[i]);
        if (tokens.length === 0) continue;
        const result = canonicalizeLine(prefix, tokens);
        if (!result.ok) {
          const moveNumber = Math.floor((prefix.length + result.index) / 2) + 1;
          errors.push(`Line ${i + 1}: "${result.token}" is not a legal move (around move ${moveNumber}).`);
          continue;
        }
        let path = basePath;
        for (const san of result.sans) ({ tree, path } = addMove(tree, path, san));
        lastPath = path;
        added += 1;
      }

      if (added > 0) {
        set({ builder: { ...builder, tree, path: lastPath, dirty: true } });
        playSound('move');
      }
      return { added, errors };
    },

    builderNavigateTo: (path) => {
      const builder = get().builder;
      if (!builder) return;
      set({ builder: { ...builder, path } });
    },

    builderStepBack: () => {
      const builder = get().builder;
      if (!builder || builder.path.length === 0) return;
      set({ builder: { ...builder, path: builder.path.slice(0, -1) } });
    },

    builderDeleteCurrent: () => {
      const builder = get().builder;
      if (!builder || builder.path.length === 0) return;
      const parentPath = builder.path.slice(0, -1);
      const tree = deleteAt(builder.tree, builder.path);
      set({ builder: { ...builder, tree, path: parentPath, dirty: true } });
    },

    builderSetAnnotation: (text) => {
      const builder = get().builder;
      if (!builder || builder.path.length === 0) return;
      const tree = setAnnotation(builder.tree, builder.path, text);
      set({ builder: { ...builder, tree, dirty: true } });
    },

    builderSetMeta: (meta) => {
      const builder = get().builder;
      if (!builder) return;
      set({ builder: { ...builder, ...meta, dirty: true } });
    },

    saveBuilder: async () => {
      const builder = get().builder;
      if (!builder) throw new Error('saveBuilder: no active builder draft');

      const now = Date.now();
      const id = builder.openingId ?? `custom-${now.toString(36)}`;
      const existing = get().openings.find((o) => o.id === id);

      const opening: Opening = {
        id,
        name: builder.name,
        color: builder.color,
        eco: builder.eco || undefined,
        description: builder.description || undefined,
        tree: builder.tree,
        preset: false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      const openings = existing
        ? get().openings.map((o) => (o.id === id ? opening : o))
        : [...get().openings, opening];
      const customs = openings.filter((o) => !o.preset);

      variationsCache.delete(id);
      set({ openings, builder: { ...builder, openingId: id, dirty: false } });
      await storage.saveCustomOpenings(customs);
      return id;
    },

    exitBuilder: () => set({ builder: null, mode: 'library' }),

    // ----- practice -----
    startPractice: (openingId, variationId) => {
      const opening = get().openings.find((o) => o.id === openingId);
      const variation = get().getVariations(openingId).find((v) => v.id === variationId);
      if (!opening || !variation) return;

      const gen = bumpGeneration();
      const status: PracticeStatus =
        sideToMoveAtPly(0) === opening.color ? 'user-turn' : 'opponent-turn';

      const practice: PracticeState = {
        openingId,
        variationId,
        openingName: opening.name,
        variationName: variation.name,
        san: variation.san,
        annotations: variation.annotations,
        plyIndex: 0,
        userColor: opening.color,
        status,
        feedback: null,
        wrongMove: null,
        hintLevel: 0,
        wrongCount: 0,
        correctCount: 0,
        flipped: false,
      };

      const key = lineKey(openingId, variationId);
      const progress = get().progress;
      const stats = progress.lines[key] ?? emptyLineStats();
      const newProgress: UserProgress = {
        ...progress,
        lines: { ...progress.lines, [key]: { ...stats, attempts: stats.attempts + 1 } },
      };

      set({ mode: 'practice', practice, viewPly: null, progress: newProgress });
      persistProgress(newProgress);

      if (status === 'opponent-turn') {
        window.setTimeout(() => applyOpponentMove(gen), 600);
      }
    },

    attemptMove: (move) => {
      const practice = get().practice;
      if (!practice || practice.status !== 'user-turn' || get().viewPly !== null) return false;

      const baseFen = fenAfter(practice.san.slice(0, practice.plyIndex));
      const result = tryMove(baseFen, move);
      if (!result) return false;

      const gen = generation; // not bumped here — same run, only new-run actions bump.
      const expected = practice.san[practice.plyIndex];

      if (sanEquals(result.san, expected)) {
        playSound(soundForMove(result.move, { check: sanIsCheck(result.san) }));

        const plyIndex = practice.plyIndex + 1;
        const isDone = plyIndex === practice.san.length;
        const status: PracticeStatus = isDone
          ? 'complete'
          : sideToMoveAtPly(plyIndex) === practice.userColor
            ? 'user-turn'
            : 'opponent-turn';

        const key = lineKey(practice.openingId, practice.variationId);
        const progress = get().progress;
        const stats = progress.lines[key] ?? emptyLineStats();
        const streak = progress.streak + 1;
        const newProgress: UserProgress = {
          ...progress,
          totalCorrect: progress.totalCorrect + 1,
          streak,
          bestStreak: Math.max(progress.bestStreak, streak),
          lines: { ...progress.lines, [key]: { ...stats, correctMoves: stats.correctMoves + 1 } },
        };

        set({
          practice: {
            ...practice,
            plyIndex,
            status,
            feedback: 'correct',
            wrongMove: null,
            hintLevel: 0,
            correctCount: practice.correctCount + 1,
          },
          progress: newProgress,
        });
        persistProgress(newProgress);

        window.setTimeout(() => {
          if (generation !== gen) return;
          const p = get().practice;
          if (!p || p.plyIndex !== plyIndex || p.feedback !== 'correct') return;
          set({ practice: { ...p, feedback: null } });
        }, 500);

        if (isDone) {
          completeLine(gen);
        } else if (status === 'opponent-turn') {
          window.setTimeout(() => applyOpponentMove(gen), 450);
        }

        return true;
      }

      // Wrong but legal: show the attempted move briefly, then reset.
      playSound('error');

      const wrongMoveEntry = { ...move, san: result.san };
      const key = lineKey(practice.openingId, practice.variationId);
      const progress = get().progress;
      const stats = progress.lines[key] ?? emptyLineStats();
      const newProgress: UserProgress = {
        ...progress,
        totalWrong: progress.totalWrong + 1,
        streak: 0,
        lines: { ...progress.lines, [key]: { ...stats, wrongMoves: stats.wrongMoves + 1 } },
      };

      set({
        practice: {
          ...practice,
          wrongMove: wrongMoveEntry,
          feedback: 'wrong',
          wrongCount: practice.wrongCount + 1,
        },
        progress: newProgress,
      });
      persistProgress(newProgress);

      window.setTimeout(() => {
        if (generation !== gen) return;
        const p = get().practice;
        if (!p || p.wrongMove !== wrongMoveEntry) return;
        set({ practice: { ...p, wrongMove: null, feedback: p.feedback === 'wrong' ? null : p.feedback } });
      }, 600);

      return true;
    },

    useHint: () => {
      const practice = get().practice;
      if (!practice || practice.status !== 'user-turn' || get().viewPly !== null) return;
      const hintLevel: 0 | 1 | 2 = practice.hintLevel >= 2 ? 2 : ((practice.hintLevel + 1) as 0 | 1 | 2);
      set({ practice: { ...practice, hintLevel } });
    },

    restartLine: () => {
      const practice = get().practice;
      if (!practice) return;

      const gen = bumpGeneration();
      const status: PracticeStatus =
        sideToMoveAtPly(0) === practice.userColor ? 'user-turn' : 'opponent-turn';

      const key = lineKey(practice.openingId, practice.variationId);
      const progress = get().progress;
      const stats = progress.lines[key] ?? emptyLineStats();
      const newProgress: UserProgress = {
        ...progress,
        lines: { ...progress.lines, [key]: { ...stats, attempts: stats.attempts + 1 } },
      };

      set({
        practice: {
          ...practice,
          plyIndex: 0,
          status,
          feedback: null,
          wrongMove: null,
          hintLevel: 0,
          wrongCount: 0,
          correctCount: 0,
        },
        viewPly: null,
        progress: newProgress,
      });
      persistProgress(newProgress);

      if (status === 'opponent-turn') {
        window.setTimeout(() => applyOpponentMove(gen), 600);
      }
    },

    nextLine: () => {
      const practice = get().practice;
      if (!practice) return;

      const variations = get().getVariations(practice.openingId);
      if (variations.length === 0) return;

      const idx = variations.findIndex((v) => v.id === practice.variationId);
      const next = variations[idx === -1 ? 0 : (idx + 1) % variations.length];
      get().startPractice(practice.openingId, next.id);
    },

    toggleFlip: () => {
      const practice = get().practice;
      if (!practice) return;
      set({ practice: { ...practice, flipped: !practice.flipped } });
    },

    exitPractice: () => {
      bumpGeneration();
      set({ practice: null, mode: 'library', viewPly: null });
    },
  };
});
