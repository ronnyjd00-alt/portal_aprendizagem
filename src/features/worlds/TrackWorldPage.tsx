import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useProfile } from '../../shared/profile';
import { usePortalProgress } from '../home/usePortalProgress';
import {
  buildEmptyWorldModel,
  buildExcelWorldModel,
  buildSqlWorldModel,
  isWorldTrackId,
  readExcelProgressSafe,
  type WorldTrackId,
} from './contract';
import { WorldView } from './WorldView';

/**
 * Rota unificada `/mundo/:trackId` (e `/trilha/excel/mapa` via prop `forcedTrack="excel"`).
 * Conecta dados reais de SQL (Mundos 1 e 2) e Excel (5 missões atuais + futuras) em modo
 * somente leitura, sem criar progresso falso para trilhas em desenvolvimento.
 */
export function TrackWorldPage({ forcedTrack }: { forcedTrack?: WorldTrackId }) {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const profile = useProfile();
  const portalProgress = usePortalProgress(profile);

  const rawTrack = forcedTrack ?? params.trackId;
  const trackId: WorldTrackId | null = isWorldTrackId(rawTrack) ? rawTrack : null;
  const sqlWorld: 1 | 2 = searchParams.get('mundo') === '2' ? 2 : 1;

  const [excelProgress, setExcelProgress] = useState(() => readExcelProgressSafe());

  const refreshExcel = useCallback(() => {
    setExcelProgress(readExcelProgressSafe());
  }, []);

  useEffect(() => {
    if (trackId !== 'excel') return;
    refreshExcel();
    const onFocus = () => refreshExcel();
    const onVis = () => {
      if (!document.hidden) refreshExcel();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', refreshExcel);
    window.addEventListener('popstate', refreshExcel);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', refreshExcel);
      window.removeEventListener('popstate', refreshExcel);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [trackId, refreshExcel]);

  const model = useMemo(() => {
    if (!trackId) return null;
    if (trackId === 'sql') return buildSqlWorldModel(sqlWorld, portalProgress);
    if (trackId === 'excel') return buildExcelWorldModel(excelProgress);
    return buildEmptyWorldModel(trackId);
  }, [trackId, sqlWorld, portalProgress, excelProgress]);

  if (!trackId || !model) {
    return <Navigate to="/trilhas" replace />;
  }

  const handleOpenPhase = (phaseId: string) => {
    if (trackId === 'sql') {
      navigate(`/trilha/sql/mapa?mundo=${sqlWorld}`);
      return;
    }
    if (trackId === 'excel') {
      navigate(`/excel?missao=${encodeURIComponent(phaseId)}`);
    }
  };

  const worldSwitcher =
    trackId === 'sql'
      ? [
          {
            id: 'w1',
            label: 'Mundo 1',
            active: sqlWorld === 1,
            onSelect: () => setSearchParams({ mundo: '1' }),
          },
          {
            id: 'w2',
            label: 'Mundo 2',
            active: sqlWorld === 2,
            onSelect: () => setSearchParams({ mundo: '2' }),
          },
        ]
      : undefined;

  return (
    <WorldView
      trackId={trackId}
      worldId={model.worldId}
      title={model.title}
      subtitle={model.subtitle}
      phases={model.phases}
      currentPhaseId={model.currentPhaseId}
      onOpenPhase={handleOpenPhase}
      onExit={() => navigate(trackId === 'sql' || trackId === 'excel' ? `/trilha/${trackId}` : '/trilhas')}
      map3dHref={trackId === 'sql' ? `/trilha/sql/mapa?mundo=${sqlWorld}` : undefined}
      labHref={trackId === 'sql' ? '/laboratorio' : trackId === 'excel' ? '/excel' : undefined}
      worldSwitcher={worldSwitcher}
    />
  );
}

export default TrackWorldPage;
