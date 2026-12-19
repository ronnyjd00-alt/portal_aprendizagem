import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { buildCatalog } from './catalog';
import type { Status } from './types';
import './learn.css';

const TEXT: Record<Status, string> = { available: 'disponível', current: 'próxima', completed: 'concluída', locked: 'bloqueada', in_development: 'em desenvolvimento' };

/** Lista simples de trilhas, mundos e fases com estado real. O visual final (mapa) é do Antigravity e consome buildCatalog(). */
export function LearnHub() {
  const tracks = useMemo(() => buildCatalog(), []);
  return <main className="ln"><Link to="/inicio">← Início</Link><h1>Trilhas</h1>
    {tracks.map((t) => <section key={t.id} className="ln-track" aria-label={t.title}>
      <h2><Link to={`/mundo/${t.id}`}>{t.title} · Abrir mapa</Link> <small>{t.done}/{t.total}</small></h2><p>{t.description}</p>
      {t.engine.simulated && <p className="ln-sim" role="note"><strong>Simulação.</strong> {t.engine.note}</p>}
      {t.worlds.map((w) => <details key={w.id} open={w.status === 'current'}><summary>{w.title} · {w.done}/{w.total}</summary>
        {w.phases.map((p) => <div key={p.id} className={`ln-phase ln-${p.status}`}>
          <span className="ln-badge">{TEXT[p.status]}</span>
          {p.status === 'locked' || p.status === 'in_development' ? <span>{p.title}</span> : <Link to={p.open}>{p.title}</Link>}
          <small>≈ {p.minutes} min{p.level ? ` · ${p.level === 'assisted' ? 'com apoio' : p.level === 'completed' ? 'feita' : 'sozinho'}` : ''}{p.review ? ' · revisão sugerida' : ''}</small>
        </div>)}</details>)}
      <details><summary>Fontes</summary><ul>{t.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>)}</ul></details>
    </section>)}</main>;
}
