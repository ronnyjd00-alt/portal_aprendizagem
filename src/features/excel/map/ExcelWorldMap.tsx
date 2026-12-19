import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BiomeMap } from '../../biomas/BiomeMap';
import type { BiomeLocale, BiomeViewMode } from '../../biomas/types';
import { MISSIONS } from '../missions';
import type { Level } from '../progress';
import {
  buildExcelMapModel,
  readExcelProgressSafe,
  type ExcelMissionLike,
} from './excelMapAdapter';

export interface ExcelWorldMapProps {
  /** Lista opcional de missões (suporta tamanho variável quando novas missões forem adicionadas). */
  missions?: readonly ExcelMissionLike[];
  /** Override opcional do progresso (quando omitido, lê `EXCEL_KEY` em modo somente leitura). */
  progress?: Readonly<Record<string, Level>>;
  /** Callback ao selecionar uma missão desbloqueada ou concluída. */
  onSelectMission: (missionId: string) => void;
  /** Callback opcional ao voltar para o portal. */
  onExit?: () => void;
  /** Rótulo do botão de voltar (padrão: "Voltar ao portal"). */
  exitLabel?: string;
  /** Título exibido no cabeçalho (padrão: "Excel · Distrito das Planilhas"). */
  title?: string;
  /** Força tema visual (`day` | `night`); omitido, segue `data-theme`. */
  theme?: 'day' | 'night';
  /** Idioma opcional (`pt` | `en` | `es`). */
  locale?: BiomeLocale;
  /** Modo inicial (`map` | `list`). */
  initialView?: BiomeViewMode;
  /** Desativa animações quando verdadeiro. */
  reducedMotion?: boolean;
}

/**
 * Mundo visual leve de Excel (`Distrito das Planilhas`, bioma `city`) construído
 * sobre `<BiomeMap />` em SVG inline, sem WebGL e com Lista 2D acessível integrada.
 *
 * Não altera o motor de fórmulas, `missions.ts` nem `progress.ts`: apenas lê o progresso
 * existente e atualiza automaticamente ao retornar da missão (`focus`, `visibilitychange`,
 * `storage` e `popstate`).
 */
export function ExcelWorldMap({
  missions = MISSIONS,
  progress: controlledProgress,
  onSelectMission,
  onExit,
  exitLabel = 'Voltar ao portal',
  title = 'Excel · Distrito das Planilhas',
  theme,
  locale = 'pt',
  initialView = 'map',
  reducedMotion,
}: ExcelWorldMapProps) {
  const [storedProgress, setStoredProgress] = useState<Record<string, Level>>(() =>
    controlledProgress ? {} : readExcelProgressSafe(),
  );
  const [view, setView] = useState<BiomeViewMode>(initialView);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const prevDoneRef = useRef<number | null>(null);

  const refreshProgress = useCallback(() => {
    if (controlledProgress) return;
    setStoredProgress(readExcelProgressSafe());
  }, [controlledProgress]);

  // Relê o progresso real quando a pessoa conclui uma missão e volta ao mapa
  useEffect(() => {
    if (controlledProgress) return;
    refreshProgress();
    const onFocus = () => refreshProgress();
    const onVis = () => {
      if (!document.hidden) refreshProgress();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('storage', refreshProgress);
    window.addEventListener('popstate', refreshProgress);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('storage', refreshProgress);
      window.removeEventListener('popstate', refreshProgress);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [controlledProgress, refreshProgress]);

  const activeProgress = controlledProgress ?? storedProgress;
  const model = useMemo(
    () => buildExcelMapModel(missions, activeProgress),
    [missions, activeProgress],
  );

  // Dispara microinteração breve de conquista apenas quando o total real concluído aumenta
  useEffect(() => {
    if (prevDoneRef.current !== null && model.doneCount > prevDoneRef.current) {
      setCelebrateKey((k) => k + 1);
    }
    prevDoneRef.current = model.doneCount;
  }, [model.doneCount]);

  const summaryBadge = (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        minHeight: 34,
        padding: '4px 12px',
        borderRadius: 999,
        fontSize: '0.78rem',
        fontWeight: 800,
        background: 'rgba(24, 124, 83, 0.14)',
        color: theme === 'night' ? '#62efc0' : '#0f5e3e',
        border: '1px solid rgba(24, 124, 83, 0.35)',
        whiteSpace: 'nowrap',
      }}
    >
      <span>
        {model.allDone
          ? `Mundo 1 completo · ${model.doneCount}/${model.totalCount}`
          : `${model.doneCount}/${model.totalCount} missões concluídas`}
      </span>
    </div>
  );

  return (
    <div style={{ width: '100%', height: '100dvh' }}>
      <BiomeMap
        biome="city"
        title={title}
        phases={model.phases}
        currentId={model.currentId}
        locale={locale}
        theme={theme}
        view={view}
        onViewChange={setView}
        reducedMotion={reducedMotion}
        celebrateKey={celebrateKey}
        exitLabel={exitLabel}
        topSlot={summaryBadge}
        onExit={onExit}
        onSelect={onSelectMission}
      />
    </div>
  );
}
