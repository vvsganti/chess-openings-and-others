import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface MoveListProps {
  sans: string[];
  annotations?: (string | undefined)[];
  /** Number of plies actually reached/live (styled solid); only these are rendered. */
  currentPly: number;
  /**
   * Ply COUNT of the displayed position (viewPly ?? currentPly) — i.e. the
   * position shown is "after `selectedPly` plies". The pill that gets
   * highlighted is therefore the move at 0-based index `selectedPly - 1`
   * (the move that produced the displayed position), not `selectedPly`.
   */
  selectedPly: number;
  onSelectPly?: (ply: number) => void;
  /** default true: header with a ChevronDown toggle. */
  collapsible?: boolean;
  title?: string;
}

/** One "N." move-number label, non-interactive. */
function MoveNumber({ n }: { n: number }): JSX.Element {
  return <span className="select-none text-xs text-ink-muted/70">{n}.</span>;
}

/** One clickable ply pill: White/Black move SAN, selected state, annotation dot. */
function PlyPill({
  san,
  ply,
  selected,
  annotation,
  onSelectPly,
}: {
  san: string;
  ply: number;
  selected: boolean;
  annotation?: string;
  onSelectPly?: (ply: number) => void;
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelectPly?.(ply)}
      title={annotation}
      aria-current={selected ? 'true' : undefined}
      className={`relative inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium transition-colors ${
        selected
          ? 'bg-accent text-charcoal'
          : 'text-ink hover:bg-white/10'
      } ${onSelectPly ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {san}
      {annotation && (
        <span
          aria-hidden="true"
          className={`h-1 w-1 rounded-full ${selected ? 'bg-charcoal/60' : 'bg-accent'}`}
        />
      )}
    </button>
  );
}

/**
 * Renders numbered move pairs for the first `currentPly` plies only — later
 * plies (the rest of a practice line) must never leak, so callers control
 * what's visible by controlling `currentPly`/`sans` length.
 */
export default function MoveList({
  sans,
  annotations,
  currentPly,
  selectedPly,
  onSelectPly,
  collapsible = true,
  title = 'Moves',
}: MoveListProps): JSX.Element {
  const [expanded, setExpanded] = useState(true);
  const visiblePlies = Math.max(0, Math.min(currentPly, sans.length));

  const pairs: { number: number; white?: number; black?: number }[] = [];
  for (let ply = 0; ply < visiblePlies; ply += 2) {
    pairs.push({
      number: Math.floor(ply / 2) + 1,
      white: ply,
      black: ply + 1 < visiblePlies ? ply + 1 : undefined,
    });
  }

  const showList = !collapsible || expanded;

  return (
    <div className="glass overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5">
        <span className="text-sm font-semibold text-ink">{title}</span>
        {collapsible && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-white/10 hover:text-ink"
            aria-label={expanded ? `Collapse ${title.toLowerCase()}` : `Expand ${title.toLowerCase()}`}
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>
      <div className={showList ? 'block' : 'hidden'}>
        {visiblePlies === 0 ? (
          <p className="px-4 pb-3 text-sm text-ink-muted/70">No moves yet</p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 px-4 pb-3">
            {pairs.map((pair) => (
              <span key={pair.number} className="inline-flex items-center gap-1">
                <MoveNumber n={pair.number} />
                {pair.white !== undefined && (
                  <PlyPill
                    san={sans[pair.white]}
                    ply={pair.white}
                    selected={selectedPly - 1 === pair.white}
                    annotation={annotations?.[pair.white]}
                    onSelectPly={onSelectPly}
                  />
                )}
                {pair.black !== undefined && (
                  <PlyPill
                    san={sans[pair.black]}
                    ply={pair.black}
                    selected={selectedPly - 1 === pair.black}
                    annotation={annotations?.[pair.black]}
                    onSelectPly={onSelectPly}
                  />
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
