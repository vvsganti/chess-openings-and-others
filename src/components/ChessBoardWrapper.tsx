/**
 * Controlled chess board: renders `props.fen`, drives click-to-move and
 * drag-and-drop through `../lib/chess`'s pure helpers, and reports every
 * attempted move (drag or click) via `onMove`. The board never mutates its
 * own position optimistically — the caller updates `fen` and this component
 * simply re-renders.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import type { Color, MoveCoords, PromotionPiece, SquareName } from '../types';
import { isPromotion, legalTargets, tryMove, turnOf } from '../lib/chess';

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
  /** Fired whenever the promotion-piece overlay opens/closes, so a parent can suppress its own Escape handling. */
  onPromotionPendingChange?: (pending: boolean) => void;
  /** Changes on every wrong attempt so the shake animation restarts even on back-to-back mistakes. */
  shakeKey?: number;
}

type SquareStyle = Record<string, string | number>;
type SquareStyleMap = Record<string, SquareStyle>;

const MIN_BOARD_WIDTH = 200;

const PROMOTION_CHOICES: { piece: PromotionPiece; whiteGlyph: string; blackGlyph: string; label: string }[] = [
  { piece: 'q', whiteGlyph: '♕', blackGlyph: '♛', label: 'Queen' },
  { piece: 'r', whiteGlyph: '♖', blackGlyph: '♜', label: 'Rook' },
  { piece: 'b', whiteGlyph: '♗', blackGlyph: '♝', label: 'Bishop' },
  { piece: 'n', whiteGlyph: '♘', blackGlyph: '♞', label: 'Knight' },
];

/** Local (component-scoped) keyframes for the hint pulse — index.css belongs to the shell module. */
const HINT_PULSE_STYLE = `
@keyframes cbw-hint-pulse {
  0%, 100% { box-shadow: inset 0 0 0 2px rgba(129,182,76,.9); }
  50% { box-shadow: inset 0 0 0 5px rgba(129,182,76,.35); }
}
`;

/** Shallow-merges a style layer onto an accumulator, per square, later properties winning. */
function applyLayer(acc: SquareStyleMap, layer: Record<string, SquareStyle | undefined>): void {
  for (const [square, style] of Object.entries(layer)) {
    if (!style) continue;
    acc[square] = { ...acc[square], ...style };
  }
}

export default function ChessBoardWrapper({
  fen,
  orientation,
  lastMove = null,
  feedback = null,
  hintSquares = null,
  interactive,
  onMove,
  onPromotionPendingChange,
  shakeKey,
}: ChessBoardWrapperProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boardWidth, setBoardWidth] = useState(MIN_BOARD_WIDTH);
  const [selected, setSelected] = useState<SquareName | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: SquareName; to: SquareName } | null>(null);

  // Any change to the displayed position or interactivity invalidates local selection state.
  useEffect(() => {
    setSelected(null);
    setPendingPromotion(null);
  }, [fen, interactive]);

  // Let a parent (e.g. PracticeMode) know the promotion overlay is open, so it can
  // suppress its own Escape-to-exit handling while this dialog owns the keypress.
  useEffect(() => {
    onPromotionPendingChange?.(pendingPromotion !== null);
  }, [pendingPromotion, onPromotionPendingChange]);

  // Escape cancels the promotion overlay (standard dialog-cancel affordance) instead
  // of leaking through to a parent's global Escape handler.
  useEffect(() => {
    if (!pendingPromotion) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setPendingPromotion(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPromotion]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setBoardWidth(Math.max(MIN_BOARD_WIDTH, Math.floor(entry.contentRect.width)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectedTargets = useMemo(
    () => (selected ? legalTargets(fen, selected) : []),
    [fen, selected]
  );

  const commitMove = (move: MoveCoords): boolean => (onMove ? onMove(move) : false);

  /** Shared by click and drag: shows the promotion overlay for promotion moves, otherwise commits directly. */
  const attemptMove = (from: SquareName, to: SquareName): boolean => {
    if (isPromotion(fen, from, to)) {
      // isPromotion only matches moves chess.js already finds legal for `from`, so no extra
      // legality check is needed before handing control to the promotion overlay.
      setPendingPromotion({ from, to });
      return false;
    }
    return commitMove({ from, to });
  };

  const handleSquareClick = (square: string): void => {
    if (!interactive || pendingPromotion) return;
    const sq: SquareName = square;
    if (selected === sq) {
      setSelected(null);
      return;
    }
    if (selected && selectedTargets.includes(sq)) {
      attemptMove(selected, sq);
      setSelected(null);
      return;
    }
    setSelected(legalTargets(fen, sq).length > 0 ? sq : null);
  };

  const handlePieceDrop = (sourceSquare: string, targetSquare: string): boolean => {
    if (!interactive || pendingPromotion) return false;
    setSelected(null);
    return attemptMove(sourceSquare, targetSquare);
  };

  const choosePromotion = (promotion: PromotionPiece): void => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    commitMove({ from, to, promotion });
  };

  const isCaptureTarget = (from: SquareName, to: SquareName): boolean => {
    const promotion = isPromotion(fen, from, to) ? 'q' : undefined;
    const probe = tryMove(fen, { from, to, promotion });
    return probe !== null && probe.move.isCapture();
  };

  const squareStyles = useMemo<SquareStyleMap>(() => {
    const styles: SquareStyleMap = {};

    if (selected) {
      const targetLayer: Record<string, SquareStyle> = {};
      for (const target of selectedTargets) {
        targetLayer[target] = isCaptureTarget(selected, target)
          ? {
              background:
                'radial-gradient(circle, transparent 0%, transparent 72%, rgba(20,20,20,.35) 72%, rgba(20,20,20,.35) 85%, transparent 85%)',
            }
          : { background: 'radial-gradient(circle, rgba(20,20,20,.3) 21%, transparent 22%)' };
      }
      applyLayer(styles, targetLayer);
    }

    if (lastMove) {
      applyLayer(styles, {
        [lastMove.from]: { backgroundColor: 'rgba(255,213,79,.35)' },
        [lastMove.to]: { backgroundColor: 'rgba(255,213,79,.35)' },
      });
    }

    if (selected) {
      applyLayer(styles, { [selected]: { backgroundColor: 'rgba(255,255,255,.25)' } });
    }

    if (hintSquares) {
      const hintLayer: Record<string, SquareStyle> = {};
      for (const sq of hintSquares) {
        hintLayer[sq] = { animation: 'cbw-hint-pulse 1.4s ease-in-out infinite' };
      }
      applyLayer(styles, hintLayer);
    }

    if (feedback && lastMove) {
      const animation = feedback === 'correct' ? 'flash-green 500ms ease-out' : 'flash-red 500ms ease-out';
      applyLayer(styles, {
        [lastMove.from]: { animation },
        [lastMove.to]: { animation },
      });
    }

    return styles;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, selectedTargets, lastMove, hintSquares, feedback, fen]);

  const promotionSide: Color = pendingPromotion ? turnOf(fen) : 'w';

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-[min(92vw,640px)] aspect-square">
      <style>{HINT_PULSE_STYLE}</style>
      <div
        key={feedback === 'wrong' ? shakeKey : undefined}
        className={feedback === 'wrong' ? 'h-full w-full animate-shake' : 'h-full w-full'}
      >
        <Chessboard
          id="main-board"
          position={fen}
          boardWidth={boardWidth}
          onPieceDrop={handlePieceDrop}
          onSquareClick={handleSquareClick}
          onPromotionCheck={() => false}
          boardOrientation={orientation === 'w' ? 'white' : 'black'}
          customSquareStyles={squareStyles}
          customDarkSquareStyle={{ backgroundColor: 'var(--color-board-dark)' }}
          customLightSquareStyle={{ backgroundColor: 'var(--color-board-light)' }}
          customBoardStyle={{ borderRadius: '8px', boxShadow: '0 8px 32px rgba(0,0,0,0.35)' }}
          arePiecesDraggable={interactive}
          animationDuration={200}
        />
      </div>

      {pendingPromotion && (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setPendingPromotion(null)}
        >
          <div
            className="glass flex gap-2 p-3"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-label="Choose promotion piece"
          >
            {PROMOTION_CHOICES.map(({ piece, whiteGlyph, blackGlyph, label }) => (
              <button
                key={piece}
                type="button"
                aria-label={`Promote to ${label}`}
                onClick={() => choosePromotion(piece)}
                className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-3xl leading-none text-ink transition-colors hover:bg-accent/30 sm:h-14 sm:w-14 sm:text-4xl"
              >
                {promotionSide === 'w' ? whiteGlyph : blackGlyph}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
