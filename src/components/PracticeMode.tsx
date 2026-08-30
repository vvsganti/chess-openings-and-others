/**
 * Drills a single variation: shows the board at the live (or browsed-back)
 * position, feeds user moves into `attemptMove`, and surfaces hints, a
 * teaching-note callout, progress, and a completion summary. The store owns
 * all timing/sound/confetti side effects — this component only renders state
 * and dispatches actions.
 */
import { useEffect, useMemo, useState } from 'react';
import { FlipVertical2, Lightbulb, RotateCcw, SkipForward, X } from 'lucide-react';
import type { Color, SquareName } from '../types';
import { fenAfter, lastMoveOf, tryMove, verboseLine } from '../lib/chess';
import { useAppStore } from '../store/useAppStore';
import ChessBoardWrapper from './ChessBoardWrapper';
import MoveList from './MoveList';
import ProgressBar from './ProgressBar';

const opposite = (color: Color): Color => (color === 'w' ? 'b' : 'w');

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
}

const controlBtnClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40';
const primaryBtnClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover';
const secondaryBtnClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-sm text-ink transition-colors hover:bg-white/5';

export default function PracticeMode(): JSX.Element {
  const practice = useAppStore((s) => s.practice);
  const viewPly = useAppStore((s) => s.viewPly);
  const getVariations = useAppStore((s) => s.getVariations);
  const attemptMove = useAppStore((s) => s.attemptMove);
  const useHintAction = useAppStore((s) => s.useHint);
  const restartLine = useAppStore((s) => s.restartLine);
  const nextLine = useAppStore((s) => s.nextLine);
  const toggleFlip = useAppStore((s) => s.toggleFlip);
  const exitPractice = useAppStore((s) => s.exitPractice);
  const setViewPly = useAppStore((s) => s.setViewPly);

  // Tracks whether ChessBoardWrapper's promotion-piece overlay is open, so
  // Escape cancels the dialog instead of exiting the whole practice session.
  const [promotionPending, setPromotionPending] = useState(false);

  const livePly = practice?.plyIndex ?? 0;
  const sanLength = practice?.san.length ?? 0;
  const userColor = practice?.userColor;

  // ----- keyboard shortcuts (H/R/N/F/arrows/Esc), skipped while typing in a field -----
  useEffect(() => {
    if (!practice) return undefined;

    const onKeyDown = (event: KeyboardEvent): void => {
      if (isTypingTarget(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      switch (event.key) {
        case 'h':
        case 'H':
          useHintAction();
          break;
        case 'r':
        case 'R':
          restartLine();
          break;
        case 'n':
        case 'N':
          nextLine();
          break;
        case 'f':
        case 'F':
          toggleFlip();
          break;
        case 'ArrowLeft': {
          event.preventDefault();
          const current = viewPly ?? livePly;
          const next = Math.max(0, current - 1);
          setViewPly(next >= livePly ? null : next);
          break;
        }
        case 'ArrowRight': {
          event.preventDefault();
          const current = viewPly ?? livePly;
          const next = Math.min(livePly, current + 1);
          setViewPly(next >= livePly ? null : next);
          break;
        }
        case 'Escape':
          // While the promotion overlay is open, Escape cancels the dialog
          // (handled by ChessBoardWrapper itself) instead of exiting practice.
          if (!promotionPending) exitPractice();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    practice,
    viewPly,
    livePly,
    promotionPending,
    useHintAction,
    restartLine,
    nextLine,
    toggleFlip,
    exitPractice,
    setViewPly,
  ]);

  const eco = useMemo(() => {
    if (!practice) return undefined;
    return getVariations(practice.openingId).find((v) => v.id === practice.variationId)?.eco;
  }, [getVariations, practice]);

  const showPly = viewPly ?? livePly;
  const baseSans = useMemo(() => (practice ? practice.san.slice(0, showPly) : []), [practice, showPly]);

  const fen = useMemo(() => {
    if (!practice) return '';
    const base = fenAfter(baseSans);
    if (practice.wrongMove && viewPly === null) {
      return tryMove(base, practice.wrongMove)?.fen ?? base;
    }
    return base;
  }, [practice, baseSans, viewPly]);

  const lastMove = practice
    ? ((viewPly === null ? practice.wrongMove : null) ?? lastMoveOf(baseSans))
    : null;
  const feedback = viewPly === null ? (practice?.feedback ?? null) : null;

  const expectedMove = useMemo(() => {
    if (!practice || practice.status !== 'user-turn' || viewPly !== null) return undefined;
    return verboseLine(practice.san)[practice.plyIndex];
  }, [practice, viewPly]);

  const hintSquares: SquareName[] | null = useMemo(() => {
    if (!practice || !expectedMove) return null;
    if (practice.hintLevel === 1) return [expectedMove.from];
    if (practice.hintLevel === 2) return [expectedMove.from, expectedMove.to];
    return null;
  }, [practice, expectedMove]);

  const interactive = practice
    ? practice.status === 'user-turn' && viewPly === null && !practice.wrongMove
    : false;
  const orientation: Color = practice ? (practice.flipped ? opposite(practice.userColor) : practice.userColor) : 'w';

  const teachingNote = useMemo(() => {
    if (!practice) return undefined;
    const noteIndex = showPly - 1;
    return noteIndex >= 0 ? practice.annotations[noteIndex] : undefined;
  }, [practice, showPly]);

  const userParity = userColor === 'b' ? 1 : 0;
  const progressMax = useMemo(() => {
    let count = 0;
    for (let i = 0; i < sanLength; i++) if (i % 2 === userParity) count++;
    return count;
  }, [sanLength, userParity]);
  const progressValue = useMemo(() => {
    let count = 0;
    for (let i = 0; i < livePly; i++) if (i % 2 === userParity) count++;
    return count;
  }, [livePly, userParity]);

  if (!practice) return <></>;

  const expectedSanText = expectedMove ? practice.san[practice.plyIndex] : undefined;

  return (
    <div className="flex flex-col gap-6 pb-12 lg:flex-row lg:items-start">
      <div className="flex flex-col gap-4 lg:flex-1 lg:min-w-0">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-ink">{practice.openingName}</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <span className="truncate">{practice.variationName}</span>
              {eco && (
                <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs">{eco}</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={exitPractice}
            aria-label="Exit practice"
            className={controlBtnClass}
          >
            <X size={16} />
            Exit
          </button>
        </header>

        <ChessBoardWrapper
          fen={fen}
          orientation={orientation}
          lastMove={lastMove}
          feedback={feedback}
          hintSquares={hintSquares}
          interactive={interactive}
          onMove={attemptMove}
          onPromotionPendingChange={setPromotionPending}
          shakeKey={practice.wrongCount}
        />

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={restartLine} className={controlBtnClass}>
            <RotateCcw size={16} />
            Restart
          </button>
          <button type="button" onClick={nextLine} className={controlBtnClass}>
            <SkipForward size={16} />
            Next line
          </button>
          <button
            type="button"
            onClick={toggleFlip}
            aria-pressed={practice.flipped}
            className={`${controlBtnClass} ${practice.flipped ? 'border-accent/40 text-ink' : ''}`}
          >
            <FlipVertical2 size={16} />
            Flip
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:w-[360px] lg:shrink-0">
        {practice.status === 'complete' ? (
          <div className="glass flex flex-col items-center gap-4 p-6 text-center">
            <div className="text-3xl leading-none">🎉</div>
            <h3 className="text-lg font-semibold text-ink">Line complete!</h3>
            <div className="flex gap-8">
              <div>
                <span className="block text-2xl font-semibold text-ink">{practice.san.length}</span>
                <span className="text-xs text-ink-muted">moves in line</span>
              </div>
              <div>
                <span className="block text-2xl font-semibold text-ink">{practice.wrongCount}</span>
                <span className="text-xs text-ink-muted">mistakes</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={restartLine} className={primaryBtnClass}>
                Practice again
              </button>
              <button type="button" onClick={nextLine} className={secondaryBtnClass}>
                Next line
              </button>
              <button type="button" onClick={exitPractice} className={secondaryBtnClass}>
                Back to library
              </button>
            </div>
          </div>
        ) : (
          <div className="glass flex items-center gap-3 p-4">
            {practice.status === 'user-turn' ? (
              <>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
                <span className="text-sm font-medium text-ink">Your move</span>
              </>
            ) : (
              <>
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-ink-muted" />
                <span className="text-sm text-ink-muted">Opponent is playing…</span>
              </>
            )}
          </div>
        )}

        <ProgressBar value={progressValue} max={progressMax} label="Your moves" />

        {teachingNote && (
          <div className="glass border-amber-400/30 bg-amber-400/[0.07] p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-300/80">
              Teaching note
            </p>
            <p className="text-sm leading-relaxed text-ink">{teachingNote}</p>
          </div>
        )}

        <div className="glass flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink-muted">Need a hand?</span>
            <span className="text-xs text-ink-muted">
              {practice.wrongCount} wrong {practice.wrongCount === 1 ? 'try' : 'tries'} this line
            </span>
          </div>
          <button
            type="button"
            onClick={useHintAction}
            disabled={practice.status !== 'user-turn' || viewPly !== null || practice.hintLevel >= 2}
            className={controlBtnClass}
          >
            <Lightbulb size={16} />
            {practice.hintLevel === 0 ? 'Hint' : practice.hintLevel === 1 ? 'Reveal move' : 'Hint used'}
          </button>
          {practice.hintLevel === 2 && expectedSanText && (
            <div className="rounded-xl bg-accent/10 py-3 text-center font-mono text-3xl font-bold tracking-wide text-accent">
              {expectedSanText}
            </div>
          )}
        </div>

        <MoveList
          sans={practice.san}
          annotations={practice.annotations}
          currentPly={practice.plyIndex}
          selectedPly={viewPly ?? practice.plyIndex}
          onSelectPly={(p) => setViewPly(p + 1 >= practice.plyIndex ? null : p + 1)}
          collapsible
        />
      </div>
    </div>
  );
}
