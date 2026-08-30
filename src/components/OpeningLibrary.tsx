/**
 * Home screen: the preset openings shipped with the app plus the user's own
 * custom repertoires, each as an expandable glass card. Purely a reader of
 * the store — practice/edit/delete actions call straight into it, mastery is
 * derived from `progress` on every render.
 */
import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  Circle,
  CircleCheck,
  Crown,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Opening, UserProgress, Variation } from '../types';
import { lineKey } from '../types';
import { countVariations } from '../lib/tree';
import { movetext } from '../lib/chess';
import { useAppStore } from '../store/useAppStore';
import NewOpeningDialog from './NewOpeningDialog';

/** How many plies of the movetext preview to show per variation row. */
const PREVIEW_PLIES = 6;

function completionsFor(progress: UserProgress, openingId: string, variationId: string): number {
  return progress.lines[lineKey(openingId, variationId)]?.completions ?? 0;
}

/** Share of an opening's variations with at least one completion, as a rounded percentage. */
function masteryPercent(progress: UserProgress, openingId: string, variations: Variation[]): number {
  if (variations.length === 0) return 0;
  const mastered = variations.filter((v) => completionsFor(progress, openingId, v.id) >= 1).length;
  return Math.round((mastered / variations.length) * 100);
}

/** First not-yet-completed variation, falling back to the first overall. */
function pickPracticeVariation(
  progress: UserProgress,
  openingId: string,
  variations: Variation[]
): Variation | undefined {
  if (variations.length === 0) return undefined;
  return variations.find((v) => completionsFor(progress, openingId, v.id) === 0) ?? variations[0];
}

interface OpeningCardProps {
  opening: Opening;
}

function OpeningCard({ opening }: OpeningCardProps): JSX.Element {
  const progress = useAppStore((s) => s.progress);
  const getVariations = useAppStore((s) => s.getVariations);
  const startPractice = useAppStore((s) => s.startPractice);
  const editOpening = useAppStore((s) => s.editOpening);
  const deleteOpening = useAppStore((s) => s.deleteOpening);

  const [expanded, setExpanded] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const variations = getVariations(opening.id);
  const variationCount = countVariations(opening.tree);
  const mastery = masteryPercent(progress, opening.id, variations);

  const handlePractice = (): void => {
    const variation = pickPracticeVariation(progress, opening.id, variations);
    if (variation) startPractice(opening.id, variation.id);
  };

  const handleDelete = (): void => {
    void deleteOpening(opening.id);
    setConfirmingDelete(false);
  };

  return (
    <div className="glass flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-ink">{opening.name}</h3>
            {opening.eco && (
              <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs text-ink-muted">
                {opening.eco}
              </span>
            )}
          </div>
          {opening.description && (
            <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{opening.description}</p>
          )}
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-ink-muted"
          title={opening.color === 'w' ? 'Play as White' : 'Play as Black'}
        >
          <span className="text-sm leading-none">{opening.color === 'w' ? '♔' : '♚'}</span>
          {opening.color === 'w' ? 'White' : 'Black'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen size={15} />
          {variationCount} {variationCount === 1 ? 'variation' : 'variations'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Award size={15} />
          {mastery}% mastered
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-accent transition-all duration-500"
          style={{ width: `${mastery}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePractice}
          disabled={variations.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Play size={15} />
          Practice
        </button>
        <button
          type="button"
          onClick={() => editOpening(opening.id)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
        >
          <Pencil size={15} />
          {opening.preset ? 'Customize' : 'Edit'}
        </button>

        {!opening.preset &&
          (confirmingDelete ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-wrong/40 bg-wrong/10 px-3 py-1.5 text-sm text-ink">
              Delete this repertoire?
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-wrong px-2.5 py-1 text-xs font-medium text-ink transition hover:brightness-110"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg px-2.5 py-1 text-xs text-ink-muted transition-colors hover:text-ink"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-sm text-ink-muted transition-colors hover:border-wrong/40 hover:text-wrong"
            >
              <Trash2 size={15} />
              Delete
            </button>
          ))}

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="ml-auto inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          {variations.length} {variations.length === 1 ? 'line' : 'lines'}
          <ChevronDown size={16} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {expanded && (
        <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
          {variations.map((variation) => {
            const completions = completionsFor(progress, opening.id, variation.id);
            const preview = movetext(variation.san.slice(0, PREVIEW_PLIES));
            return (
              <div
                key={variation.id}
                className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {completions >= 1 ? (
                      <CircleCheck size={15} className="shrink-0 text-accent" />
                    ) : (
                      <Circle size={15} className="shrink-0 text-ink-muted/40" />
                    )}
                    <span className="truncate text-sm font-medium text-ink">{variation.name}</span>
                    {variation.eco && (
                      <span className="shrink-0 font-mono text-xs text-ink-muted">{variation.eco}</span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                    {preview}
                    {variation.san.length > PREVIEW_PLIES ? ' …' : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted/70">
                    {variation.san.length} {variation.san.length === 1 ? 'ply' : 'plies'} · {completions}{' '}
                    {completions === 1 ? 'completion' : 'completions'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startPractice(opening.id, variation.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-accent hover:text-charcoal"
                >
                  <Play size={13} />
                  Practice
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function OpeningLibrary(): JSX.Element {
  const openings = useAppStore((s) => s.openings);
  const [dialogOpen, setDialogOpen] = useState(false);

  const presets = useMemo(() => openings.filter((o) => o.preset), [openings]);
  const customs = useMemo(() => openings.filter((o) => !o.preset), [openings]);

  return (
    <div className="flex flex-col gap-10 pb-12">
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Crown size={20} className="text-accent" />
          <h2 className="text-lg font-semibold text-ink">Preset openings</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {presets.map((opening) => (
            <OpeningCard key={opening.id} opening={opening} />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen size={20} className="text-accent" />
            <h2 className="text-lg font-semibold text-ink">My repertoires</h2>
          </div>
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover"
          >
            <Plus size={16} />
            Create New Line
          </button>
        </div>

        {customs.length === 0 ? (
          <div className="glass flex flex-col items-center gap-3 px-6 py-12 text-center">
            <div className="rounded-full bg-accent/15 p-3">
              <BookOpen size={28} className="text-accent" />
            </div>
            <h3 className="text-base font-semibold text-ink">Build your own repertoire</h3>
            <p className="max-w-sm text-sm text-ink-muted">
              Create a custom opening line, add your own moves and teaching notes, and drill it just like
              the presets.
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover"
            >
              <Plus size={16} />
              Create New Line
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {customs.map((opening) => (
              <OpeningCard key={opening.id} opening={opening} />
            ))}
          </div>
        )}
      </section>

      <NewOpeningDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
