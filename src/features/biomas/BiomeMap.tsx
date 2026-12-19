import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BiomeArtworkSvg, RubiMarkerSvg } from './BiomeArtwork';
import { BiomeList } from './BiomeList';
import { BIOMAS_COPY, normalizeBiomeLocale } from './i18n';
import {
  ALL_BIOMES,
  clampPhaseIndex,
  computeFrameHeight,
  computeLayoutMode,
  computeRouteCoords,
  findCurrentIndex,
} from './layout';
import type { BiomeId, BiomeLocale, BiomeMapProps, BiomePhase, BiomePhaseState, BiomeViewMode } from './types';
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

function useDocumentLocale(override?: BiomeLocale): BiomeLocale {
  const [docLang, setDocLang] = useState<BiomeLocale>(() => {
    if (typeof document === 'undefined') return 'pt';
    return normalizeBiomeLocale(document.documentElement.lang);
  });

  useEffect(() => {
    if (override || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => {
      setDocLang(normalizeBiomeLocale(document.documentElement.lang));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return () => obs.disconnect();
  }, [override]);

  return override ?? docLang;
}

function resolveEffectiveState(phase: BiomePhase, currentId: string | null): BiomePhaseState {
  if (phase.state === 'locked') return 'locked';
  if (phase.id === currentId || phase.state === 'current') return 'current';
  return phase.state;
}

/**
 * Mapa leve e acessível de biomas (`cloud`, `river`, `observatory`) em React + SVG inline.
 * Não mantém XP nem cópia permanente de progresso: consome `phases` e `currentId`.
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
  availableBiomes = ALL_BIOMES,
  theme,
  locale,
  initialView = 'map',
  view: controlledView,
  onViewChange,
  initialFocusId,
  onFocusChange,
  initialScrollTop,
  onScrollChange,
  arrivalKey,
  celebrateKey,
  exitLabel,
  topSlot,
  className,
}: BiomeMapProps) {
  const [internalView, setInternalView] = useState<BiomeViewMode>(initialView);
  const view = controlledView ?? internalView;

  const [notice, setNotice] = useState<{ text: string; kind: 'info' | 'celebrate' } | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 960, h: 620 });

  const viewportRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listCardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const restoredScrollRef = useRef(false);

  const isReduced = usePrefersReducedMotion(reducedMotion);
  const isNight = useIsNightTheme(theme);
  const activeLocale = useDocumentLocale(locale);
  const copy = BIOMAS_COPY[activeLocale];
  const meta = copy.biomes[biome];

  const currentIndex = useMemo(() => findCurrentIndex(phases, currentId), [phases, currentId]);
  const [focusedIndex, setFocusedIndex] = useState<number>(() => {
    if (initialFocusId) {
      const idx = phases.findIndex((p) => p.id === initialFocusId);
      if (idx >= 0) return idx;
    }
    return currentIndex;
  });

  // Sempre que a lista/missão/currentId mudar, reposiciona foco visual e scroll na etapa atual
  useEffect(() => {
    if (phases.length === 0) {
      setFocusedIndex(-1);
      return;
    }
    if (currentIndex >= 0) {
      setFocusedIndex(currentIndex);
    }
  }, [currentId, biome, phases.length, currentIndex]);

  // Microinteração breve e pulável de chegada (desativada com movimento reduzido)
  useEffect(() => {
    if (arrivalKey === undefined || isReduced) return;
    setNotice({ text: copy.arrivalMessage(meta.title), kind: 'info' });
    const id = window.setTimeout(() => {
      setNotice((prev) => (prev?.kind === 'info' ? null : prev));
    }, 2400);
    return () => window.clearTimeout(id);
  }, [arrivalKey, isReduced, copy, meta.title]);

  // Microinteração breve e pulável de conquista
  useEffect(() => {
    if (celebrateKey === undefined || celebrateKey === 0 || isReduced) return;
    setNotice({ text: copy.congratsMessage, kind: 'celebrate' });
    const id = window.setTimeout(() => {
      setNotice((prev) => (prev?.kind === 'celebrate' ? null : prev));
    }, 3200);
    return () => window.clearTimeout(id);
  }, [celebrateKey, isReduced, copy]);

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

  // Mantém viewBox do SVG 1:1 com o container renderizado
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
      const el = view === 'list' ? listCardRefs.current[idx] : nodeRefs.current[idx];
      if (el) {
        el.scrollIntoView?.({
          behavior: isReduced ? 'auto' : 'smooth',
          block: 'center',
          inline: 'center',
        });
        if (focusEl && !(el as HTMLButtonElement).disabled) {
          el.focus();
        }
      }
    },
    [isReduced, phases.length, view],
  );

  // Restaura rolagem salva ao retornar do laboratório; senão garante etapa atual visível
  useEffect(() => {
    if (phases.length === 0) return;
    if (!restoredScrollRef.current && initialScrollTop !== undefined && initialScrollTop > 0 && view === 'map' && viewportRef.current) {
      viewportRef.current.scrollTop = initialScrollTop;
      restoredScrollRef.current = true;
      return;
    }
    restoredScrollRef.current = true;
    if (currentIndex < 0) return;
    const id = window.setTimeout(() => scrollToIndex(currentIndex, false), 50);
    return () => window.clearTimeout(id);
  }, [view, biome, currentId, currentIndex, phases.length, initialScrollTop, scrollToIndex]);

  const setViewMode = useCallback(
    (next: BiomeViewMode) => {
      if (controlledView === undefined) setInternalView(next);
      onViewChange?.(next);
    },
    [controlledView, onViewChange],
  );

  const handleActivatePhase = useCallback(
    (phase: BiomePhase, idx: number) => {
      setFocusedIndex(idx);
      onFocusChange?.(phase.id);
      if (phase.state === 'locked') {
        const prev = phases[idx - 1];
        setNotice({ text: copy.lockedNotice(prev?.title, phase.title), kind: 'info' });
        return;
      }
      setNotice(null);
      onSelect(phase.id);
    },
    [copy, onFocusChange, onSelect, phases],
  );

  const moveFocus = useCallback(
    (delta: number) => {
      if (phases.length === 0) return;
      setFocusedIndex((prev) => {
        const base = prev < 0 ? (currentIndex >= 0 ? currentIndex : 0) : prev;
        const next = clampPhaseIndex(base + delta, phases.length);
        const phase = phases[next];
        if (phase) onFocusChange?.(phase.id);
        window.requestAnimationFrame(() => scrollToIndex(next, true));
        return next;
      });
    },
    [currentIndex, onFocusChange, phases, scrollToIndex],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') {
        if (notice) {
          e.stopPropagation();
          setNotice(null);
          return;
        }
        onExit?.();
        return;
      }
      if (phases.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus(-1);
      }
    },
    [moveFocus, notice, onExit, phases.length],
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
    setNotice(null);
    onBiomeChange?.(next);
  };

  return (
    <div className={rootClasses} data-biome={biome} onKeyDown={handleKeyDown}>
      <header className={styles.header}>
        <div className={styles.brand}>
          {onExit && (
            <button
              type="button"
              className={`${styles.btn} ${styles.btnIcon}`}
              onClick={onExit}
              aria-label={exitLabel ?? copy.back}
              title={exitLabel ?? copy.back}
            >
              ←
            </button>
          )}
          <div className={styles.titleStack}>
            <span className={styles.eyebrow}>{meta.badge}</span>
            <h1 className={styles.title}>{title ?? meta.title}</h1>
          </div>
        </div>

        {onBiomeChange && availableBiomes.length > 1 && (
          <div
            className={`${styles.biomeSwitch} ${availableBiomes.length === 2 ? styles.biomeSwitchTwo : ''}`}
            role="group"
            aria-label={copy.chooseBiome}
          >
            {availableBiomes.map((bId) => (
              <button
                key={bId}
                type="button"
                className={`${styles.biomeBtn} ${biome === bId ? styles.biomeBtnActive : ''}`}
                aria-pressed={biome === bId}
                onClick={() => switchBiome(bId)}
              >
                {copy.biomes[bId].shortLabel}
              </button>
            ))}
          </div>
        )}

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            aria-pressed={view === 'list'}
            aria-label={view === 'map' ? copy.openList : copy.openMap}
            title={view === 'map' ? copy.openList : copy.openMap}
            onClick={() => setViewMode(view === 'map' ? 'list' : 'map')}
          >
            {view === 'map' ? '☰' : '🗺'}
          </button>
        </div>

        {topSlot && <div className={styles.topSlot}>{topSlot}</div>}
      </header>

      <main className={styles.stage}>
        {view === 'list' ? (
          <BiomeList
            biome={biome}
            phases={phases}
            currentId={currentId}
            locale={activeLocale}
            cardRefs={listCardRefs}
            onSelect={handleActivatePhase}
          />
        ) : (
          <section
            ref={viewportRef}
            className={viewportClass}
            aria-label={`${meta.title} — ${phases.length}`}
            onScroll={(e) => onScrollChange?.(Math.round(e.currentTarget.scrollTop))}
          >
            {phases.length === 0 ? (
              <div className={styles.emptyState}>{copy.emptyMap}</div>
            ) : (
              <div
                ref={frameRef}
                className={styles.frame}
                style={
                  layoutMode === 'portrait'
                    ? { height: `${(frameHeight / 16).toFixed(2)}rem`, minHeight: `${frameHeight}px` }
                    : { height: `${frameHeight}px` }
                }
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
                    const effectiveState = resolveEffectiveState(phase, currentId);
                    const discClass =
                      effectiveState === 'done'
                        ? styles.stateDone
                        : effectiveState === 'current'
                          ? styles.stateCurrent
                          : effectiveState === 'available'
                            ? styles.stateAvailable
                            : styles.stateLocked;
                    const nodeClass = [
                      styles.phaseNode,
                      effectiveState === 'current' ? styles.phaseNodeCurrent : '',
                      focusedIndex === idx ? styles.phaseNodeFocused : '',
                      phase.boss ? styles.phaseNodeBoss : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                    const statusText = copy.states[effectiveState];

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
                        aria-label={copy.stepAria(idx + 1, phase.title, statusText, Boolean(phase.reviewSuggested))}
                        onClick={() => handleActivatePhase(phase, idx)}
                      >
                        {effectiveState === 'current' && (
                          <span className={styles.rubiMarker}>
                            <RubiMarkerSvg size={46} />
                          </span>
                        )}
                        <span className={`${styles.disc} ${discClass}`} aria-hidden="true">
                          {effectiveState === 'done'
                            ? '★'
                            : effectiveState === 'locked'
                              ? '🔒'
                              : idx + 1}
                        </span>
                        <span className={styles.chip}>
                          {phase.boss ? '🏁 ' : ''}
                          {phase.title}
                          <span className={styles.chipState}>{statusText}</span>
                          {phase.reviewSuggested && <span className={styles.chipReview}>{copy.reviewBadge}</span>}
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
        <div
          className={`${styles.noticeBar} ${notice.kind === 'celebrate' ? styles.celebrateBar : ''}`}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span>{notice.text}</span>
          <button
            type="button"
            className={styles.noticeDismiss}
            onClick={() => setNotice(null)}
            aria-label={copy.dismissNotice}
          >
            {notice.kind === 'celebrate' ? copy.skipAnimation : copy.dismissNotice}
          </button>
        </div>
      )}

      <footer className={styles.footer}>
        <div className={styles.dockGroup} role="group" aria-label={copy.navNoDrag}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={phases.length === 0 || focusedIndex <= 0}
            aria-label={copy.prevStep}
            onClick={() => moveFocus(-1)}
          >
            ◀
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={currentIndex < 0}
            aria-label={copy.goCurrent}
            onClick={() => {
              setFocusedIndex(currentIndex);
              if (currentPhase) onFocusChange?.(currentPhase.id);
              scrollToIndex(currentIndex, true);
            }}
          >
            🦊
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnIcon}`}
            disabled={phases.length === 0 || focusedIndex >= phases.length - 1}
            aria-label={copy.nextStep}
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
            aria-label={currentPhase ? copy.openCurrentLabel(currentIndex + 1, currentPhase.title) : copy.noSteps}
            onClick={() => currentPhase && handleActivatePhase(currentPhase, currentIndex)}
          >
            {currentPhase ? `▶ ${copy.stepWord} ${currentIndex + 1}` : copy.noSteps}
          </button>
        </div>
      </footer>
    </div>
  );
}
