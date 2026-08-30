/**
 * Modal for starting a brand-new custom repertoire: a name and a color, then
 * straight into the builder. Purely local UI state — the only store action it
 * touches is `startBuilder`.
 */
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Color } from '../types';
import { useAppStore } from '../store/useAppStore';

interface NewOpeningDialogProps {
  open: boolean;
  onClose: () => void;
}

const COLOR_OPTIONS: { value: Color; label: string; glyph: string }[] = [
  { value: 'w', label: 'White', glyph: '♔' },
  { value: 'b', label: 'Black', glyph: '♚' },
];

export default function NewOpeningDialog({ open, onClose }: NewOpeningDialogProps): JSX.Element | null {
  const startBuilder = useAppStore((s) => s.startBuilder);

  const [name, setName] = useState('');
  const [color, setColor] = useState<Color>('w');
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Reset the draft and focus the name field each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setName('');
    setColor('w');
    const id = window.setTimeout(() => nameInputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  if (!open) return null;

  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0;

  const handleCreate = (): void => {
    if (!canSubmit) return;
    startBuilder(trimmedName, color);
    onClose();
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    handleCreate();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-opening-dialog-title"
        onKeyDown={handleKeyDown}
        className="glass w-full max-w-md p-6"
      >
        <h2 id="new-opening-dialog-title" className="text-lg font-semibold text-ink">
          Create New Line
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Start a fresh repertoire from the starting position.</p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
          <div>
            <label htmlFor="new-opening-name" className="mb-1.5 block text-sm text-ink-muted">
              Name
            </label>
            <input
              ref={nameInputRef}
              id="new-opening-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. My Caro-Kann Repertoire"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-accent"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm text-ink-muted">Play as</span>
            <div className="grid grid-cols-2 gap-3">
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setColor(option.value)}
                  aria-pressed={color === option.value}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-4 transition-colors ${
                    color === option.value
                      ? 'border-accent bg-accent/15 text-ink'
                      : 'border-white/10 bg-white/5 text-ink-muted hover:bg-white/10'
                  }`}
                >
                  <span className="text-3xl leading-none">{option.glyph}</span>
                  <span className="text-sm font-medium">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-1 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-accent"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
