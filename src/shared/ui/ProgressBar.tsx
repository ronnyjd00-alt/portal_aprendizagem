/** Barra contínua (0 a 1) com brilho que corre por dentro. */
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ui-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-label={label}>
      <i style={{ width: `${v * 100}%` }} />
    </div>
  );
}

/** Barra em segmentos, para passos (ex.: onboarding). `current` = passos concluídos. */
export function SegmentedProgress({ total, current, label }: { total: number; current: number; label?: string }) {
  return (
    <div className="ui-segments" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={current} aria-label={label}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < current ? 'done' : ''}>
          <i />
        </span>
      ))}
    </div>
  );
}
