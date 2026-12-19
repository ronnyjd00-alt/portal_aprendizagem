import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { track } from './shared/analytics';
import { loadSql } from './engine/sql';
import { buildDemoSql, DEMO_CHOICES, DEMO_SCENES, type DemoJoin } from './features/demo/scenes';
import { RelationDiagram } from './features/demo/RelationDiagram';
import { ResultTable } from './features/demo/ResultTable';
import './demo.css';

export default function Demo() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<DemoJoin | ''>('');
  const [rows, setRows] = useState<string[][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [missed, setMissed] = useState(false);
  const [nextDest, setNextDest] = useState<{ href: string; title: string; reason: string; isReview: boolean }>({
    href: '/mundo/sql',
    title: 'Abrir trilha de SQL',
    reason: 'Continue praticando no mapa de SQL com consultas reais.',
    isReview: false,
  });
  const inFlightRef = useRef(false);
  const answeredRef = useRef<Set<string>>(new Set());

  const scene = DEMO_SCENES[index];
  const sql = (join: string) => buildDemoSql(scene, join);
  const correct = picked === scene.answer;

  // Carrega o catálogo sob demanda apenas ao concluir a 2ª missão (zero peso na abertura fria)
  useEffect(() => {
    if (!correct || index !== 1) return;
    let cancelled = false;
    Promise.all([
      import('./features/learn/catalog'),
      import('./features/journey/recommend'),
    ])
      .then(([cat, rec]) => {
        if (cancelled) return;
        const pickedDest = rec.pickDemoSqlDestination(cat.buildCatalog());
        setNextDest(pickedDest);
      })
      .catch(() => {
        // fallback seguro já definido em nextDest
      });
    return () => {
      cancelled = true;
    };
  }, [correct, index]);

  async function tryJoin(join: DemoJoin) {
    if (busy || correct || inFlightRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setError(false);
    try {
      const SQL = await loadSql();
      const db = new SQL.Database();
      try {
        db.run(`CREATE TABLE ${scene.left}(id INTEGER,nome TEXT); CREATE TABLE ${scene.right}(id INTEGER,${scene.key} INTEGER)`);
        scene.people.forEach((p, i) => db.run(`INSERT INTO ${scene.left} VALUES (?,?)`, [i + 1, p]));
        scene.pairs.forEach((p, i) => db.run(`INSERT INTO ${scene.right} VALUES (?,?)`, [101 + i, p]));
        const execResult = db.exec(`${sql(join)} ORDER BY a.id,b.id`);
        setRows(execResult[0]?.values.map((r) => r.map(String)) ?? []);
      } finally {
        db.close();
      }
      const isFirst = !picked;
      setPicked(join);
      const ok = join === scene.answer;
      if (!ok) setMissed(true);
      const dedupeKey = `${index + 1}:${join}`;
      if (!answeredRef.current.has(dedupeKey)) {
        answeredRef.current.add(dedupeKey);
        track('demo_answer', { phase: index + 1, ok, first: isFirst });
      }
    } catch {
      setError(true);
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  }

  function advanceToLibrary() {
    setIndex(1);
    setPicked('');
    setRows([]);
    setError(false);
    setMissed(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  return (
    <main className="sql-demo" data-scene={scene.id}>
      <article key={scene.id} className={`demo-shell ${index === 1 ? 'demo-shell-library' : ''}`}>
        <header className="demo-top">
          <div className="demo-eyebrow-row">
            <span className="demo-kicker">SQL / MISSÃO GRÁTIS · {index + 1} DE 2</span>
            <span className={`demo-mission-pill ${index === 1 ? 'is-library' : ''}`}>
              {scene.badge}
            </span>
          </div>

          <div className="demo-stepper" aria-hidden="true">
            <span className={`demo-step ${index === 0 ? 'is-active' : 'is-done'}`}>1 · Café</span>
            <span className="demo-step-line" />
            <span className={`demo-step ${index === 1 ? 'is-active' : ''}`}>2 · Biblioteca</span>
          </div>

          <h1>{scene.title}</h1>
          <p className="demo-task">{scene.task}</p>

          <div className="demo-rubi">
            <img
              src="/mascot/rubi/avatar-512.webp"
              alt="Rubi"
              width={44}
              height={44}
              loading="lazy"
              decoding="async"
            />
            <p>{scene.rubiPrompt}</p>
          </div>
        </header>

        <div className="demo-grid">
          <div className="demo-col-visual">
            <RelationDiagram scene={scene} picked={picked} />
          </div>

          <section className="demo-col-action">
            <p className="demo-question">{scene.question}</p>

            <div className="demo-options" role="group" aria-label={scene.question}>
              {DEMO_CHOICES.map((join) => {
                const isSelected = picked === join;
                const isWrongSelected = isSelected && !correct;
                const isRightSelected = isSelected && correct;
                const isHintedRetry = Boolean(picked) && !correct && !isSelected;
                const btnClass = [
                  'demo-choice',
                  isRightSelected ? 'is-correct' : '',
                  isWrongSelected ? 'is-wrong' : '',
                  isHintedRetry ? 'is-retry-hint' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <button
                    key={join}
                    type="button"
                    className={btnClass}
                    aria-pressed={isSelected}
                    disabled={busy || correct}
                    onClick={() => tryJoin(join)}
                  >
                    <span className="demo-choice-sql">{join}</span>
                    {isRightSelected && <span className="demo-choice-tag">Correta</span>}
                    {isWrongSelected && <span className="demo-choice-tag">Tente a outra</span>}
                  </button>
                );
              })}
            </div>

            <div className="demo-live" aria-live="polite">
              {busy && <p className="demo-status">Executando no navegador…</p>}
              {error && (
                <p className="demo-status is-error" role="alert">
                  Falha ao abrir o banco. Recarregue a página e tente novamente.
                </p>
              )}

              {picked && (
                <div className="demo-outcome">
                  <p className={`demo-feedback ${correct ? 'is-correct' : 'is-wrong'}`}>
                    <strong>{correct ? 'Acertou!' : 'Observe o resultado e tente outra vez.'}</strong>{' '}
                    {correct ? scene.correctFeedback : scene.wrongFeedback}
                  </p>

                  {correct && (
                    index === 0 ? (
                      <button type="button" className="demo-cta" onClick={advanceToLibrary}>
                        Testar em outro cenário →
                      </button>
                    ) : (
                      <div className="demo-finish">
                        <p className="demo-finish-note">
                          <strong>O que você praticou:</strong> manter quem não tem par com <code>LEFT JOIN</code> (sem confundir <code>NULL</code> com zero) e filtrar apenas correspondências com <code>INNER JOIN</code>.{' '}
                          {missed
                            ? 'Você resolveu com apoio.'
                            : 'Você resolveu o segundo caso de primeira.'}
                        </p>
                        <p className="demo-finish-note">{nextDest.reason}</p>
                        <Link
                          to={nextDest.href}
                          className="demo-cta"
                          onClick={() => track('demo_continue', { assisted: missed })}
                        >
                          {nextDest.isReview ? `Revisar: ${nextDest.title}` : `Continuar: ${nextDest.title}`} →
                        </Link>
                        <Link
                          to="/aprender"
                          className="demo-secondary-link"
                          style={{ textAlign: 'center', fontWeight: 700, padding: '10px 12px', minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--dm-teal)', textDecoration: 'none' }}
                        >
                          Escolher outra trilha no catálogo
                        </Link>
                      </div>
                    )
                  )}

                  <ResultTable scene={scene} picked={picked} rows={rows} />

                  <details className="demo-sql-details">
                    <summary>Ver consulta SQL executada</summary>
                    <pre className="demo-sql-pre">{sql(picked)}</pre>
                  </details>
                </div>
              )}
            </div>
          </section>
        </div>
      </article>
    </main>
  );
}
