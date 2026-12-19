import type { ReactNode } from 'react';
import './activity.css';

export function MissionHeader({
  badge,
  title,
  progressLabel,
  onBack,
  backLabel = 'Voltar ao mundo',
}: {
  badge: string;
  title: string;
  progressLabel?: string;
  onBack: () => void;
  backLabel?: string;
}) {
  return (
    <header className="act-header">
      <button type="button" className="act-btn" onClick={onBack}>
        ← {backLabel}
      </button>
      <div className="act-header-meta">
        <span className="act-badge">{badge}</span>
        {progressLabel && <span className="act-progress">{progressLabel}</span>}
      </div>
      <h1 className="act-title">{title}</h1>
    </header>
  );
}

export function ObjectiveCard({ label = 'Objetivo', text }: { label?: string; text: string }) {
  return (
    <section className="act-card" aria-label={label}>
      <span className="act-eyebrow">{label}</span>
      <p className="act-text">{text}</p>
    </section>
  );
}

export function ExerciseFrame({ label = 'Sua resposta', children }: { label?: string; children: ReactNode }) {
  return (
    <section className="act-card act-exercise" aria-label={label}>
      <span className="act-eyebrow">{label}</span>
      {children}
    </section>
  );
}

export function HintDrawer({ hints }: { hints: readonly string[] }) {
  if (hints.length === 0) return null;
  return (
    <details className="act-hints">
      <summary>Ver dicas ({hints.length})</summary>
      <ol>
        {hints.map((h, i) => (
          <li key={i}>{h}</li>
        ))}
      </ol>
    </details>
  );
}

export function FeedbackBanner({
  kind,
  title,
  message,
}: {
  kind: 'success' | 'error' | 'info';
  title: string;
  message: string;
}) {
  return (
    <div className={`act-feedback act-feedback-${kind}`} role="status" aria-live="polite">
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  );
}

export function ResultPanel({
  title = 'Resultado',
  columns,
  rows,
  emptyText = 'Nenhuma linha retornada.',
}: {
  title?: string;
  columns: readonly string[];
  rows: readonly (readonly (string | number | null)[])[];
  emptyText?: string;
}) {
  return (
    <section className="act-card act-result" aria-label={title}>
      <div className="act-result-head">
        <span className="act-eyebrow">{title}</span>
        <span className="act-progress">{rows.length} {rows.length === 1 ? 'linha' : 'linhas'}</span>
      </div>
      {rows.length === 0 ? (
        <p className="act-text">{emptyText}</p>
      ) : (
        <div className="act-table-wrap">
          <table className="act-table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c} scope="col">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td key={ci}>{cell === null ? 'NULL' : String(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function PhaseCompleteCard({
  title,
  summary,
  nextLabel,
  onNext,
  returnLabel = 'Voltar ao mundo',
  onReturn,
}: {
  title: string;
  summary: string;
  nextLabel?: string;
  onNext?: () => void;
  returnLabel?: string;
  onReturn: () => void;
}) {
  return (
    <section className="act-card act-complete" aria-label={title}>
      <img
        src="/mascot/rubi/avatar-512.webp"
        alt="Rubi"
        width={48}
        height={48}
        loading="lazy"
        style={{ borderRadius: '50%', background: '#ffbd54' }}
      />
      <div>
        <h2>{title}</h2>
        <p className="act-text">{summary}</p>
      </div>
      <div className="act-complete-actions">
        {nextLabel && onNext && (
          <button type="button" className="act-btn act-btn-primary" onClick={onNext}>
            {nextLabel}
          </button>
        )}
        <button type="button" className="act-btn" onClick={onReturn}>
          {returnLabel}
        </button>
      </div>
    </section>
  );
}
