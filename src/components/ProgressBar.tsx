export interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
}

/** Glass track with an animated accent fill; a `value / max` readout sits right-aligned above it. */
export default function ProgressBar({ value, max, label }: ProgressBarProps): JSX.Element {
  const clampedMax = Math.max(max, 0);
  const clampedValue = Math.min(Math.max(value, 0), clampedMax);
  const percent = clampedMax > 0 ? (clampedValue / clampedMax) * 100 : 0;

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-ink-muted">
        <span>{label}</span>
        <span className="tabular-nums text-ink">
          {clampedValue} / {clampedMax}
        </span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.04]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={clampedMax}
        aria-valuenow={clampedValue}
        aria-label={label ?? 'Progress'}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
