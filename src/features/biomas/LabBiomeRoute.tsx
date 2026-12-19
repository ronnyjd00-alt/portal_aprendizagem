import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import rawMissions from '../../../handoffs/2026-12-19-claude-missoes-v2/missoes.json?raw';
import { BiomeMap } from './BiomeMap';
import { BIOMAS_COPY, normalizeBiomeLocale } from './i18n';
import {
  buildLabStepUrl,
  buildMissionPhases,
  defaultBiomeForMission,
  getMissionTitle,
  isBiomeId,
  parseLabMapParams,
  parseLabMissions,
  readAdaptiveReviewIds,
  readLabProgress,
  readNavSnapshot,
  writeNavSnapshot,
} from './labAdapter';
import type { BiomeId, BiomeViewMode } from './types';
import styles from './BiomeMap.module.css';

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * Rota `/laboratorio/mapa?missao=<ID>&bioma=cloud|river|observatory`.
 * Lê `portal.laboratorio.v2` e `ADAPTIVE_KEY` em modo somente leitura, sem iframe e sem WebGL.
 */
export function LabBiomeRoute() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { i18n } = useTranslation();
  const locale = normalizeBiomeLocale(i18n.language);
  const copy = BIOMAS_COPY[locale];

  const missions = useMemo(() => parseLabMissions(rawMissions), []);
  const { mission, biome: urlBiome } = useMemo(
    () => parseLabMapParams(searchParams.toString(), missions),
    [searchParams, missions],
  );

  const [progress, setProgress] = useState<Record<string, string>>(() => readLabProgress(safeLocalStorage()));
  const [reviewIds, setReviewIds] = useState<ReadonlySet<string>>(() => readAdaptiveReviewIds(safeLocalStorage()));
  const [celebrateKey, setCelebrateKey] = useState(0);
  const prevDoneRef = useRef<{ missionId: string; count: number } | null>(null);

  const refreshReadOnlyProgress = useCallback(() => {
    const storage = safeLocalStorage();
    setProgress(readLabProgress(storage));
    setReviewIds(readAdaptiveReviewIds(storage));
  }, []);

  // Relê o progresso real sempre que a rota recebe foco, volta do histórico ou outro tab altera storage
  useEffect(() => {
    refreshReadOnlyProgress();
    const onFocus = () => refreshReadOnlyProgress();
    const onVis = () => {
      if (!document.hidden) refreshReadOnlyProgress();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', refreshReadOnlyProgress);
    window.addEventListener('popstate', refreshReadOnlyProgress);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', refreshReadOnlyProgress);
      window.removeEventListener('popstate', refreshReadOnlyProgress);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [refreshReadOnlyProgress]);

  const savedNav = useMemo(
    () => (mission ? readNavSnapshot(mission.id, safeSessionStorage()) : null),
    [mission],
  );

  const [view, setView] = useState<BiomeViewMode>(() => savedNav?.view ?? 'map');
  const [focusedId, setFocusedId] = useState<string | null>(() => savedNav?.focusedId ?? null);
  const [scrollTop, setScrollTop] = useState<number>(() => savedNav?.scrollTop ?? 0);

  // Mantém estado de UI sincronizado ao trocar de missão
  useEffect(() => {
    if (!mission) return;
    const snap = readNavSnapshot(mission.id, safeSessionStorage());
    setView(snap?.view ?? 'map');
    setFocusedId(snap?.focusedId ?? null);
    setScrollTop(snap?.scrollTop ?? 0);
  }, [mission]);

  // Se o parâmetro bioma não veio na URL e existe preferência efêmera na sessão, mantém o da URL quando válido
  const activeBiome: BiomeId = searchParams.get('bioma') && isBiomeId(searchParams.get('bioma'))
    ? urlBiome
    : (savedNav?.biome ?? (mission ? defaultBiomeForMission(mission.id) : 'cloud'));

  const phases = useMemo(
    () => (mission ? buildMissionPhases(mission, progress, reviewIds, locale) : []),
    [mission, progress, reviewIds, locale],
  );

  const doneCount = useMemo(() => phases.filter((p) => p.state === 'done').length, [phases]);

  // Dispara microinteração breve de conquista apenas quando o total real concluído aumenta na MESMA missão
  useEffect(() => {
    if (!mission) {
      prevDoneRef.current = null;
      return;
    }
    const prev = prevDoneRef.current;
    if (prev && prev.missionId === mission.id && doneCount > prev.count) {
      setCelebrateKey((k) => k + 1);
    }
    prevDoneRef.current = { missionId: mission.id, count: doneCount };
  }, [mission, doneCount]);

  const currentId = useMemo(() => {
    const cur = phases.find((p) => p.state === 'current');
    if (cur) return cur.id;
    const rev = phases.find((p) => p.reviewSuggested);
    if (rev) return rev.id;
    return phases[phases.length - 1]?.id ?? null;
  }, [phases]);

  const persistUi = useCallback(
    (patch: Partial<{ biome: BiomeId; view: BiomeViewMode; focusedId: string | null; scrollTop: number }>) => {
      if (!mission) return;
      writeNavSnapshot(
        mission.id,
        {
          biome: patch.biome ?? activeBiome,
          view: patch.view ?? view,
          focusedId: patch.focusedId !== undefined ? patch.focusedId : focusedId,
          scrollTop: patch.scrollTop ?? scrollTop,
        },
        safeSessionStorage(),
      );
    },
    [mission, activeBiome, view, focusedId, scrollTop],
  );

  const handleBiomeChange = useCallback(
    (next: BiomeId) => {
      if (!mission) return;
      persistUi({ biome: next });
      setSearchParams({ missao: mission.id, bioma: next }, { replace: true });
    },
    [mission, persistUi, setSearchParams],
  );

  const handleMissionChange = useCallback(
    (nextMissionId: string) => {
      const snap = readNavSnapshot(nextMissionId, safeSessionStorage());
      const nextBiome = snap?.biome ?? defaultBiomeForMission(nextMissionId);
      setSearchParams({ missao: nextMissionId, bioma: nextBiome });
    },
    [setSearchParams],
  );

  const handleViewChange = useCallback(
    (next: BiomeViewMode) => {
      setView(next);
      persistUi({ view: next });
    },
    [persistUi],
  );

  const handleFocusChange = useCallback(
    (id: string) => {
      setFocusedId(id);
      persistUi({ focusedId: id });
    },
    [persistUi],
  );

  const handleScrollChange = useCallback(
    (top: number) => {
      setScrollTop(top);
      persistUi({ scrollTop: top });
    },
    [persistUi],
  );

  if (!mission) {
    return (
      <main className={`${styles.root} ${styles.themeDay}`} style={{ justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <p role="alert">{copy.loadError}</p>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => navigate('/laboratorio')}>
          {copy.backToLab}
        </button>
      </main>
    );
  }

  const missionSlot = (
    <div role="group" aria-label={copy.missionSelector} style={{ display: 'flex', gap: 6 }}>
      {missions.map((m) => {
        const done = m.decisoes.filter((d) => Boolean(progress[d.id])).length;
        const active = m.id === mission.id;
        return (
          <button
            key={m.id}
            type="button"
            className={`${styles.missionPill} ${active ? styles.missionPillActive : ''}`}
            aria-pressed={active}
            onClick={() => handleMissionChange(m.id)}
          >
            <span>{getMissionTitle(m, locale)}</span>
            <span className={styles.missionCount}>
              {done}/{m.decisoes.length}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div style={{ width: '100vw', height: '100dvh' }}>
      <BiomeMap
        biome={activeBiome}
        title={getMissionTitle(mission, locale)}
        phases={phases}
        currentId={currentId}
        locale={locale}
        view={view}
        onViewChange={handleViewChange}
        onBiomeChange={handleBiomeChange}
        initialFocusId={focusedId}
        onFocusChange={handleFocusChange}
        initialScrollTop={scrollTop}
        onScrollChange={handleScrollChange}
        arrivalKey={`${mission.id}:${activeBiome}`}
        celebrateKey={celebrateKey}
        exitLabel={copy.backToLab}
        topSlot={missionSlot}
        onExit={() => navigate('/laboratorio')}
        onSelect={(stepId) => {
          persistUi({ focusedId: stepId });
          navigate(buildLabStepUrl(mission.id, stepId));
        }}
      />
    </div>
  );
}

export default LabBiomeRoute;
