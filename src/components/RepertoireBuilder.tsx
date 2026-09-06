/**
 * Repertoire builder: play moves on the board to grow a custom opening tree,
 * navigate the resulting move graph, and annotate individual plies. Reads and
 * writes the `builder` slice of the store exclusively — all tree mutation
 * lives in `useAppStore`; this component only renders the draft and forwards
 * user intent to the store's `builder*` actions.
 */
import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, ListPlus, LogOut, Save, Trash2 } from 'lucide-react';
import type { Color } from '../types';
import { fenAfter, lastMoveOf, movetext } from '../lib/chess';
import { annotationsAlongPath, childrenAtPath, countVariations, nodeAtPath, sansAlongPath } from '../lib/tree';
import { useAppStore } from '../store/useAppStore';
import ChessBoardWrapper from './ChessBoardWrapper';
import MoveList from './MoveList';

const COLOR_OPTIONS: { value: Color; label: string; glyph: string }[] = [
  { value: 'w', label: 'White', glyph: '♔' },
  { value: 'b', label: 'Black', glyph: '♚' },
];

export default function RepertoireBuilder(): JSX.Element | null {
  const builder = useAppStore((s) => s.builder);
  const builderPlayMove = useAppStore((s) => s.builderPlayMove);
  const builderNavigateTo = useAppStore((s) => s.builderNavigateTo);
  const builderStepBack = useAppStore((s) => s.builderStepBack);
  const builderDeleteCurrent = useAppStore((s) => s.builderDeleteCurrent);
  const builderSetAnnotation = useAppStore((s) => s.builderSetAnnotation);
  const builderSetMeta = useAppStore((s) => s.builderSetMeta);
  const saveBuilder = useAppStore((s) => s.saveBuilder);
  const exitBuilder = useAppStore((s) => s.exitBuilder);

  const builderImportLines = useAppStore((s) => s.builderImportLines);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFromCurrent, setImportFromCurrent] = useState(false);
  const [importResult, setImportResult] = useState<{ added: number; errors: string[] } | null>(null);

  const path = builder?.path ?? [];
  const pathKey = path.join('|');

  // A fresh cursor position invalidates any pending "delete this move?" prompt.
  useEffect(() => {
    setConfirmingDelete(false);
  }, [pathKey]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowLeft') return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      )
        return;
      builderStepBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [builderStepBack]);

  if (!builder) return null;

  const { tree, name, eco, description, color, dirty } = builder;

  const sans = sansAlongPath(tree, path);
  const fen = fenAfter(sans);
  const lastMove = lastMoveOf(sans);
  const node = nodeAtPath(tree, path);
  const continuations = childrenAtPath(tree, path);
  const variationCount = countVariations(tree);

  const handleCopyPgn = (): void => {
    navigator.clipboard
      .writeText(movetext(sans))
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {
        // Clipboard access denied/unavailable — nothing sensible to do.
      });
  };

  const handleSave = (): void => {
    void saveBuilder().then(() => {
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1500);
    });
  };

  const handleDone = (): void => {
    if (dirty && !window.confirm('You have unsaved changes. Leave the builder anyway?')) return;
    exitBuilder();
  };

  const handleConfirmDelete = (): void => {
    builderDeleteCurrent();
    setConfirmingDelete(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 pb-12 lg:grid-cols-2 lg:items-start">
      <div className="w-full">
        <ChessBoardWrapper fen={fen} orientation={color} lastMove={lastMove} interactive onMove={builderPlayMove} />
      </div>

      <div className="glass flex flex-col gap-6 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="builder-name" className="mb-1.5 block text-sm text-ink-muted">
              Name
            </label>
            <input
              id="builder-name"
              type="text"
              value={name}
              onChange={(event) => builderSetMeta({ name: event.target.value })}
              placeholder="e.g. My Caro-Kann Repertoire"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
            />
          </div>

          <div>
            <label htmlFor="builder-eco" className="mb-1.5 block text-sm text-ink-muted">
              ECO
            </label>
            <input
              id="builder-eco"
              type="text"
              value={eco}
              onChange={(event) => builderSetMeta({ eco: event.target.value })}
              placeholder="e.g. C50"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 font-mono text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm text-ink-muted">Playing as</span>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => builderSetMeta({ color: option.value })}
                  aria-pressed={color === option.value}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                    color === option.value
                      ? 'border-accent bg-accent/15 text-ink'
                      : 'border-white/10 bg-white/5 text-ink-muted hover:bg-white/10'
                  }`}
                >
                  <span className="text-base leading-none">{option.glyph}</span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="builder-description" className="mb-1.5 block text-sm text-ink-muted">
              Description
            </label>
            <textarea
              id="builder-description"
              value={description}
              onChange={(event) => builderSetMeta({ description: event.target.value })}
              rows={2}
              placeholder="Optional description of this repertoire…"
              className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
            />
          </div>
        </div>

        <p className="text-sm text-ink-muted">
          Recording as {color === 'w' ? 'White' : 'Black'} — play moves on the board to add them.
          <span className="ml-2 text-ink-muted/70">
            {variationCount} {variationCount === 1 ? 'variation' : 'variations'}
          </span>
        </p>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-ink-muted">Position</span>
            <button
              type="button"
              onClick={() => builderNavigateTo([])}
              aria-pressed={path.length === 0}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                path.length === 0
                  ? 'bg-accent text-charcoal'
                  : 'bg-white/10 text-ink-muted hover:bg-white/20 hover:text-ink'
              }`}
            >
              Start
            </button>
          </div>
          <MoveList
            sans={sans}
            annotations={annotationsAlongPath(tree, path)}
            currentPly={sans.length}
            selectedPly={sans.length}
            onSelectPly={(ply) => builderNavigateTo(path.slice(0, ply + 1))}
          />
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-ink-muted">Continuations</span>
          {continuations.length === 0 ? (
            <p className="text-sm text-ink-muted/70">No continuations yet — play a move on the board to add one.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {continuations.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => builderNavigateTo([...path, child.id])}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-accent hover:text-charcoal"
                >
                  {child.san}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="builder-import" className="mb-1.5 block text-sm font-medium text-ink-muted">
            Add moves by text
          </label>
          <textarea
            id="builder-import"
            value={importText}
            onChange={(event) => {
              setImportText(event.target.value);
              setImportResult(null);
            }}
            rows={3}
            placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bb5 a6\nOne variation per line — plain moves or pasted PGN movetext'}
            className="w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 font-mono text-sm text-ink outline-none transition-colors placeholder:font-sans placeholder:text-ink-muted/60 focus:border-accent"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const result = builderImportLines(importText, importFromCurrent);
                setImportResult(result);
                if (result.added > 0 && result.errors.length === 0) setImportText('');
              }}
              disabled={importText.trim().length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ListPlus size={15} />
              Add lines
            </button>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
              <input
                type="checkbox"
                checked={importFromCurrent}
                onChange={(event) => setImportFromCurrent(event.target.checked)}
                className="h-4 w-4 rounded accent-accent"
              />
              Continue from current position
            </label>
          </div>
          {importResult && (
            <div className="mt-2 space-y-1 text-sm">
              {importResult.added > 0 && (
                <p className="text-accent">
                  Added {importResult.added} {importResult.added === 1 ? 'line' : 'lines'} to the tree.
                </p>
              )}
              {importResult.errors.map((error) => (
                <p key={error} className="text-wrong">
                  {error}
                </p>
              ))}
              {importResult.added === 0 && importResult.errors.length === 0 && (
                <p className="text-ink-muted">No moves found in the text.</p>
              )}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="builder-annotation" className="mb-1.5 block text-sm font-medium text-ink-muted">
            Annotation
          </label>
          <textarea
            id="builder-annotation"
            value={node?.annotation ?? ''}
            onChange={(event) => builderSetAnnotation(event.target.value)}
            disabled={path.length === 0}
            placeholder="Add a note for this move…"
            rows={3}
            className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent disabled:cursor-not-allowed disabled:opacity-40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={builderStepBack}
            disabled={path.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft size={15} />
            Back
          </button>

          {confirmingDelete ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-wrong/40 bg-wrong/10 px-3 py-2 text-sm text-ink">
              Delete this move?
              <button
                type="button"
                onClick={handleConfirmDelete}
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
              disabled={path.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:border-wrong/40 hover:text-wrong disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={15} />
              Delete move
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyPgn}
            disabled={sans.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? <Check size={15} className="text-accent" /> : <Copy size={15} />}
            {copied ? 'Copied!' : 'Copy PGN'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saved ? <Check size={15} /> : <Save size={15} />}
            {saved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={handleDone}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
          >
            <LogOut size={15} />
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
