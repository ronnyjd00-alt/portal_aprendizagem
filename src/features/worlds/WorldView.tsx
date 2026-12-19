import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { computeWorldCoords, WORLD_IDENTITIES, type WorldPhase, type WorldViewProps } from './contract';
import { WorldArtwork } from './WorldArtwork';
import './worlds.css';

const STATE_LABEL: Record<WorldPhase['state'], string> = {
  done: 'Concluída',
  current: 'Atual',
  available: 'Disponível',
  locked: 'Bloqueada',
  planned: 'Em breve',
};

function useIsNight(override?: 'day' | 'night'): boolean {
  const [docNight, setDocNight] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.getAttribute('data-theme') === 'night';
  });
  useEffect(() => {
    if (override || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => {
      setDocNight(document.documentElement.getAttribute('data-theme') === 'night');
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, [override]);
  return override ? override === 'night' : docNight;
}

function useLayoutMode(): 'desktop' | 'portrait' | 'landscape-short' {
  const [size, setSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  if (size.h <= 480 && size.w > size.h) return 'landscape-short';
  if (size.w <= 680) return 'portrait';
  return 'desktop';
}

/**
 * Componente unificado de mundo para qualquer trilha (`sql`, `excel`, `python`, `powerbi`,
 * `english`, `spanish`). Não cria XP, fases nem progresso falso.
 */
export function WorldView({
  trackId,
  worldId,
  title,
  subtitle,
  phases,
  currentPhaseId,
  onOpenPhase,
  onExit,
  theme,
  reducedMotion,
  map3dHref,
  labHref,
  emptyMessage,
  worldSwitcher,
  initialView = 'map',
}: WorldViewProps) {
  const identity = WORLD_IDENTITIES[trackId];
  const isNight = useIsNight(theme);
  const mode = useLayoutMode();
  const [view, setView] = useState<'map' | 'list'>(initialView);
  const [notice, setNotice] = useState<string | null>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [frameSize, setFrameSize] = useState({ w: 960, h: 560 });

  const doneCount = useMemo(() => phases.filter((p) => p.state === 'done').length, [phases]);
  const currentIndex = useMemo(() => {
    if (phases.length === 0) return -1;
    if (currentPhaseId) {
      const idx = phases.findIndex((p) => p.id === currentPhaseId);
      if (idx >= 0) return idx;
    }
    const flagged = phases.findIndex((p) => p.state === 'current');
    if (flagged >= 0) return flagged;
    return phases.findIndex((p) => p.state === 'available');
  }, [phases, currentPhaseId]);

  const frameHeight = mode === 'portrait'
    ? Math.min(1260, Math.max(520, phases.length * 118))
    : mode === 'landscape-short'
      ? 248
      : 560;

  const coords = useMemo(
    () => computeWorldCoords(trackId, phases.length, mode),
    [trackId, phases.length, mode],
  );

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) setFrameSize((p) => (p.w === w && p.h === h ? p : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, frameHeight, mode, phases.length]);

  const activatePhase = useCallback(
    (phase: WorldPhase, idx: number) => {
      if (phase.state === 'locked') {
        const prev = phases[idx - 1];
        setNotice(prev ? `Conclua "${prev.title}" primeiro para liberar "${phase.title}".` : `"${phase.title}" ainda está bloqueada.`);
        return;
      }
      if (phase.state === 'planned') {
        setNotice(`"${phase.title}" está em desenvolvimento e será liberada em breve.`);
        return;
      }
      setNotice(null);
      onOpenPhase(phase.id);
    },
    [onOpenPhase, phases],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      if (notice) {
        setNotice(null);
        return;
      }
      onExit();
      return;
    }
    if (phases.length === 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(phases.length - 1, Math.max(0, (currentIndex >= 0 ? currentIndex : 0) + 1));
      nodeRefs.current[next]?.focus();
    }
  };

  const currentPhase = currentIndex >= 0 ? phases[currentIndex] : undefined;

  return (
    <div
      className="world-root"
      data-world-track={trackId}
      data-world-id={worldId}
      data-reduced-motion={reducedMotion ? 'true' : undefined}
      onKeyDown={handleKeyDown}
    >
      <header className="world-header">
        <div className="world-brand">
          <button type="button" className="world-btn" onClick={onExit} aria-label="Voltar ao portal">
            ←
          </button>
          <div className="world-titles">
            <span className="world-eyebrow">{identity.badge}</span>
            <h1>{title}</h1>
          </div>
        </div>

        <div className="world-actions">
          {map3dHref && (
            <Link to={map3dHref} className="world-btn">
              Visão 3D
            </Link>
          )}
          {labHref && (
            <Link to={labHref} className="world-btn">
              Laboratório
            </Link>
          )}
          {phases.length > 0 && (
            <button
              type="button"
              className={`world-btn ${view === 'list' ? 'world-btn-active' : ''}`}
              aria-pressed={view === 'list'}
              onClick={() => setView((v) => (v === 'map' ? 'list' : 'map'))}
            >
              {view === 'map' ? 'Lista 2D' : 'Ver mapa'}
            </button>
          )}
        </div>
      </header>

      <div className="world-subbar">
        <span>
          {phases.length > 0
            ? `${doneCount}/${phases.length} fases concluídas`
            : 'Em desenvolvimento · nenhuma fase fictícia adicionada'}
        </span>

        {worldSwitcher && worldSwitcher.length > 1 && (
          <div className="world-switcher" role="group" aria-label="Escolher mundo">
            {worldSwitcher.map((ws) => (
              <button
                key={ws.id}
                type="button"
                className={`world-btn ${ws.active ? 'world-btn-primary' : ''}`}
                aria-pressed={ws.active}
                onClick={ws.onSelect}
              >
                {ws.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <main className="world-stage">
        {phases.length === 0 ? (
          <section className="world-empty" aria-label={title}>
            <div className="world-empty-art">
              <WorldArtwork
                trackId={trackId}
                coords={[[18, 72], [50, 56], [82, 34]]}
                width={760}
                height={220}
                isNight={isNight}
                currentIndex={0}
              />
            </div>
            <div className="world-empty-body">
              <img
                src="/mascot/rubi/avatar-512.webp"
                alt="Rubi"
                width={56}
                height={56}
                loading="lazy"
                style={{ borderRadius: '50%', background: '#ffbd54' }}
              />
              <h2>{title}</h2>
              <p>{emptyMessage ?? `${subtitle} As atividades desta trilha ainda estão em desenvolvimento e aparecerão aqui assim que forem publicadas.`}</p>
              <button type="button" className="world-btn world-btn-primary" onClick={onExit}>
                Explorar outras trilhas
              </button>
            </div>
          </section>
        ) : view === 'list' ? (
          <ol className="world-list" aria-label={`Lista de fases de ${title}`}>
            {phases.map((phase, idx) => {
              const locked = phase.state === 'locked' || phase.state === 'planned';
              return (
                <li
                  key={phase.id}
                  className={`world-list-item ${phase.state === 'current' ? 'is-current' : ''}`}
                >
                  <div className="world-list-info">
                    <span className={`world-disc state-${phase.state}`} aria-hidden="true">
                      {phase.state === 'done' ? '★' : locked ? '🔒' : idx + 1}
                    </span>
                    <div>
                      <strong>
                        {idx + 1}. {phase.title}
                      </strong>
                      <small>
                        {phase.description ? `${phase.description} · ` : ''}
                        {STATE_LABEL[phase.state]}
                        {phase.badge ? ` · ${phase.badge}` : ''}
                      </small>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`world-btn ${phase.state === 'current' ? 'world-btn-primary' : ''}`}
                    disabled={locked}
                    onClick={() => activatePhase(phase, idx)}
                  >
                    {phase.state === 'done' ? 'Rever' : locked ? STATE_LABEL[phase.state] : 'Abrir'}
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div
            ref={canvasRef}
            className="world-canvas"
            style={
              mode === 'portrait'
                ? { height: `${(frameHeight / 16).toFixed(2)}rem`, minHeight: `${frameHeight}px` }
                : { height: `${frameHeight}px` }
            }
          >
            <WorldArtwork
              trackId={trackId}
              coords={coords}
              width={frameSize.w}
              height={frameSize.h}
              isNight={isNight}
              currentIndex={currentIndex}
            />
            <div className="world-nodes">
              {phases.map((phase, idx) => {
                const [px, py] = coords[idx];
                const isCurrent = phase.state === 'current';
                const locked = phase.state === 'locked' || phase.state === 'planned';
                return (
                  <button
                    key={phase.id}
                    ref={(el) => {
                      nodeRefs.current[idx] = el;
                    }}
                    type="button"
                    className="world-node"
                    style={{ left: `${px}%`, top: `${py}%` }}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`Fase ${idx + 1}: ${phase.title} (${STATE_LABEL[phase.state]}${phase.badge ? `, ${phase.badge}` : ''})`}
                    onClick={() => activatePhase(phase, idx)}
                  >
                    {isCurrent && (
                      <img
                        src="/mascot/rubi/avatar-512.webp"
                        alt=""
                        width={38}
                        height={38}
                        className="world-rubi-pin"
                      />
                    )}
                    <span className={`world-disc state-${phase.state}`} aria-hidden="true">
                      {phase.state === 'done' ? '★' : locked ? '🔒' : idx + 1}
                    </span>
                    <span className="world-chip">
                      {phase.boss ? '🏁 ' : ''}
                      {phase.title}
                      <span className="world-chip-state">
                        {STATE_LABEL[phase.state]}
                        {phase.badge ? ` · ${phase.badge}` : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {notice && (
        <div className="world-notice" role="status" aria-live="polite">
          <span>{notice}</span>
          <button type="button" className="world-btn" onClick={() => setNotice(null)}>
            OK
          </button>
        </div>
      )}

      <footer className="world-footer">
        <span style={{ fontSize: '0.78rem', color: 'var(--wr-text-2)' }}>
          {identity.landmark} · Modo leve sem WebGL
        </span>
        {currentPhase && currentPhase.state !== 'locked' && currentPhase.state !== 'planned' && (
          <button
            type="button"
            className="world-btn world-btn-primary"
            onClick={() => onOpenPhase(currentPhase.id)}
          >
            Continuar: {currentPhase.title} →
          </button>
        )}
      </footer>
    </div>
  );
}
