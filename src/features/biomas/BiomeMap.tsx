import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BiomeArtworkSvg, RubiMarkerSvg } from './BiomeArtwork';
import { BiomeList } from './BiomeList';
import {
  BIOME_META,
  clampPhaseIndex,
  computeFrameHeight,
  computeLayoutMode,
  computeRouteCoords,
  findCurrentIndex,
} from './layout';
import type { BiomeId, BiomeMapProps, BiomePhase, BiomeViewMode } from './types';
import styles from './BiomeMap.module.css';

function usePrefersReducedMotion(override?: boolean): boolean {
  const [systemReduced, setSystemReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (ev: MediaQueryListEvent) => setSystemReduced(ev.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return override ?? systemReduced;
}

function useIsNightTheme(override?: 'day' | 'night'): boolean {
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

/**
 * Mapa leve e acessível de biomas (`Arquipélago nas Nuvens` / `Floresta dos Rios`) em React + SVG inline.
 * Não mantém fonte própria de XP ou progresso: recebe tudo via `phases` e `currentId`.
 */
export function BiomeMap({
  biome,
  phases,
  currentId,
  onSelect,
  onExit,
  reducedMotion,
  title,
  onBiomeChange,
  theme,
  initialView = 'map',
  className,
}: BiomeMapProps) {
  const [view, setView] = useState<BiomeViewMode>(initialView);
  const [notice, setNotice] = useState<string>('');
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 960, h: 640 });

  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const isReduced = usePrefersReducedMotion(reducedMotion);
  const isNight = useIsNightTheme(theme);
  const meta = BIOME_META[biome];

  const currentIndex = useMemo(() => findCurrentIndex(phases, currentId), [phases, currentId]);
  const [focusedIndex, setFocusedIndex] = useState<number>(() => currentIndex);

  useEffect(() => {
    setFocusedIndex((prev) => {
      if (phases.length === 0) return -1;
      if (currentIndex >= 0 && (prev < 0 || prev >= phases.length)) return currentIndex;
      return clampPhaseIndex(prev, phases.length);
    });
  }, [currentIndex, phases.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const layoutMode = computeLayoutMode(viewportSize.w, viewportSize.h);
  const frameHeight = useMemo(() => computeFrameHeight(phases.length, layoutMode), [phases.length, layoutMode]);
  const coords = useMemo(
    () => computeRouteCoords(phases.length, biome, layoutMode),
    [phases.length, biome, layoutMode],
  );

  // Mantém o viewBox do SVG 1:1 com a caixa renderizada para evitar deslocamento em paisagem/portrait
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) {
        setFrameSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, frameHeight, layoutMode]);

  const scrollToIndex = useCallback(
    (idx: number, focusEl = false) => {
      if (idx < 0 || idx >= phases.length) return;
      const el = nodeRefs.current[idx];
      if (el) {
        el.scrollIntoView?.({
          behavior: isReduced ? 'auto' : 'smooth',
          block: 'center',
          inline: 'center',
        });
        if (focusEl) el.focus();
      }
    },
    [isReduced, phases.length],
  );

  // Garante a fase atual visível ao montar, trocar de bioma ou voltar do modo lista
  useEffect(() => {
    if (view !== 'map' || currentIndex < 0) return;
    const id = window.setTimeout(() => scrollToIndex(currentIndex, false), 40);
    return () => window.clearTimeout(id);
  }, [view, biome, currentIndex, scrollToIndex]);

  const handleActivatePhase = useCallback(
    (phase: BiomePhase, idx: number) => {
      setFocusedIndex(idx);
      if (phase.state === 'locked') {
        const prev = phases[idx - 1];
        setNotice(
          prev
            ? `Conclua "${prev.title}" primeiro para liberar "${phase.title}".`
            : `A etapa "${phase.title}" está bloqueada.`,
        );
        return;
      }
      setNotice('');
      onSelect(phase.id);
    },
    [onSelect, phases],
  );

  const moveFocus = useCallback(
    (delta: number) => {
      if (phases.length === 0) return;
      setFocusedIndex((prev) => {
        const base = prev < 0 ? (currentIndex >= 0 ? currentIndex : 0) : prev;
        const next = clampPhaseIndex(base + delta, phases.length);
        window.requestAnimationFrame(() => scrollToIndex(next, view === 'map'));
        return next;
      });
    },
    [currentIndex, phases.length, scrollToIndex, view],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') {
        if (notice) {
          e.stopPropagation();
          setNotice('');
          return;
        }
        onExit?.();
        return;
      }
      if (view !== 'map' || phases.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus(-1);
      }
    },
    [moveFocus, notice, onExit, phases.length, view],
  );

  const currentPhase = currentIndex >= 0 ? phases[currentIndex] : undefined;
  const rootClasses = [
    styles.root,
    isNight ? styles.themeNight : styles.themeDay,
    isReduced ? styles.reduced : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const viewportClass = [
    styles.viewport,
    layoutMode === 'portrait' ? styles.viewportPortrait : '',
    layoutMode === 'landscape-short' ? styles.viewportLandscape : '',
  ]
    .filter(Boolean)
    .join(' ');

  const switchBiome = (next: BiomeId) => {
    if (next === biome) return;
    setNotice('');
    onBiomeChange?.(next);
  };

  return (
    <div ref={rootRef} className={rootClasses} onKeyDown={handleKeyDown}>
      <header className={styles.header}>
        <div className={styles.brand}>
          {onExit && (
            <button type="button" className={`${styles.btn} ${styles.btnIcon}`} onClick={onExit} aria-label="Voltar">
              ←
            </button>
          )}
          <div className={styles.titleStack}>
            <span className={styles.eyebrow}>{meta.badge}</span>
            <h1 className={styles.title}>{title ?? meta.title}</h1>
          </div>
        </div>

        {onBiomeChange && (
          <div className={styles.biomeSwitch} role="group" aria-label="Escolher bioma">
            <button
              type="button"
              className={`${styles.biomeBtn} ${biome === 'cloud' ? styles.biomeBtnActive : ''}`}
              aria-pressed={biome === 'cloud'}
              onClick={() => switchBiome('cloud')}
            >
              {BIOME_META.cloud.shortLabel}
            </button>
            <button
              type="button"
              className={`${styles.biomeBtn} ${biome === 'river' ? styles.biomeBtnActive : ''}`}
              aria-pressed={biome === 'river'}
              onClick={() => switchBiome('river')}
            >
              {BIOME_META.river.shortLabel}
            </button>
          </div>
        )}

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            aria-pressed={view === 'list'}
            aria-label={view === 'map' ? 'Abrir modo Lista 2D' : 'Voltar ao mapa'}
            title={view === 'map' ? 'Lista 2D' : 'Mapa'}
            onClick={() => setView((v) => (v === 'map' ? 'list' : 'map'))}
          >
            {view === 'map' ? '☰' : '🗺'}
          </button>
        </div>
      </header>

      <main className={styles.stage}>
        {view === 'list' ? (
          <BiomeList
            biome={biome}
            phases={phases}
            currentId={currentId}
            onSelect={handleActivatePhase}
          />
        ) : (
          <section className={viewportClass} aria-label={`Mapa ${meta.title} com ${phases.length} etapas`}>
            {phases.length === 0 ? (
              <div className={styles.emptyState}>Nenhuma etapa cadastrada para este mapa.</div>
            ) : (
              <div
                ref={frameRef}
                className={styles.frame}
                style={{ height: `${frameHeight}px` }}
              >
                <BiomeArtworkSvg
                  biome={biome}
                  coords={coords}
                  currentIndex={currentIndex}
                  width={frameSize.w}
                  height={frameSize.h}
                  isNight={isNight}
                />

                <div className={styles.nodesLayer}>
                  {phases.map((phase, idx) => {
                    const [px, py] = coords[idx];
                    const isCurrent = phase.id === currentId || phase.state === 'current';
                    const effectiveState = isCurrent && phase.state !== 'locked' ? 'current' : phase.state;
                    const discClass =
                      effectiveState === 'done'
                        ? styles.stateDone
                        : effectiveState === 'current'
                          ? styles.stateCurrent
                          : styles.stateLocked;
                    const nodeClass = [
                      styles.phaseNode,
                      effectiveState === 'current' ? styles.phaseNodeCurrent : '',
                      focusedIndex === idx ? styles.phaseNodeFocused : '',
                      phase.boss ? styles.phaseNodeBoss : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                    const statusLabel =
                      effectiveState === 'done'
                        ? 'concluída'
                        : effectiveState === 'current'
                          ? 'etapa atual'
                          : 'bloqueada';

                    return (
                      <button
                        key={phase.id}
                        ref={(el) => {
                          nodeRefs.current[idx] = el;
                        }}
                        type="button"
                        className={nodeClass}
                        style={{ left: `${px}%`, top: `${py}%` }}
                        aria-current={effectiveState === 'current' ? 'step' : undefined}
                        aria-label={`Etapa ${idx + 1}: ${phase.title} (${statusLabel})`}
                        onClick={() => handleActivatePhase(phase, idx)}
                      >
                        {effectiveState === 'current' && (
                          <span className={styles.rubiMarker}>
                            <RubiMarkerSvg size={46} />
                          </span>
                        )}
                        <span className={`${styles.disc} ${discClass}`} aria-hidden="true">
                          {effectiveState === 'done' ? '★' : effectiveState === 'locked' ? '🔒' : idx + 1}
                        </span>
                        <span className={styles.chip}>
                          {phase.boss ? '🏁 ' : ''}
                          {phase.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {notice && (
        <div className={styles.noticeBar} role="status" aria-live="polite" aria-atomic="true">
          <span>{notice}</span>
          <button
            type="button"
            className={styles.noticeDismiss}
            onClick={() => setNotice('')}
            aria-label="Dispensar aviso"
          >
            OK
          </button>
        </div>
      )}

      <footer className={styles.footer}>
        <div className={styles.dockGroup} role="group" aria-label="Navegação sem arrastar">
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={phases.length === 0 || focusedIndex <= 0}
            aria-label="Focar etapa anterior"
            onClick={() => moveFocus(-1)}
          >
            ◀
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={currentIndex < 0}
            aria-label="Ir até a etapa atual"
            onClick={() => {
              setFocusedIndex(currentIndex);
              if (view === 'map') scrollToIndex(currentIndex, true);
            }}
          >
            🦊
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={phases.length === 0 || focusedIndex >= phases.length - 1}
            aria-label="Focar próxima etapa"
            onClick={() => moveFocus(1)}
          >
            ▶
          </button>
        </div>

        <div className={styles.dockGroup}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary} ${styles.playCurrent}`}
            disabled={!currentPhase || currentPhase.state === 'locked'}
            aria-label={currentPhase ? `Abrir etapa atual: ${currentPhase.title}` : 'Nenhuma etapa ativa'}
            onClick={() => currentPhase && handleActivatePhase(currentPhase, currentIndex)}
          >
            {currentPhase ? `▶ Etapa ${currentIndex + 1}` : 'Sem etapas'}
          </button>
        </div>
      </footer>
    </div>
  );
}
