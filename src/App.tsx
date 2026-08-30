import { ChevronLeft } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import OpeningLibrary from './components/OpeningLibrary';
import RepertoireBuilder from './components/RepertoireBuilder';
import PracticeMode from './components/PracticeMode';

/** Short label for the current builder/practice context, shown under the wordmark. */
function useBreadcrumb(): string | null {
  const mode = useAppStore((s) => s.mode);
  const builder = useAppStore((s) => s.builder);
  const practice = useAppStore((s) => s.practice);

  if (mode === 'builder') {
    return builder ? builder.name.trim() || 'New line' : null;
  }
  if (mode === 'practice') {
    return practice ? `${practice.openingName} · ${practice.variationName}` : null;
  }
  return null;
}

export default function App(): JSX.Element {
  const mode = useAppStore((s) => s.mode);
  const ready = useAppStore((s) => s.ready);
  const setMode = useAppStore((s) => s.setMode);
  const exitBuilder = useAppStore((s) => s.exitBuilder);
  const exitPractice = useAppStore((s) => s.exitPractice);
  const breadcrumb = useBreadcrumb();

  const goToLibrary = (): void => {
    if (mode === 'builder') exitBuilder();
    else if (mode === 'practice') exitPractice();
    setMode('library');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-white/[0.04] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-xl leading-none text-accent"
              aria-hidden="true"
            >
              &#9822;
            </span>
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-base font-semibold text-ink">Opening Trainer</span>
              {breadcrumb && (
                <span className="block truncate text-xs text-ink-muted">{breadcrumb}</span>
              )}
            </div>
          </div>

          {mode !== 'library' && (
            <button
              type="button"
              onClick={goToLibrary}
              className="flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-white/10 hover:text-ink"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Library
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {!ready ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
            <span className="animate-pulse-glyph text-5xl text-accent" aria-hidden="true">
              &#9822;
            </span>
            <span className="sr-only">Loading…</span>
          </div>
        ) : mode === 'builder' ? (
          <RepertoireBuilder />
        ) : mode === 'practice' ? (
          <PracticeMode />
        ) : (
          <OpeningLibrary />
        )}
      </main>
    </div>
  );
}
