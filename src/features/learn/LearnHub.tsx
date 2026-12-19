import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { buildCatalog } from './catalog';
import { WORLD_IDENTITIES, type WorldTrackId } from '../worlds/contract';
import { WorldArtwork } from '../worlds/WorldArtwork';
import type { Status } from './types';
import './learn.css';

const STATUS_TEXT: Record<Status, string> = {
  available: 'disponível',
  current: 'próxima',
  completed: 'concluída',
  locked: 'bloqueada',
  in_development: 'em desenvolvimento',
};

/** Galeria de seis cenas originais consumindo `buildCatalog()` em tempo real (sem WebGL simultâneo). */
export function LearnHub() {
  const tracks = useMemo(() => buildCatalog(), []);
  const totalDone = tracks.reduce((s, t) => s + t.done, 0);
  const totalPhases = tracks.reduce((s, t) => s + t.total, 0);

  return (
    <main className="ln lnh-page">
      <header className="lnh-header">
        <div className="lnh-header-top">
          <Link to="/inicio" className="lnh-back">
            ← Início
          </Link>
          <span className="lnh-overall">
            {totalDone}/{totalPhases} fases concluídas
          </span>
        </div>
        <h1>Escolha seu mundo</h1>
        <p className="lnh-sub">
          Seis trilhas com progresso real salvo neste aparelho. Abra o mapa visual ou siga direto pela próxima fase.
        </p>
      </header>

      <section className="lnh-grid" aria-label="Catálogo de trilhas">
        {tracks.map((t) => {
          const identity = WORLD_IDENTITIES[t.id as WorldTrackId];
          const pct = t.total > 0 ? Math.round((t.done / t.total) * 100) : 0;
          const nextPhase = t.worlds
            .flatMap((w) => w.phases)
            .find((p) => p.status === 'current' || p.status === 'available');
          const allDone = t.total > 0 && t.done === t.total;

          return (
            <article key={t.id} className={`lnh-card lnh-card-${t.id}`} aria-label={t.title}>
              <Link to={`/mundo/${t.id}`} className="lnh-scene" aria-label={`Abrir mapa de ${t.title}`}>
                <WorldArtwork
                  trackId={t.id as WorldTrackId}
                  coords={[[16, 76], [48, 56], [82, 30]]}
                  width={420}
                  height={160}
                  isNight={false}
                  currentIndex={allDone ? 3 : t.done > 0 ? 1 : 0}
                />
                <span className="lnh-scene-badge">{identity.worldName}</span>
                {t.engine.simulated && (
                  <span className="lnh-scene-sim">Simulação</span>
                )}
              </Link>

              <div className="lnh-body">
                <div className="lnh-title-row">
                  <h2>{t.title}</h2>
                  <span className="lnh-count">
                    {t.done}/{t.total}
                  </span>
                </div>

                <p className="lnh-goal">
                  {t.objectives[0] ?? t.description}
                </p>

                <div className="lnh-progress" aria-label={`Progresso de ${t.title}: ${t.done} de ${t.total} fases`}>
                  <span style={{ width: `${pct}%`, background: identity.accent }} />
                </div>

                <details className="lnh-format">
                  <summary>{{sql:'Consultas com SQLite', excel:'Planilha interativa', python:'Código passo a passo', powerbi:'Painéis interativos', english:'Conversas por texto', spanish:'Conversas por texto'}[t.id]}</summary>
                  <p className="lnh-sim-note" role="note">{t.engine.note}</p>
                </details>

                <div className="lnh-actions">
                  {nextPhase ? (
                    <Link to={nextPhase.open} className="lnh-btn lnh-btn-primary">
                      {t.done > 0 ? 'Continuar' : 'Começar'} →
                    </Link>
                  ) : (
                    <Link to={`/mundo/${t.id}`} className="lnh-btn lnh-btn-primary">
                      {allDone ? 'Rever trilha' : 'Abrir mundo'} →
                    </Link>
                  )}
                  <Link to={`/mundo/${t.id}`} className="lnh-btn">
                    Abrir mapa
                  </Link>
                </div>

                <details className="lnh-details">
                  <summary>
                    Ver fases ({t.worlds.length} {t.worlds.length === 1 ? 'mundo' : 'mundos'})
                  </summary>
                  <div className="lnh-worlds">
                    {t.worlds.map((w) => (
                      <div key={w.id} className="lnh-world-block">
                        <strong>
                          {w.title} · {w.done}/{w.total}
                        </strong>
                        <ul>
                          {w.phases.map((p) => {
                            const locked = p.status === 'locked' || p.status === 'in_development';
                            return (
                              <li key={p.id} className={`ln-phase ln-${p.status}`}>
                                <span className="ln-badge">{STATUS_TEXT[p.status]}</span>
                                {locked ? <span>{p.title}</span> : <Link to={p.open}>{p.title}</Link>}
                                <small>
                                  ≈ {p.minutes} min
                                  {p.level
                                    ? ` · ${p.level === 'assisted' ? 'com apoio' : p.level === 'completed' ? 'feita' : 'sozinho'}`
                                    : ''}
                                  {p.review ? ' · revisão sugerida' : ''}
                                </small>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                    <p className="lnh-estimate">{t.estimateNote}</p>
                    <details className="lnh-sources">
                      <summary>Fontes e referências</summary>
                      <ul>
                        {t.sources.map((s) => (
                          <li key={s.url}>
                            <a href={s.url} target="_blank" rel="noreferrer noopener">
                              {s.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                </details>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
